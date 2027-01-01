import { Router } from "express";

import {
  getMenuImportJobStatus,
  getMenuImportJobReport,
} from "../controllers/menu-import.controller";

const router = Router();

// GET menu import job status
router.get("/:jobId/status", getMenuImportJobStatus);

// GET menu import job reports
router.get("/:jobId/report", getMenuImportJobReport);

export default router;