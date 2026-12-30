const mongoose = require("mongoose");

const orderUpdateSchema = new mongoose.Schema(
    {
        sequence: {
            type: Number,
            required: true,
            unique: true,
            index: true
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
            index: true
        },

        event: {
            type: String,
            required: true,
            enum: [
                "ORDER_CREATED",
                "ORDER_STATUS_UPDATED"
            ]
        },

        status: {
            type: String,
            required: true
        },

        orderSnapshot: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "OrderUpdate",
    orderUpdateSchema
);