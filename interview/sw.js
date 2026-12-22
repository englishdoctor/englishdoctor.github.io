// Offline support: every file of the app is cached on install, then served from the cache.
// tools/build.py fills in VERSION and FILES.
const VERSION = "573626cd060f";
const CACHE = `interview-${VERSION}`;
const FILES = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "firebase-config.js",
 "locked.enc.json",
 "css/app.css",
 "js/admin.js",
 "js/cloud.js",
 "js/core.js",
 "js/course.js",
 "js/data.js",
 "js/lock.js",
 "js/main.js",
 "js/practice.js",
 "js/screens.js",
 "js/tools.js",
 "js/ui.js",
 "content/free.json",
 "fonts/hind_siliguri_bold.ttf",
 "fonts/hind_siliguri_regular.ttf",
 "fonts/hind_siliguri_semibold.ttf",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png",
 "img/cover.webp"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('interview-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  const fresh = /\/(index\.html|locked\.enc\.json)?$/.test(path) || path.endsWith('/');
  if (fresh) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    return fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
  }));
});
