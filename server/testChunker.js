
const { extractText } = require("./rag/documentLoader");
const { splitText } = require("./rag/textChunker");

async function test() {
    try {                
        // test for pdf file
        const text = await extractText("./samplea.pdf");

        // Step 2: Text ko chunks mein divide karo
        const chunks = splitText(text, 1000, 150);

        // Step 3: Results check karo
        console.log("Total Characters:", text.length);
        console.log("Total Chunks:", chunks.length);

        console.log("\nFIRST CHUNK:");
        console.log(chunks[0]);

        console.log("\nSECOND CHUNK:");
        console.log(chunks[1]);



// txt for doxc file

        // const textdocx = await extractText("./sample.docx");

        // // Step 2: Text ko chunks mein divide karo
        // const chunksdocx = splitText(textdocx, 1000, 150);

        // // Step 3: Results check karo
        // console.log("Total Characters:", textdocx.length);
        // console.log("Total Chunks:", chunksdocx.length);

        // console.log("\nFIRST CHUNK:");
        // console.log(chunksdocx[0]);

        // console.log("\nSECOND CHUNK:");
        // console.log(chunksdocx[1]);


//test of txt file
        const texttxt = await extractText("./samplee.txt");

        // Step 2: Text ko chunks mein divide karo
        const chunkstxt = splitText(texttxt, 1000, 150);

        // Step 3: Results check karo
        console.log("Total Characters:", texttxt.length);
        console.log("Total Chunks:", chunkstxt.length);

        console.log("\nFIRST CHUNK:");
        console.log(chunkstxt[0]);

        console.log("\nSECOND CHUNK:");
        console.log(chunkstxt[1]);

    } catch (error) {
        console.log("Error:", error);
    }
}

test();
