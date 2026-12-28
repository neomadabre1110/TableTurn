import { Router } from "express";

import {
  linkBasePreparationController,
  getMenuItemBasesController,
} from "../controllers/menu-item-base.controller";

const router = Router();

// LINK BASE PREPARATION TO MENU ITEM
router.post("/", linkBasePreparationController);

// GET BASE PREPARATIONS FOR A MENU ITEM
router.get("/:menuItemId", getMenuItemBasesController);

export default router;