import { Router } from "express";
import {
  createPortionController,
  getPortionsController,
} from "../controllers/portion.controller";

const router = Router();

router.post("/", createPortionController);
router.get("/:menuItemId", getPortionsController);

export default router;