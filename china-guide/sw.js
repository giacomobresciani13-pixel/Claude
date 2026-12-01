// Offline cache. Everything the app needs (pages, styles, scripts, map library and
// ALL content files listed in data/manifest.json) is saved on the device at install.
// Strategy: answer from the cache straight away (fast, works offline), then update the
// cache in the background. New content appears the next time the app is opened.
// Bump CACHE when you change app files, so old caches get cleaned up.
const CACHE = "china-ready-v3";
const SHELL = [
  "./", "./index.html", "./css/style.css", "./js/app.js", "./js/geo.js", "./js/map.js",
  "./manifest.json", "./icons/icon.svg", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png",
  "./vendor/maplibre-gl/maplibre-gl.js", "./vendor/maplibre-gl/maplibre-gl.css",
  "./data/manifest.json"
];

async function contentFiles() {
  const m = await (await fetch("./data/manifest.json", { cache: "no-cache" })).json();
  return [m.meta, m.phrases, m.emergency, ...m.setup, ...m.cities].map((u) => "./" + u);
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    await c.addAll(await contentFiles());
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Only our own files. Map tiles and external links are not cached.
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const cached = await c.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then((res) => {
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(network); return cached; }
    return (await network) || (e.request.mode === "navigate" && (await c.match("./index.html"))) || Response.error();
  })());
});
