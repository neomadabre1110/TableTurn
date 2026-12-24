import { Request, Response } from "express";
import {
  createChoiceGroup,
  createChoiceOption,
  getMenuChoices,
} from "../services/menu-choice.service";

// Create choice group
export const createChoiceGroupController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      menuItemId,
      name,
      isRequired,
      minSelect,
      maxSelect,
    } = req.body;

    if (
      typeof menuItemId !== "string" ||
      !menuItemId.trim() ||
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid menuItemId and name are required",
      });
    }

    const min = minSelect ?? 0;
    const max = maxSelect ?? 1;

    if (
      !Number.isInteger(min) ||
      !Number.isInteger(max) ||
      min < 0 ||
      max < 1 ||
      min > max
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid minSelect or maxSelect values",
      });
    }

    if (isRequired !== undefined && typeof isRequired !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isRequired must be a boolean",
      });
    }

    const group = await createChoiceGroup({
      menuItemId,
      name: name.trim(),
      isRequired,
      minSelect: min,
      maxSelect: max,
    });

    return res.status(201).json({
      success: true,
      message: "Choice group created successfully",
      data: group,
    });
  } catch (error) {
    console.error("Create choice group error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create choice group",
    });
  }
};

// Create choice option
export const createChoiceOptionController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      choiceGroupId,
      name,
      priceAdjustment,
      isAvailable,
    } = req.body;

    if (
      typeof choiceGroupId !== "string" ||
      !choiceGroupId.trim() ||
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid choiceGroupId and name are required",
      });
    }

    if (
      priceAdjustment !== undefined &&
      (typeof priceAdjustment !== "number" ||
        !Number.isFinite(priceAdjustment))
    ) {
      return res.status(400).json({
        success: false,
        message: "priceAdjustment must be a valid number",
      });
    }

    if (
      isAvailable !== undefined &&
      typeof isAvailable !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be a boolean",
      });
    }

    const option = await createChoiceOption({
      choiceGroupId,
      name: name.trim(),
      priceAdjustment,
      isAvailable,
    });

    return res.status(201).json({
      success: true,
      message: "Choice option created successfully",
      data: option,
    });
  } catch (error) {
    console.error("Create choice option error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create choice option",
    });
  }
};

// Get menu choices
export const getMenuChoicesController = async (
  req: Request,
  res: Response
) => {
  try {
    const menuItemId = req.params.menuItemId;

    if (
      typeof menuItemId !== "string" ||
      !menuItemId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid menuItemId is required",
      });
    }

    const choices = await getMenuChoices(menuItemId);

    return res.status(200).json({
      success: true,
      count: choices.length,
      data: choices,
    });
  } catch (error) {
    console.error("Get menu choices error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch menu choices",
    });
  }
};