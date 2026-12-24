import { Router } from "express";

import {
  createOutletPriceController,
  getOutletPricesController,
} from "../controllers/outlet-price.controller";

const router = Router();

// CREATE OR UPDATE OUTLET PRICE
router.post("/", createOutletPriceController);

// GET PRICES FOR A MENU ITEM
router.get("/:menuItemId", getOutletPricesController);

export default router;