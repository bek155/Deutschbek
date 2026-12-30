// Deutschbek service worker.
// Har yangi versiyada VERSION raqamini o'zgartiring (masalan "214").
const VERSION = "321";
const CACHE = "deutschbek-" + VERSION;
const OFFLINE_AUDIO = "deutschbek-offline-audio";
const SHELL = ["./course/reward308.js?v=308","./course/Akkusativ-v299.docx", "./course/task-notifications.js?v=321", "./course/task-core.js?v=321", "./course/task-import.js?v=321", "./course/tasks.js?v=321", "./course/ustoz.js?v=321", "./course/ustoz305-core.js?v=321", "./course/ustoz305-content.js?v=321", "./course/course319.js?v=321", "./course/hoeren320.js?v=321", "./course/hoeren321.js?v=321", "./course/ustoz305.js?v=321", "./course/course312.js?v=321", "./course/ustoz-ring313.css?v=321", "./course/ustoz-ring313.js?v=321", "./course/tasks.css?v=321", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png",
  "./course/b2.js", "./course/pronunciation-data.js?v=1", "./course/asaka-kapitel1.js?v=264", "./course/asaka-kapitel2.js?v=265", "./course/asaka-kapitel3.js?v=266", "./course/asaka-kapitel4-8.js?v=267", "./course/pronunciation-offline.js?v=257", "./course/c1-kapitel2.js?v=285", "./course/c1-kapitel3.js?v=287", "./course/c1-kapitel4.js?v=287", "./course/c1-kapitel5.js?v=287", "./course/c1-kapitel6.js?v=287", "./course/c1-kapitel7.js?v=287", "./course/c1-kapitel8.js?v=287", "./course/c1-kapitel9.js?v=287", "./course/c1-kapitel10.js?v=287", "./course/c1-kapitel1.js?v=292", "./course/c1-run.js?v=321", "./course/c1-history.css?v=1", "./course/c1-history.js?v=296", "./course/c1-history/index.json?v=1", ...Array.from({length:7},(_,i)=>"./course/c1-history/group-"+(i+1)+".json?v=1"), "./course/c1-lesen.json?v=253", "./course/c1-hoeren.css", "./course/c1-hoeren-data.js",
  "./course/c1-hoeren.js", "./course/audio/c1-hoeren-01.mp3", "./exam/goethe-b1-1.js", "./exam/goethe-a2-1.js", "./exam/goethe-run.js", "./course/dictionary-pictures.js?v=270", "./course/dictionary-lexical.js?v=272", "./course/card-metadata.js?v=292",
  ...["A1","A2","B1","B2","C1","Asaka"].map(l => "./course/cards-v292/" + l + ".json?v=292"), "./course/password-recovery.js?v=286", "./course/auto-update.js?v=288", "./course/a1-v297-data.js?v=297", "./course/a1-v297.js?v=306", "./course/arena.js?v=276",
  ...Array.from({length:11}, (_, i) => "./exam/audio/goethe-b1-1/" + String(i+1).padStart(2,"0") + ".mp3"),
  ...Array.from({length:12}, (_, i) => "./exam/audio/goethe-a2-1/" + String(i+1).padStart(2,"0") + ".mp3"),
  ...Array.from({length:5}, (_, i) => "./exam/audio/goethe-a2-1/partner-" + (i+1) + ".mp3")];

