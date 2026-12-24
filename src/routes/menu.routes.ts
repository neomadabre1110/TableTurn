import { Router } from "express";

import {
  createMenuItemController,
  getAllMenuItemsController,
} from "../controllers/menu.controller";

const router = Router();

// GET all menu items
router.get("/", getAllMenuItemsController);

// CREATE menu item
router.post("/", createMenuItemController);

export default router;