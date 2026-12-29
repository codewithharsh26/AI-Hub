
function routeQuery(query) {
    if (typeof query !== "string" || !query.trim()) {
        throw new Error("Query must be a non-empty string");
    }

    const text = query.toLowerCase().trim();

    // 1. Live Information Queries
    const livePatterns = [
        /\b(today|now|currently|latest|recent|live|right now)\b/,
        /\b(weather|news|stock price|exchange rate)\b/,
        /\b(current date|current time)\b/
    ];

    if (livePatterns.some(pattern => pattern.test(text))) {
        return {
            route: "live",
            reason: "Query may require current information"
        };
    }

    // 2. Retrieval-First RAG
    // No fixed document-related keywords required.
    // Every other valid query attempts document retrieval.
    return {
        route: "rag",
        reason: "Attempt document retrieval for this query"
    };
}

module.exports = { routeQuery };
