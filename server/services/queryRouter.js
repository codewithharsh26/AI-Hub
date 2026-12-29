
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
            reason: "Query requires current information"
        };
    }

    // 2. RAG / Uploaded Document Queries
    const knowledgePatterns = [
        // Company-related queries
        /\b(company|organisation|organization|office|employee)\b/,
        /\b(our|internal|uploaded|document|knowledge base)\b/,
        /\b(company policy|office timings|leave policy|training policy)\b/,
        /\b(according to|as per|in our)\b/,

        // Personal profile queries
        /\b(profile|career goal|background|education)\b/,
        /\b(skills|projects|experience|qualification)\b/,
        /\b(harsh kumar|personal information)\b/
    ];

    if (knowledgePatterns.some(pattern => pattern.test(text))) {
        return {
            route: "rag",
            reason: "Query may require uploaded document knowledge"
        };
    }

    // 3. General AI Queries
    return {
        route: "general",
        reason: "No document-specific or live information detected"
    };
}

module.exports = { routeQuery };
