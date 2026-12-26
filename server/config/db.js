
const path = require("path");
const { MongoClient } = require("mongodb");

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from server/.env");
}

const client = new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
});

let db = null;
let isConnecting = null;

async function connectDB() {
    if (db) {
        return db;
    }

    if (isConnecting) {
        return isConnecting;
    }

    isConnecting = (async () => {
        try {
            await client.connect();

            const database = client.db("AI_HUB");

            await database.command({ ping: 1 });

            db = database;

            console.log("MongoDB Atlas Connected Successfully!");

            return db;
        } catch (error) {
            db = null;

            console.error("MongoDB Connection Failed:", error.message);

            throw error;
        } finally {
            isConnecting = null;
        }
    })();

    return isConnecting;
}

function getDB() {
    if (!db) {
        throw new Error(
            "Database is not connected. Call connectDB() first."
        );
    }

    return db;
}

async function closeDB() {
    try {
        await client.close();
        db = null;

        console.log("MongoDB Connection Closed.");
    } catch (error) {
        console.error("MongoDB Close Error:", error.message);
        throw error;
    }
}

module.exports = {
    connectDB,
    getDB,
    closeDB,
};

