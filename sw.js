/* SecureCam service worker — enables installability + a cached app shell.
   Network-first for navigations/assets so the app is always fresh when online,
   falling back to a cached copy when offline. WebSocket and media traffic are
   never intercepted. */
const CACHE = "securecam-shell-v1";
const SHELL = [
  "/",
  "/index.html",
  "/streamer.html",
  "/viewer.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Only handle same-origin GET requests over http(s).
  if (req.method !== "GET") return;
  if (!req.url.startsWith("http")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        // Cache successful, cacheable responses (skip opaque/partial).
        if (res && res.status === 200 && req.url.startsWith(self.location.origin)) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((m) => m || caches.match("/index.html")))
  );
});
