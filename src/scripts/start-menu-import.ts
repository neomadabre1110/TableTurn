import "dotenv/config";
import path from "node:path";

import { menuImportQueue } from "../queues/menu-import.queue";

async function main() {
  const filePath = path.join(
    process.cwd(),
    "data",
    "BOWLFUL_BRANDS_MENU_09DEC.xlsx"
  );

  const job = await menuImportQueue.add("read-menu-file", {
    filePath,
  });

  console.log("Menu import job submitted successfully.");
  console.log("Job ID:", job.id);
  console.log("File:", filePath);

  await menuImportQueue.close();
}

main().catch(async (error) => {
  console.error("Failed to submit menu import job:", error);
  await menuImportQueue.close();
  process.exit(1);
});