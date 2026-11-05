
const mongoose = require("mongoose");

const questionPaperSchema = new mongoose.Schema(
    {
        courseYear: {
            type: String,
            enum: ["FY", "SY", "TY"],
            required: true
        },

        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 6
        },

        subject: {
            type: String,
            required: true,
            trim: true
        },

        examYear: {
            type: Number,
            required: true
        },

        fileId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        originalName: {
            type: String,
            required: true
        },

        contentType: {
            type: String,
            default: "application/pdf"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model(
    "QuestionPaper",
    questionPaperSchema
);
