import "dotenv/config";
import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../config/prisma";

interface MenuImportReport {
  workbook: string;
  companyId: string;
  startedAt: string;

  expected: {
    menuItems: number;
    basePreparations: number;
  };

  processed: {
    menuItems: number;
    basePreparations: number;
    relationships: number;
  };

  warnings: string[];
  menuRows: object[];
  baseRows: object[];
  notes: string[];
}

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
  const cleaned = value.replace(/[â‚¹,\s]/g, "");

  if (!cleaned) {
    return null;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`Invalid price: ${value}`);
  }

  return cleaned;
}

// Convert preparation times to minutes.
// For ranges, use the higher value.
function getPrepMinutes(value: string): number | null {
  const cleaned = value.trim().toLowerCase();

  if (!cleaned) {
    return null;
  }

  const rangeMatch = cleaned.match(
    /^(\d+)\s*-\s*(\d+)\s*(?:m|min|mins|minutes?)?$/
  );

  if (rangeMatch) {
    return Math.max(
      Number(rangeMatch[1]),
      Number(rangeMatch[2])
    );
  }

  const timeMatch = cleaned.match(/^(\d+):(\d{1,2})$/);

  if (timeMatch) {
    return Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
  }

  const singleMatch = cleaned.match(
    /^(\d+)\s*(?:m|min|mins|minutes?)?$/
  );

  if (singleMatch) {
    return Number(singleMatch[1]);
  }

  return null;
}

function getBoolean(value: string): boolean {
  return normalize(value) === "y";
}

// Compare database decimal values and imported price strings.
function valuesAreEqual(
  oldValue: unknown,
  newValue: unknown,
  isPrice = false
): boolean {
  if (oldValue === null || oldValue === undefined) {
    return newValue === null || newValue === undefined;
  }

  if (newValue === null || newValue === undefined) {
    return false;
  }

  if (isPrice) {
    return Number(oldValue) === Number(newValue);
  }

  return oldValue === newValue;
}

