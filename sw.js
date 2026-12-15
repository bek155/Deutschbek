// Deutschbek service worker.
// Har yangi versiyada VERSION raqamini o'zgartiring (masalan "214").
const VERSION = "250";
const CACHE = "deutschbek-" + VERSION;
const SHELL = ["./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png",
  "./course/b2.js", "./course/c1-run.js?v=250", "./exam/goethe-b1-1.js", "./exam/goethe-a2-1.js", "./exam/goethe-run.js",
  ...Array.from({length:11}, (_, i) => "./exam/audio/goethe-b1-1/" + String(i+1).padStart(2,"0") + ".mp3"),
  ...Array.from({length:12}, (_, i) => "./exam/audio/goethe-a2-1/" + String(i+1).padStart(2,"0") + ".mp3"),
  ...Array.from({length:5}, (_, i) => "./exam/audio/goethe-a2-1/partner-" + (i+1) + ".mp3")];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u =>
        fetch(new Request(u, { cache: "reload" })).then(r => { if (r.ok) return c.put(u, r); })
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Sahifa: avval tarmoqdan (yangisi), internet yo'q bo'lsa keshdan
  if (req.mode === "navigate") {
    const indexUrl = new URL("index.html", self.location).href;
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then(res => {
          if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(indexUrl, cp)); }
          return res;
        })
        .catch(() => caches.match(indexUrl))
    );
    return;
  }

  // API va content.json doim tarmoqdan
  if (url.hostname.endsWith("supabase.co") || url.pathname.endsWith("content.json")) return;

  // Ilova ochiq bo‘lsa, versiya tekshiruvi tarmoqdagi index.html ni o‘qiydi.
  if (url.origin === self.location.origin && url.pathname === new URL("index.html", self.location).pathname && url.searchParams.has("release-check")) return;

  // Qolgan (shriftlar, ikonlar): keshdan, bo'lmasa tarmoqdan
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
    if ((res.ok && res.status !== 206) || res.type === "opaque") { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => r)));
});
