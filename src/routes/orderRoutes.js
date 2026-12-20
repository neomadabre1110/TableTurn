const express = require("express");

const {
    createOrder,
    updateOrderStatus
} = require("../controllers/orderController");

const router = express.Router();

// Create a new order
router.post("/", createOrder);

// Update order status
router.patch("/:id/status", updateOrderStatus);

module.exports = router;