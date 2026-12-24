import { prisma } from "../config/prisma";

interface CreateTimeSlotInput {
  menuItemId: string;
  dayOfWeek?: number;
  startTime: string;
  endTime: string;
  isActive?: boolean;
}

export const createTimeSlot = async (data: CreateTimeSlotInput) => {
  return prisma.timeSlot.create({
    data: {
      menuItemId: data.menuItemId,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      isActive: data.isActive ?? true,
    },
  });
};

export const getTimeSlots = async (menuItemId: string) => {
  return prisma.timeSlot.findMany({
    where: { menuItemId },
    orderBy: { startTime: "asc" },
  });
};