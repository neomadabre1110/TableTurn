const express = require("express");

const {
    createOrder,
    updateOrderStatus,
    recoverMissedOrders,
    recoverMissedUpdates
} = require("../controllers/orderController");

const router = express.Router();

router.post("/", createOrder);

router.get("/recover", recoverMissedOrders);

router.get("/recover-updates", recoverMissedUpdates);

router.patch("/:id/status", updateOrderStatus);

module.exports = router;