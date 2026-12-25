
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env"),
});

const { connectDB, closeDB } = require("./config/db");
const { extractText } = require("./rag/documentLoader");
const { splitText } = require("./rag/textChunker");
const { generateEmbedding } = require("./rag/embeddings");
const { saveDocument } = require("./rag/vectorStore");

async function processDocument(filePath) {
    const filename = path.basename(filePath);
    const fileType = path.extname(filePath).toLowerCase();

    console.log(`\nProcessing: ${filename}`);

    // 1. Extract text
    const text = await extractText(filePath);

    if (!text || !text.trim()) {
        throw new Error("No text found in document");
    }

    // 2. Split text into chunks
    const chunks = splitText(text, 1000, 150);

    console.log("Total Chunks:", chunks.length);

    // 3. Generate embeddings
    const embeddings = [];

    for (let i = 0; i < chunks.length; i++) {
        const vector = await generateEmbedding(chunks[i]);

        embeddings.push(vector);

        console.log(`Embedding ${i + 1} Generated`);
    }

    // 4. Save document and chunks in MongoDB
    const result = await saveDocument(
        {
            filename,
            fileType,
        },
        chunks,
        embeddings
    );

    console.log("Saved Document ID:", result.documentId);
}

async function testVectorStore() {
    try {
        await connectDB();

        // Test with your PDF first
        await processDocument(
            path.join(__dirname, "samplea.pdf")
        );

        console.log("\nVector Storage Test Successful!");

    } catch (error) {
        console.error("\nTest Failed:", error.message);

    } finally {
        await closeDB();
    }
}

testVectorStore();
