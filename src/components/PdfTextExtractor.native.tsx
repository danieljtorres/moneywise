/**
 * PdfTextExtractor.native.tsx
 * Hidden WebView that uses pdfjs v2 (UMD from cdnjs) to extract text from a PDF
 * provided as a base64 string. The extracted text is returned via onText().
 *
 * Only rendered on Android/iOS (Metro resolves .native.tsx over .tsx).
 * The web counterpart (PdfTextExtractor.tsx) is a no-op stub.
 */
import React, { useMemo } from "react";
import { StyleSheet } from "react-native";
import WebView, { WebViewMessageEvent } from "react-native-webview";

interface Props {
  /** Base64-encoded PDF to extract text from. Set to null to hide the WebView. */
  pdfBase64: string | null;
  /** Called with the full extracted text on success. */
  onText: (text: string) => void;
  /** Called when extraction fails (network, parsing errors, etc.). */
  onError: (err: string) => void;
}

/**
 * Build a self-contained HTML page that:
 * 1. Loads pdfjs v2 (UMD / script-tag format) from cdnjs
 * 2. Decodes the embedded base64 PDF
 * 3. Extracts text items sorted in reading order (y desc, x asc)
 * 4. Posts the joined text back to React Native via ReactNativeWebView.postMessage
 */
function buildHtml(base64: string): string {
  // base64 alphabet is A-Za-z0-9+/= — safe inside a single-quoted JS string literal
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js"></script>
<script>
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';

(async function () {
  try {
    var b64 = '${base64}';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    var text = '';

    for (var n = 1; n <= pdf.numPages; n++) {
      var page = await pdf.getPage(n);
      var content = await page.getTextContent();
      var items = content.items
        .filter(function (it) { return it.str && it.str.trim(); })
        .sort(function (a, b) {
          var dy = b.transform[5] - a.transform[5];
          if (Math.abs(dy) > 3) return dy;
          return a.transform[4] - b.transform[4];
        });
      text += items.map(function (it) { return it.str; }).join(' ') + '\\n';
    }

    window.ReactNativeWebView.postMessage(
      JSON.stringify({ type: 'text', text: text })
    );
  } catch (err) {
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ type: 'error', error: String(err) })
    );
  }
})();
</script>
</body>
</html>`;
}

export default function PdfTextExtractor({ pdfBase64, onText, onError }: Props) {
  if (!pdfBase64) return null;

  // Memoize so the HTML isn't rebuilt on unrelated re-renders
  const html = useMemo(() => buildHtml(pdfBase64), [pdfBase64]);

  function handleMessage(event: WebViewMessageEvent) {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "text") {
        onText(data.text as string);
      } else {
        onError(data.error ?? "unknown error");
      }
    } catch {
      onError("Failed to parse WebView message");
    }
  }

  return (
    <WebView
      source={{ html }}
      style={styles.hidden}
      originWhitelist={["*"]}
      javaScriptEnabled
      // Allow loading pdfjs scripts from cdnjs CDN
      mixedContentMode="always"
      onMessage={handleMessage}
    />
  );
}

const styles = StyleSheet.create({
  hidden: {
    position: "absolute",
    height: 0,
    width: 0,
    opacity: 0,
  },
});
