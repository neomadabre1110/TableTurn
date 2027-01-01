import express from "express";
import cors from "cors";
import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";

import { prisma } from "./config/prisma";

import menuRoutes from "./routes/menu.routes";
import basePreparationRoutes from "./routes/base-preparation.routes";
import menuItemBaseRoutes from "./routes/menu-item-base.routes";
import outletPriceRoutes from "./routes/outlet-price.routes";
import timeSlotRoutes from "./routes/time-slot.routes";
import menuChoiceRoutes from "./routes/menu-choice.routes";
import portionRoutes from "./routes/portion.routes";
import menuImportRoutes from "./routes/menu-import.routes";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
const PORT = process.env.PORT || 5000;

// Middleware
// app.use(cors());
// app.use(express.json());
// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// API Routes
app.use("/api/menu", menuRoutes);
app.use("/api/base-preparations", basePreparationRoutes);
app.use("/api/menu-item-bases", menuItemBaseRoutes);
app.use("/api/outlet-prices", outletPriceRoutes);
app.use("/api/time-slots", timeSlotRoutes);
app.use("/api/menu-choices", menuChoiceRoutes);
app.use("/api/portions", portionRoutes);
app.use("/api/menu-import", menuImportRoutes);

// Health Check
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

// Socket.io connection
io.on("connection", (socket) => {
  console.log("Kitchen client connected:", socket.id);

  socket.on("join-station", (stationId: string) => {
    if (
      typeof stationId !== "string" ||
      !["grill", "fry"].includes(stationId)
    ) {
      return;
    }

    socket.join(`station:${stationId}`);

    console.log(`${socket.id} joined ${stationId} station`);
  });

  socket.on("disconnect", () => {
    console.log("Kitchen client disconnected:", socket.id);
  });
});

// Test endpoint to send kitchen tickets
app.get("/test-ticket/:station", (req, res) => {
  const station = req.params.station;

  if (!["grill", "fry"].includes(station)) {
    return res.status(400).json({
      success: false,
      message: "Invalid station",
    });
  }

  io.to(`station:${station}`).emit("new-ticket", {
    id: Date.now(),
    orderId: "TEST-101",
    station,
    item: "Test Burger",
  });

  res.json({
    success: true,
    message: `Ticket sent to ${station}`,
  });
});

// Start Server
// app.listen(PORT, () => {
//   console.log(`TableTurn API running at http://localhost:${PORT}`);
// });

httpServer.listen(PORT, () => {
  console.log(`TableTurn API running at http://localhost:${PORT}`);
  console.log("Socket.io server is ready");
});