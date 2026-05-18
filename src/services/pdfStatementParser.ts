// ── Stub for non-web platforms (pdfjs-dist only runs in web/browser) ─────────
// Metro picks pdfStatementParser.web.ts on web, this stub on native.
// On native, text extraction is done via a hidden WebView (PdfTextExtractor),
// and the shared parseText() is called from the UI component directly.

export type { ParsedTransaction, ParsedStatementData } from "./pdfTextParser";
export { parseText } from "./pdfTextParser";

export async function parseStatementPdf(
  _arrayBuffer: ArrayBuffer
): Promise<import("./pdfTextParser").ParsedStatementData | null> {
  return null;
}
