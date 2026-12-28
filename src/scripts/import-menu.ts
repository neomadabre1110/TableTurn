import "dotenv/config";
import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../config/prisma";

const COMPANY_ID = "bowlful-kitchens";

const FILE_PATH = path.join(
  process.cwd(),
  "data",
  "BOWLFUL_BRANDS_MENU_09DEC.xlsx"
);

const REPORT_PATH = path.join(
  process.cwd(),
  "data",
  "menu-import-report.json"
);

// Convert Excel cell values into strings.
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
      return value.richText
        .map((item) => item.text)
        .join("")
        .trim();
    }
  }

  return String(value).trim();
}

// Normalize strings only for matching.
function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

// Validate prices without inventing missing values.
function getPrice(value: string): string | null {
  const cleaned = value.replace(/[₹,\s]/g, "");

  if (!cleaned) {
    return null;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid price: ${value}`);
  }

  return cleaned;
}

// Convert preparation times to minutes.
// For ranges, use the higher value as instructed by the client.
function getPrepMinutes(value: string): number | null {
  const cleaned = value.trim().toLowerCase();

  if (!cleaned) {
    return null;
  }

  // Handle ranges such as 10-12.
  const rangeMatch = cleaned.match(/^(\d+)\s*-\s*(\d+)\s*(?:m|min|mins|minutes?)?$/);

  if (rangeMatch) {
    return Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
  }

  // Handle time format such as 0:12.
  const timeMatch = cleaned.match(/^(\d+):(\d{1,2})$/);

  if (timeMatch) {
    return Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
  }

  // Handle values such as 12, 12m, 12 min, and 15 mins.
  const singleMatch = cleaned.match(/^(\d+)\s*(?:m|min|mins|minutes?)?$/);

  if (singleMatch) {
    return Number(singleMatch[1]);
  }

  return null;
}

function getBoolean(value: string): boolean {
  return normalize(value) === "y";
}

// Read a worksheet using its first row as headers.
function readSheet(
  worksheet: ExcelJS.Worksheet
): Record<string, string>[] {
  const headers: string[] = [];

  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    headers[columnNumber] = normalize(getText(cell.value));
  });

  const records: Record<string, string>[] = [];

  for (
    let rowNumber = 2;
    rowNumber <= worksheet.rowCount;
    rowNumber++
  ) {
    const row = worksheet.getRow(rowNumber);
    const record: Record<string, string> = {};

    headers.forEach((header, columnNumber) => {
      if (header) {
        record[header] = getText(
          row.getCell(columnNumber).value
        );
      }
    });

    if (Object.values(record).some((value) => value !== "")) {
      record.__sourceRow = String(rowNumber);
      records.push(record);
    }
  }

  return records;
}

async function main() {
  console.log("\nStarting TableTurn menu import...\n");

  if (!fs.existsSync(FILE_PATH)) {
    throw new Error(`Excel workbook not found: ${FILE_PATH}`);
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.readFile(FILE_PATH);

  const menuSheet = workbook.getWorksheet("ALL_BRANDS");
  const baseSheet = workbook.getWorksheet("BASE_PREPS");
  const notesSheet = workbook.getWorksheet("Notes");

  if (!menuSheet || !baseSheet) {
    throw new Error(
      "Required worksheets ALL_BRANDS or BASE_PREPS are missing."
    );
  }

  const menuRows = readSheet(menuSheet);
  const baseRows = readSheet(baseSheet);

  console.log(`Menu rows found: ${menuRows.length}`);
  console.log(`Base preparation rows found: ${baseRows.length}`);

  // Validate expected workbook size.
  if (menuRows.length !== 40) {
    throw new Error(
      `Expected 40 menu rows, found ${menuRows.length}.`
    );
  }

  if (baseRows.length !== 24) {
    throw new Error(
      `Expected 24 base preparations, found ${baseRows.length}.`
    );
  }

  // Validate required menu fields before database changes.
  for (const row of menuRows) {
    if (!row.brand || !row.sku || !row.dish) {
      throw new Error(
        `Missing required menu information at Excel row ${row.__sourceRow}.`
      );
    }

    getPrice(row.price_own_site);
    getPrice(row.price_apps);
  }

  // Validate required base fields.
  for (const row of baseRows) {
    if (!row.base || !row.station) {
      throw new Error(
        `Missing base name or station at Excel row ${row.__sourceRow}.`
      );
    }
  }

  const report = {
    workbook: path.basename(FILE_PATH),
    companyId: COMPANY_ID,
    startedAt: new Date().toISOString(),

    expected: {
      menuItems: 40,
      basePreparations: 24,
    },

    processed: {
      menuItems: 0,
      basePreparations: 0,
      relationships: 0,
    },

    warnings: [] as string[],
    menuRows: [] as object[],
    baseRows: [] as object[],
    notes: [] as string[],
  };

  // Notes sheet has no conventional header row.
  if (notesSheet) {
    notesSheet.eachRow((row) => {
      row.eachCell((cell) => {
        const note = getText(cell.value);

        if (note) {
          report.notes.push(note);
        }
      });
    });
  }

  // Transaction ensures that partial imports are rolled back.
  await prisma.$transaction(
    async (tx) => {
      // ==========================================
      // 1. CREATE OR UPDATE BRANDS
      // ==========================================

      const brandNames = [
        ...new Set(
          menuRows.map((row) => row.brand).filter(Boolean)
        ),
      ];

      const brands = new Map<string, string>();

      for (const name of brandNames) {
        const slug = normalize(name).replace(/\s+/g, "-");

        const brand = await tx.brand.upsert({
          where: {
            companyId_slug: {
              companyId: COMPANY_ID,
              slug,
            },
          },

          update: {
            name,
          },

          create: {
            companyId: COMPANY_ID,
            name,
            slug,
            color:
              normalize(name) === "bowlful"
                ? "#FF6B35"
                : null,
          },
        });

        brands.set(normalize(name), brand.id);
      }

      // ==========================================
      // 2. IMPORT BASE PREPARATIONS
      // ==========================================

      const baseIds = new Map<string, string>();

      for (const row of baseRows) {
        const name = row.base;
        const station = row.station;

        const base = await tx.basePreparation.upsert({
          where: {
            companyId_name: {
              companyId: COMPANY_ID,
              name,
            },
          },

          update: {
            stationId: station,
            batchSize: row["batch size"] || null,
            shelfLife: row["holding time"] || null,
            prepOwner: row.owner || null,
            sourceRow: Number(row.__sourceRow),
          },

          create: {
            companyId: COMPANY_ID,
            name,
            stationId: station,
            batchSize: row["batch size"] || null,
            shelfLife: row["holding time"] || null,
            prepOwner: row.owner || null,
            sourceRow: Number(row.__sourceRow),
          },
        });

        baseIds.set(normalize(name), base.id);

        report.processed.basePreparations++;

        report.baseRows.push({
          excelRow: Number(row.__sourceRow),
          name,
          station,
          status: "processed",
        });
      }

      // ==========================================
      // 3. IMPORT MENU ITEMS
      // ==========================================

      for (const row of menuRows) {
        const brandId = brands.get(normalize(row.brand));

        if (!brandId) {
          throw new Error(
            `Brand not found at Excel row ${row.__sourceRow}.`
          );
        }

        const sourceRow = Number(row.__sourceRow);
        const sourceSheet = "ALL_BRANDS";

        const itemData = {
          companyId: COMPANY_ID,
          brandId,
          sku: row.sku,
          name: row.dish,

          packagingCode: row.packaging || null,
          dietaryType: row["veg/nv"] || null,

          prepTimeMinutes: getPrepMinutes(row.prep_time),
          rawPrepTime: row.prep_time || null,
          rawStation: row.station || null,

          sourceSheet,
          sourceRow,

          sourceOwnSitePrice: getPrice(row.price_own_site),
          sourceAppPrice: getPrice(row.price_apps),

          isLive: getBoolean(row.live),
        };

        // Reuse the existing manually created BO101 record.
        const existingSample = await tx.menuItem.findFirst({
          where: {
            companyId: COMPANY_ID,
            brandId,
            sku: row.sku,
            name: row.dish,
            sourceSheet: null,
            sourceRow: null,
          },
        });

        let item;

        if (existingSample) {
          item = await tx.menuItem.update({
            where: {
              id: existingSample.id,
            },
            data: itemData,
          });
        } else {
          item = await tx.menuItem.upsert({
            where: {
              companyId_sourceSheet_sourceRow: {
                companyId: COMPANY_ID,
                sourceSheet,
                sourceRow,
              },
            },

            update: itemData,

            create: itemData,
          });
        }

        // ==========================================
        // 4. LINK BASE PREPARATION
        // ==========================================

        const baseName = row.base_prep;
        const baseId = baseIds.get(normalize(baseName));

        if (baseId) {
          // Remove outdated base links for this imported item.
          await tx.menuItemBase.deleteMany({
            where: {
              menuItemId: item.id,
              basePreparationId: {
                not: baseId,
              },
            },
          });

          // Create the correct link if it does not exist.
          await tx.menuItemBase.upsert({
            where: {
              menuItemId_basePreparationId: {
                menuItemId: item.id,
                basePreparationId: baseId,
              },
            },

            update: {},

            create: {
              menuItemId: item.id,
              basePreparationId: baseId,
            },
          });

          report.processed.relationships++;
        } else if (baseName) {
          report.warnings.push(
            `Menu row ${sourceRow}: no matching base preparation for "${baseName}".`
          );
        }

        // Client confirmation warning for Thali assembly.
        if (normalize(baseName) === "thali assembly") {
          report.warnings.push(
            `Menu row ${sourceRow}: Thali assembly mapping requires client confirmation.`
          );
        }

        // Missing app price warning.
        if (!row.price_apps) {
          report.warnings.push(
            `Menu row ${sourceRow}: app price is missing.`
          );
        }

        report.processed.menuItems++;

        report.menuRows.push({
          excelRow: sourceRow,
          brand: row.brand,
          sku: row.sku,
          dish: row.dish,
          basePreparation: baseName,
          status: "processed",
        });
      }
    },

    {
      maxWait: 10000,
      timeout: 120000,
    }
  );

  // ==========================================
  // 5. GENERATE IMPORT REPORT
  // ==========================================

  report.startedAt = new Date().toISOString();

  fs.writeFileSync(
    REPORT_PATH,
    JSON.stringify(report, null, 2),
    "utf8"
  );

  console.log("\n========== MENU IMPORT REPORT ==========");

  console.log(
    `Menu items processed: ${report.processed.menuItems}`
  );

  console.log(
    `Base preparations processed: ${report.processed.basePreparations}`
  );

  console.log(
    `Base relationships verified: ${report.processed.relationships}`
  );

  console.log(
    `Warnings: ${report.warnings.length}`
  );

  console.log(
    `Notes extracted: ${report.notes.length}`
  );

  console.log(
    `Report saved: ${REPORT_PATH}`
  );

  console.log("=========================================");

  if (report.warnings.length > 0) {
    console.log("\nImport warnings:");

    report.warnings.forEach((warning) => {
      console.log(`- ${warning}`);
    });
  }

  console.log("\nMenu import completed successfully.");
}

main()
  .catch((error: unknown) => {
    console.error("\nMenu import failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
