import { Request, Response } from "express";
import {
  createOrder,
  updateOrderStatus,
  recoverMissedUpdates,
} from "../services/order.service";

const validSources = [
  "COUNTER",
  "CAPTAIN",
  "TABLE_QR",
  "ORDER_DESK",
];

const validPricingTypes = ["OWN_SITE", "APP"];

// CREATE ORDER
export const createOrderController = async (
  req: Request,
  res: Response
) => {
  try {
    const { outletId, source, pricingType, items } = req.body;

    if (
      !outletId ||
      typeof outletId !== "string" ||
      !validSources.includes(source)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid outletId and source are required",
      });
    }

    if (!validPricingTypes.includes(pricingType)) {
      return res.status(400).json({
        success: false,
        message: "pricingType must be OWN_SITE or APP",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one order item is required",
      });
    }

    for (const item of items) {
      if (
        !item.menuItemId ||
        typeof item.menuItemId !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Each item requires a valid menuItemId and quantity",
        });
      }
    }

    const order = await createOrder({
      outletId,
      source,
      pricingType,
      items,
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to create order",
    });
  }
};
// UPDATE ORDER STATUS
export const updateOrderStatusController = async (
  req: Request,
  res: Response
) => {
  try {
   const orderId = req.params.orderId;
const { status } = req.body;

if (
  typeof orderId !== "string" ||
  !orderId.trim() ||
  typeof status !== "string" ||
  !status.trim()
) {
      return res.status(400).json({
        success: false,
        message: "Valid orderId and status are required",
      });
    }

    const order = await updateOrderStatus(orderId, status);

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data: order,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Unable to update order",
    });
  }
};

// RECOVER MISSED KITCHEN UPDATES
export const recoverMissedUpdatesController = async (
  req: Request,
  res: Response
) => {
  try {
    const after = Number(req.query.after ?? 0);
    const limit = Number(req.query.limit ?? 50);

    if (
      !Number.isSafeInteger(after) ||
      after < 0 ||
      !Number.isSafeInteger(limit) ||
      limit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid recovery cursor or limit",
      });
    }

    const result = await recoverMissedUpdates(after, limit);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Recover kitchen updates error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to recover kitchen updates",
    });
  }
};