
require("dotenv").config();

const { extractText } = require("./rag/documentLoader");
const { splitText } = require("./rag/textChunker");
const { generateEmbedding } = require("./rag/embeddings");


// =================================
// 1. PDF FILE
// =================================

async function test() {
    try {
        console.log("\n========== PDF TEST ==========");

        const text = await extractText("./samplea.pdf");

        const chunks = splitText(text, 1000, 150);

        const embeddings = [];

        for (let i = 0; i < chunks.length; i++) {

            const vector = await generateEmbedding(chunks[i]);

            embeddings.push({
                chunkIndex: i,
                text: chunks[i],
                vector: vector
            });

            console.log(`PDF Embedding ${i + 1} Generated`);
        }

        console.log("Total PDF Chunks:", chunks.length);
        console.log("Total PDF Embeddings:", embeddings.length);
        console.log("PDF Vector Dimensions:", embeddings[0].vector.length);
        console.log("First 10 Values:", embeddings[0].vector.slice(0, 10));

    } catch (error) {
        console.log("PDF Error:", error.message);
    }
}


// =================================
// 2. DOCX FILE
// =================================

async function testdocx() {
    try {
        console.log("\n========== DOCX TEST ==========");

        const textdocx = await extractText("./sample.docx");

        const chunksdocx = splitText(textdocx, 1000, 150);

        const embeddingsdocx = [];

        for (let i = 0; i < chunksdocx.length; i++) {

            const vectordocx = await generateEmbedding(chunksdocx[i]);

            embeddingsdocx.push({
                chunkIndex: i,
                text: chunksdocx[i],
                vector: vectordocx
            });

            console.log(`DOCX Embedding ${i + 1} Generated`);
        }

        console.log("Total DOCX Chunks:", chunksdocx.length);
        console.log("Total DOCX Embeddings:", embeddingsdocx.length);
        console.log("DOCX Vector Dimensions:", embeddingsdocx[0].vector.length);
        console.log("First 10 Values:", embeddingsdocx[0].vector.slice(0, 10));

    } catch (error) {
        console.log("DOCX Error:", error.message);
    }
}


// =================================
// 3. TXT FILE
// =================================

async function testtxt() {
    try {
        console.log("\n========== TXT TEST ==========");

        const texttxt = await extractText("./samplee.txt");

        const chunkstxt = splitText(texttxt, 1000, 150);

        const embeddingstxt = [];

        for (let i = 0; i < chunkstxt.length; i++) {

            const vectortxt = await generateEmbedding(chunkstxt[i]);

            embeddingstxt.push({
                chunkIndex: i,
                text: chunkstxt[i],
                vector: vectortxt
            });

            console.log(`TXT Embedding ${i + 1} Generated`);
        }

        console.log("Total TXT Chunks:", chunkstxt.length);
        console.log("Total TXT Embeddings:", embeddingstxt.length);
        console.log("TXT Vector Dimensions:", embeddingstxt[0].vector.length);
        console.log("First 10 Values:", embeddingstxt[0].vector.slice(0, 10));

    } catch (error) {
        console.log("TXT Error:", error.message);
    }
}


// =================================
// RUN ALL FUNCTIONS
// =================================

async function runAllTests() {

    await test();

    await testdocx();

    await testtxt();

    console.log("\n========== ALL TESTS COMPLETED ==========");
}

runAllTests();
