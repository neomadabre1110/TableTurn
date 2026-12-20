require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/database");
const MenuItem = require("./models/MenuItem");

const seedMenu = async () => {
    try {
        await connectDB();

        const menuItems = [
            {
                name: "TEST - Veg Thali",
                price: 150,
                isAvailable: true
            },
            {
                name: "TEST - Chicken Thali",
                price: 220,
                isAvailable: true
            }
        ];

        for (const item of menuItems) {
            let existingItem = await MenuItem.findOne({
                name: item.name
            });

            if (!existingItem) {
                existingItem = await MenuItem.create(item);
            }

            console.log(`${existingItem.name}:`);
            console.log(`ID: ${existingItem._id}`);
            console.log(`Price: ₹${existingItem.price}`);
        }

    } catch (error) {
        console.error("Menu seeding failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedMenu();