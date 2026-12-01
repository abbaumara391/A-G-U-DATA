// ==========================================
// A G U DATA
// SERVICE WORKER V4
// ==========================================

const CACHE_NAME = "agu-data-v4";

const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./terms.html",
  "./privacy.html",
  "./refunds.html",
  "./contact.html",
  "./manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(
        APP_FILES.map(file => cache.add(file).catch(() => null))
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names
          .filter(name =>
            (name.startsWith("agu-global-digital-") ||
             name.startsWith("agu-data-")) &&
            name !== CACHE_NAME
          )
          .map(name => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response("You are offline.", {
          status: 503,
          headers: { "Content-Type": "text/plain" }
        });
      })
  );
});
