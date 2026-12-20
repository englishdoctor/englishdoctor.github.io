/* Accounts and the real lock, like the other English Doctor apps (same Firebase project "password-to-english"):
   Google login → {P}_enrollments/{gmail} (set by the admin after payment) → {P}_content/key, readable only by
   enrolled buyers and admins → decrypt locked.enc.json (AES-256-GCM) → the whole book opens.
   The key is cached on this device so the full book also works offline; it is removed on logout,
   or when the enrolment is switched off or expires (checked whenever the app is online).
   © English Doctor */
"use strict";
const FB_VER = "10.12.2";
const CLOUD = { status: "off", user: null, enrolled: null, admin: false, keySet: null, error: "", db: null, auth: null };
let FULL = null;               // decrypted locked content: { chapters:{n:…}, reviews:{st:…}, exam }
const PFX = () => BOOK.fs;
const bnum = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);     // Firestore prefix: "jj" or "sj"
const KEYC = () => BOOK.id + ".key";
const b64bytes = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - (s.length % 4)) % 4); return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
let encCache = null;
const lockedFile = () => (encCache ??= fetch("locked.enc.json").then((r) => { if (!r.ok) throw new Error("locked.enc.json"); return r.json(); }));
async function decrypt(k) {
  const enc = await lockedFile();
  const key = await crypto.subtle.importKey("raw", b64bytes(k), "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64bytes(enc.iv) }, key, b64bytes(enc.ct));
  return { full: JSON.parse(new TextDecoder().decode(pt)), kid: enc.kid };
}
function readKey() { try { return JSON.parse(localStorage.getItem(KEYC()) || "null"); } catch (e) { return null; } }
function writeKey(o) { try { localStorage.setItem(KEYC(), JSON.stringify(o)); } catch (e) {} }
function clearKey() { try { localStorage.removeItem(KEYC()); } catch (e) {} }
async function unlockWith(k) { FULL = (await decrypt(k)).full; UNLOCKED = true; }
function relock() { const was = UNLOCKED; clearKey(); FULL = null; UNLOCKED = false; if (was) route(); }
async function bootUnlock() { const c = readKey(); if (!c || !c.k) return; try { await unlockWith(c.k); } catch (e) { clearKey(); } }

const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
async function cloudInit() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) { CLOUD.status = "off"; return; }
  CLOUD.status = "loading";
  try { for (const m of ["app", "auth", "firestore"]) await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}-compat.js`); }
  catch (e) { CLOUD.status = "offline"; cloudChanged(); return; }
  firebase.initializeApp(cfg);
  CLOUD.auth = firebase.auth(); CLOUD.db = firebase.firestore();
  CLOUD.auth.getRedirectResult().catch(() => {});
  CLOUD.auth.onAuthStateChanged(async (u) => {
    CLOUD.user = u;
    if (!u) { Object.assign(CLOUD, { status: "out", enrolled: null, admin: false }); relock(); cloudChanged(); return; }
    await checkAccess();
  });
}
async function checkAccess() {
  const u = CLOUD.user; if (!u) return;
  CLOUD.status = "checking"; cloudChanged();
  const email = (u.email || "").toLowerCase();
  try {
    const admin = await CLOUD.db.doc(`admins/${email}`).get().then((d) => d.exists).catch(() => false);
    CLOUD.admin = admin;
    const enr = await CLOUD.db.doc(`${PFX()}_enrollments/${email}`).get();
    const e = enr.exists ? enr.data() : null;
    const exp = e && e.expires ? e.expires.toMillis() : null;
    const live = !!(e && e.active && (!exp || exp > Date.now()));
    CLOUD.enrolled = e ? { ...e, expMs: exp, lapsed: !live } : false;
    if (live || admin) {
      const kd = await CLOUD.db.doc(`${PFX()}_content/key`).get();
      const k = kd.exists ? kd.data().k : null;
      CLOUD.keySet = !!k;
      if (k) { const c = readKey(); if (!UNLOCKED || !c || c.k !== k) await unlockWith(k); writeKey({ uid: u.uid, email, k }); }
    } else relock();
    await pullProgress(u.uid);
    CLOUD.status = "ready";
  } catch (err) { CLOUD.status = navigator.onLine ? "error" : "offline"; CLOUD.error = (err && err.code) || String(err); }
  cloudChanged();
}
async function signIn() {
  if (!CLOUD.auth) return CLOUD.status === "off" ? "লগইন এখনো চালু হয়নি" : "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো";
  const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
  try { await CLOUD.auth.signInWithPopup(p); }
  catch (e) {
    if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(e.code || "")) { try { await CLOUD.auth.signInWithRedirect(p); } catch (x) { return "লগইন করা যায়নি। আবার চেষ্টা করো।"; } }
    else if (!/popup-closed|cancelled-popup/.test(e.code || "")) return "লগইন করা যায়নি: " + (e.code || "অজানা সমস্যা");
  }
  return "";
}
async function signOut() { await pushProgress(); try { await CLOUD.auth && CLOUD.auth.signOut(); } catch (e) {} relock(); }
async function storeKey(k) {
  const { kid } = await decrypt(k);
  await CLOUD.db.doc(`${PFX()}_content/key`).set({ k, kid, by: CLOUD.user.email, set: firebase.firestore.FieldValue.serverTimestamp() });
  CLOUD.keySet = true; await unlockWith(k); writeKey({ uid: CLOUD.user.uid, email: CLOUD.user.email.toLowerCase(), k });
}
const payHref = () => { const e = (CLOUD.user && CLOUD.user.email || "").toLowerCase(); return `https://englishdoctor.github.io/?book=${BOOK.buy}${e ? "&email=" + encodeURIComponent(e) : ""}#pay`; };

