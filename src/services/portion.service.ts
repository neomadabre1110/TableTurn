import { prisma } from "../config/prisma";

interface CreatePortionInput {
  menuItemId: string;
  name: string;
  priceAdjustment?: number;
  isAvailable?: boolean;
}

// Create portion
export const createPortion = async (data: CreatePortionInput) => {
  return prisma.portion.create({
    data: {
      menuItemId: data.menuItemId,
      name: data.name,
      priceAdjustment: data.priceAdjustment,
      isAvailable: data.isAvailable ?? true,
    },
  });
};

// Get portions for a menu item
export const getPortions = async (menuItemId: string) => {
  return prisma.portion.findMany({
    where: { menuItemId },
    orderBy: { name: "asc" },
  });
};