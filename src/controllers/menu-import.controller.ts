import { Request, Response } from "express";
import fs from "fs/promises";
import path from "path";
import { menuImportQueue } from "../queues/menu-import.queue";

// GET MENU IMPORT JOB STATUS
export const getMenuImportJobStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const jobId = req.params.jobId;

    if (
      typeof jobId !== "string" ||
      !/^[a-zA-Z0-9_-]+$/.test(jobId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await menuImportQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Menu import job not found",
      });
    }

    const state = await job.getState();

    return res.status(200).json({
      success: true,
      data: {
        jobId: job.id,
        state,
        progress: job.progress,
        result: job.returnvalue,
        failedReason: job.failedReason || null,
        attemptsMade: job.attemptsMade,
        timestamp: job.timestamp,
        processedOn: job.processedOn || null,
        finishedOn: job.finishedOn || null,
      },
    });
  } catch (error) {
    console.error("Get menu import job status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch menu import job status",
    });
  }
};

// GET MENU IMPORT JOB REPORTS
export const getMenuImportJobReport = async (
  req: Request,
  res: Response
) => {
  try {
    const jobId = req.params.jobId;

    if (
      typeof jobId !== "string" ||
      !/^[a-zA-Z0-9_-]+$/.test(jobId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await menuImportQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Menu import job not found",
      });
    }

    const dataDirectory = path.join(process.cwd(), "data");

    const jobReportPath = path.join(
      dataDirectory,
      `menu-import-report-job-${jobId}.json`
    );

    const databaseReportPath = path.join(
      dataDirectory,
      `menu-database-import-job-${jobId}.json`
    );

    let jobReport = null;
    let databaseImportReport = null;

    try {
      const content = await fs.readFile(jobReportPath, "utf8");
      jobReport = JSON.parse(content);
    } catch (error: any) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    try {
      const content = await fs.readFile(
        databaseReportPath,
        "utf8"
      );

      databaseImportReport = JSON.parse(content);
    } catch (error: any) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }

    if (!jobReport && !databaseImportReport) {
      return res.status(409).json({
        success: false,
        message: "Import reports are not available yet",
        jobId,
        state: await job.getState(),
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        jobId,
        state: await job.getState(),
        jobReport,
        databaseImportReport,
      },
    });
  } catch (error) {
    console.error("Get menu import job report error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch menu import reports",
    });
  }
};