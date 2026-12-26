
const fs = require("fs/promises");
const path = require("path");

const { connectDB, getDB } = require("../config/db");
const { ingestDocument } = require("../rag/ingestDocument");

const documentsDir = path.join(__dirname, "../company-documents");

async function seedCompanyDocuments() {
    try {
        // Step 1: Connect MongoDB
        await connectDB();

        const db = getDB();
        const documentsCollection = db.collection("documents");

        // Step 2: Read company documents folder
        const files = await fs.readdir(documentsDir);

        const allowedExtensions = [".pdf", ".docx", ".txt"];

        const documentFiles = files.filter(file =>
            allowedExtensions.includes(
                path.extname(file).toLowerCase()
            )
        );

        if (documentFiles.length === 0) {
            console.log("No company documents found.");
            return;
        }

        console.log("Company Documents Found:", documentFiles.length);

        // Step 3: Process each document
        for (const filename of documentFiles) {
            const filePath = path.join(documentsDir, filename);

            // Avoid importing the same developer document again
            const existingDocument = await documentsCollection.findOne({
                filename,
                source: "developer"
            });

            if (existingDocument) {
                console.log("Already Imported:", filename);
                continue;
            }

            console.log("\nProcessing:", filename);

            const result = await ingestDocument(filePath, {
                filename,
                source: "developer",
                visibility: "shared",
                ownerId: null
            });

            console.log("Successfully Imported:", filename);
            console.log("Document ID:", result.documentId);
            console.log("Total Chunks:", result.totalChunks);
        }

        console.log("\nCompany Document Import Completed!");

    } catch (error) {
        console.error("Company Document Import Error:", error.message);
        process.exitCode = 1;
    }
}

seedCompanyDocuments();
