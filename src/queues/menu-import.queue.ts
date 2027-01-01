import { Queue } from "bullmq";
import { redisConnection } from "../config/redis";

export const MENU_IMPORT_QUEUE = "menu-import";

export const menuImportQueue = new Queue(MENU_IMPORT_QUEUE, {
  connection: redisConnection,

  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: false,
    removeOnFail: false,
  },
});