
const dns = require("dns");

// DNS configuration
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// ======================================
// BASIC MIDDLEWARE
// ======================================

app.use(cors());
app.use(express.json());

// ======================================
// MONGODB CONNECTION
// ======================================

let dbConnectionPromise = null;

async function connectDB() {

    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing in environment variables");
    }

    if (!dbConnectionPromise) {

        dbConnectionPromise = mongoose.connect(
            process.env.MONGO_URI,
            {
                serverSelectionTimeoutMS: 15000,
                connectTimeoutMS: 15000
            }
        )
        .then(() => {
            console.log("MongoDB Connected Successfully!");
        })
        .catch((error) => {

            dbConnectionPromise = null;

            console.error(
                "MongoDB Connection Error:",
                error.message
            );

            throw error;
        });
    }

    await dbConnectionPromise;
}

// ======================================
// DATABASE CONNECTION MIDDLEWARE
// IMPORTANT: BEFORE ALL API ROUTES
// ======================================

app.use(async (req, res, next) => {

    try {

        await connectDB();

        next();

    } catch (error) {

        console.error(
            "Database Middleware Error:",
            error.message
        );

        res.status(503).json({
            message: "Database connection failed"
        });
    }
});

// ======================================
// IMPORT ROUTES
// ======================================

const questionPaperRoutes = require("./routes/questionPaperRoutes");
const adminRoutes = require("./routes/adminRoutes");

// ======================================
// QUESTION PAPER ROUTES
// ======================================

app.use("/api/question-papers", questionPaperRoutes);

// ======================================
// ADMIN ROUTES
// ======================================

app.use("/api/admin", adminRoutes);

// ======================================
// HOME ROUTE
// ======================================

app.get("/", (req, res) => {

    res.send("StudyHub Backend is Running!");

});

// ======================================
// API TEST ROUTE
// ======================================

app.get("/api/test", (req, res) => {

    res.status(200).json({

        message: "StudyHub API is working!",

        status: "Success"

    });

});

// ======================================
// HEALTH CHECK ROUTE
// ======================================

app.get("/api/health", (req, res) => {

    res.json({

        server: "Running",

        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"

    });

});

// ======================================
// 404 ROUTE
// ======================================

app.use((req, res) => {

    res.status(404).json({

        message: "Route not found"

    });

});

// ======================================
// GLOBAL ERROR HANDLER
// ======================================

app.use((error, req, res, next) => {

    console.error("Server Error:", error);

    res.status(500).json({

        message: "Internal Server Error"

    });

});

// ======================================
// START SERVER
// ======================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

    console.log("--------------------------------");

    console.log("StudyHub Backend Started!");

    console.log(`Server running on port ${PORT}`);

    console.log("Question Paper Routes: Connected");

    console.log("Admin Login Route: /api/admin/login");

    console.log("--------------------------------");

});
