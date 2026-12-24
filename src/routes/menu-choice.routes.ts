import { Router } from "express";
import {
  createChoiceGroupController,
  createChoiceOptionController,
  getMenuChoicesController,
} from "../controllers/menu-choice.controller";

const router = Router();

router.post("/groups", createChoiceGroupController);
router.post("/options", createChoiceOptionController);
router.get("/:menuItemId", getMenuChoicesController);

export default router;