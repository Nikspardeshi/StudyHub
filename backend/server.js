
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Import Routes
const questionPaperRoutes = require("./routes/questionPaperRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Question Paper API
app.use("/api/question-papers", questionPaperRoutes);

// Admin API
app.use("/api/admin", adminRoutes);

// Home Route
app.get("/", (req, res) => {
    res.send("StudyHub Backend is Running!");
});

// API Test Route
app.get("/api/test", (req, res) => {
    res.json({
        message: "StudyHub API is working!",
        status: "Success"
    });
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");
    })
    .catch((error) => {
        console.log("MongoDB Error:", error.message);
    });

// Server Port
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("StudyHub Backend Started!");
    console.log(`Server running on port ${PORT}`);
    console.log("Question Paper Routes: Connected");
    console.log("Admin Login Route: /api/admin/login");
    console.log("--------------------------------");
});
