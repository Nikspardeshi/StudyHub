
const dns = require("dns");

// DNS Configuration
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("./models/Admin");

async function createAdmin() {
    try {
        console.log("Connecting to MongoDB...");

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully!");

        const username = process.env.ADMIN_USERNAME;
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !password) {
            throw new Error("Admin credentials missing in .env file");
        }

        // Check existing admin
        const existingAdmin = await Admin.findOne({ username });

        if (existingAdmin) {
            console.log("Admin account already exists!");
            return;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create admin
        await Admin.create({
            username: username,
            password: hashedPassword
        });

        console.log("Admin account created successfully!");
        console.log("Admin Username:", username);

    } catch (error) {
        console.log("Admin Creation Error:", error.message);

    } finally {
        await mongoose.disconnect();
        console.log("MongoDB Connection Closed.");
    }
}

createAdmin();
