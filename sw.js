// Deutschbek service worker. Ilova faqat "Yangilanish" tugmasi bilan yangilanadi.
const CACHE = "deutschbek-app";
const SHELL = ["./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Sahifa: avval keshdan (internetsiz ishlaydi)
  if (req.mode === "navigate") {
    e.respondWith(caches.match(new URL("index.html", self.location).href).then(r => r || fetch(req)));
    return;
  }
  // Yangilanish fayllari va API doim tarmoqdan
  if (url.hostname.endsWith("supabase.co") || url.pathname.endsWith("content.json")) return;
  // Qolgan (shriftlar, ikonlar): keshdan, bo'lmasa tarmoqdan va saqlab qo'yadi
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => r)));
});
