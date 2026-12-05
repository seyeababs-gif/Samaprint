// Service worker Defnice : site installable et rapide, même avec un réseau faible.
const CACHE = "defnice-v26";
const BASE = ["./", "index.html", "manifest.webmanifest", "icons/icone-192.png?v=5"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/api/") || u.pathname.endsWith("admin.html")) return;
  if (e.request.mode === "navigate") {
    // Pages : réseau d'abord (toujours à jour), cache si hors ligne
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put("index.html", c)); return r; }).catch(() => caches.match("index.html")));
    return;
  }
  // CSS, JS, mockups (versionnés) : cache d'abord, mis à jour en arrière-plan
  e.respondWith(caches.match(e.request).then(m => {
    const r = fetch(e.request).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return res; }).catch(() => m);
    return m || r;
  }));
});
