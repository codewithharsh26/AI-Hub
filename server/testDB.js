
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env"),
});

const { connectDB, closeDB } = require("./config/db");

async function testDB() {
    try {
        const db = await connectDB();

        const collections = await db.listCollections().toArray();

        console.log("\nDatabase Name:", db.databaseName);
        console.log(
            "Collections:",
            collections.map(collection => collection.name)
        );

        console.log("\nDatabase Test Successful!");

    } catch (error) {
        console.error("Database Test Failed:", error.message);
        process.exitCode = 1;

    } finally {
        await closeDB();
    }
}

testDB();
