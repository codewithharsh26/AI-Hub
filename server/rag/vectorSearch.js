
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const { generateEmbedding } = require("./embeddings");

async function searchSimilarChunks(query, documentId, limit = 5) {
    try {
        // 1. Validate search query
        if (typeof query !== "string" || !query.trim()) {
            throw new Error("Search query cannot be empty");
        }

        // 2. Validate document ID
        if (!ObjectId.isValid(documentId)) {
            throw new Error("Invalid document ID");
        }

        // 3. Convert string ID to MongoDB ObjectId
        const objectId = new ObjectId(documentId);

        // 4. Generate embedding for user's question
        const queryVector = await generateEmbedding(query);

        // 5. Access MongoDB chunks collection
        const db = getDB();
        const chunksCollection = db.collection("chunks");

        // 6. Perform vector search
        const results = await chunksCollection.aggregate([
            {
                $vectorSearch: {
                    index: "ai_hub_vector_index",
                    path: "vector",
                    queryVector: queryVector,
                    numCandidates: 100,
                    limit: 100
                }
            },
            {
                $match: {
                    documentId: objectId
                }
            },
            {
                $limit: limit
            },
            {
                $project: {
                    _id: 0,
                    documentId: 1,
                    chunkIndex: 1,
                    text: 1,
                    score: {
                        $meta: "vectorSearchScore"
                    }
                }
            }
        ]).toArray();

        console.log("Relevant chunks found:", results.length);

        return results;

    } catch (error) {
        console.error("Vector Search Error:", error.message);
        throw error;
    }
}

module.exports = { searchSimilarChunks };
