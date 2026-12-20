const mongoose = require("mongoose");
const MenuItem = require("../models/MenuItem");
const Order = require("../models/Order");

// ==========================================
// CREATE ORDER
// ==========================================

const createOrder = async (req, res) => {
    try {
        const { source, items } = req.body;

        const allowedSources = [
            "COUNTER",
            "CAPTAIN",
            "TABLE_QR",
            "ORDER_DESK"
        ];

        if (!allowedSources.includes(source)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order source"
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Order must contain at least one item"
            });
        }

        let total = 0;
        const orderItems = [];

        for (const item of items) {
            if (
                !mongoose.Types.ObjectId.isValid(item.menuItemId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid menu item ID or quantity"
                });
            }

            const menuItem = await MenuItem.findOne({
                _id: item.menuItemId,
                isAvailable: true
            });

            if (!menuItem) {
                return res.status(404).json({
                    success: false,
                    message: `Menu item not found or unavailable: ${item.menuItemId}`
                });
            }

            const lineTotal = menuItem.price * item.quantity;

            total += lineTotal;

            orderItems.push({
                menuItem: menuItem._id,
                name: menuItem.name,
                quantity: item.quantity,
                unitPrice: menuItem.price,
                lineTotal
            });
        }

        const order = await Order.create({
            source,
            items: orderItems,
            total,
            status: "PENDING"
        });

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order
        });

    } catch (error) {
        console.error("Create order error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ==========================================
// UPDATE ORDER STATUS
// ==========================================

const allowedTransitions = {
    PENDING: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY"],
    READY: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: []
};

const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (
            typeof status !== "string" ||
            !Object.prototype.hasOwnProperty.call(
                allowedTransitions,
                status
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const allowedStatuses = allowedTransitions[order.status];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change order status from ${order.status} to ${status}`
            });
        }

        order.status = status;

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        console.error("Update order status error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    createOrder,
    updateOrderStatus
};
