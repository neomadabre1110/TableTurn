import "dotenv/config";
import { prisma } from "../config/prisma";

async function main() {
  const companyId = "tableturn-order-recovery-test";
  const outletId = "tableturn-test-outlet";

  // Create or reuse test brand
  const brand = await prisma.brand.upsert({
    where: {
      companyId_slug: {
        companyId,
        slug: "test-kitchen",
      },
    },
    update: {},
    create: {
      companyId,
      name: "Test Kitchen",
      slug: "test-kitchen",
      color: "#FF6B35",
    },
  });

  // Find or create test menu item
  let menuItem = await prisma.menuItem.findFirst({
    where: {
      companyId,
      sku: "TEST-THALI-001",
    },
  });

  if (!menuItem) {
    menuItem = await prisma.menuItem.create({
      data: {
        companyId,
        brandId: brand.id,
        sku: "TEST-THALI-001",
        name: "Test Veg Thali",
        dietaryType: "VEG",
        isLive: true,
      },
    });
  } else {
    menuItem = await prisma.menuItem.update({
      where: { id: menuItem.id },
      data: { isLive: true },
    });
  }

  // Create or update outlet pricing
  const outletPrice = await prisma.outletPrice.upsert({
    where: {
      menuItemId_outletId: {
        menuItemId: menuItem.id,
        outletId,
      },
    },
    update: {
      ownSitePrice: 150,
      appPrice: 170,
    },
    create: {
      menuItemId: menuItem.id,
      outletId,
      ownSitePrice: 150,
      appPrice: 170,
    },
  });

  console.log("\nTest data ready:");
  console.log({
    companyId,
    outletId,
    brandId: brand.id,
    menuItemId: menuItem.id,
    menuItemName: menuItem.name,
   ownSitePrice: outletPrice.ownSitePrice?.toString() ?? "Not set",
appPrice: outletPrice.appPrice?.toString() ?? "Not set",
  });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
