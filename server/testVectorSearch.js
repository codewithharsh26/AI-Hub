
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const { connectDB, closeDB } = require("./config/db");
const { searchSimilarChunks } = require("./rag/vectorSearch");

async function testVectorSearch() {
    try {
        await connectDB();

        const query = "What is this document about?";

        console.log("\nSearching for:", query);

        const results = await searchSimilarChunks(query, 5);

        console.log("\nSearch Results:");

        results.forEach((result, index) => {
            console.log(`\nResult ${index + 1}`);
            console.log("Chunk Index:", result.chunkIndex);
            console.log("Score:", result.score);
            console.log("Text:", result.text);
        });

        console.log("\nVector Search Test Successful!");

    } catch (error) {
        console.error("\nTest Failed:", error.message);

    } finally {
        await closeDB();
    }
}

testVectorSearch();
