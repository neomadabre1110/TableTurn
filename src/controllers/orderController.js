const mongoose = require("mongoose");
const MenuItem = require("../models/MenuItem");
const Order = require("../models/Order");
const OrderUpdate = require("../models/OrderUpdate");

const { createOrderUpdate } = require("../services/orderUpdateService");

// ==========================================
// CUSTOM ERROR
// ==========================================

class HttpError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
    }
}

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

        const session = await mongoose.startSession();

        let createdOrder;

        try {
            await session.withTransaction(async () => {
                const [order] = await Order.create(
                    [{
                        source,
                        items: orderItems,
                        total,
                        status: "PENDING"
                    }],
                    { session }
                );

                await createOrderUpdate({
                    order,
                    event: "ORDER_CREATED",
                    session
                });

                createdOrder = order;
            });
        } finally {
            await session.endSession();
        }

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            order: createdOrder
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
// ALLOWED STATUS TRANSITIONS
// ==========================================

const allowedTransitions = {
    PENDING: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY"],
    READY: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: []
};


// ==========================================
// UPDATE ORDER STATUS
// ==========================================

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

        const session = await mongoose.startSession();

        let updatedOrder;

        try {
            await session.withTransaction(async () => {
                const order = await Order.findById(id).session(session);

                if (!order) {
                    throw new HttpError(404, "Order not found");
                }

                const allowedStatuses = allowedTransitions[order.status];

                if (!allowedStatuses.includes(status)) {
                    throw new HttpError(
                        400,
                        `Cannot change order status from ${order.status} to ${status}`
                    );
                }

                order.status = status;

                await order.save({ session });

                await createOrderUpdate({
                    order,
                    event: "ORDER_STATUS_UPDATED",
                    session
                });

                updatedOrder = order;
            });
        } finally {
            await session.endSession();
        }

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Update order status error:", error);

        if (error instanceof HttpError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ==========================================
// RECOVER MISSED KITCHEN ORDERS
// ==========================================

const recoverMissedOrders = async (req, res) => {
    try {
        const { after } = req.query;

        if (
            after &&
            !mongoose.Types.ObjectId.isValid(after)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid last received order ID"
            });
        }

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 50, 1),
            100
        );

        const filter = {};

        if (after) {
            filter._id = {
                $gt: new mongoose.Types.ObjectId(after)
            };
        }

        const orders = await Order.find(filter)
            .sort({ _id: 1 })
            .limit(limit + 1)
            .lean();

        const hasMore = orders.length > limit;

        if (hasMore) {
            orders.pop();
        }

        const nextCursor = orders.length > 0
            ? orders[orders.length - 1]._id.toString()
            : after || null;

        return res.status(200).json({
            success: true,
            message: "Missed orders recovered successfully",
            count: orders.length,
            hasMore,
            nextCursor,
            orders
        });

    } catch (error) {
        console.error("Recover missed orders error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to recover missed orders"
        });
    }
};


// ==========================================
// RECOVER MISSED ORDER UPDATES
// ==========================================

const recoverMissedUpdates = async (req, res) => {
    try {
        const after = req.query.after === undefined
            ? 0
            : Number(req.query.after);

        if (
            !Number.isSafeInteger(after) ||
            after < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid update sequence cursor"
            });
        }

        const parsedLimit = Number.parseInt(req.query.limit, 10);

        const limit = Math.min(
            Math.max(
                Number.isNaN(parsedLimit) ? 50 : parsedLimit,
                1
            ),
            100
        );

        const updates = await OrderUpdate.find({
            sequence: { $gt: after }
        })
            .sort({ sequence: 1 })
            .limit(limit + 1)
            .lean();

        const hasMore = updates.length > limit;

        if (hasMore) {
            updates.pop();
        }

        const nextCursor = updates.length > 0
            ? updates[updates.length - 1].sequence
            : after;

        return res.status(200).json({
            success: true,
            message: "Missed order updates recovered successfully",
            count: updates.length,
            hasMore,
            nextCursor,
            updates
        });

    } catch (error) {
        console.error("Recover missed updates error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to recover missed order updates"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    createOrder,
    updateOrderStatus,
    recoverMissedOrders,
    recoverMissedUpdates
};