/* ---- progress sync: one small document per learner, merged on login ---- */
const SYNC = ["prog", "tot", "fun", "deed", "faces", "wr", "rv", "exam", "last", "name"];
let ptimer = null, pulling = false;
function queuePush() { if (!CLOUD.user || pulling) return; clearTimeout(ptimer); ptimer = setTimeout(pushProgress, 12000); }
async function pushProgress() {
  clearTimeout(ptimer); if (!CLOUD.user || !CLOUD.db) return;
  const st = {}; SYNC.forEach((k) => { const v = store.get(k, null); if (v != null) st[k] = v; });
  try { await CLOUD.db.doc(`${PFX()}_users/${CLOUD.user.uid}`).set({ state: JSON.stringify(st), email: CLOUD.user.email || "", updated: firebase.firestore.FieldValue.serverTimestamp() }); } catch (e) {}
}
async function pullProgress(uid) {
  pulling = true;
  try {
    const d = await CLOUD.db.doc(`${PFX()}_users/${uid}`).get();
    if (d.exists) {
      const r = JSON.parse(d.data().state || "{}");
      const obj = (k) => ({ ...(r[k] || {}), ...store.get(k, {}) });
      store.set("prog", obj("prog")); store.set("fun", obj("fun")); store.set("deed", obj("deed")); store.set("faces", obj("faces"));
      const tot = store.get("tot", {}); for (const [k, v] of Object.entries(r.tot || {})) tot[k] = Math.max(tot[k] || 0, v); store.set("tot", tot);
      const rv = store.get("rv", {}); for (const [k, v] of Object.entries(r.rv || {})) rv[k] = Math.max(rv[k] || 0, v); store.set("rv", rv);
      const w = store.get("wr", {}); for (const [k, v] of Object.entries(r.wr || {})) if (!w[k]) w[k] = v; store.set("wr", w);
      if (r.exam != null) store.set("exam", Math.max(store.get("exam", 0) || 0, r.exam));
      if (r.last && !store.get("last", null)) store.set("last", r.last);
      if (r.name && !store.get("name", "")) store.set("name", r.name);
    }
  } catch (e) {}
  pulling = false; queuePush();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && ptimer) pushProgress(); });
