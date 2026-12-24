import { Request, Response } from "express";

import {
  createOutletPrice,
  getOutletPrices,
} from "../services/outlet-price.service";

// CREATE OR UPDATE OUTLET PRICE
export const createOutletPriceController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      menuItemId,
      outletId,
      ownSitePrice,
      appPrice,
    } = req.body;

    if (
      !menuItemId ||
      !outletId ||
      typeof ownSitePrice !== "number" ||
      typeof appPrice !== "number" ||
      !Number.isFinite(ownSitePrice) ||
      !Number.isFinite(appPrice) ||
      ownSitePrice < 0 ||
      appPrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid menuItemId, outletId, ownSitePrice and appPrice are required",
      });
    }

    const price = await createOutletPrice({
      menuItemId,
      outletId,
      ownSitePrice,
      appPrice,
    });

    return res.status(200).json({
      success: true,
      message: "Outlet price saved successfully",
      data: price,
    });
  } catch (error) {
    console.error("Create outlet price error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save outlet price",
    });
  }
};

// GET OUTLET PRICES FOR A MENU ITEM
export const getOutletPricesController = async (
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

    const prices = await getOutletPrices(menuItemId);

    return res.status(200).json({
      success: true,
      count: prices.length,
      data: prices,
    });
  } catch (error) {
    console.error("Get outlet prices error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch outlet prices",
    });
  }
};