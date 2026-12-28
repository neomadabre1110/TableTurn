import { prisma } from "../config/prisma";

// LINK BASE PREPARATION TO MENU ITEM
export const linkBasePreparation = async (
  menuItemId: string,
  basePreparationId: string
) => {
  return prisma.menuItemBase.create({
    data: {
      menuItemId,
      basePreparationId,
    },
    include: {
      menuItem: true,
      basePreparation: true,
    },
  });
};

// GET BASE PREPARATIONS FOR A MENU ITEM
export const getMenuItemBases = async (menuItemId: string) => {
  return prisma.menuItemBase.findMany({
    where: {
      menuItemId,
    },
    include: {
      basePreparation: true,
    },
  });
};