
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");

const { connectDB } = require("../config/db");
const { ingestDocument } = require("../rag/ingestDocument");

const router = express.Router();

// 1. Create uploads directory automatically
const uploadDir = path.join(__dirname, "../uploads");

fsSync.mkdirSync(uploadDir, { recursive: true });

console.log("Upload directory ready:", uploadDir);

// 2. File storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1e9);

        cb(
            null,
            uniqueName + path.extname(file.originalname).toLowerCase()
        );
    }
});

// 3. Allowed file types
const fileFilter = (req, file, cb) => {
    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const extension = path.extname(file.originalname).toLowerCase();

    if (allowedExtensions.includes(extension)) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF, DOCX and TXT files are allowed."));
    }
};

// 4. Multer configuration
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// 5. Upload and process document
router.post("/", upload.single("document"), async (req, res) => {

    let filePath = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                error: "Please select a document."
            });
        }

        filePath = req.file.path;

        console.log("Processing:", req.file.originalname);

        // Step 1: Connect MongoDB
        await connectDB();

        // Step 2: Process document using common RAG service
        const savedDocument = await ingestDocument(filePath, {
            filename: req.file.originalname,
            source: "user",
            visibility: "private",
            ownerId: null
        });

        // Step 3: Send response
        return res.status(200).json({
            message: "Document uploaded and processed successfully!",
            documentId: savedDocument.documentId,
            originalName: req.file.originalname,
            totalChunks: savedDocument.totalChunks
        });

    } catch (error) {

        console.error("Document Processing Error:", error.message);

        return res.status(500).json({
            error: "Document processing failed.",
            details: error.message
        });

    } finally {

        // Step 4: Delete temporary uploaded file
        if (filePath) {
            try {
                await fs.unlink(filePath);
                console.log("Temporary file deleted.");
            } catch (error) {
                console.error("Temporary File Cleanup Error:", error.message);
            }
        }
    }
});

// 6. Multer errors
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            error: error.message
        });
    }

    if (error) {
        return res.status(400).json({
            error: error.message
        });
    }

    next();
});

module.exports = router;
