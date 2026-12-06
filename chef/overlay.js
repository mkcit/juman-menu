/* [V21.39] تعديلات الشيف على المينيو — فوراً، قبل ما تدخل جُمان.
   صفحة الشيف بتكتب chef/changes.json · وجُمان بيكتب chef/applied.json (شو دخل) و chef/catalog.json (كل الأصناف).
   مينيو الطاولات ومينيو إنستغرام بيقروا التعديلات اللي لسّا ما دخلت جُمان وبيطبّقوها على menu.json —
   فالزبون بيشوف السعر الجديد والصنف الجديد وصورته خلال دقيقة، حتى لو جهاز جُمان مطفي. */
window.JumanChef = (() => {
  "use strict";
  const get = url => fetch(url + "?t=" + Date.now(), { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).catch(() => null);

  async function load(base) {
    const [ch, ap, ca] = await Promise.all([get(base + "chef/changes.json"), get(base + "chef/applied.json"), get(base + "chef/catalog.json")]);
    return { ops: Array.isArray(ch && ch.ops) ? ch.ops : [], applied: (ap && ap.ops) || {}, catalog: ca || { cats: [], items: [] } };
  }

  // [V21.40] نفس نصوص جُمان: «الخميس والجمعة فقط» (السبت أول الأسبوع) · «09:00–11:00»
  const DAY = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], WEEK = [6, 0, 1, 2, 3, 4, 5];
  function daysLabel(days) {
    const n = WEEK.filter(d => days.includes(d)).map(d => DAY[d]);
    return (n.length <= 1 ? n.join("") : n.slice(0, -1).join("، ") + " و" + n[n.length - 1]) + " فقط";
  }
  /** «متى يُعرض» من صفحة الشيف ⇒ نفس حقول menu.json. avail فاضي = دايماً. */
  function setAvail(it, a) {
    const days = Array.isArray(a.days) && a.days.length && a.days.length < 7 ? a.days.slice().sort() : null;
    it.days = days; it.daysText = days ? daysLabel(days) : "";
    it.from = a.dateFrom || ""; it.to = a.dateFrom ? (a.dateTo || a.dateFrom) : "";
    it.hoursText = a.from && a.to ? a.from + "–" + a.to : "";
  }

  /** menu = {cats:[{id, name, items:[{id, name, price, sub, off, …}]}]} ⇒ {menu, photos: {اسم: رابط}, renames: {جديد: قديم}} */
  function apply(menu, d, base) {
    const photos = {}, renames = {};
    const pend = (d && d.ops || []).filter(o => o && o.id && !(o.id in (d.applied || {})));
    if (!pend.length || !menu || !Array.isArray(menu.cats)) return { menu, photos, renames };
    const m = JSON.parse(JSON.stringify(menu)), cats = m.cats, catalog = d.catalog || { cats: [], items: [] };
    const fromCat = x => ({ id: x.id, name: x.name, price: Number(x.price) || 0, sub: x.desc || "", off: false });
    const findCat = ref => {
      ref = String(ref == null ? "" : ref); if (!ref) return null;
      let c = cats.find(x => String(x.id) === ref);
      if (c) return c;
      const cc = (catalog.cats || []).find(x => String(x.id) === ref);
      if (!cc) return null;
      c = cats.find(x => x.name === cc.name);
      if (!c) { c = { id: cc.id, name: cc.name, items: [] }; cats.push(c); }
      return c;
    };
    const findItem = ref => {
      ref = String(ref);
      for (const c of cats) { const it = c.items.find(x => String(x.id) === ref); if (it) return { c, it }; }
      return null;
    };
    // [V21.40] الباقة: مكوّناتها بأسمائها و«بدل كم» = مجموع أسعارها مفردة (نفس حساب جُمان)
    const priceOf = ref => { const f = findItem(ref); if (f) return { name: f.it.name, price: Number(f.it.price) || 0 };
      const x = (catalog.items || []).find(y => String(y.id) === String(ref)); return x ? { name: x.name, price: Number(x.price) || 0 } : null; };
    const setCombo = (it, combo) => {
      const ps = combo.map(p => ({ q: Math.max(1, parseInt(p.qty, 10) || 1), x: priceOf(p.ref) })).filter(p => p.x);
      if (!ps.length) return;
      it.parts = ps.map(p => p.x.name + (p.q > 1 ? " ×" + p.q : "")).join(" + ");
      it.was = ps.reduce((a, p) => a + p.x.price * p.q, 0);
    };
    for (const o of pend) {
      if (o.t === "cat-add") {
        const same = cats.find(c => c.name === o.name);
        if (same) same.alias = "n:" + o.id; else cats.push({ id: "n:" + o.id, name: o.name, items: [] });
      } else if (o.t === "item-off") {   // [V22.C] «خلص / متوفر ✓» من لوحة الشيف — فوراً على المينيو
        const f = findItem(o.ref); if (f) f.it.off = !!o.off;
      } else if (o.t === "cat-edit") {
        const c = findCat(o.ref) || cats.find(x => x.alias === o.ref); if (!c) continue;
        if (o.name) c.name = o.name;
        if (o.avail) c.items.forEach(i => setAvail(i, o.avail));   // [V22.C] «متى يُعرض» للتصنيف — لحد ما جُمان يحسب (الصنف ∩ التصنيف)
        if (o.visible === false) c.items.forEach(i => { i._hide = true; });
        if (o.visible === true) {
          c.items.forEach(i => { i._hide = false; });
          (catalog.items || []).filter(x => String(x.cid) === String(o.ref) && !x.archived && !findItem(x.id)).forEach(x => c.items.push(fromCat(x)));
        }
      } else if (o.t === "item-add") {
        const c = findCat(o.cid) || cats.find(x => x.alias === o.cid); if (!c || !o.name) continue;
        const it = { id: "n:" + o.id, name: o.name, price: Number(o.price) || 0, sub: o.desc || "", off: false, _hide: o.visible === false };
        if (Array.isArray(o.combo) && o.combo.length) setCombo(it, o.combo);
        if (o.avail) setAvail(it, o.avail);
        c.items.push(it);
        if (o.photo) photos[it.name] = base + o.photo;
      } else if (o.t === "offer-set" || o.t === "offer-del") {
        // [V22.Z.4] عرض من صفحة الشيف ⇒ على المينيو فوراً (بمواعيده) — قبل ما يدخل جُمان
        const f = findItem(o.ref); if (!f) continue;
        const it = f.it, base = baseOf(it);
        it.price = base.list; if (base.was) it.was = base.was; else delete it.was;
        delete it.offer;
        const price = Number(o.price) || 0;
        if (o.t === "offer-set" && o.active !== false && price > 0 && price < base.list) {
          const a = o.avail || {}, of = { price, list: base.list };
          if (base.was) of.listWas = base.was;
          if (Array.isArray(a.days) && a.days.length && a.days.length < 7) of.days = a.days.map(Number);
          if (a.from && a.to) { of.from = a.from; of.to = a.to; }
          if (a.dateFrom) { of.dateFrom = a.dateFrom; of.dateTo = a.dateTo || a.dateFrom; }
          it.offer = of;
        }
      } else if (o.t === "item-edit") {
        let f = findItem(o.ref);
        if (!f) {   // صنف مخفي أو مؤرشف بجمان ⇒ مش بـ menu.json ⇒ من الكتالوج
          const x = (catalog.items || []).find(y => String(y.id) === String(o.ref)); if (!x) continue;
          const c = findCat(x.cid); if (!c) continue;
          // [V21.40] «اعرضه كمان مرة» لعرض خلص وقته: ظاهر بجُمان ⇒ بيرجع بالتاريخ الجديد
          const it = fromCat(x); it._hide = !(o.avail && x.visible && !x.archived); c.items.push(it); f = { c, it };
        }
        const it = f.it;
        if (o.name && o.name !== it.name) { renames[o.name] = renames[it.name] || it.name; if (photos[it.name]) photos[o.name] = photos[it.name]; it.name = o.name; }
        if (o.price != null && o.price !== "") {
          it.price = Number(o.price) || it.price;
          if (it.offer) it.offer.list = it.price;   // [V22.Z.4] السعر العادي انتغيّر ⇒ «بدل كم» بالعرض كمان
        }
        if (o.desc != null) it.sub = o.desc;
        if (Array.isArray(o.combo) && o.combo.length) setCombo(it, o.combo);
        if (o.avail) setAvail(it, o.avail);
        if (o.photo) photos[it.name] = base + o.photo;
        if (o.archived === false || o.visible === true) it._hide = false;
        if (o.visible === false || o.archived === true) it._hide = true;
        if (o.cid != null && o.cid !== "") {
          const nc = findCat(o.cid) || cats.find(x => x.alias === o.cid);
          if (nc && nc !== f.c) { f.c.items.splice(f.c.items.indexOf(it), 1); nc.items.push(it); }
        }
      }
    }
    m.cats = cats.map(c => Object.assign({}, c, { items: c.items.filter(i => !i._hide) })).filter(c => c.items.length);
    return { menu: m, photos, renames };
  }

  /** [V22.Z.4] السعر العادي و«بدل كم» للباقة — بلا أثر عرض نزل مع menu.json لحظة النشر. */
  function baseOf(it) {
    if (it.offer && Number(it.offer.list) > 0) return { list: Number(it.offer.list), was: Number(it.offer.listWas) || 0 };
    return { list: Number(it.price) || 0, was: it.parts ? Number(it.was) || 0 : 0 };
  }

  /* [V22.Z.4] العروض بمواعيدها — طلب المالك: «يظهر ويتوقف حسب المواعيد».
     الحساب بتوقيت غزة (مش ساعة جوال الزبون لو كان مسافر)، نفس قاعدة جُمان: التاريخ ∩ الأيام ∩ الساعات. */
  function gazaNow(d = new Date()) {
    try {
      const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Gaza", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(d);
      const g = t => (f.find(x => x.type === t) || {}).value || "";
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday"));
      return { ymd: g("year") + "-" + g("month") + "-" + g("day"), day: wd, hm: g("hour") + ":" + g("minute") };
    } catch (e) {
      return { ymd: ymd(d), day: d.getDay(), hm: String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") };
    }
  }
  function offerOn(of, now = gazaNow()) {
    if (!of || !(Number(of.price) > 0) || !(Number(of.price) < Number(of.list))) return false;
    if (of.dateFrom && (now.ymd < of.dateFrom || now.ymd > (of.dateTo || of.dateFrom))) return false;
    if (Array.isArray(of.days) && of.days.length && !of.days.map(Number).includes(now.day)) return false;
    if (of.from && of.to) { const a = of.from, b = of.to; if (a < b ? !(now.hm >= a && now.hm < b) : !(now.hm >= a || now.hm < b)) return false; }
    return true;
  }
  const DAYN = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  /** «عرض الجمعة 12:00–16:00» — نص قصير للزبون عن وقت العرض. */
  function offerText(of) {
    if (!of) return "";
    const p = [];
    if (Array.isArray(of.days) && of.days.length) p.push(WEEK.filter(d => of.days.map(Number).includes(d)).map(d => DAYN[d]).join(" و"));
    if (of.from && of.to) p.push("\u2066" + of.from + "–" + of.to + "\u2069");
    if (of.dateFrom) p.push(of.dateFrom === (of.dateTo || of.dateFrom) ? dm(of.dateFrom) + " بس" : "لغاية " + dm(of.dateTo));
    return p.join(" · ");
  }
  /** سعر الصنف هلّق: {price, was, on, text} — on = العرض شغّال. بلا عرض ⇒ نفس سعره و«بدل كم» الباقة. */
  function priceNow(it, now) {
    if (it && it.offer && Number(it.offer.list) > 0) {
      const on = offerOn(it.offer, now || gazaNow());
      return on ? { price: Number(it.offer.price), was: Number(it.offer.list), on: true, text: offerText(it.offer) }
                : { price: Number(it.offer.list), was: Number(it.offer.listWas) || 0, on: false, text: offerText(it.offer) };
    }
    return { price: Number(it && it.price) || 0, was: Number(it && it.was) || 0, on: false, text: "" };
  }

  /* [V21.40] متى يُعرض: تاريخ العرض بيتحسب على تاريخ جوال الزبون — فالعرض بيختفي لحاله بعد آخر يوم
     حتى لو جهاز جُمان مطفي. {hide} = برّا التاريخ · text = «اليوم بس · الجمعة فقط · 09:00–11:00». */
  const ymd = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dm = iso => { const p = String(iso).split("-").map(Number); return p[2] + "/" + p[1]; };
  function when(i, now = new Date()) {
    const t = ymd(now), parts = []; let hide = false;
    if (i && i.from && i.to) {
      if (t < i.from || t > i.to) hide = true;
      else parts.push(i.from === i.to || i.to === t ? "اليوم بس" : "لغاية " + dm(i.to));
    }
    if (i && i.daysText) parts.push(i.daysText);
    // [V22.C] الساعة جوّا عزل «يسار←يمين» (LRI…PDI): بلاه النص العربي بيقلبها «11:00–07:00».
    if (i && i.hoursText) parts.push("\u2066" + i.hoursText + "\u2069");
    return { hide, text: parts.join(" · ") };
  }
  /** نسخة من المينيو بلا أصناف برّا تاريخها، وكل صنف فيه whenText. */
  function live(m) {
    if (!m || !Array.isArray(m.cats)) return m;
    return Object.assign({}, m, { cats: m.cats.map(c => Object.assign({}, c, { items: (c.items || []).filter(i => !when(i).hide)
      .map(i => Object.assign({}, i, { whenText: when(i).text })) })).filter(c => c.items.length) });
  }

  return { load, apply, when, live, ymd, gazaNow, offerOn, priceNow, offerText };
})();
