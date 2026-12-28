import { prisma } from "../config/prisma";

interface CreateMenuItemInput {
  companyId: string;
  brandId: string;
  sku: string;
  name: string;
  description?: string;
  packagingCode?: string;
  dietaryType?: string;
  prepTimeMinutes?: number;
  isLive?: boolean;
}

// CREATE MENU ITEM
export const createMenuItem = async (data: CreateMenuItemInput) => {
  return prisma.menuItem.create({
    data: {
      companyId: data.companyId,
      brandId: data.brandId,
      sku: data.sku,
      name: data.name,
      description: data.description,
      packagingCode: data.packagingCode,
      dietaryType: data.dietaryType,
      prepTimeMinutes: data.prepTimeMinutes,
      isLive: data.isLive ?? false,
    },
  });
};

// GET ALL MENU ITEMS
export const getAllMenuItems = async (companyId: string) => {
  return prisma.menuItem.findMany({
    where: {
      companyId,
    },
    include: {
      brand: true,
      bases: {
        include: {
          basePreparation: true,
        },
      },
      outletPrices: true,
      timeSlots: true,
      choiceGroups: {
        include: {
          options: true,
        },
      },
      portions: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};