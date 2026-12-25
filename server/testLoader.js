
const { extractText } = require("./rag/documentLoader");

async function test() {
    try {
        const pdftext = await extractText("./samplea.pdf");
        const docxtext= await extractText("./sample.docx");
        const txttext= await extractText("./samplee.txt");

        console.log("PDF TEXT:");
        console.log(pdftext);

        console.log("DOCX TEXT:");
        console.log(docxtext);

        console.log("TXT TEXT:");
        console.log(txttext);

    } catch (error) {
        console.log("Error:", error);
    }
}

test();
