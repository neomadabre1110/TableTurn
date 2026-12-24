import { Router } from "express";

import {
  createBasePreparationController,
  getAllBasePreparationsController,
} from "../controllers/base-preparation.controller";

const router = Router();

// GET all base preparations
router.get("/", getAllBasePreparationsController);

// CREATE base preparation
router.post("/", createBasePreparationController);

export default router;