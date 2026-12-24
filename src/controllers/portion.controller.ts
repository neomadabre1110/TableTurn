import { Request, Response } from "express";
import {
  createPortion,
  getPortions,
} from "../services/portion.service";

// Create portion
export const createPortionController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      menuItemId,
      name,
      priceAdjustment,
      isAvailable,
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

    const portion = await createPortion({
      menuItemId,
      name: name.trim(),
      priceAdjustment,
      isAvailable,
    });

    return res.status(201).json({
      success: true,
      message: "Portion created successfully",
      data: portion,
    });
  } catch (error) {
    console.error("Create portion error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create portion",
    });
  }
};

// Get portions
export const getPortionsController = async (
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

    const portions = await getPortions(menuItemId);

    return res.status(200).json({
      success: true,
      count: portions.length,
      data: portions,
    });
  } catch (error) {
    console.error("Get portions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch portions",
    });
  }
};