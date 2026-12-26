
const { getDB } = require("../config/db");

async function saveDocument(documentData, chunks, embeddings) {
    try {
        if (!documentData || !documentData.filename) {
            throw new Error("Document filename is required");
        }

        if (!Array.isArray(chunks) || !Array.isArray(embeddings)) {
            throw new Error("Chunks and embeddings must be arrays");
        }

        if (chunks.length === 0 || chunks.length !== embeddings.length) {
            throw new Error("Chunks and embeddings count mismatch");
        }

        for (const vector of embeddings) {
            if (!Array.isArray(vector) || vector.length !== 3072) {
                throw new Error("Invalid embedding dimensions. Expected 3072.");
            }
        }

        const db = getDB();

        const documentsCollection = db.collection("documents");
        const chunksCollection = db.collection("chunks");

        // Document metadata
        const metadata = {
            source: documentData.source || "user",
            visibility: documentData.visibility || "private",
            ownerId: documentData.ownerId || null
        };

        const document = {
            filename: documentData.filename,
            fileType: documentData.fileType,
            ...metadata,
            totalChunks: chunks.length,
            createdAt: new Date(),
        };

        const documentResult = await documentsCollection.insertOne(document);

        const documentId = documentResult.insertedId;

        const chunkDocuments = chunks.map((chunk, index) => ({
            documentId,
            chunkIndex: index,
            text: chunk,
            vector: embeddings[index],
            ...metadata,
            createdAt: new Date(),
        }));

        try {
            await chunksCollection.insertMany(chunkDocuments);
        } catch (error) {
            await chunksCollection.deleteMany({ documentId });
            await documentsCollection.deleteOne({ _id: documentId });
            throw error;
        }

        console.log("Document Saved Successfully!");
        console.log("Document ID:", documentId);
        console.log("Source:", metadata.source);
        console.log("Visibility:", metadata.visibility);
        console.log("Total Chunks Saved:", chunkDocuments.length);

        return {
            documentId,
            totalChunks: chunkDocuments.length,
        };

    } catch (error) {
        console.error("Vector Storage Error:", error.message);
        throw error;
    }
}

module.exports = { saveDocument };