// A failed essential asset leaves the previous worker in place. Audio/icon
// failures must not prevent the app shell from updating.
const REQUIRED_SHELL = SHELL.filter(u => u === "./index.html" || /\.(js|css|json)(\?|$)/.test(u));
const OPTIONAL_SHELL = SHELL.filter(u => !REQUIRED_SHELL.includes(u));
async function matchesVersion(response) {
  const html = await response.text();
  const found = /var APP_VERSION = (\d+);/.exec(html);
  return !!(found && found[1] === VERSION && html.includes("</html>"));
}
self.addEventListener("message", e => {
  if (e.data && e.data.type === "DEUTSCHBEK_GET_VERSION" && e.ports[0]) {
    e.ports[0].postMessage({version: Number(VERSION)});
  }
});
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(REQUIRED_SHELL.map(async u => {
      const r = await fetch(new Request(u, { cache: "reload" }));
      if (!r.ok) throw new Error("Essential shell asset unavailable: " + u);
      if (u === "./index.html" && !await matchesVersion(r.clone())) throw new Error("HTML and service worker versions differ");
      await cache.put(u, r);
    }));
    await Promise.allSettled(OPTIONAL_SHELL.map(async u => {
      try {
        const r = await fetch(new Request(u, { cache: "reload" }));
        if (!r.ok) throw new Error("Optional asset unavailable");
        await cache.put(u, r);
      } catch {
        const previous = await caches.match(u);
        if (previous) await cache.put(u, previous);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^deutschbek-\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Sahifa: use the complete, validated shell belonging to this worker.
  const indexUrl = new URL("index.html", self.location).href;
  const appRoot = new URL("./", self.location);
  if (req.mode === "navigate" && url.origin === appRoot.origin &&
      (url.pathname === appRoot.pathname || url.pathname === new URL(indexUrl).pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(indexUrl);
      if (cached && await matchesVersion(cached.clone())) return cached;
      // Recover a missing shell without accidentally mixing two releases.
      try {
        const res = await fetch(req, { cache: "no-store" });
        if (res.ok && await matchesVersion(res.clone())) {
          await cache.put(indexUrl, res.clone());
          return res;
        }
      } catch {}
      return Response.error();
    })());
    return;
  }

  // API va content.json doim tarmoqdan
  if (url.hostname.endsWith("supabase.co") || url.pathname.endsWith("content.json") || ((url.hostname === "commons.wikimedia.org" || url.hostname === "de.wikipedia.org") && url.pathname.endsWith("/api.php"))) return;

  // Ilova ochiq bo‘lsa, versiya tekshiruvi tarmoqdagi index.html ni o‘qiydi.
  if (url.origin === self.location.origin && url.pathname === new URL("index.html", self.location).pathname && url.searchParams.has("release-check")) return;

  // The archive is unpacked into individual cached clips by the page.
  if (url.origin === self.location.origin && url.pathname.startsWith(new URL("course/audio/pronunciation/offline/", self.location).pathname)) return;

  // So‘ralgan audio bo‘lagi yuklangan fayldan ham ijro etiladi.
  if (url.origin === self.location.origin && url.pathname.startsWith(new URL("course/audio/", self.location).pathname) && url.pathname.endsWith(".mp3")) {
    e.respondWith((async () => {
      const offline = await caches.open(OFFLINE_AUDIO);
      const shell = await caches.open(CACHE);
      let audio = await offline.match(url.href) || await shell.match(url.href);
      if (!audio && Array.from({length:10},(_,i)=>i+1).some(n=>url.pathname.startsWith(new URL("course/audio/c1-kapitel"+n+"/", self.location).pathname))) {
        // Kapitel audio is served as complete MP3 files, including when Chrome requests a range.
        const downloaded = await fetch(url.href);
        if (!downloaded.ok) return downloaded;
        audio = downloaded;
        try { await offline.put(url.href, audio.clone()); } catch {}
      }
      if (!audio && url.pathname.startsWith(new URL("course/audio/pronunciation/", self.location).pathname)) {
        audio = await fetch(url.href);
        if (!audio.ok) return audio;
        // Small pronunciation clips are cached whole, including when the media player requested a range.
        try { await offline.put(url.href, audio.clone()); } catch {}
      }
      if (!audio) return fetch(req);
      const range = req.headers.get("Range");
      if (!range) return audio;
      const data = await audio.arrayBuffer();
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" };
      if (match && (match[1] || match[2])) {
        const start = match[1] ? Number(match[1]) : Math.max(0, data.byteLength - Number(match[2]));
        const end = match[1] && match[2] ? Math.min(data.byteLength - 1, Number(match[2])) : data.byteLength - 1;
        if (start <= end && start < data.byteLength) {
          headers["Content-Range"] = `bytes ${start}-${end}/${data.byteLength}`;
          headers["Content-Length"] = String(end - start + 1);
          return new Response(data.slice(start, end + 1), { status: 206, headers });
        }
      }
      headers["Content-Range"] = `bytes */${data.byteLength}`;
      return new Response(null, { status: 416, headers });
    })());
    return;
  }

  // Qolgan (shriftlar, ikonlar): keshdan, bo'lmasa tarmoqdan
  e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(r => r || caches.match(req)).then(r => r || fetch(req).then(res => {
    if ((res.ok && res.status !== 206) || res.type === "opaque") { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => r)));
});


// v299 permission-based Web Push; notification payload contains no student data.
self.addEventListener("push", event => {
  let data={};try{data=event.data?event.data.json():{};}catch{}
  if(typeof data.tag!=="string"||!data.tag.startsWith("deutschbek-task-"))return;
  event.waitUntil(self.registration.showNotification(String(data.title||"Deutschbek").slice(0,100),{
    body:"Vazifalar bo‘limini oching.",icon:"./icon-192.png",badge:"./icon-192.png",
    tag:data.tag.slice(0,100),data:{taskNotice:true}
  }));
});
self.addEventListener("notificationclick",event=>{
  if(!event.notification.data?.taskNotice)return;
  event.notification.close();
  event.waitUntil((async()=>{
    const root=new URL("./",self.location).href;
    const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const client=clients.find(c=>c.url.startsWith(root));
    if(client){await client.focus();client.postMessage({type:"DEUTSCHBEK_TASK_OPEN"});return;}
    await self.clients.openWindow(new URL("./?tasks=1",self.location).href);
  })());
});
