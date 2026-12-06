/* [V22.G] عدّاد زيارات منيو جُمان — طلب المالك (2026-12-02)، بشرطه: «بدون كسر قواعد الحماية وأمن المعلومات».
   • مكتوب هون بمستودعنا — ما في ولا سكربت بينحمّل من برّا (مش gc.zgo.at/count.js).
   • بيبعت طلب عدّ صغير لـ GoatCounter بس: الصفحة · من وين إجا (qr / ig / wa) · حجم الشاشة · والصنف اللي انفتحت صورته.
   • ما في كوكيز، ولا اسم، ولا رقم جوال، ولا أي إشي من جُمان.
   • بس على منيو الطاولات ومنيو إنستغرام — ممنوع على صفحة الشيف (فيها مفتاح GitHub) وعلى تطبيقات الجوال.
   • ما في نت أو GoatCounter واقع ⇒ المنيو بيشتغل عادي (كل شي جوّا try).
   • جوالات الفريق ما بتنعدّ: افتح المنيو مرة بـ ?nocount=1 (وبـ ?nocount=0 بترجع تنعدّ). */
(function () {
  'use strict';
  var ENDPOINT = 'https://juman.goatcounter.com/count';
  function q(name) { try { return new URLSearchParams(location.search).get(name) || ''; } catch (e) { return ''; } }
  function off() {
    try {
      if (q('nocount') === '1') localStorage.setItem('juman-nocount', '1');
      if (q('nocount') === '0') localStorage.removeItem('juman-nocount');
      if (localStorage.getItem('juman-nocount') === '1') return true;
    } catch (e) { }
    var n = navigator, w = window;
    if (n.webdriver || w.callPhantom || w._phantom || w.__nightmare || /bot|crawl|spider|headless|preview|lighthouse/i.test(n.userAgent || '')) return true;
    return location.protocol === 'file:' || /^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname);   // التجربة على الجهاز ما بتنعدّ
  }
  function send(params) {
    try {
      if (off()) return;
      var parts = [];
      for (var k in params) if (params[k] !== '' && params[k] != null) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
      var url = ENDPOINT + '?' + parts.join('&') + '&rnd=' + Math.random().toString(36).slice(2, 8);
      if (navigator.sendBeacon && navigator.sendBeacon(url)) return;
      var img = new Image(); img.referrerPolicy = 'no-referrer-when-downgrade'; img.src = url;
    } catch (e) { }
  }
  // من وين إجا: ?src=qr (بطاقة الطاولة) · ?src=ig (بايو إنستغرام) · ?src=wa (قناة واتساب) — وإلا الموقع اللي جابه
  var src = (q('src') || q('ref') || q('utm_source')).replace(/[^\w-]/g, '').slice(0, 20);
  function page() {
    send({ p: location.pathname, t: (document.title || '').slice(0, 100), r: src || document.referrer || '',
           s: [screen.width, screen.height, window.devicePixelRatio || 1].join(','), q: src ? '?src=' + src : '' });
  }
  window.JumanStats = {
    /** حدث: «صنف: تشكن برجر» · «واتساب» · «الموقع على الخريطة». */
    event: function (name) { name = String(name || '').trim().slice(0, 80); if (name) send({ p: name, t: name, e: 'true' }); },
    /** [V22.Z.4] طلب من المينيو (لتحليله بجُمان): المسار بيحمل الطلب بلا اسم ولا جوال ولا ملاحظة —
        «طلب/واتساب/K7Q2/165/بالمطعم/96x2@30~تشكن بيتزا,12x1@12~سيزر». */
    order: function (path, title) { path = String(path || '').trim().slice(0, 1800); if (path) send({ p: path, t: String(title || path).slice(0, 200), e: 'true' }); }
  };
  if (document.visibilityState === 'prerender') document.addEventListener('visibilitychange', page, { once: true });
  else page();
})();
