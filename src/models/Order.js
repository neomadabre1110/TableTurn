const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
    {
        menuItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MenuItem",
            required: true
        },

        name: {
            type: String,
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },

        lineTotal: {
            type: Number,
            required: true,
            min: 0
        }
    }
);

const orderSchema = new mongoose.Schema(
    {
        source: {
            type: String,
            required: true,
            enum: ["COUNTER", "CAPTAIN", "TABLE_QR", "ORDER_DESK"]
        },

        items: {
            type: [orderItemSchema],
            required: true
        },

        total: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: [
                "PENDING",
                "ACCEPTED",
                "PREPARING",
                "READY",
                "COMPLETED",
                "CANCELLED"
            ],
            default: "PENDING"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Order", orderSchema);