function cloudChanged() { const h = location.hash; if (/^#\/(unlock|admin|settings|setup)/.test(h) || h === "" || h === "#/") route(); }

/* ---- account / buying page ---- */
const googleBtn = (t = "Google (Gmail) দিয়ে লগইন করো") => `<button class="btn google" data-act="signin"><span class="g">G</span>${t}</button>`;
function statusLine() {
  return { off: "লগইন এখনো চালু হয়নি", loading: "সংযোগ হচ্ছে…", offline: "ইন্টারনেট নেই (এই ডিভাইসে যা খোলা আছে তা চলবে)", out: "লগইন করা নেই", checking: "যাচাই করা হচ্ছে…", ready: "", error: "সমস্যা: " + CLOUD.error }[CLOUD.status] || "";
}
function viewUnlock() {
  const u = CLOUD.user, email = u ? (u.email || "").toLowerCase() : "";
  const lapsed = CLOUD.enrolled && CLOUD.enrolled.lapsed;
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>পুরো বই খুলুন</b></div><div class="wrap">
  ${UNLOCKED ? `<div class="card center"><div style="font-size:52px">🎉</div><h3 style="justify-content:center">পুরো বই খোলা আছে</h3><p class="bn">${email ? `লগইন: <b>${esc(email)}</b>` : ""}</p><a class="btn gold" href="#/">🏠 হোমে যাও</a></div>` : ""}
  <div class="card"><h3><span class="ic">💎</span>${esc(BOOK.title)} · পুরো বই</h3>
   <p class="bn">Chapter 1 সবার জন্য ফ্রি। বাকি ${bnum(BOOK.stages.reduce((a, s) => a + s.chapters.length, 0) - BOOK.free.length)}টি অধ্যায়, রিভিশন, Jewel Check${BOOK.has_exam ? ", Grand Exam" : ""} ও সনদ খুলবে একবার কিনলেই, আজীবন। দাম <b>${BOOK.price}</b>।</p>
   <ol class="bsteps">
    <li class="${u ? "ok" : ""}"><b>Gmail দিয়ে লগইন করুন</b>${u ? `<div class="small">✓ লগইন: <b>${esc(email)}</b></div>` : `<div class="small bn">যে Gmail দিয়ে লগইন করবেন, সেটিতেই পুরো বই খুলবে (সব ডিভাইসে)।</div>${googleBtn()}`}</li>
    <li><b>ওয়েবসাইটে ${BOOK.price} পেমেন্ট করুন</b><div class="small bn">বাংলা QR, bKash বা Nagad। ফর্মে TrxID আর একই Gmail লিখুন।</div><a class="btn" href="${payHref()}" target="_blank" rel="noopener">💳 পেমেন্ট পাতায় যান</a></li>
    <li><b>নিশ্চিত হলে আবার যাচাই করুন</b><div class="small bn">${lapsed ? "আপনার মেয়াদ শেষ বা অ্যাকাউন্ট বন্ধ আছে। যোগাযোগ করুন।" : "সাধারণত কয়েক ঘণ্টার মধ্যে নিশ্চিত করা হয়। তারপর পুরো বই খুলে যাবে।"}</div>${u ? `<button class="btn ghost" data-act="recheck">🔄 আবার যাচাই করুন</button>` : ""}</li>
   </ol>
   <div class="small bn">${esc(statusLine())}</div>
   ${u ? `<button class="btn ghost small" data-act="signout">লগআউট</button>` : ""}
   <a class="btn ghost" href="https://wa.me/8801682888114?text=${encodeURIComponent(`আসসালামু আলাইকুম। আমি "${BOOK.title}" অ্যাপটি কিনতে চাই।${email ? " আমার লগইন Gmail: " + email : ""}`)}" target="_blank" rel="noopener">💬 প্রশ্ন থাকলে WhatsApp করুন</a></div></div>`;
}

/* ---- admin panel (#/admin) and one-time activation (#/setup/<key>) ---- */
const AD = { list: null, last: null, more: false, found: undefined, msg: "" };
const fmtD = (ms) => (ms ? new Date(ms).toLocaleDateString("en-GB") : "মেয়াদহীন");
function adminGate(title) {
  const wrap = (b) => `<div class="topbar"><a href="#/" class="back">←</a><b>${title}</b></div><div class="wrap"><div class="card">${b}</div></div>`;
  if (["loading", "checking"].includes(CLOUD.status)) return wrap('<p class="bn">যাচাই করা হচ্ছে…</p>');
  if (CLOUD.status === "off" || CLOUD.status === "offline") return wrap('<p class="bn">ইন্টারনেট সংযোগ দিয়ে খুলুন।</p>');
  if (!CLOUD.user) return wrap(`<p class="bn">অ্যাডমিন Gmail দিয়ে লগইন করুন।</p>${googleBtn("Google দিয়ে লগইন")}`);
  if (CLOUD.status === "error") return wrap(`<p class="bn">Firebase-এ সমস্যা হয়েছে: <b>${esc(CLOUD.error)}</b></p><p class="bn small">এটি <code>permission-denied</code> হলে Firebase Console → Firestore Database → Rules-এ <code>firestore.rules</code> ফাইলটি Publish করা আছে কিনা দেখুন।</p><button class="btn ghost" data-act="recheck">🔄 আবার চেষ্টা করুন</button>`);
  if (!CLOUD.admin) return wrap(`<p class="bn">এই পাতা শুধু অ্যাডমিনের জন্য। আপনি লগইন করেছেন <b>${esc(CLOUD.user.email)}</b> দিয়ে।</p><button class="btn ghost" data-act="signout">অন্য অ্যাকাউন্টে লগইন</button>`);
  return null;
}
function adRow(id, e) {
  const exp = e.expires ? e.expires.toMillis() : null; const live = e.active && (!exp || exp > Date.now());
  return `<div class="adrow"><div><b>${esc(id)}</b><div class="small">${esc(e.name || "")}${e.phone ? " · " + esc(e.phone) : ""} · মেয়াদ: ${fmtD(exp)} · <b style="color:${live ? "#1e7b34" : "#c0392b"}">${live ? "সক্রিয়" : e.active ? "মেয়াদ শেষ" : "বন্ধ"}</b></div></div>
   <div class="btnrow"><button class="btn ghost small" data-act="ad-toggle" data-arg="${esc(id)}">${e.active ? "বন্ধ করুন" : "চালু করুন"}</button><button class="btn ghost small" data-act="ad-extend" data-arg="${esc(id)}">+৬ মাস</button><button class="btn ghost small" data-act="ad-del" data-arg="${esc(id)}">মুছুন</button></div></div>`;
}
function viewAdmin() {
  const g = adminGate("অ্যাডমিন প্যানেল"); if (g) { APP.innerHTML = g; return; }
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>অ্যাডমিন · ${esc(BOOK.title)}</b></div><div class="wrap">
  <div class="card">${CLOUD.keySet ? '<div class="box green bn">তালাবদ্ধ অংশ চালু আছে। কাউকে ভর্তি করলেই তার জন্য পুরো বই খুলে যাবে।</div>' : '<div class="box bn" style="background:#FFE8E4;border:2px solid #F0645A">এখনো চালু হয়নি। একবারের "চালু করার লিংক"টি এই ব্রাউজারে খুলুন।</div>'}</div>
  <form class="card" id="adAdd" autocomplete="off"><h3><span class="ic">➕</span>নতুন ক্রেতা ভর্তি</h3>
   <label class="bn small">ক্রেতার Gmail (যেটা দিয়ে অ্যাপে লগইন করবেন)</label><input id="adEmail" class="inp" type="email" required placeholder="student@gmail.com" inputmode="email">
   <div class="grid2"><div><label class="bn small">নাম</label><input id="adName" class="inp"></div><div><label class="bn small">ফোন (ঐচ্ছিক)</label><input id="adPhone" class="inp" inputmode="tel"></div></div>
   <label class="bn small">মেয়াদ</label><select id="adExp" class="inp"><option value="0" selected>মেয়াদহীন (আজীবন)</option><option value="6">৬ মাস</option><option value="12">১২ মাস</option></select>
   <button class="btn gold" type="submit">✓ ভর্তি নিশ্চিত করুন</button>${AD.msg}</form>
  <form class="card" id="adFind"><h3><span class="ic">🔍</span>ক্রেতা খুঁজুন</h3><div class="row"><input class="inp" id="adQ" type="email" placeholder="Gmail দিয়ে খুঁজুন" inputmode="email"><button class="btn" type="submit">খুঁজুন</button></div>
   ${AD.found === undefined ? "" : AD.found ? adRow(AD.found[0], AD.found[1]) : '<p class="bn small">এই Gmail-এ কোনো ভর্তি নেই।</p>'}</form>
  <div class="card"><h3><span class="ic">📋</span>সাম্প্রতিক ভর্তি</h3>${AD.list ? (AD.list.length ? AD.list.map(([id, e]) => adRow(id, e)).join("") : '<p class="bn small">এখনো কেউ ভর্তি হয়নি।</p>') : '<p class="bn small">তালিকা দেখতে নিচের বাটন চাপুন।</p>'}
   <button class="btn ghost" data-act="ad-load" ${AD.list && !AD.more ? "disabled" : ""}>${AD.list ? "আরও দেখুন" : "তালিকা দেখুন"}</button></div></div>`;
  $("#adAdd").onsubmit = async (ev) => {
    ev.preventDefault();
    const email = $("#adEmail").value.trim().toLowerCase(), months = +$("#adExp").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { AD.msg = '<div class="bn" style="color:#c0392b">সঠিক Gmail লিখুন।</div>'; viewAdmin(); return; }
    let expires = null; if (months) { const d = new Date(); d.setMonth(d.getMonth() + months); expires = firebase.firestore.Timestamp.fromDate(d); }
    try {
      await adRef(email).set({ email, name: $("#adName").value.trim(), phone: $("#adPhone").value.trim(), active: true, expires, created: firebase.firestore.FieldValue.serverTimestamp(), by: CLOUD.user.email }, { merge: true });
      AD.msg = `<div class="box green bn">ভর্তি সম্পন্ন: <b>${esc(email)}</b> · মেয়াদ: ${months ? months + " মাস" : "আজীবন"}। ক্রেতাকে এই Gmail দিয়ে লগইন করে "আবার যাচাই করুন" চাপতে বলুন।</div>`; AD.list = null;
    } catch (e) { AD.msg = `<div class="bn" style="color:#c0392b">সংরক্ষণ হয়নি (${esc(e.code || e)})।</div>`; }
    viewAdmin();
  };
  $("#adFind").onsubmit = async (ev) => { ev.preventDefault(); const email = $("#adQ").value.trim().toLowerCase(); if (!email) return; const d = await adRef(email).get().catch(() => null); AD.found = d && d.exists ? [email, d.data()] : null; viewAdmin(); };
}
const adRef = (email) => CLOUD.db.doc(`${PFX()}_enrollments/${email}`);
async function adRefresh(email) { const d = await adRef(email).get(); if (AD.list) AD.list = AD.list.map(([id, e]) => (id === email ? [id, d.data()] : [id, e])).filter(([id]) => id !== email || d.exists); if (AD.found && AD.found[0] === email) AD.found = d.exists ? [email, d.data()] : null; viewAdmin(); }
let setupBusy = false, setupErr = "";
function viewSetup(key) {
  const g = adminGate("পুরো অ্যাপ চালু করা"); if (g) { APP.innerHTML = g; return; }
  if (!setupBusy && !setupErr) {
    setupBusy = true;
    storeKey(key).then(() => { toast("পুরো অ্যাপ চালু হয়েছে ✓"); location.replace("#/admin"); }).catch((e) => { setupErr = e.code || e.name || String(e); viewSetup(key); }).finally(() => { setupBusy = false; });
  }
  APP.innerHTML = `<div class="topbar"><b>পুরো অ্যাপ চালু করা</b></div><div class="wrap"><div class="card bn">${setupErr ? `চালু করা যায়নি (${esc(setupErr)})। লিংকটি পুরোপুরি কপি হয়েছে কিনা দেখে আবার খুলুন।` : "চালু করা হচ্ছে…"}</div></div>`;
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const a = t.dataset.act, arg = t.dataset.arg;
  if (a === "signin") { const m = await signIn(); if (m) toast(m); }
  else if (a === "signout") { await signOut(); toast("লগআউট হয়েছে"); route(); }
  else if (a === "recheck") { await checkAccess(); toast(UNLOCKED ? "পুরো বই খুলে গেছে 🎉" : CLOUD.status === "offline" ? "ইন্টারনেট সংযোগ নেই" : "এখনো নিশ্চিত হয়নি। একটু পরে আবার চেষ্টা করুন।"); }
  else if (a === "ad-load") {
    try { let q = CLOUD.db.collection(`${PFX()}_enrollments`).orderBy("created", "desc").limit(30); if (AD.list && AD.last) q = q.startAfter(AD.last); const snap = await q.get(); AD.list = [...(AD.list || []), ...snap.docs.map((d) => [d.id, d.data()])]; AD.last = snap.docs[snap.docs.length - 1] || AD.last; AD.more = snap.size === 30; viewAdmin(); }
    catch (er) { toast("তালিকা আনা যায়নি: " + (er.code || er)); }
  } else if (a === "ad-toggle") { try { const cur = (await adRef(arg).get()).data(); await adRef(arg).update({ active: !cur.active }); await adRefresh(arg); toast("হালনাগাদ হয়েছে"); } catch (er) { toast("কাজটি হয়নি: " + (er.code || er)); } }
  else if (a === "ad-extend") { try { const cur = (await adRef(arg).get()).data(); const base = cur.expires && cur.expires.toMillis() > Date.now() ? cur.expires.toDate() : new Date(); base.setMonth(base.getMonth() + 6); await adRef(arg).update({ expires: firebase.firestore.Timestamp.fromDate(base), active: true }); await adRefresh(arg); toast("মেয়াদ ৬ মাস বাড়ানো হয়েছে"); } catch (er) { toast("কাজটি হয়নি: " + (er.code || er)); } }
  else if (a === "ad-del") { if (t.dataset.sure !== "1") { t.dataset.sure = "1"; t.textContent = "নিশ্চিত?"; return; } try { await adRef(arg).delete(); await adRefresh(arg); toast("মুছে ফেলা হয়েছে"); } catch (er) { toast("কাজটি হয়নি: " + (er.code || er)); } }
});
