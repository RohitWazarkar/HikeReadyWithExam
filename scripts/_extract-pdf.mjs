import { promises as fs } from "fs";
import { PDFParse } from "pdf-parse";

const PDF =
  process.argv[2] ||
  "C:\\Users\\2006997\\OneDrive - KFIN TECHNOLOGIES LIMITED\\StudymaterialCloud\\GenAI\\PromptEngineering\\Summary_ Basics of Prompt Engineering _ Details-5839.pdf";

const buf = await fs.readFile(PDF);
const parser = new PDFParse({ data: new Uint8Array(buf) });
const result = await parser.getText();
const text = result.text || "";
await fs.writeFile("scripts/_pe-text.txt", text, "utf8");
console.log("chars:", text.length);
