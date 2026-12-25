
const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");

// Extract text from uploaded documents
async function extractText(filePath) {
    const extension = path.extname(filePath).toLowerCase();

    // PDF extraction
    if (extension === ".pdf") {
    const dataBuffer = fs.readFileSync(filePath);

    const parser = new PDFParse({
        data: dataBuffer
    });

    try {
        const result = await parser.getText();
        return result.text;
    } finally {
        await parser.destroy();
    }
}

    // DOCX extraction
    else if (extension === ".docx") {
        const result = await mammoth.extractRawText({
            path: filePath
        });

        return result.value;
    }

    // TXT extraction
    else if (extension === ".txt") {
        return fs.readFileSync(filePath, "utf-8");
    }

    else {
        throw new Error("Unsupported file format");
    }
}

module.exports = { extractText };
