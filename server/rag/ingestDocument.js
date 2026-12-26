
const path = require("path");

const { extractText } = require("./documentLoader");
const { splitText } = require("./textChunker");
const { generateEmbedding } = require("./embeddings");
const { saveDocument } = require("./vectorStore");

async function ingestDocument(filePath, documentData) {
    try {
        // Step 1: Extract text
        const extractedText = await extractText(filePath);

        if (!extractedText || !extractedText.trim()) {
            throw new Error("No readable text found in document.");
        }

        // Step 2: Split text into chunks
        const chunks = splitText(extractedText, 1000, 150);

        if (chunks.length === 0) {
            throw new Error("No text chunks generated.");
        }

        // Step 3: Generate embeddings
        const embeddings = [];

        for (let i = 0; i < chunks.length; i++) {
            const embedding = await generateEmbedding(chunks[i]);

            embeddings.push(embedding);

            console.log(`Embedding ${i + 1} Generated`);
        }

        // Step 4: Save document and metadata in MongoDB
        const savedDocument = await saveDocument(
            {
                filename: documentData.filename,
                fileType: path.extname(documentData.filename).toLowerCase(),
                source: documentData.source || "user",
                visibility: documentData.visibility || "private",
                ownerId: documentData.ownerId || null
            },
            chunks,
            embeddings
        );

        return {
            documentId: savedDocument.documentId,
            totalChunks: savedDocument.totalChunks
        };

    } catch (error) {
        console.error("Document Ingestion Error:", error.message);
        throw error;
    }
}

module.exports = { ingestDocument };
