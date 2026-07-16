const CACHE_NAME = "cafe-rush-v1.0.0";
const scopeUrl = new URL(self.registration.scope);
const localUrl = (path) => new URL(path, scopeUrl).toString();
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/main.js",
  "./js/config.js",
  "./js/game.js",
  "./js/storage.js",
  "./js/ui.js",
  "./assets/app-icon.svg",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/characters/maya.png",
  "./assets/characters/noe.png",
  "./assets/characters/lina.png",
  "./assets/characters/sacha.png",
  "./assets/characters/rob.png",
  "./assets/characters/zaza.png",
  "./assets/ingredients/cafe.png",
  "./assets/ingredients/lait.png",
  "./assets/ingredients/cacao.png",
  "./assets/ingredients/matcha.png",
  "./assets/ingredients/donut.png",
  "./assets/ingredients/sandwich.png"
].map(localUrl);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(localUrl("./index.html"), copy));
          return response;
        })
        .catch(() => caches.match(localUrl("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type === "opaque") return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      });
    })
  );
});
