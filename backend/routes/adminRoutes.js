
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

const router = express.Router();

// Admin Login API
router.post("/login", async (req, res) => {
    try {
        console.log("Admin Login API Called");

        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required"
            });
        }

        // Find Admin
        const admin = await Admin.findOne({
    username: username.trim()
});
        console.log("Admin record found:", Boolean(admin));
        if (!admin) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        // Compare Password
        const isMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        // Check JWT Secret
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "JWT secret is not configured"
            });
        }

        // Generate Token
        const token = jwt.sign(
            {
                id: admin._id,
                role: "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token: token,
            username: admin.username
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Login failed"
        });
    }
});

// Route Loading Confirmation
console.log("ADMIN ROUTES FILE LOADED SUCCESSFULLY");

module.exports = router;
