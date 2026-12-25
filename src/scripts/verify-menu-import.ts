import "dotenv/config";
import { prisma } from "../config/prisma";

async function verifyMenuImport() {
  try {
    console.log("\n========== TABLETURN IMPORT VERIFICATION ==========\n");

    // 1. Verify total records
    const menuCount = await prisma.menuItem.count({
      where: { companyId: "bowlful-kitchens" },
    });

    const baseCount = await prisma.basePreparation.count({
      where: { companyId: "bowlful-kitchens" },
    });

    const relationshipCount = await prisma.menuItemBase.count({
      where: {
        menuItem: { companyId: "bowlful-kitchens" },
      },
    });

    console.log("1. RECORD COUNTS");
    console.log("Menu items:", menuCount);
    console.log("Base preparations:", baseCount);
    console.log("Menu-base relationships:", relationshipCount);

    // 2. Check duplicate SKUs within each brand
    const menuItems = await prisma.menuItem.findMany({
      where: { companyId: "bowlful-kitchens" },
      select: {
        sku: true,
        name: true,
        brand: { select: { name: true } },
      },
    });

    const skuGroups = new Map<string, typeof menuItems>();

    for (const item of menuItems) {
      const key = `${item.brand.name}|${item.sku}`;
      const existing = skuGroups.get(key) ?? [];
      existing.push(item);
      skuGroups.set(key, existing);
    }

    console.log("\n2. DUPLICATE SKU CHECK");

    let duplicateCount = 0;

    for (const [key, items] of skuGroups) {
      if (items.length > 1) {
        duplicateCount++;
        console.log(`Duplicate: ${key}`);

        for (const item of items) {
          console.log("  -", item.name);
        }
      }
    }

    console.log("Duplicate SKU groups:", duplicateCount);

    // 3. Verify shared Butter Chicken Gravy
    const sharedBase = await prisma.basePreparation.findFirst({
      where: {
        companyId: "bowlful-kitchens",
        name: "Butter chicken gravy",
      },
      include: {
        menuItems: {
          include: {
            menuItem: {
              include: {
                brand: true,
              },
            },
          },
        },
      },
    });

    console.log("\n3. SHARED BUTTER CHICKEN GRAVY");

    if (sharedBase) {
      console.log("Base:", sharedBase.name);
      console.log("Linked menu items:");

      for (const relation of sharedBase.menuItems) {
        console.log(
          `- ${relation.menuItem.brand.name}: ${relation.menuItem.sku} - ${relation.menuItem.name}`
        );
      }

      console.log(
        "Total linked menu items:",
        sharedBase.menuItems.length
      );
    } else {
      console.log("Butter chicken gravy not found.");
    }

    // 4. Final checks
    console.log("\n4. ACCEPTANCE CHECKS");

    console.log(
      "40 menu items:",
      menuCount === 40 ? "PASS" : "FAIL"
    );

    console.log(
      "24 base preparations:",
      baseCount === 24 ? "PASS" : "FAIL"
    );

    console.log(
      "40 relationships:",
      relationshipCount === 40 ? "PASS" : "FAIL"
    );

    console.log(
      "Shared base has 3 linked items:",
      sharedBase?.menuItems.length === 3 ? "PASS" : "FAIL"
    );

    console.log("\n====================================================");
  } catch (error) {
    console.error("Verification failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyMenuImport();