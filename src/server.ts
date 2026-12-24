import express from "express";
import cors from "cors";
import "dotenv/config";

import { prisma } from "./config/prisma";
import menuRoutes from "./routes/menu.routes";
import basePreparationRoutes from "./routes/base-preparation.routes";
import menuItemBaseRoutes from "./routes/menu-item-base.routes";
import outletPriceRoutes from "./routes/outlet-price.routes";
import timeSlotRoutes from "./routes/time-slot.routes";
import menuChoiceRoutes from "./routes/menu-choice.routes";
import portionRoutes from "./routes/portion.routes";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/menu", menuRoutes);
app.use("/api/base-preparations", basePreparationRoutes);
app.use("/api/menu-item-bases", menuItemBaseRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/base-preparations", basePreparationRoutes);
app.use("/api/menu-item-bases", menuItemBaseRoutes);
app.use("/api/outlet-prices", outletPriceRoutes);
app.use("/api/time-slots", timeSlotRoutes);
app.use("/api/menu-choices", menuChoiceRoutes);
app.use("/api/portions", portionRoutes);

// Health check
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "TableTurn API is running",
      database: "Connected",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`TableTurn API running at http://localhost:${PORT}`);
});