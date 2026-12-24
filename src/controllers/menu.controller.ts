import { Request, Response } from "express";
import {
  createMenuItem,
  getAllMenuItems,
} from "../services/menu.service";

// CREATE MENU ITEM
export const createMenuItemController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      companyId,
      brandId,
      sku,
      name,
      description,
      packagingCode,
      dietaryType,
      prepTimeMinutes,
      isLive,
    } = req.body;

    if (!companyId || !brandId || !sku || !name) {
      return res.status(400).json({
        success: false,
        message: "companyId, brandId, sku and name are required",
      });
    }

    const menuItem = await createMenuItem({
      companyId,
      brandId,
      sku,
      name,
      description,
      packagingCode,
      dietaryType,
      prepTimeMinutes,
      isLive,
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully",
      data: menuItem,
    });
  } catch (error) {
    console.error("Create menu item error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create menu item",
    });
  }
};

// GET ALL MENU ITEMS
export const getAllMenuItemsController = async (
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

    const menuItems = await getAllMenuItems(companyId);

    return res.status(200).json({
      success: true,
      count: menuItems.length,
      data: menuItems,
    });
  } catch (error) {
    console.error("Get menu items error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch menu items",
    });
  }
};