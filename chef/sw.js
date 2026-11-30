/* [V21.40] صفحة الشيف بتفتح بلا نت: نسخة محفوظة على الجوال من الصفحة وملفاتها.
   الشبكة أوّلاً (دايماً أحدث نسخة) — وإذا ما في نت، من المحفوظ. طلبات GitHub API ما بتمرّ من هون. */
const C = "juman-chef-v22";   // [V22.C] لوحة الشيف الموحّدة
const FILES = ["./", "./index.html", "./overlay.js", "../ig/logo.png", "../ig/juman.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(() => {}); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
});
