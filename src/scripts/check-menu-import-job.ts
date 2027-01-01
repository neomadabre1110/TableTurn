import "dotenv/config";

import { Queue } from "bullmq";
import fs from "node:fs";
import path from "node:path";

import { redisConnection } from "../config/redis";

async function main() {
  console.log("[Check] Script started");

  console.log("Redis PING:", await redisConnection.ping());

  const queue = new Queue("menu-import", {
    connection: redisConnection,
  });

  try {
    const jobId = "3";

    console.log(`[Check] Fetching job ${jobId}...`);

    const job = await queue.getJob(jobId);

    if (!job) {
      console.log("Job not found.");
      return;
    }

    const state = await job.getState();

    console.log("Job ID:", job.id);
    console.log("State:", state);
    console.log("Progress:", job.progress);

    if (job.returnvalue) {
      console.log("Summary:", {
        totalRows: job.returnvalue.totalRows,
        readyForImport: job.returnvalue.readyForImport,
        corrected: job.returnvalue.corrected,
        leftOut: job.returnvalue.leftOut,
      });
    }

    const reportPath = path.join(
      process.cwd(),
      "data",
      "menu-import-report.json"
    );

    if (fs.existsSync(reportPath)) {
      const report = JSON.parse(
        fs.readFileSync(reportPath, "utf8")
      );

      console.log("JSON Report: FOUND");
      console.log("Report Summary:", {
        totalRows: report.totalRows,
        readyForImport: report.readyForImport,
        corrected: report.corrected,
        leftOut: report.leftOut,
      });
    } else {
      console.log("JSON Report: NOT FOUND");
    }
  } finally {
    await queue.close();
    await redisConnection.quit();
    console.log("[Check] Connections closed.");
  }
}

main().catch((error) => {
  console.error("[Check] Failed:", error);
  process.exitCode = 1;
});