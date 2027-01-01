import "dotenv/config";
import IORedis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";

export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

redisConnection.on("connect", () => {
  console.log("[Redis] Connected successfully");
});

redisConnection.on("error", (error) => {
  console.error("[Redis] Connection error:", error.message);
});