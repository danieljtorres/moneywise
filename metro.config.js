const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Soporte para archivos .wasm (expo-sqlite en web)
config.resolver.assetExts.push("wasm");

// Headers requeridos para SharedArrayBuffer (expo-sqlite usa WebAssembly workers)
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
      middleware(req, res, next);
    };
  },
};

module.exports = config;
