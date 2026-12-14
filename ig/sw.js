// =====================================================================
// [V22.Z.7] مينيو جُمان — حفظ على الجوال (Service Worker). طلب المالك: «مراعاة السرعة وضعف النت بغزة».
//   · الصفحة والأسعار والإعدادات (html · json): من النت أولاً، وإذا النت بطيء (أكتر من 3.5 ثانية) أو مقطوع ⇒ آخر نسخة محفوظة.
//   · الصور المصغّرة والخط والشعار والسكربتات: من الجوال فوراً، وبتتحدّث بالخلفية.
//     (الصورة المصغّرة اسمها فيه بصمتها ⇒ صورة تغيّرت = ملف جديد، فما بتضل قديمة.)
//   · برّا موقعنا (العدّاد · واتساب · إنستغرام) ⇒ ما بنلمسه.
// =====================================================================
const VERSION = "juman-ig-v1";

// ما في تنزيل مسبق: أول زيارة ما بتنزّل ولا بايت زيادة (النت غالي). اللي بيفتحه الزبون بينحفظ وهو بيتصفّح،
// والزيارة التانية بتفتح من الجوال.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("juman-ig-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** من النت أولاً بمهلة — وإلا المحفوظ. الجديد بيتحفظ دايماً. */
async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
  const timeout = new Promise(res => setTimeout(res, 3500, null));
  try {
    const first = await Promise.race([net, timeout]);
    if (first) return first;
    const cached = await cache.match(req, { ignoreSearch: true });
    return cached || await net;
  } catch (err) {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}

/** من الجوال فوراً، وبنحدّثه بالخلفية. */
async function cacheFirst(req, e) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(req);
  const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  if (cached) { e.waitUntil(net); return cached; }
  return (await net) || Response.error();
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;              // العدّاد وواتساب وإنستغرام: ما بنلمسهم
  const p = url.pathname;
  if (req.mode === "navigate" || p.endsWith(".json") || p.endsWith(".html") || p.endsWith("/")) { e.respondWith(networkFirst(req)); return; }
  if (/\.(webp|jpg|jpeg|png|woff2|js|css)$/i.test(p)) e.respondWith(cacheFirst(req, e));
});
