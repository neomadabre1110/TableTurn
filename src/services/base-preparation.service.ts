import { prisma } from "../config/prisma";

interface CreateBasePreparationInput {
  companyId: string;
  name: string;
  stationId: string;
  isVeg?: boolean;
}

// CREATE BASE PREPARATION
export const createBasePreparation = async (
  data: CreateBasePreparationInput
) => {
  return prisma.basePreparation.create({
    data: {
      companyId: data.companyId,
      name: data.name,
      stationId: data.stationId,
      isVeg: data.isVeg,
    },
  });
};

// GET ALL BASE PREPARATIONS
export const getAllBasePreparations = async (companyId: string) => {
  return prisma.basePreparation.findMany({
    where: {
      companyId,
    },
    include: {
      menuItems: {
        include: {
          menuItem: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};