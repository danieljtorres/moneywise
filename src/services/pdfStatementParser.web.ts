// ── PDF Statement Parser — web only (Metro resolves .web.ts on web builds) ───
// Parses Santander AMEX and Galicia Visa monthly statements.
// pdfjs is loaded lazily from CDN (v2 UMD build) to avoid import.meta issues in Metro.

import { parseText } from "./pdfTextParser";
export type { ParsedTransaction, ParsedStatementData } from "./pdfTextParser";

const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
const PDFJS_WORKER_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";

let pdfjsLib: any = null;

async function getPdfjsLib(): Promise<any> {
  if (pdfjsLib) return pdfjsLib;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PDFJS_CDN;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load pdfjs from CDN"));
    document.head.appendChild(script);
  });
  pdfjsLib = (window as any).pdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
  return pdfjsLib;
}

// ── Text extraction ───────────────────────────────────────────────────────────

async function extractText(arrayBuffer: ArrayBuffer): Promise<string> {
  const pdfjs = await getPdfjsLib();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  let out = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    const items = (content.items as any[])
      .filter((i) => i.str?.trim())
      .sort((a, b) => {
        const dy = b.transform[5] - a.transform[5];
        if (Math.abs(dy) > 3) return dy;
        return a.transform[4] - b.transform[4];
      });
    out += items.map((i) => i.str).join(" ") + "\n";
  }
  return out;
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function parseStatementPdf(
  arrayBuffer: ArrayBuffer
): Promise<import("./pdfTextParser").ParsedStatementData | null> {
  try {
    const text = await extractText(arrayBuffer);
    return parseText(text);
  } catch (err) {
    console.warn("[pdfStatementParser] Error parsing PDF:", err);
    return null;
  }
}

