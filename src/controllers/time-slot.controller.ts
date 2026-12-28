import { Request, Response } from "express";
import {
  createTimeSlot,
  getTimeSlots,
} from "../services/time-slot.service";

export const createTimeSlotController = async (
  req: Request,
  res: Response
) => {
  try {
    const { menuItemId, dayOfWeek, startTime, endTime, isActive } = req.body;

    if (
      !menuItemId ||
      typeof menuItemId !== "string" ||
      !startTime ||
      !endTime
    ) {
      return res.status(400).json({
        success: false,
        message: "menuItemId, startTime and endTime are required",
      });
    }

    if (
      dayOfWeek !== undefined &&
      (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)
    ) {
      return res.status(400).json({
        success: false,
        message: "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)",
      });
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
      return res.status(400).json({
        success: false,
        message: "Time must use HH:mm format (e.g. 09:00)",
      });
    }

    if (startTime >= endTime) {
      return res.status(400).json({
        success: false,
        message: "startTime must be earlier than endTime",
      });
    }

    const timeSlot = await createTimeSlot({
      menuItemId,
      dayOfWeek,
      startTime,
      endTime,
      isActive,
    });

    return res.status(201).json({
      success: true,
      message: "Time slot created successfully",
      data: timeSlot,
    });
  } catch (error) {
    console.error("Create time slot error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create time slot",
    });
  }
};

export const getTimeSlotsController = async (
  req: Request,
  res: Response
) => {
  try {
    const menuItemId = req.params.menuItemId;

    if (typeof menuItemId !== "string" || !menuItemId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid menuItemId is required",
      });
    }

    const timeSlots = await getTimeSlots(menuItemId);

    return res.status(200).json({
      success: true,
      count: timeSlots.length,
      data: timeSlots,
    });
  } catch (error) {
    console.error("Get time slots error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch time slots",
    });
  }
};