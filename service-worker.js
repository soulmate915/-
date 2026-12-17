/* 單字對戰 PWA：只快取自家靜態檔，不碰 Supabase / 外部 CDN */
const CACHE = "wb-shell-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest",
               "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e=>{
  e.waitUntil(caches.open(CACHE).then(c=> c.addAll(SHELL).catch(()=>{})).then(()=> self.skipWaiting()));
});

self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys()
    .then(ks=> Promise.all(ks.filter(k=> k !== CACHE).map(k=> caches.delete(k))))
    .then(()=> self.clients.claim()));
});

self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method !== "GET") return;
  const u = new URL(req.url);
  if(u.origin !== self.location.origin) return;          // Supabase、字型 CDN 一律走網路
  if(req.mode === "navigate"){
    e.respondWith(
      fetch(req).then(r=>{
        const copy = r.clone();
        caches.open(CACHE).then(c=> c.put("./index.html", copy)).catch(()=>{});
        return r;
      }).catch(()=> caches.match("./index.html"))
    );
    return;
  }
  e.respondWith(caches.match(req).then(hit=> hit || fetch(req).then(r=>{
    const copy = r.clone();
    caches.open(CACHE).then(c=> c.put(req, copy)).catch(()=>{});
    return r;
  }).catch(()=> hit)));
});
