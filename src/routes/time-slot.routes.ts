import { Router } from "express";
import {
  createTimeSlotController,
  getTimeSlotsController,
} from "../controllers/time-slot.controller";

const router = Router();

router.post("/", createTimeSlotController);
router.get("/:menuItemId", getTimeSlotsController);

export default router;
