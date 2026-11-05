
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// ======================================
// MIDDLEWARE
// ======================================

app.use(cors());
app.use(express.json());

// ======================================
// IMPORT ROUTES
// ======================================

const questionPaperRoutes = require("./routes/questionPaperRoutes");
const adminRoutes = require("./routes/adminRoutes");

// ======================================
// API ROUTES
// ======================================

app.use("/api/question-papers", questionPaperRoutes);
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
    res.json({
        message: "StudyHub API is working!",
        status: "Success"
    });
});

// ======================================
// MONGODB CONNECTION
// ======================================

let dbConnectionPromise = null;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!dbConnectionPromise) {
        dbConnectionPromise = mongoose.connect(
            process.env.MONGO_URI,
            {
                serverSelectionTimeoutMS: 15000
            }
        ).then(() => {
            console.log("MongoDB Connected Successfully!");
        }).catch((error) => {
            dbConnectionPromise = null;
            console.error("MongoDB Connection Error:", error.message);
            throw error;
        });
    }

    await dbConnectionPromise;
}

// Ensure database is connected before API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        res.status(503).json({
            message: "Database connection failed",
            error: error.message
        });
    }
});

// ======================================
// SERVER START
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
