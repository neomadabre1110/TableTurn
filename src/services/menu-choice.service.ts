import { prisma } from "../config/prisma";

interface CreateChoiceGroupInput {
  menuItemId: string;
  name: string;
  isRequired?: boolean;
  minSelect?: number;
  maxSelect?: number;
}

interface CreateChoiceOptionInput {
  choiceGroupId: string;
  name: string;
  priceAdjustment?: number;
  isAvailable?: boolean;
}

// Create a choice group
export const createChoiceGroup = async (
  data: CreateChoiceGroupInput
) => {
  return prisma.menuChoiceGroup.create({
    data: {
      menuItemId: data.menuItemId,
      name: data.name,
      isRequired: data.isRequired ?? false,
      minSelect: data.minSelect ?? 0,
      maxSelect: data.maxSelect ?? 1,
    },
  });
};

// Add an option to a choice group
export const createChoiceOption = async (
  data: CreateChoiceOptionInput
) => {
  return prisma.menuChoiceOption.create({
    data: {
      choiceGroupId: data.choiceGroupId,
      name: data.name,
      priceAdjustment: data.priceAdjustment,
      isAvailable: data.isAvailable ?? true,
    },
  });
};

// Get all choice groups and their options for a menu item
export const getMenuChoices = async (menuItemId: string) => {
  return prisma.menuChoiceGroup.findMany({
    where: { menuItemId },
    include: {
      options: true,
    },
    orderBy: {
      name: "asc",
    },
  });
};