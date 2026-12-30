const Counter = require("../models/Counter");
const OrderUpdate = require("../models/OrderUpdate");

const createOrderUpdate = async ({
    order,
    event,
    session
}) => {
    const counter = await Counter.findOneAndUpdate(
        { _id: "kitchen_updates" },
        { $inc: { sequence: 1 } },
        {
            returnDocument: "after",
            upsert: true,
            setDefaultsOnInsert: true,
            session
        }
    );

    const update = await OrderUpdate.create(
        [
            {
                sequence: counter.sequence,
                order: order._id,
                event,
                status: order.status,
                orderSnapshot: order.toObject()
            }
        ],
        { session }
    );

    return update[0];
};

module.exports = {
    createOrderUpdate
};