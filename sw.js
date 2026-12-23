/* Service Worker untuk PWA Petualangan Warisan Budaya Indonesia */
const CACHE_NAME = "pwbi-cache-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css?v=4",
  "./js/data.js?v=4",
  "./js/audio.js?v=4",
  "./js/map.js?v=4",
  "./js/app.js?v=4",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // Jangan pernah mencegat request Range atau file audio/media agar pemutaran audio di mobile (iOS/Android) tidak gagal
  if (
    event.request.headers.has("range") ||
    /\.(mp3|m4a|wav|ogg|aac|mp4|webm)$/i.test(reqUrl.pathname)
  ) {
    return;
  }

  // Network-first untuk HTML/JS/CSS agar perbaikan langsung diterima di perangkat mobile
  const isCodeOrDoc =
    event.request.mode === "navigate" ||
    /\.(html|js|css|json)$/i.test(reqUrl.pathname);

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first + background refresh untuk gambar/ikon statis
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
