import { prisma } from "../config/prisma";

interface CreateOutletPriceInput {
  menuItemId: string;
  outletId: string;
  ownSitePrice: number;
  appPrice: number;
}

// CREATE OR UPDATE OUTLET PRICE
export const createOutletPrice = async (
  data: CreateOutletPriceInput
) => {
  return prisma.outletPrice.upsert({
    where: {
      menuItemId_outletId: {
        menuItemId: data.menuItemId,
        outletId: data.outletId,
      },
    },
    create: {
      menuItemId: data.menuItemId,
      outletId: data.outletId,
      ownSitePrice: data.ownSitePrice,
      appPrice: data.appPrice,
    },
    update: {
      ownSitePrice: data.ownSitePrice,
      appPrice: data.appPrice,
    },
  });
};

// GET PRICES FOR A MENU ITEM
export const getOutletPrices = async (menuItemId: string) => {
  return prisma.outletPrice.findMany({
    where: {
      menuItemId,
    },
    include: {
      menuItem: true,
    },
  });
};