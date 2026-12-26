
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const { generateEmbedding } = require("./embeddings");

async function searchSimilarChunks(query, documentId = null, limit = 5) {
    try {
        // 1. Validate query
        if (typeof query !== "string" || !query.trim()) {
            throw new Error("Search query cannot be empty");
        }

        // 2. Generate query embedding
        const queryVector = await generateEmbedding(query.trim());

        // 3. Get MongoDB collection
        const db = getDB();
        const chunksCollection = db.collection("chunks");

        // 4. Build search filter
        const filter = documentId
            ? {
                documentId: new ObjectId(documentId)
            }
            : {
                source: "developer",
                visibility: "shared"
            };

        // 5. Perform vector search
        const results = await chunksCollection.aggregate([
            {
                $vectorSearch: {
                    index: "ai_hub_vector_index",
                    path: "vector",
                    queryVector,
                    numCandidates: 100,
                    limit: limit,
                    filter
                }
            },
            {
                $project: {
                    _id: 0,
                    documentId: 1,
                    chunkIndex: 1,
                    text: 1,
                    source: 1,
                    visibility: 1,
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
