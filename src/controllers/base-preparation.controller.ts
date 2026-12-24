import { Request, Response } from "express";

import {
  createBasePreparation,
  getAllBasePreparations,
} from "../services/base-preparation.service";

// CREATE BASE PREPARATION
export const createBasePreparationController = async (
  req: Request,
  res: Response
) => {
  try {
    const { companyId, name, stationId, isVeg } = req.body;

    if (!companyId || !name || !stationId) {
      return res.status(400).json({
        success: false,
        message: "companyId, name and stationId are required",
      });
    }

    const preparation = await createBasePreparation({
      companyId,
      name,
      stationId,
      isVeg,
    });

    return res.status(201).json({
      success: true,
      message: "Base preparation created successfully",
      data: preparation,
    });
  } catch (error) {
    console.error("Create base preparation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create base preparation",
    });
  }
};

// GET ALL BASE PREPARATIONS
export const getAllBasePreparationsController = async (
  req: Request,
  res: Response
) => {
  try {
    const { companyId } = req.query;

    if (typeof companyId !== "string" || !companyId.trim()) {
      return res.status(400).json({
        success: false,
        message: "companyId query parameter is required",
      });
    }

    const preparations = await getAllBasePreparations(companyId);

    return res.status(200).json({
      success: true,
      count: preparations.length,
      data: preparations,
    });
  } catch (error) {
    console.error("Get base preparations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch base preparations",
    });
  }
};