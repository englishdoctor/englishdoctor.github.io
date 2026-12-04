const CACHE = "shining-jewels-v2";
const SHELL = ["./", "index.html", "app.css", "app.js", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "data/index.json", "cloud.js", "firebase-config.js", "locked.enc.json", "fonts/HindSiliguri-Regular.ttf", "fonts/HindSiliguri-SemiBold.ttf", "fonts/NotoNaskhArabic.ttf", "fonts/HindSiliguri-Bold.ttf", "fonts/BalooDa2.ttf", "fonts/Baloo2.ttf"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("shining-jewels-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  const fresh = /\/(index\.html|app\.js|cloud\.js|app\.css|locked\.enc\.json|data\/index\.json)?$/.test(u.pathname) || u.pathname.endsWith("/");
  if (fresh) { e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, {ignoreSearch:true}))); return; }
  e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(m => m || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })));
});
