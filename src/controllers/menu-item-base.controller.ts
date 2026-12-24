import { Request, Response } from "express";

import {
  linkBasePreparation,
  getMenuItemBases,
} from "../services/menu-item-base.service";

// LINK BASE PREPARATION TO MENU ITEM
export const linkBasePreparationController = async (
  req: Request,
  res: Response
) => {
  try {
    const { menuItemId, basePreparationId } = req.body;

    if (!menuItemId || !basePreparationId) {
      return res.status(400).json({
        success: false,
        message: "menuItemId and basePreparationId are required",
      });
    }

    const result = await linkBasePreparation(
      menuItemId,
      basePreparationId
    );

    return res.status(201).json({
      success: true,
      message: "Base preparation linked to menu item successfully",
      data: result,
    });
  } catch (error) {
    console.error("Link base preparation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to link base preparation",
    });
  }
};

// GET BASE PREPARATIONS FOR A MENU ITEM
export const getMenuItemBasesController = async (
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

const bases = await getMenuItemBases(menuItemId);

    return res.status(200).json({
      success: true,
      count: bases.length,
      data: bases,
    });
  } catch (error) {
    console.error("Get menu item bases error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch menu item bases",
    });
  }
};