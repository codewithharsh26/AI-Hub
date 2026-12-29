
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const { generateEmbedding } = require("./embeddings");

async function searchSimilarChunks(query, documentId = null, limit = 5) {
    try {
        // 1. Validate query
        if (typeof query !== "string" || !query.trim()) {
            throw new Error("Search query cannot be empty");
        }

        // 2. Validate document ID if provided
        if (documentId && !ObjectId.isValid(documentId)) {
            throw new Error("Invalid document ID");
        }

        // 3. Generate query embedding
        const queryVector = await generateEmbedding(query.trim());

        // 4. Get MongoDB collection
        const db = getDB();
        const chunksCollection = db.collection("chunks");

        // 5. Common vector search function
        async function searchByFilter(filter) {
            return chunksCollection.aggregate([
                {
                    $vectorSearch: {
                        index: "ai_hub_vector_index",
                        path: "vector",
                        queryVector,
                        numCandidates: 100,
                        limit,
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
        }

        // 6. Prepare independent search operations
        const searchTasks = [];

        // Developer shared knowledge base
        searchTasks.push(
            searchByFilter({
                source: "developer",
                visibility: "shared"
            })
        );

        // User's selected private document
        if (documentId) {
            searchTasks.push(
                searchByFilter({
                    documentId: new ObjectId(documentId),
                    source: "user",
                    visibility: "private"
                })
            );
        }

        // 7. Execute both searches
        const searchResults = await Promise.all(searchTasks);

        // 8. Combine results and sort by relevance score
        const results = searchResults
            .flat()
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);

        console.log("Developer chunks:", searchResults[0].length);
        console.log(
            "User document chunks:",
            searchResults[1]?.length || 0
        );
        console.log("Total relevant chunks:", results.length);

        return results;

    } catch (error) {
        console.error("Vector Search Error:", error.message);
        throw error;
    }
}

module.exports = { searchSimilarChunks };
