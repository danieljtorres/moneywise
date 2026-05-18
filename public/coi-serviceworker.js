/* coi-serviceworker v0.1.7 - Guido Zuidhof and contributors, licensed under MIT
 * From https://github.com/gzuidhof/coi-serviceworker
 *
 * Activa Cross-Origin Isolation para habilitar SharedArrayBuffer (requerido por expo-sqlite en web).
 * El service worker intercepta todas las respuestas y agrega los headers COOP/COEP.
 */

if (typeof window === "undefined") {
  // Contexto del Service Worker
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (event) =>
    event.waitUntil(self.clients.claim())
  );

  self.addEventListener("fetch", function (event) {
    if (
      event.request.cache === "only-if-cached" &&
      event.request.mode !== "same-origin"
    ) {
      return;
    }

    event.respondWith(
      fetch(event.request)
        .then(function (response) {
          if (response.status === 0) {
            return response;
          }

          const newHeaders = new Headers(response.headers);
          newHeaders.set("Cross-Origin-Opener-Policy", "same-origin");
          newHeaders.set("Cross-Origin-Embedder-Policy", "require-corp");
          newHeaders.set("Cross-Origin-Resource-Policy", "cross-origin");

          return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: newHeaders,
          });
        })
        .catch((e) => console.error("[coi-serviceworker]", e))
    );
  });
} else {
  // Contexto de la página principal
  if (!crossOriginIsolated) {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(window.document.currentScript.src)
        .then(function (registration) {
          console.log("[coi-serviceworker] Service worker registrado.");
          if (!navigator.serviceWorker.controller) {
            // Primera vez: recargar para que el SW tome control
            window.location.reload();
          }
        })
        .catch(function (err) {
          console.error("[coi-serviceworker] Error al registrar:", err);
        });
    } else {
      console.warn(
        "[coi-serviceworker] Service workers no disponibles. SharedArrayBuffer podría no funcionar."
      );
    }
  }
}
