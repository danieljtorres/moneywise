/**
 * dev-proxy.js
 * Simple HTTP proxy on port 8082 that forwards all requests to Metro (port 8081)
 * and injects COOP/COEP headers on every response so crossOriginIsolated = true.
 * Required for expo-sqlite (WASM + SharedArrayBuffer) to work in Playwright tests.
 */
const http = require("http");

const METRO_PORT = 8081;
const PROXY_PORT = 8082;

const COOP_HEADERS = {
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-embedder-policy": "require-corp",
  "cross-origin-resource-policy": "cross-origin",
};

const server = http.createServer((req, res) => {
  const options = {
    hostname: "localhost",
    port: METRO_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `localhost:${METRO_PORT}` },
  };

  const proxy = http.request(options, (proxyRes) => {
    const headers = { ...proxyRes.headers, ...COOP_HEADERS };
    // Remove transfer-encoding to avoid issues with piped chunks
    delete headers["transfer-encoding"];
    res.writeHead(proxyRes.statusCode, headers);
    proxyRes.pipe(res, { end: true });
  });

  req.pipe(proxy, { end: true });

  proxy.on("error", (err) => {
    console.error("[proxy] upstream error:", err.message);
    if (!res.headersSent) {
      res.writeHead(502);
      res.end("Proxy error: " + err.message);
    }
  });
});

server.listen(PROXY_PORT, () => {
  console.log(
    `[proxy] Listening on http://localhost:${PROXY_PORT} → Metro http://localhost:${METRO_PORT}`
  );
});

server.on("error", (err) => {
  console.error("[proxy] Server error:", err.message);
  process.exit(1);
});