// Check whether an existing menu item needs updating.
// Only return true when imported data has actually changed.
function hasMenuItemChanged(
  existing: unknown,
  itemData: object
): boolean {
  const existingValues = existing as Record<string, unknown>;
  const newValues = itemData as Record<string, unknown>;

  for (const key of Object.keys(newValues)) {
    const isPrice =
      key === "sourceOwnSitePrice" ||
      key === "sourceAppPrice";

    if (
      !valuesAreEqual(
        existingValues[key],
        newValues[key],
        isPrice
      )
    ) {
      return true;
    }
  }

  return false;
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

/**
 * Import menu data from an Excel workbook.
 *
 * This function can be called by:
 * 1. A standalone import script.
 * 2. A BullMQ background worker.
 *
 * All database writes happen inside one Prisma transaction.
 */
export async function importMenuFile(
  filePath: string,
  reportPath: string,
  companyId = "bowlful-kitchens"
): Promise<MenuImportReport> {
  console.log("\nStarting TableTurn menu import...\n");

  // ==========================================
  // 1. CHECK EXCEL FILE
  // ==========================================

  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel workbook not found: ${filePath}`);
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.readFile(filePath);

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

  // ==========================================
  // 2. VALIDATE WORKBOOK SIZE
  // ==========================================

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

  // ==========================================
  // 3. VALIDATE MENU DATA
  // ==========================================

  for (const row of menuRows) {
    if (!row.brand || !row.sku || !row.dish) {
      throw new Error(
        `Missing required menu information at Excel row ${row.__sourceRow}.`
      );
    }

    getPrice(row.price_own_site);
    getPrice(row.price_apps);
  }

  for (const row of baseRows) {
    if (!row.base || !row.station) {
      throw new Error(
        `Missing base name or station at Excel row ${row.__sourceRow}.`
      );
    }
  }

  // ==========================================
  // 4. INITIALIZE IMPORT REPORT
  // ==========================================

  const report: MenuImportReport = {
    workbook: path.basename(filePath),
    companyId,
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

    warnings: [],
    menuRows: [],
    baseRows: [],
    notes: [],
  };

  // Read Notes worksheet.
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

  // ==========================================
  // 5. DATABASE TRANSACTION
  // ==========================================

  await prisma.$transaction(
    async (tx) => {
      // --------------------------------------
      // A. CREATE OR UPDATE BRANDS
      // --------------------------------------

      const brandNames = [
        ...new Set(
          menuRows.map((row) => row.brand).filter(Boolean)
        ),
      ];

      const brands = new Map<string, string>();

      for (const name of brandNames) {
        const slug = normalize(name).replace(/\s+/g, "-");

        const existingBrand = await tx.brand.findUnique({
          where: {
            companyId_slug: {
              companyId,
              slug,
            },
          },
        });

        let brand;

        if (existingBrand) {
          if (existingBrand.name !== name) {
            brand = await tx.brand.update({
              where: { id: existingBrand.id },
              data: { name },
            });
          } else {
            brand = existingBrand;
          }
        } else {
          brand = await tx.brand.create({
            data: {
              companyId,
              name,
              slug,
              color:
                normalize(name) === "bowlful"
                  ? "#FF6B35"
                  : null,
            },
          });
        }

        brands.set(normalize(name), brand.id);
      }

      // --------------------------------------
      // B. IMPORT BASE PREPARATIONS
      // --------------------------------------

      const baseIds = new Map<string, string>();

      for (const row of baseRows) {
        const name = row.base;
        const station = row.station;

        const baseData = {
          stationId: station,
          batchSize: row["batch size"] || null,
          shelfLife: row["holding time"] || null,
          prepOwner: row.owner || null,
          sourceRow: Number(row.__sourceRow),
        };

        const existingBase = await tx.basePreparation.findUnique({
          where: {
            companyId_name: {
              companyId,
              name,
            },
          },
        });

        let base;

        if (existingBase) {
          const hasChanged =
            existingBase.stationId !== baseData.stationId ||
            existingBase.batchSize !== baseData.batchSize ||
            existingBase.shelfLife !== baseData.shelfLife ||
            existingBase.prepOwner !== baseData.prepOwner ||
            existingBase.sourceRow !== baseData.sourceRow;

          if (hasChanged) {
            base = await tx.basePreparation.update({
              where: { id: existingBase.id },
              data: baseData,
            });
          } else {
            base = existingBase;
          }
        } else {
          base = await tx.basePreparation.create({
            data: {
              companyId,
              name,
              ...baseData,
            },
          });
        }

        baseIds.set(normalize(name), base.id);

        report.processed.basePreparations++;

        report.baseRows.push({
          excelRow: Number(row.__sourceRow),
          name,
          station,
          status: "processed",
        });
      }

      // --------------------------------------
      // C. IMPORT MENU ITEMS
      // --------------------------------------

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
          companyId,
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

        // Find an existing manually created menu item.
        const existingSample = await tx.menuItem.findFirst({
          where: {
            companyId,
            brandId,
            sku: row.sku,
            name: row.dish,
            sourceSheet: null,
            sourceRow: null,
          },
        });

        let item;

        if (existingSample) {
          if (hasMenuItemChanged(existingSample, itemData)) {
            item = await tx.menuItem.update({
              where: {
                id: existingSample.id,
              },
              data: itemData,
            });
          } else {
            item = existingSample;
          }
        } else {
          // Find an existing imported record.
          const existingImported = await tx.menuItem.findUnique({
            where: {
              companyId_sourceSheet_sourceRow: {
                companyId,
                sourceSheet,
                sourceRow,
              },
            },
          });

          if (existingImported) {
            if (hasMenuItemChanged(existingImported, itemData)) {
              item = await tx.menuItem.update({
                where: {
                  id: existingImported.id,
                },
                data: itemData,
              });
            } else {
              item = existingImported;
            }
          } else {
            item = await tx.menuItem.create({
              data: itemData,
            });
          }
        }

        // --------------------------------------
        // D. LINK BASE PREPARATIONS
        // --------------------------------------

        const baseName = row.base_prep;
        const baseId = baseIds.get(normalize(baseName));

        if (baseId) {
          await tx.menuItemBase.deleteMany({
            where: {
              menuItemId: item.id,
              basePreparationId: {
                not: baseId,
              },
            },
          });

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

        // Client confirmation warning.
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
  // 6. SAVE IMPORT REPORT
  // ==========================================

  fs.mkdirSync(path.dirname(reportPath), {
    recursive: true,
  });

  fs.writeFileSync(
    reportPath,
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

  console.log(`Warnings: ${report.warnings.length}`);

  console.log(`Notes extracted: ${report.notes.length}`);

  console.log(`Report saved: ${reportPath}`);

  console.log("=========================================");

  if (report.warnings.length > 0) {
    console.log("\nImport warnings:");

    report.warnings.forEach((warning) => {
      console.log(`- ${warning}`);
    });
  }

  console.log("\nMenu import completed successfully.");

  // Return report to BullMQ worker.
  return report;
}