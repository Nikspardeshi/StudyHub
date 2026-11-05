
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const { GridFSBucket } = require("mongodb");
const { Readable } = require("stream");

const QuestionPaper = require("../models/QuestionPaper");
const verifyAdmin = require("../Middleware/authMiddleware.js");

const router = express.Router();

// Multer Storage
const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 15 * 1024 * 1024
    }
});

// =====================================
// ADMIN ONLY - UPLOAD QUESTION PAPER
// =====================================

router.post(
    "/upload",
    verifyAdmin,
    upload.single("paper"),
    async (req, res) => {
        try {
            const {
                courseYear,
                semester,
                subject,
                examYear
            } = req.body;

            // Check PDF file
            if (!req.file) {
                return res.status(400).json({
                    message: "Please select a PDF file"
                });
            }

            // Check PDF type
            if (req.file.mimetype !== "application/pdf") {
                return res.status(400).json({
                    message: "Only PDF files are allowed"
                });
            }

            // Validate course year
            if (!["FY", "SY", "TY"].includes(courseYear)) {
                return res.status(400).json({
                    message: "Invalid course year"
                });
            }

            // Validate other details
            if (
                !Number.isInteger(Number(semester)) ||
                Number(semester) < 1 ||
                Number(semester) > 6 ||
                !subject?.trim() ||
                !Number.isInteger(Number(examYear))
            ) {
                return res.status(400).json({
                    message: "Please enter valid paper details"
                });
            }

            // MongoDB GridFS Bucket
            const bucket = new GridFSBucket(
                mongoose.connection.db,
                {
                    bucketName: "questionPapers"
                }
            );

            // Upload PDF to GridFS
            const uploadStream = bucket.openUploadStream(
                req.file.originalname,
                {
                    contentType: "application/pdf"
                }
            );

            await new Promise((resolve, reject) => {
                uploadStream.on("finish", resolve);
                uploadStream.on("error", reject);

                Readable
                    .from(req.file.buffer)
                    .pipe(uploadStream);
            });

            // Save PDF details in MongoDB
            const paper = await QuestionPaper.create({
                courseYear: courseYear,
                semester: Number(semester),
                subject: subject.trim(),
                examYear: Number(examYear),
                fileId: uploadStream.id,
                originalName: req.file.originalname,
                contentType: "application/pdf"
            });

            return res.status(201).json({
                message: "Question paper uploaded successfully!",
                paper: paper
            });

        } catch (error) {
            console.error("Upload Error:", error);

            return res.status(500).json({
                message: "PDF upload failed",
                error: error.message
            });
        }
    }
);

// =====================================
// PUBLIC - GET ALL QUESTION PAPERS
// =====================================

router.get("/", async (req, res) => {
    try {
        const papers = await QuestionPaper.find().sort({
            createdAt: -1
        });

        return res.status(200).json(papers);

    } catch (error) {
        console.error("Fetch Papers Error:", error);

        return res.status(500).json({
            message: "Unable to fetch papers"
        });
    }
});

// =====================================
// PUBLIC - VIEW OR DOWNLOAD PDF
// =====================================

router.get("/file/:id", async (req, res) => {
    try {
        // Validate file ID
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid file ID"
            });
        }

        // GridFS Bucket
        const bucket = new GridFSBucket(
            mongoose.connection.db,
            {
                bucketName: "questionPapers"
            }
        );

        const fileId = new mongoose.Types.ObjectId(
            req.params.id
        );

        // Find PDF
        const files = await bucket
            .find({ _id: fileId })
            .toArray();

        if (!files.length) {
            return res.status(404).json({
                message: "PDF not found"
            });
        }

        // PDF Response Headers
        const safeFilename = files[0].filename.replace(
            /["\\]/g,
            "_"
        );

        res.set("Content-Type", "application/pdf");

        res.set(
            "Content-Disposition",
            `inline; filename="${safeFilename}"`
        );

        // Stream PDF
        const downloadStream = bucket.openDownloadStream(fileId);

        downloadStream.on("error", (error) => {
            console.error("PDF Download Error:", error);

            if (!res.headersSent) {
                res.status(500).json({
                    message: "Unable to open PDF"
                });
            } else {
                res.destroy(error);
            }
        });

        downloadStream.pipe(res);

    } catch (error) {
        console.error("PDF View Error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                message: "Unable to open PDF"
            });
        }
    }
});

module.exports = router;
