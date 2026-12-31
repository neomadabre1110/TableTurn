import { Router } from "express";

import {
  createOrderController,
  updateOrderStatusController,
  recoverMissedUpdatesController,
} from "../controllers/order.controller";

const router = Router();

// CREATE ORDER
router.post("/", createOrderController);

// UPDATE ORDER STATUS
router.patch("/:orderId/status", updateOrderStatusController);

// RECOVER MISSED KITCHEN UPDATES
router.get("/recover-updates", recoverMissedUpdatesController);

export default router;