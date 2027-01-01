import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../config/prisma";

async function main() {
  const companyId = "bowlful-kitchens";

  const [brands, basePreparations, menuItems, relationships] =
    await Promise.all([
      prisma.brand.findMany({
        where: { companyId },
      }),

      prisma.basePreparation.findMany({
        where: { companyId },
      }),

      prisma.menuItem.findMany({
        where: { companyId },
      }),

      prisma.menuItemBase.findMany({
        where: {
          menuItem: { companyId },
        },
      }),
    ]);

  const sortRecords = (records: any[]) =>
    records.sort((a, b) =>
      String(a.id).localeCompare(String(b.id))
    );

  const snapshot = {
    brands: sortRecords(brands),
    basePreparations: sortRecords(basePreparations),
    menuItems: sortRecords(menuItems),
    relationships: sortRecords(relationships),
  };

  const outputPath = path.resolve(
    process.argv[2] || "data/db-snapshot.json"
  );

  fs.mkdirSync(path.dirname(outputPath), {
    recursive: true,
  });

  fs.writeFileSync(
    outputPath,
    JSON.stringify(snapshot, null, 2),
    "utf8"
  );

  console.log("Database snapshot saved:", outputPath);
  console.log("Brands:", brands.length);
  console.log("Base preparations:", basePreparations.length);
  console.log("Menu items:", menuItems.length);
  console.log("Relationships:", relationships.length);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });