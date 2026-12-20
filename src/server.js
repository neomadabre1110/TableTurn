const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/database");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check API
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "TableTurn API is running"
    });
});

// Orders API routes
app.use("/api/orders", orderRoutes);

// Server configuration
const PORT = process.env.PORT || 5000;

// Connect database and start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`TableTurn server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();