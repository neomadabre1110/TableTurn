import "dotenv/config";

import { Worker, Job } from "bullmq";
import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";

import { redisConnection } from "../config/redis";
import { importMenuFile } from "../services/menu-import.service";

interface MenuImportJobData {
  filePath: string;
}

type RowStatus =
  | "READY_FOR_IMPORT"
  | "LOADED"
  | "CORRECTED"
  | "LEFT_OUT";

interface MenuRowReport {
  excelRow: number;
  sku: string;
  dish: string;
  status: RowStatus;
  reason: string;
  warnings: string[];
}

interface MenuImportJobResult {
  totalRows: number;
  readyForImport: number;
  loaded: number;
  corrected: number;
  leftOut: number;
  rows: MenuRowReport[];
  databaseImport: unknown;
}

function getText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    if ("text" in value) {
      return String(value.text ?? "").trim();
    }

    if ("result" in value) {
      return String(value.result ?? "").trim();
    }

    if ("richText" in value) {
      return value.richText.map((item) => item.text).join("").trim();
    }
  }

  return String(value).trim();
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function validatePrice(value: string): string | null {
  const cleaned = value.replace(/[â‚¹,\s]/g, "");

  if (!cleaned) {
    return null;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid price: ${value}`);
  }

  return cleaned;
}

async function processMenuFile(
  job: Job<MenuImportJobData>
): Promise<MenuImportJobResult> {
  const filePath = path.resolve(job.data.filePath);
  const dataDirectory = path.join(process.cwd(), "data");

  console.log("\n====================================");
  console.log(`[Menu Import] Job started: ${job.id}`);
  console.log(`[Menu Import] File: ${filePath}`);
  console.log("====================================\n");

  if (!fs.existsSync(filePath)) {
    throw new Error(`Menu file not found: ${filePath}`);
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.readFile(filePath);

  const worksheet = workbook.getWorksheet("ALL_BRANDS");

  if (!worksheet) {
    throw new Error("Required worksheet ALL_BRANDS not found.");
  }

  const headers: string[] = [];

  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    headers[columnNumber] = normalize(getText(cell.value));
  });

  const rows: MenuRowReport[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const row = worksheet.getRow(rowNumber);
    const record: Record<string, string> = {};

    headers.forEach((header, columnNumber) => {
      if (header) {
        record[header] = getText(row.getCell(columnNumber).value);
      }
    });

    if (!Object.values(record).some((value) => value !== "")) {
      continue;
    }

    const warnings: string[] = [];

    let status: RowStatus = "READY_FOR_IMPORT";
    let reason = "Required fields and prices passed validation.";

    try {
      if (!record.brand || !record.sku || !record.dish) {
        throw new Error("Missing required brand, SKU or dish.");
      }

      validatePrice(record.price_own_site);
      validatePrice(record.price_apps);

      if (!record.price_apps) {
        warnings.push("App price is missing.");
      }

      if (normalize(record.base_prep) === "thali assembly") {
        warnings.push(
          "Thali assembly mapping requires client confirmation."
        );
      }

      if (record.base_prep && !record.station) {
        warnings.push("Base preparation station is missing.");
      }
    } catch (error) {
      status = "LEFT_OUT";
      reason =
        error instanceof Error ? error.message : "Validation failed.";
    }

    const reportRow: MenuRowReport = {
      excelRow: rowNumber,
      sku: record.sku || "MISSING",
      dish: record.dish || "MISSING",
      status,
      reason,
      warnings,
    };

    rows.push(reportRow);

    console.log(
      `[Menu Import] Row ${rowNumber} | SKU: ${reportRow.sku} | Dish: ${reportRow.dish} | Status: ${status} | Reason: ${reason}`
    );

    for (const warning of warnings) {
      console.log(`[Menu Import] Warning: ${warning}`);
    }

    await job.updateProgress({
      processedRows: rows.length,
      currentExcelRow: rowNumber,
    });
  }

  const leftOut = rows.filter(
    (row) => row.status === "LEFT_OUT"
  ).length;

  const result: MenuImportJobResult = {
    totalRows: rows.length,
    readyForImport: rows.filter(
      (row) => row.status === "READY_FOR_IMPORT"
    ).length,
    loaded: 0,
    corrected: rows.filter(
      (row) => row.status === "CORRECTED"
    ).length,
    leftOut,
    rows,
    databaseImport: null,
  };

  const jobReportPath = path.join(
    dataDirectory,
    `menu-import-report-job-${job.id}.json`
  );

  // Do not write to the database if validation has rejected rows.
  if (leftOut > 0) {
    fs.mkdirSync(dataDirectory, { recursive: true });

    fs.writeFileSync(
      jobReportPath,
      JSON.stringify(result, null, 2),
      "utf8"
    );

    throw new Error(
      `${leftOut} row(s) failed validation. Database import was not started. Check ${jobReportPath}`
    );
  }

  console.log("\n[Menu Import] Validation passed.");
  console.log("[Menu Import] Starting database import...");

  await job.updateProgress({
    stage: "DATABASE_IMPORT",
    processedRows: rows.length,
    totalRows: rows.length,
  });

  const databaseReportPath = path.join(
    dataDirectory,
    `menu-database-import-job-${job.id}.json`
  );

  // Execute the existing transactional, upsert-based importer.
  const databaseImport = await importMenuFile(
    filePath,
    databaseReportPath
  );

  result.databaseImport = databaseImport;

  // Mark rows as loaded only after the database transaction succeeds.
  for (const row of result.rows) {
    if (row.status === "READY_FOR_IMPORT") {
      row.status = "LOADED";
      row.reason = "Successfully imported into the database.";
    }
  }

  result.loaded = result.rows.filter(
    (row) => row.status === "LOADED"
  ).length;

  result.readyForImport = 0;

  fs.mkdirSync(dataDirectory, { recursive: true });

  fs.writeFileSync(
    jobReportPath,
    JSON.stringify(result, null, 2),
    "utf8"
  );

  await job.updateProgress({
    stage: "COMPLETED",
    processedRows: rows.length,
    loaded: result.loaded,
    leftOut: result.leftOut,
  });

  console.log(`[Menu Import] Database report: ${databaseReportPath}`);
  console.log(`[Menu Import] Job report: ${jobReportPath}`);

  console.log("\n========== MENU IMPORT REPORT ==========");
  console.log(`Total rows: ${result.totalRows}`);
  console.log(`Loaded: ${result.loaded}`);
  console.log(`Corrected: ${result.corrected}`);
  console.log(`Left out: ${result.leftOut}`);
  console.log("========================================\n");

  return result;
}

export const menuImportWorker = new Worker<
  MenuImportJobData,
  MenuImportJobResult
>(
  "menu-import",
  processMenuFile,
  {
    connection: redisConnection,
    concurrency: 1,
  }
);

menuImportWorker.on("completed", (job, result) => {
  console.log(
    `[Worker] Job ${job.id} completed. Loaded: ${result.loaded}, Left out: ${result.leftOut}`
  );
});

menuImportWorker.on("failed", (job, error) => {
  console.error(
    `[Worker] Job ${job?.id} failed:`,
    error.message
  );
});

menuImportWorker.on("error", (error) => {
  console.error("[Worker] Error:", error);
});

console.log("[Worker] Menu import worker is waiting for jobs...");
