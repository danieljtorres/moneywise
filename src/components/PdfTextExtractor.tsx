/**
 * PdfTextExtractor.tsx — web stub.
 * On web, pdfjs runs directly without a WebView (pdfStatementParser.web.ts).
 * Metro resolves the .native.tsx version on Android/iOS and this stub on web.
 */
export default function PdfTextExtractor(_props: {
  pdfBase64: string | null;
  onText: (text: string) => void;
  onError: (err: string) => void;
}) {
  return null;
}
