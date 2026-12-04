/* English Doctor · Jewel Books PWA · © English Doctor */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const APP = $("#app");
let BOOK = null, CH = null, CUR = 0, TAB = 1;
const K = (k) => BOOK.id + ":" + k;
const store = {
  get(k, d) { try { const v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch (e) {} }
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = (h) => { const d = document.createElement("div"); d.innerHTML = String(h ?? ""); return d.textContent.trim(); };
const img = (n, h = 48, cls = "") => (String(n || "").startsWith("<") ? `<span class="rawimg ${cls}" style="--h:${h}px">${n}</span>` : `<img class="${cls}" src="img/${n}.png" alt="" style="height:${h}px" loading="lazy">`);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------------- unlock codes ---------------- */
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const S1 = "ED-Shahjalal-Sultanate", S2 = "-Jewels-৳2027";
async function sha(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return new Uint8Array(b); }
async function validCode(code) {
  code = String(code || "").toUpperCase().replace(/\s+/g, "").replace(/[–—_]/g, "-");
  const m = code.match(/^([A-Z]{2})-?([A-Z2-9]{4})-?([A-Z2-9]{4})$/);
  if (!m || m[1] !== BOOK.prefix) return false;
  const h = await sha(S1 + S2 + m[1] + m[2]);
  let chk = ""; for (let i = 0; i < 4; i++) chk += AL[h[i] & 31];
  return chk === m[3] ? `${m[1]}-${m[2]}-${m[3]}` : false;
}
let UNLOCKED = false;
async function checkUnlock() { const c = store.get("code", ""); UNLOCKED = !!(c && (await validCode(c))); }
const isFree = (n) => BOOK.free.includes(n);
const canOpen = (n) => UNLOCKED || isFree(n);

/* ---------------- data ---------------- */
const OBF = "EnglishDoctor·JewelBox·2027·৳";
let KEYB = null;
async function deobf(txt) {
  if (!KEYB) KEYB = await sha(OBF);
  const bin = atob(txt.trim()); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) ^ KEYB[i % 32] ^ ((i * 7) & 255);
  return JSON.parse(new TextDecoder().decode(out));
}
async function loadData(name, free) {
  const r = await fetch(`data/${name}.${free ? "json" : "dat"}`);
  if (!r.ok) throw new Error("offline");
  return free ? r.json() : deobf(await r.text());
}

/* ---------------- speech ---------------- */
let VOICE = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  const pref = store.get("voice", "");
  VOICE = vs.find((v) => v.name === pref) || vs.find((v) => /en-GB/i.test(v.lang) && /female|libby|sonia|serena|kate|google uk english female/i.test(v.name)) ||
    vs.find((v) => /en-GB/i.test(v.lang)) || vs.find((v) => /en-US/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, opt = {}) {
  if (!("speechSynthesis" in window)) { toast("এই ডিভাইসে শোনার সুবিধা নেই"); return Promise.resolve(); }
  return new Promise((res) => {
    const u = new SpeechSynthesisUtterance(plain(text).replace(/_{2,}/g, "blank").replace(/…/g, "."));
    if (VOICE) u.voice = VOICE; u.lang = VOICE ? VOICE.lang : "en-GB";
    u.rate = (opt.rate || 1) * store.get("rate", 0.9); u.pitch = opt.pitch || 1;
    u.onend = u.onerror = () => res();
    if (!opt.queue) speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}
async function sayAll(list, opt = {}) {
  speechSynthesis.cancel(); STOP = false;
  for (let i = 0; i < list.length; i++) {
    if (STOP) break;
    const it = list[i]; const el = it.el; el && el.classList.add("speaking");
    await say(it.t, { ...opt, ...(it.o || {}), queue: true });
    el && el.classList.remove("speaking");
    await new Promise((r) => setTimeout(r, it.gap || 250));
  }
}
let STOP = false;
const spk = (t, cls = "") => `<button class="spk ${cls}" data-say="${esc(plain(t))}" aria-label="Listen">🔊</button>`;

/* ---------------- UI helpers ---------------- */
function toast(t) { const d = $("#toast"); d.textContent = t; d.classList.add("on"); clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove("on"), 2600); }
const fit = (html, w = 127) => `<div class="fit"><div class="fitin" style="width:${w}mm">${html}</div></div>`;
function doFit() {
  $$(".fit").forEach((f) => { const i = f.firstElementChild; i.style.zoom = 1; const z = Math.min(f.clientWidth / i.offsetWidth, 1.6); i.style.zoom = z; });
}
window.addEventListener("resize", () => { clearTimeout(window._ft); window._ft = setTimeout(doFit, 150); });

const prog = () => store.get("prog", {});
function markDone(key, v = true) { const p = prog(); if (v) p[key] = 1; else delete p[key]; store.set("prog", p); }
function chapterPct(n) {
  const p = prog(); const keys = Object.keys(p).filter((k) => k.startsWith(`c${n}:`)).length;
  const tot = store.get("tot", {})[n] || 30; return Math.min(100, Math.round((keys / tot) * 100));
}
function sec(key, title, bn, body, opt = {}) {
  const full = `c${CH.num}:${key}`; const done = !!prog()[full];
  return `<section class="card ${opt.cls || ""}" id="s-${key}">
  <h3><span class="ic">${opt.icon || "✦"}</span><span>${title}${bn ? ` <small class="bn">${bn}</small>` : ""}</span></h3>
  <div class="cbody">${body}</div>
  <button class="done ${done ? "on" : ""}" data-done="${full}">${done ? "✓ সম্পন্ন" : "সম্পন্ন হলে চাপ দাও ✓"}</button></section>`;
}
const tag = (n, en, bn) => `<div class="ctag c${n}"><b>${n}</b> Class ${n} · ${en} <span class="bn">(${bn})</span></div>`;

/* ---------------- router ---------------- */
async function route() {
  speechSynthesis && speechSynthesis.cancel && speechSynthesis.cancel(); STOP = true;
  const h = location.hash.replace(/^#\/?/, "") || "";
  const [a, b] = h.split("/");
  window.scrollTo(0, 0);
  try {
    if (a === "ch") await viewChapter(+b);
    else if (a === "review") await viewReview(+b);
    else if (a === "exam") await viewExam();
    else if (a === "unlock") viewUnlock();
    else if (a === "cert") viewCert();
    else if (a === "settings") viewSettings();
    else viewHome();
  } catch (e) {
    console.error(e);
    APP.innerHTML = `<div class="wrap"><div class="card"><h3>দুঃখিত!</h3><p class="bn">এই অংশটি লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো। একবার খুললে পরে অফলাইনেও চলবে।</p><a class="btn" href="#/">← হোম</a></div></div>`;
  }
  doFit();
}
window.addEventListener("hashchange", route);

/* ---------------- home ---------------- */
function viewHome() {
  const p = prog(); const last = store.get("last", null);
  let total = 0, sum = 0;
  const stages = BOOK.stages.map((s) => {
    const chs = s.chapters.map((c) => {
      const pct = chapterPct(c.num); total++; sum += pct; const lock = !canOpen(c.num);
      return `<a class="chap ${lock ? "locked" : ""}" href="#/ch/${c.num}">
        <div class="cnum">${c.num}</div>
        <div class="cimg">${img(c.hero[0], 46)}</div>
        <div class="cinfo"><b>${esc(c.title)}</b><span class="bn">${esc(c.bn)}</span><div class="bar"><i style="width:${pct}%"></i></div></div>
        <div class="cst">${lock ? "🔒" : pct >= 100 ? "⭐" : pct + "%"}</div></a>`;
    }).join("");
    const rv = store.get("rv", {})[s.num];
    return `<div class="stage"><div class="sthd"><span>Stage ${s.num}</span><b>${esc(s.name)}</b><small class="bn">${esc(s.bn)} · ${esc(s.grade)} · বয়স ${esc(s.ages)}</small></div>
      ${chs}
      <a class="chap review ${UNLOCKED ? "" : "locked"}" href="#/review/${s.num}"><div class="cnum">💎</div><div class="cinfo"><b>Revision Fun Fair & Jewel Check ${s.num}</b><span class="bn">রিভিশন ও মূল্যায়ন</span></div><div class="cst">${UNLOCKED ? (rv != null ? rv + "%" : "▶") : "🔒"}</div></a></div>`;
  }).join("");
  const avg = total ? Math.round(sum / total) : 0;
  const ex = BOOK.has_exam ? `<a class="chap review ${UNLOCKED ? "" : "locked"}" href="#/exam"><div class="cnum">🏆</div><div class="cinfo"><b>Grand Jewel Exam</b><span class="bn">চূড়ান্ত পরীক্ষা</span></div><div class="cst">${UNLOCKED ? (store.get("exam", null) ?? "▶") + (store.get("exam", null) != null ? "%" : "") : "🔒"}</div></a>` : "";
  APP.innerHTML = `<header class="hero">
    <div class="htop"><img src="img/logo.png" class="logo" alt=""><div><div class="ht">${esc(BOOK.title)}</div><div class="hs">${esc(BOOK.subtitle)} · ${esc(BOOK.ages)}</div></div>
    <a class="gear" href="#/settings" aria-label="Settings">⚙️</a></div>
    <div class="hline"><img src="img/jemi.png" alt="" style="height:54px"><div><div class="bn" style="font-weight:700">আসসালামু আলাইকুম, রত্নবন্ধু!</div><div class="bn small">মোট অগ্রগতি ${avg}%</div><div class="bar big"><i style="width:${avg}%"></i></div></div></div>
    ${last ? `<a class="btn gold" href="#/ch/${last}">▶ চালিয়ে যাও: Chapter ${last}</a>` : `<a class="btn gold" href="#/ch/1">▶ শুরু করো: Chapter 1</a>`}
    ${UNLOCKED ? "" : `<a class="btn ghost" href="#/unlock">🔓 পুরো বই আনলক করো</a>`}
    <button class="btn ghost" id="installBtn" hidden>📲 অ্যাপটি ইনস্টল করো</button>
  </header>
  <div class="wrap">${stages}
  <div class="stage"><div class="sthd"><span>Finale</span><b>Grand Finale</b><small class="bn">চূড়ান্ত পরীক্ষা ও সনদ</small></div>${ex}
  <a class="chap review" href="#/cert"><div class="cnum">🎓</div><div class="cinfo"><b>My Certificate</b><span class="bn">আমার সনদপত্র</span></div><div class="cst">▶</div></a></div>
  <p class="afoot">© English Doctor · Shahjalal Sultanate (English Doctor)</p></div>`;
  setupInstall();
}

/* ---------------- unlock ---------------- */
function viewUnlock() {
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>পুরো বই আনলক</b></div><div class="wrap">
  <div class="card"><h3><span class="ic">🔓</span>আনলক কোড দাও</h3>
   <p class="bn">Chapter 1 সবার জন্য ফ্রি। বাকি সব অধ্যায়, রিভিশন, Jewel Check ও সনদ খুলতে আনলক কোড লাগবে।</p>
   <input id="code" class="inp" placeholder="${BOOK.prefix}-XXXX-XXXX" autocapitalize="characters" autocomplete="off" value="${esc(store.get("code", ""))}">
   <button class="btn gold" id="go">আনলক করো</button><div id="msg" class="bn"></div></div>
  <div class="card"><h3><span class="ic">🛒</span>কোড কীভাবে পাবে?</h3>
   <ol class="bn list"><li>English Doctor ওয়েবসাইটে যাও এবং বইটি বেছে নাও।</li><li>bKash বা Nagad-এ Send Money করে TrxID দাও।</li><li>যাচাইয়ের পর তোমার আনলক কোড পাঠিয়ে দেওয়া হবে।</li></ol>
   <a class="btn" href="https://englishdoctor.github.io/" target="_blank" rel="noopener">🌐 englishdoctor.github.io</a></div></div>`;
  $("#go").onclick = async () => {
    const c = await validCode($("#code").value);
    if (c) { store.set("code", c); UNLOCKED = true; $("#msg").innerHTML = "✅ আলহামদুলিল্লাহ! পুরো বই খুলে গেছে।"; toast("আনলক সফল!"); setTimeout(() => (location.hash = "#/"), 1200); }
    else $("#msg").innerHTML = "❌ কোডটি সঠিক নয়। আবার দেখে লেখো।";
  };
}
function lockedView(what) {
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>${what}</b></div><div class="wrap"><div class="card center">
  <div style="font-size:56px">🔒</div><h3 style="justify-content:center">এই অংশটি লক করা</h3><p class="bn">পুরো বই খুলতে আনলক কোড দাও।</p><a class="btn gold" href="#/unlock">🔓 আনলক করো</a></div></div>`;
}

/* ---------------- chapter ---------------- */
async function viewChapter(n) {
  const meta = BOOK.stages.flatMap((s) => s.chapters).find((c) => c.num === n);
  if (!meta) { location.hash = "#/"; return; }
  if (!canOpen(n)) { lockedView(`Chapter ${n}`); return; }
  APP.innerHTML = `<div class="wrap"><div class="card center">লোড হচ্ছে…</div></div>`;
  CH = await loadData(`ch${String(n).padStart(2, "0")}`, isFree(n));
  store.set("last", n);
  TAB = +(sessionStorage.getItem("tab" + n) || 1);
  renderChapter();
}
function renderChapter() {
  const n = CH.num;
  const all = BOOK.stages.flatMap((s) => s.chapters).map((c) => c.num); const i = all.indexOf(n);
  const prev = all[i - 1], next = all[i + 1];
  const tabs = [[1, "Class 1", "শিখি"], [2, "Class 2", "অনুশীলন"], [3, "Class 3", "প্রয়োগ"], [4, "Teacher", "শিক্ষক"]]
    .map(([k, a, b]) => `<button class="tab t${k} ${TAB === k ? "on" : ""}" data-tab="${k}">${a}<small class="bn">${b}</small></button>`).join("");
  const body = TAB === 1 ? class1() : TAB === 2 ? class2() : TAB === 3 ? class3() : teacher();
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>Chapter ${n}</b><span class="pct">${chapterPct(n)}%</span></div>
  <div class="tabs">${tabs}</div>
  <div class="wrap">${body}
  <div class="navrow">${prev ? `<a class="btn ghost" href="#/ch/${prev}">← Chapter ${prev}</a>` : "<span></span>"}${TAB < 3 ? `<button class="btn gold" data-tab="${TAB + 1}">Class ${TAB + 1} →</button>` : next ? `<a class="btn gold" href="#/ch/${next}">Chapter ${next} →</a>` : `<a class="btn gold" href="#/">🏠 হোম</a>`}</div></div>`;
  // count sections for progress
  const tot = store.get("tot", {}); const cnt = countSections(); if (tot[n] !== cnt) { tot[n] = cnt; store.set("tot", tot); }
  doFit(); afterRender();
}
function countSections() { const save = TAB; let c = 0; for (const t of [1, 2, 3]) { TAB = t; const d = document.createElement("div"); d.innerHTML = t === 1 ? class1() : t === 2 ? class2() : class3(); c += d.querySelectorAll("[data-done]").length; } TAB = save; return c; }

function opener() {
  const o = CH.opener;
  return `<section class="card opener"><div class="chbadge">CHAPTER ${CH.num}</div>
  <h1 class="chtitle">${CH.title_html}</h1><div class="bnd chbn">${esc(CH.bn_title)}</div><div class="small">${esc(CH.level)}</div>
  ${fit(o.scene, 152)}
  <div class="box goals"><b>In this chapter, I can…</b> <small class="bn">এই অধ্যায় শেষে আমি পারব…</small>${o.goals.map(([e, b]) => `<div>★ ${e} <small class="bn">(${b})</small></div>`).join("")}</div>
  <div class="isl row">${img(o.habit[0], 44)}<div><div class="hd">Our Good Habit</div><div class="bn"><b>${o.habit[1]}</b><br>${o.habit[2]}</div></div></div></section>`;
}
function wrBlock(rows, key) {
  return sec(key, "Oops! Say it right", "ভুল নয়, শুদ্ধ বলি", `<div class="wrlist">${rows.map(([a, b], i) => `<div class="wr"><div class="bad">✗ ${a}</div><button class="reveal" data-reveal>👆 শুদ্ধ রূপ দেখো</button><div class="good hid"><span>✓ ${b}</span>${spk(b)}</div></div>`).join("")}</div>`, { icon: "🩹" });
}
function collBlock(from, key) {
  const rows = CH.coll.slice(from, from + 5);
  const list = rows.map((c, i) => `<div class="coll"><div class="cp"><span>${from + i + 1}. ${c.p}</span>${spk(c.p)}</div><div class="bn cm">${c.bn}</div><div class="eg"><span>${c.ex}</span>${spk(c.ex)}</div><div class="bn small">${c.exbn}</div></div>`).join("");
  const qid = "q" + key;
  return sec(key, `Word Partners & Phrasal Verbs ${from + 1}–${from + 5}`, "শব্দজুটি ও ফ্রেজাল ভার্ব", list + `<div class="mcq" id="${qid}" data-mcq='${esc(JSON.stringify(rows.map((c) => ({ q: c.p, a: plain(c.bn), o: shuffle(CH.coll.filter((x) => x !== c).map((x) => plain(x.bn))).slice(0, 2) }))))}'></div>`, { icon: "🔗" });
}
function presBlock(k, key) {
  const pr = CH.pres[k]; if (!pr) return "";
  const lines = pr.lines.map(([e, b], i) => `<div class="pline" data-line="${i}"><b>${i + 1}.</b><div><div class="pe">${e.replace(/_{2,}/g, '<span class="blank">______</span>')}</div><div class="bn small">${b}</div></div>${spk(e)}</div>`).join("");
  return sec(key, "My Presentation: " + pr.title, pr.bn, `<div class="row" style="justify-content:space-between">${img(pr.img, 56)}<div class="small bn">পড়ো, শোনো, অনুশীলন করো, তারপর নিজের কণ্ঠ রেকর্ড করে শোনো। (${pr.lines.length}টি বাক্য)</div></div>
   <div class="pres">${lines}</div>
   <div class="btnrow"><button class="btn" data-playall>▶ সব শোনো</button><button class="btn ghost" data-stop>■ থামো</button></div>
   <div class="rec" data-rec><button class="btn rec1">🎙️ রেকর্ড শুরু</button><audio controls hidden></audio></div>
   <div class="tips4">😊 Smile · 👀 Look at everyone · 🗣️ Speak clearly · ✋ Use gestures</div>`, { icon: "🎤", cls: "presec" });
}

function class1() {
  const s = CH.song, g = CH.game1, st = CH.story, ph = CH.phonics, sg = CH.sight, isl = CH.islamic;
  let h = tag(1, "Discover", "শিখি ও জানি") + opener();
  h += sec("song", "Warm-up: " + s.title, s.bn, `<div class="song">${img("jemi", 56)}<div>${s.lines.map((l) => `<div class="sl">${l}</div>`).join("")}</div></div>
    <div class="btnrow"><button class="btn" data-sayall=".song .sl">▶ গানটি শোনো</button></div><div class="tip bn">${s.tip}</div>
    <div class="row wrap center">${s.pics.map(([p, l]) => `<div class="center">${img(p, 56)}${l ? `<div class="small">${l}</div>` : ""}</div>`).join("")}</div>`, { icon: "🎵" });
  h += sec("game1", "Game: " + g.title, g.bn, `<div class="row">${img(g.icon, 52)}<div><div class="bn">${g.text}</div><div class="say">${g.say} ${spk(g.say)}</div></div></div>`, { icon: "🎲" });
  h += sec("story", "Story: " + st.title, "গল্প: " + st.bn, `<div class="small bn">শোনো, পড়ো এবং অভিনয় করো।</div>` +
    st.panels.map((p, i) => `<div class="panelwrap">${fit(p.scene, 61)}<div class="cap bn">${p.cap}</div><div class="says">${p.say.map((t) => `<span class="sayline"><span>${t}</span>${spk(t)}</span>`).join("")}</div></div>`).join("") +
    `<div class="btnrow"><button class="btn" data-sayall=".says .sayline">▶ পুরো গল্প শোনো</button></div><div class="tip"><b>Act it out!</b> <span class="bn">${st.act}</span></div>`, { icon: "📖" });
  h += sec("res", CH.resource.title, CH.resource.bn, `<div class="small">${CH.resource.rub}</div>${fit(CH.resource.html)}`, { icon: "🗂️" });
  h += sec("vocab", "Word Box", "শব্দের বাক্স", `<div class="vgrid">${CH.vocab.map((v) => `<div class="vcard" data-say="${esc(v.w + ". " + plain(v.e))}">${img(v.img, 60)}<b>${v.w}</b><span class="bn">${v.pr}</span><span class="bn m">${v.m}</span><span class="eg">${v.e}</span><span class="spkmini">🔊</span></div>`).join("")}</div>
    <div class="qhd">🧩 Word Quiz <small class="bn">ছবি ও অর্থ দেখে সঠিক শব্দটি বাছো</small></div>
    <div class="mcq" data-mcq='${esc(JSON.stringify(shuffle(CH.vocab).slice(0, 6).map((v) => ({ q: `${img(v.img, 54)}<div class="bn">${plain(v.m)}</div>`, a: v.w, o: shuffle(CH.vocab.filter((x) => x !== v).map((x) => x.w)).slice(0, 2), html: 1 }))))}'></div>`, { icon: "📦" });
  if (ph && ph.words && ph.words.length)
    h += sec("phon", `${ph.label}: ${ph.title}`, ph.bn, `<div class="box sky bn">${ph.rule}</div><div class="pgrid">${ph.words.map((w) => `<div class="pcard" data-say="${esc(w.w)}">${img(w.img, 40)}<b>${w.w}</b><small>${w.parts}</small></div>`).join("")}</div><div class="tip"><b>${ph.tiplabel}</b> <span class="bn">${ph.tip}</span></div>`, { icon: "🔤" });
  h += sec("sight", sg.label, sg.bn, sg.label === "Sight Words" ? `<div class="chips">${sg.words.map((w) => `<button class="wchip" data-say="${esc(w)}">${w}</button>`).join("")}</div><div class="sents">${sg.sents.map((x) => `<div><span>• ${x}</span>${spk(x)}</div>`).join("")}</div>` :
    `<div class="ke">${sg.words.map((w, i) => `<div class="kerow"><b>${w}</b><div class="row between" style="width:100%"><span>${sg.sents[i] || ""}</span>${spk(sg.sents[i] || w)}</div></div>`).join("")}</div>`, { icon: "👀" });
  h += collBlock(0, "coll1");
  h += sec("isl", "Islamic Value Spotlight", isl.bn, `<div class="isl"><div class="hd">${isl.hd}</div><div class="ar">${isl.ar}</div>${isl.bn_lines.map((x) => `<div class="bn">${x}</div>`).join("")}<div>"${isl.en}" <small>— ${isl.ref}</small></div><div class="bn small" style="margin-top:6px">${isl.note}</div></div>`, { icon: "🕌" });
  h += wrBlock(CH.wr[0], "wr1");
  h += sec("quick", "Quick Check", "মুখে মুখে উত্তর দাও", `<div class="qgrid">${CH.quick.map((q) => `<div class="qc">${img(q.img, 50)}<div>${q.q}</div><button class="reveal" data-reveal>👆 উত্তর</button><b class="hid good">${q.a} ${spk(q.a)}</b></div>`).join("")}</div>${CH.extra1 ? fit(CH.extra1) : ""}<div class="tip"><b>Do it!</b> <span class="bn">${CH.doit}</span></div>`, { icon: "⚡" });
  h += presBlock(0, "pres1");
  return h;
}
function class2() {
  const gr = CH.grammar, cv = CH.conv, pr = CH.pair, rd = CH.reading;
  let h = tag(2, "Practise", "অনুশীলন করি");
  h += sec("game2", "Game: " + CH.game2[0], CH.game2[1], `<div class="tip bn purple">${CH.game2[2]}</div>`, { icon: "🎲" });
  h += sec("gram", "Grammar Corner: " + gr.title, gr.bn, `${gr.look ? `<div class="box gold look"><b>Look!</b> <small class="bn">লক্ষ করো</small><div class="lk">${gr.look}</div>${gr.look_img ? `<div class="lkimg">${img(gr.look_img, 70)}<span class="bubble2">${gr.look_bub}</span></div>` : ""}</div>` : ""}
    <div class="box rule"><b>Rule</b> <small class="bn">নিয়ম</small><div class="bn">${gr.rule}</div>${fit(gr.formulas.map((f) => `<div class="formula">${f}</div>`).join(""), 100)}<div class="small bn">${gr.note}</div></div>`, { icon: "🧠" });
  h += wrBlock(CH.wr[1], "wr2") .replace("</section>", `<div class="tip gold"><b>Teacher's tip:</b> <span class="bn">${CH.ttip}</span></div></section>`);
  h += sec("conv", "Conversation: " + cv.title, cv.bn, `<div class="conv">${cv.lines.map(([sp, t], i) => { const A = sp === cv.a[0]; return `<div class="msg ${A ? "l" : "r"}" data-who="${A ? "a" : "b"}">${img(A ? cv.a[1] : cv.b[1], 38)}<div class="bub"><b>${sp}</b><div>${t}</div></div>${spk(t)}</div>`; }).join("")}</div>
    <div class="btnrow"><button class="btn" data-conv="all">▶ পুরোটা শোনো</button><button class="btn ghost" data-conv="a">🎭 আমি ${esc(cv.a[0])}</button><button class="btn ghost" data-conv="b">🎭 আমি ${esc(cv.b[0])}</button></div>
    <div class="small bn">রোল-প্লে: তুমি যে চরিত্র নেবে, তার লাইন আসলে থেমে যাবে, তুমি জোরে বলবে।</div>${cv.extra ? fit(cv.extra) : ""}`, { icon: "💬" });
  h += sec("pair", "Pair Work: " + pr.title, pr.bn, `<div class="grid2"><div class="pcardA"><b>Card A</b><ol class="bn">${pr.A.map((x) => `<li>${x}</li>`).join("")}</ol></div><div class="pcardB"><b>Card B</b><ol class="bn">${pr.B.map((x) => `<li>${x}</li>`).join("")}</ol></div></div>${fit(pr.scene)}<div class="says">${pr.say.map((t) => `<span class="sayline"><span>${t}</span>${spk(t)}</span>`).join("")}</div>`, { icon: "👫" });
  h += collBlock(5, "coll2");
  h += CH.practice.map((p) => sec("pr" + p.letter, `Practice ${p.letter}: ${p.title}`, p.bn, `<div class="stars">${"★".repeat(p.stars)}</div>${fit(p.html, 108)}<div class="small bn">ঘরগুলোতে চাপ দিলে লেখা যাবে, chip-এ চাপ দিলে বাছাই হবে।</div><button class="reveal" data-reveal>👀 উত্তর দেখো</button><div class="ans hid">${p.ans}</div>`, { icon: "✏️" })).join("");
  if (rd) {
    h += sec("read", "Read and Answer: " + rd.title, "পড়ো ও উত্তর দাও", `<div class="rd">${img(rd.img, 70)}<div class="rtext">${rd.text}</div></div><div class="btnrow"><button class="btn" data-sayel=".rtext">▶ পাঠটি শোনো</button><button class="btn ghost" data-stop>■</button></div><div class="small">${rd.text.split(/\s+/).length} words</div>
    <div class="qhd">Yes or No? <small class="bn">হ্যাঁ না না?</small></div>${rd.tf.map(([q, a]) => `<div class="tf" data-a="${a}"><span>${q}</span><span><button data-tf="Yes">Yes</button><button data-tf="No">No</button></span></div>`).join("")}
    <div class="qhd">Answer <small class="bn">উত্তর লেখো</small></div>${rd.short.map(([q, a]) => `<div class="sa"><div>${q}</div><textarea class="inp" rows="2"></textarea><button class="reveal" data-reveal>👀 নমুনা উত্তর</button><div class="hid good">${a}</div></div>`).join("")}`, { icon: "📚" });
  }
  h += presBlock(1, "pres2");
  return h;
}
function class3() {
  const nc = CH.nctb, L = CH.listen, w = CH.write, wb = CH.workbook, fz = CH.fun, dd = CH.deed;
  let h = tag(3, "Use & Shine", "প্রয়োগ করি");
  h += collBlock(10, "coll3");
  h += sec("pday", "Presentation Day", "উপস্থাপনার দিন", `<div class="bn">এই অধ্যায়ের তিনটি উপস্থাপনা থেকে একটি বেছে নাও এবং সবার সামনে বলো। বন্ধুরা তিনটি তারা দিয়ে মূল্যায়ন করবে।</div><div class="row around">${CH.check.map(([i, e, b]) => `<div class="center">${img(i, 44)}<div>${e}</div><small class="bn">${b}</small></div>`).join("")}</div>`, { icon: "🌟" });
  h += presBlock(2, "pres3");
  h += wrBlock(CH.wr[2], "wr3");
  h += sec("nctb", "NCTB Link", "স্কুলের বইয়ের সাথে সংযোগ", `<div class="box sky bn"><b>সংযোগ:</b> ${nc.link}<br><b>দক্ষতা:</b> ${nc.skill}</div>${fit(`<div style="font-size:12pt;line-height:1.9">${nc.task}</div>`, 100)}`, { icon: "🏫" });
  if (L && L.rows.length) {
    h += sec("listen", "Listen and Tick", "শুনে সঠিক ছবিতে চাপ দাও", L.rows.map((r, i) => `<div class="lrow" data-ans="${L.ans[i]}"><button class="spk big" data-say="${esc(L.script[i])}">🔊 ${i + 1}</button>${r.map((p, j) => `<button class="lpic" data-j="${j}">${img(p, 50)}</button>`).join("")}</div>`).join(""), { icon: "👂" });
    h += sec("spell", "Spelling Bee", "শুনে বানান লেখো", L.spell.map((s, i) => `<div class="sp" data-w="${esc(s)}"><button class="spk big" data-say="${esc(s)}">🔊 ${i + 1}</button><input class="inp" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn small" data-spell>✓</button></div>`).join(""), { icon: "🐝" });
  }
  const wkey = `w${CH.num}`;
  h += sec("write", "My Writing", "আমার লেখা", `<div class="small">${w.rub}</div><div class="box tmpl">${w.lines.map((x) => `<div>${x}</div>`).join("")}</div>
    <textarea class="inp big" data-save="${wkey}" rows="10" placeholder="এখানে লেখো…">${esc(store.get("wr", {})[wkey] || "")}</textarea>
    <div class="box green small">☐ Capital letter at the start · ☐ Full stop at the end · ☐ Spaces between words · ☐ I read it aloud</div>`, { icon: "📝" });
  h += sec("wb", "Workbook: " + wb.title, wb.bn, `<div class="small">${wb.rub}</div>${fit(wb.html)}<div class="small bn">এই কাজটি খাতায় বা প্রিন্ট করে করো।</div>`, { icon: "📒" });
  const sel = store.get("fun", {})[CH.num] || [];
  h += sec("fun", "Fun Zone: " + fz.title, fz.bn, `<div class="small">${fz.rub}</div><div class="row between">${img("jemi", 40)}<b>START → </b>${img(fz.end, 44)}</div>
    <div class="fgrid">${fz.grid.flat().map((c, i) => `<button class="stone ${c === fz.goal ? "goal" : ""} ${sel.includes(i) ? "sel" : ""}" data-stone="${i}">${c}</button>`).join("")}</div>
    <div class="btnrow"><button class="btn" data-funcheck>✓ পথ যাচাই করো</button><button class="btn ghost" data-funreset>↺</button></div><div class="funmsg bn"></div>
    <div class="tip coral"><b>Class game: ${fz.game[0]}.</b> <span class="bn">${fz.game[1]}</span></div>`, { icon: "🎯" });
  const days = [["Sat", "শনি"], ["Sun", "রবি"], ["Mon", "সোম"], ["Tue", "মঙ্গল"], ["Wed", "বুধ"], ["Thu", "বৃহঃ"], ["Fri", "শুক্র"]];
  const dsel = store.get("deed", {})[CH.num] || [];
  h += sec("deed", "Good Deed Challenge: " + dd.name, "এ সপ্তাহের আমল", `<div class="isl row">${img(dd.icon, 44)}<div class="bn">${dd.text}</div></div><div class="days">${days.map(([e, b], i) => `<button class="day ${dsel.includes(i) ? "on" : ""}" data-day="${i}">★<small>${e}<br>${b}</small></button>`).join("")}</div>`, { icon: "🤲" });
  const fsel = store.get("faces", {})[CH.num] || {};
  h += sec("prog", "My Progress", "আমি কতটা পারি", CH.progress.map(([e, b], i) => `<div class="pg"><div>I can ${e}<br><small class="bn">${b}</small></div><div><button class="face ${fsel[i] === 1 ? "on" : ""}" data-face="${i}:1">😊</button><button class="face ${fsel[i] === 0 ? "on" : ""}" data-face="${i}:0">🙁</button></div></div>`).join(""), { icon: "📈" });
  h += sec("parents", "Parents' Corner", "অভিভাবকদের জন্য", `<ul class="bn plist">${CH.parents.map((x) => `<li>${x}</li>`).join("")}</ul><div class="box gold"><b>Words to use at home</b> <small class="bn">বাসায় যে কথাগুলো বলবেন</small><div>${CH.home}</div></div>`, { icon: "👪" });
  return h;
}
function teacher() {
  const t = CH.teacher, L = CH.listen;
  const pl = t.plan.map((c, i) => `<div class="tplan c${i + 1}"><b>Class ${i + 1} · ${c.length} slides</b><ol>${c.map((x) => `<li>${x}</li>`).join("")}</ol></div>`).join("");
  return `<div class="card"><h3><span class="ic">👩‍🏫</span>For the Teacher <small class="bn">শিক্ষকের পাতা</small></h3>${pl}<div class="tip gold"><b>Timing:</b> <span class="bn">${t.timing}</span></div>
  ${L && L.script.length ? `<div class="box sky"><b>Listening script</b><br>${L.script.map((x, i) => `${i + 1}. ${x}`).join("<br>")}</div>` : ""}</div>
  <div class="card"><h3><span class="ic">🔑</span>Answer Key <small class="bn">উত্তরমালা</small></h3><div class="ans">${t.answers.join("<br>")}${CH.reading ? `<br><b>Read and Answer</b> ${CH.reading.tf.concat(CH.reading.short).map(([q, a], i) => `${i + 1}. ${a}`).join(" ")}` : ""}${L && L.spell.length ? `<br><b>Spelling</b> ${L.spell.join(", ")}` : ""}</div>
  <div class="box green bn"><b>মূল্যায়ন টীকা:</b> ${t.assess}</div></div>`;
}

/* ---------------- interactions ---------------- */
function renderMCQ(el) {
  const items = JSON.parse(el.dataset.mcq); let i = 0, score = 0;
  const show = () => {
    if (i >= items.length) { el.innerHTML = `<div class="mres">🎉 ${score}/${items.length} সঠিক! ${score === items.length ? "MashaAllah!" : ""}<button class="btn small ghost" data-retry>↺ আবার</button></div>`; el.querySelector("[data-retry]").onclick = () => { i = 0; score = 0; show(); }; return; }
    const it = items[i]; const opts = shuffle([it.a, ...it.o]);
    el.innerHTML = `<div class="mq"><div class="mqq">${it.html ? it.q : `<b>${esc(it.q)}</b> ${spk(it.q)}`}</div><div class="mopts">${opts.map((o) => `<button class="mopt ${it.html ? "" : "bn"}">${esc(o)}</button>`).join("")}</div><div class="small">${i + 1}/${items.length}</div></div>`;
    $$(".mopt", el).forEach((b) => (b.onclick = () => {
      const ok = b.textContent === it.a; if (ok) score++;
      b.classList.add(ok ? "ok" : "no"); if (!ok) $$(".mopt", el).find((x) => x.textContent === it.a)?.classList.add("ok");
      if (!it.html && ok) say(it.q);
      if (it.html && ok) say(it.a);
      $$(".mopt", el).forEach((x) => (x.disabled = true)); setTimeout(() => { i++; show(); }, ok ? 800 : 1500);
    }));
  };
  show();
}
let MEDIA = null;
function afterRender() {
  $$(".mcq").forEach(renderMCQ);
  // make practice gaps editable
  $$(".fitin .gap, .fitin .wline").forEach((g) => { g.contentEditable = "true"; g.spellcheck = false; });
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button, .vcard, .pcard, a");
  if (!t) return;
  if (t.dataset.say !== undefined) { say(t.dataset.say); t.classList.add("pulse"); setTimeout(() => t.classList.remove("pulse"), 600); return; }
  if (t.dataset.tab) { TAB = +t.dataset.tab; sessionStorage.setItem("tab" + CH.num, TAB); renderChapter(); window.scrollTo(0, 0); return; }
  if (t.dataset.done) { const on = !t.classList.contains("on"); markDone(t.dataset.done, on); t.classList.toggle("on", on); t.textContent = on ? "✓ সম্পন্ন" : "সম্পন্ন হলে চাপ দাও ✓"; const p = $(".topbar .pct"); if (p) p.textContent = chapterPct(CH.num) + "%"; if (on) toast("⭐ দারুণ! একটি তারা পেলে"); return; }
  if (t.dataset.reveal !== undefined) { const n = t.nextElementSibling; n && n.classList.remove("hid"); t.remove(); return; }
  if (t.dataset.stop !== undefined) { STOP = true; speechSynthesis.cancel(); return; }
  if (t.dataset.sayall) { const card = t.closest(".card"); sayAll($$(t.dataset.sayall, card).map((el) => ({ t: el.textContent.replace("🔊", ""), el }))); return; }
  if (t.dataset.sayel) { const el = $(t.dataset.sayel, t.closest(".card")); const sents = el.textContent.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || [el.textContent]; sayAll(sents.map((s) => ({ t: s, gap: 120 }))); return; }
  if (t.dataset.playall !== undefined) { const card = t.closest(".card"); sayAll($$(".pline", card).map((el) => ({ t: $(".pe", el).textContent, el, gap: 450 }))); return; }
  if (t.dataset.conv) {
    const card = t.closest(".card"); const me = t.dataset.conv;
    sayAll($$(".msg", card).map((el) => { const who = el.dataset.who; const txt = $(".bub div", el).textContent; if (who === me) return { t: " ", el, gap: Math.max(1800, txt.length * 85) }; return { t: txt, el, o: { pitch: who === "a" ? 1.15 : 0.85 }, gap: 300 }; }));
    return;
  }
  if (t.classList.contains("rec1")) {
    const box = t.closest("[data-rec]"); const au = $("audio", box);
    if (MEDIA && MEDIA.state === "recording") { MEDIA.stop(); return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }); const ch = [];
      MEDIA = new MediaRecorder(st); MEDIA.ondataavailable = (ev) => ch.push(ev.data);
      MEDIA.onstop = () => { st.getTracks().forEach((x) => x.stop()); au.src = URL.createObjectURL(new Blob(ch, { type: MEDIA.mimeType || "audio/webm" })); au.hidden = false; t.textContent = "🎙️ আবার রেকর্ড"; t.classList.remove("live"); toast("শুনে দেখো, কেমন হলো!"); };
      MEDIA.start(); t.textContent = "⏹️ রেকর্ড থামাও"; t.classList.add("live");
    } catch (err) { toast("মাইক্রোফোনের অনুমতি দাও"); }
    return;
  }
  if (t.dataset.tf) { const row = t.closest(".tf"); const ok = t.dataset.tf === row.dataset.a; $$("button", row).forEach((b) => (b.disabled = true)); t.classList.add(ok ? "ok" : "no"); if (!ok) $$("button", row).find((b) => b.dataset.tf === row.dataset.a).classList.add("ok"); return; }
  if (t.classList.contains("lpic")) { const row = t.closest(".lrow"); const ok = +t.dataset.j === +row.dataset.ans; $$(".lpic", row).forEach((b) => (b.disabled = true)); t.classList.add(ok ? "ok" : "no"); if (!ok) $$(".lpic", row)[row.dataset.ans].classList.add("ok"); return; }
  if (t.dataset.spell !== undefined) { const row = t.closest(".sp"); const inp = $("input", row); const ok = inp.value.trim().toLowerCase().replace(/[’']/g, "'") === row.dataset.w.toLowerCase().replace(/[’']/g, "'"); inp.classList.toggle("ok", ok); inp.classList.toggle("no", !ok); if (!ok) toast("ঠিক বানান: " + row.dataset.w); else say("Well done!"); return; }
  if (t.dataset.stone) { t.classList.toggle("sel"); const f = store.get("fun", {}); f[CH.num] = $$(".stone.sel").map((b) => +b.dataset.stone); store.set("fun", f); return; }
  if (t.dataset.funreset !== undefined) { $$(".stone").forEach((b) => b.classList.remove("sel", "ok", "no")); const f = store.get("fun", {}); delete f[CH.num]; store.set("fun", f); $(".funmsg").textContent = ""; return; }
  if (t.dataset.funcheck !== undefined) {
    const path = CH.fun.path.map((x) => x.toLowerCase()); const goal = (CH.fun.goal || "").toLowerCase();
    const want = new Set(path.filter((x) => x && x !== goal && x !== "start"));
    let good = 0, bad = 0;
    $$(".stone").forEach((b) => { const txt = b.textContent.trim().toLowerCase(); b.classList.remove("ok", "no"); if (b.classList.contains("goal")) return; const inP = want.has(txt); if (b.classList.contains("sel")) { if (inP) { b.classList.add("ok"); good++; } else { b.classList.add("no"); bad++; } } });
    const msg = $(".funmsg"); if (good === want.size && !bad) { msg.innerHTML = "🎉 অসাধারণ! পথ পুরোপুরি ঠিক!"; say("Excellent!"); } else msg.innerHTML = `✓ ${good}/${want.size} সঠিক${bad ? ` · ✗ ${bad}টি ভুল ঘর` : ""}। আবার চেষ্টা করো!`;
    return;
  }
  if (t.dataset.day) { t.classList.toggle("on"); const d = store.get("deed", {}); d[CH.num] = $$(".day.on").map((b) => +b.dataset.day); store.set("deed", d); if (t.classList.contains("on")) toast("মাশাআল্লাহ! ⭐"); return; }
  if (t.dataset.face) { const [i, v] = t.dataset.face.split(":").map(Number); const f = store.get("faces", {}); f[CH.num] = f[CH.num] || {}; f[CH.num][i] = v; store.set("faces", f); $$(`[data-face^="${i}:"]`).forEach((b) => b.classList.toggle("on", b === t)); return; }
});
document.addEventListener("click", (e) => { const c = e.target.closest(".fitin .chip"); if (c) c.classList.toggle("picked"); });
document.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.save) { const w = store.get("wr", {}); w[t.dataset.save] = t.value; store.set("wr", w); } });

/* ---------------- review / jewel check ---------------- */
async function viewReview(st) {
  if (!UNLOCKED) { lockedView("Jewel Check"); return; }
  const R = await loadData(`r${st}`, false);
  const words = R.words.map(([p, w], i) => `<div class="jw" data-w="${esc(w)}">${img(p, 54)}<input class="inp" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${"_ ".repeat(Math.min(w.length, 10))}"></div>`).join("");
  const gq = R.gq.map((q, i) => `<div class="gq" data-a="${esc(q.ans)}">${i + 1}. ${q.pre} ${q.o.map((o) => `<button class="gopt">${o}</button>`).join(" / ")} ${q.post}</div>`).join("");
  const tf = R.tf.map(([q, a]) => `<div class="tf" data-a="${a}"><span>${q}</span><span><button data-tf="Yes">Yes</button><button data-tf="No">No</button></span></div>`).join("");
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>Stage ${st} · Chapters ${R.range}</b></div><div class="wrap">
  <section class="card"><h3><span class="ic">🎡</span>Revision Fun Fair ${st} <small class="bn">রিভিশন মেলা</small></h3>
   <div class="qhd">Word Wall</div><div class="wall">${R.wall.map(([t, w, p]) => `<div class="wl">${img(p, 40)}<b>${t}</b><div>${w.split(",").map((x) => `<button class="wchip sm" data-say="${esc(x.trim())}">${x.trim()}</button>`).join("")}</div></div>`).join("")}</div>
   <div class="qhd">Grammar Garden</div>${R.gg.map(([c, g, e]) => `<div class="gg"><b>${c}</b> ${g}<div class="eg"><span>${e}</span>${spk(e)}</div></div>`).join("")}
   <div class="qhd">Fair Games</div><ol class="bn">${R.games.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join("")}</ol>
   <div class="qhd">Speaking Circle</div><div class="box gold">${R.speak}</div></section>
  <section class="card"><h3><span class="ic">💎</span>Jewel Check ${st} <small class="bn">মূল্যায়ন</small></h3>
   <div class="qhd">A. Look and write <small class="bn">ছবি দেখে শব্দ লেখো (১০)</small></div><div class="jwords">${words}</div>
   <div class="qhd">B. Choose the correct word <small class="bn">সঠিক শব্দ বাছো (১৫)</small></div>${gq}
   <div class="qhd">C. Read and answer <small class="bn">পড়ো ও উত্তর দাও (৫)</small></div><div class="rd">${img(R.read_img, 60)}<div class="rtext">${R.read}</div></div><div class="btnrow"><button class="btn" data-sayel=".rtext">▶ শোনো</button></div>${tf}
   <div class="qhd">D. Writing</div><div class="bn">${R.write_title}</div><textarea class="inp big" rows="7"></textarea>
   <div class="qhd">E. Speaking <small class="bn">শিক্ষক / অভিভাবকের সামনে বলো</small></div>${R.tasks.map(([a, b]) => `<label class="chk"><input type="checkbox"> ${a} <small class="bn">${b}</small></label>`).join("")}
   <button class="btn gold" id="score">✓ নম্বর দেখো</button><div id="res" class="mres hid"></div></section></div>`;
  $$(".gq").forEach((row) => $$(".gopt", row).forEach((b) => (b.onclick = () => { $$(".gopt", row).forEach((x) => x.classList.remove("picked")); b.classList.add("picked"); })));
  $("#score").onclick = () => {
    let a = 0, b = 0, c = 0;
    $$(".jw").forEach((x) => { const ok = $("input", x).value.trim().toLowerCase() === x.dataset.w.toLowerCase(); a += ok; $("input", x).classList.toggle("ok", ok); $("input", x).classList.toggle("no", !ok); if (!ok) $("input", x).placeholder = x.dataset.w; });
    $$(".gq").forEach((x) => { const p = $(".gopt.picked", x); const ok = p && p.textContent.trim() === x.dataset.a; b += !!ok; $$(".gopt", x).forEach((o) => { o.classList.remove("ok", "no"); if (o.textContent.trim() === x.dataset.a) o.classList.add("ok"); else if (o === p) o.classList.add("no"); }); });
    $$(".tf .ok").forEach((x) => { if (x.dataset.tf === x.closest(".tf").dataset.a && !x.closest(".tf").querySelector(".no")) c++; });
    const tot = R.words.length + R.gq.length + R.tf.length; const pct = Math.round(((a + b + c) / tot) * 100);
    const rv = store.get("rv", {}); rv[st] = Math.max(rv[st] || 0, pct); store.set("rv", rv);
    const r = $("#res"); r.classList.remove("hid"); r.innerHTML = `A ${a}/${R.words.length} · B ${b}/${R.gq.length} · C ${c}/${R.tf.length}<br><b style="font-size:22px">${pct}%</b> ${pct >= 90 ? "💎 Diamond Jewel!" : pct >= 75 ? "🥇 Gold Jewel!" : pct >= 60 ? "🥈 Silver Jewel!" : "🌱 Keep Growing!"}`;
    r.scrollIntoView({ behavior: "smooth" });
  };
}

/* ---------------- grand exam (book 2) ---------------- */
async function viewExam() {
  if (!UNLOCKED) { lockedView("Grand Jewel Exam"); return; }
  const X = await loadData("exam", false);
  const m = X.match.map(([w, d], i) => `<div class="gq" data-a="${esc(d)}"><b>${i + 1}. ${w}</b> ${spk(w)}<div>${shuffle(X.match.map((z) => z[1])).slice(0, 6).filter((v, k, arr) => arr.indexOf(v) === k).map((o) => `<button class="gopt">${o}</button>`).join(" ")}</div></div>`).join("");
  const gq = X.gq.map(([p, a, b, post, ans], i) => `<div class="gq" data-a="${esc(ans)}">${i + 1}. ${p} <button class="gopt">${a}</button> / <button class="gopt">${b}</button> ${post}</div>`).join("");
  const tf = X.tf.map(([q, a]) => `<div class="tf" data-a="${a}"><span>${q}</span><span><button data-tf="Yes">Yes</button><button data-tf="No">No</button></span></div>`).join("");
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>Grand Jewel Exam</b></div><div class="wrap"><section class="card"><h3><span class="ic">🏆</span>Grand Jewel Exam <small class="bn">চূড়ান্ত পরীক্ষা · অধ্যায় ১–১৮</small></h3>
  <div class="bn small">শুরুতে বিসমিল্লাহ বলো। লেখার অংশ শিক্ষক বা অভিভাবক মূল্যায়ন করবেন।</div>
  <div class="qhd">A. Match the meanings</div>${m}<div class="qhd">B. Grammar</div>${gq}
  <div class="qhd">C. ${X.read_title}</div><div class="rtext box">${X.read}</div><div class="btnrow"><button class="btn" data-sayel=".rtext">▶ শোনো</button></div>${tf}
  <div class="qhd">D. Writing</div>${X.write.map((w) => `<div class="bn">• ${w}</div>`).join("")}<textarea class="inp big" rows="8"></textarea>
  <button class="btn gold" id="score">✓ নম্বর দেখো</button><div id="res" class="mres hid"></div></section></div>`;
  $$(".gq").forEach((row) => $$(".gopt", row).forEach((b) => (b.onclick = () => { $$(".gopt", row).forEach((x) => x.classList.remove("picked")); b.classList.add("picked"); })));
  $("#score").onclick = () => {
    let s = 0; const tot = X.match.length + X.gq.length + X.tf.length;
    $$(".gq").forEach((x) => { const p = $(".gopt.picked", x); const ok = p && p.textContent.trim() === x.dataset.a; s += !!ok; $$(".gopt", x).forEach((o) => { o.classList.remove("ok", "no"); if (o.textContent.trim() === x.dataset.a) o.classList.add("ok"); else if (o === p) o.classList.add("no"); }); });
    $$(".tf .ok").forEach((x) => { if (x.dataset.tf === x.closest(".tf").dataset.a && !x.closest(".tf").querySelector(".no")) s++; });
    const pct = Math.round((s / tot) * 100); store.set("exam", Math.max(store.get("exam", 0), pct));
    const r = $("#res"); r.classList.remove("hid"); r.innerHTML = `<b style="font-size:22px">${pct}%</b> ${level(pct)}<br><a class="btn" href="#/cert">🎓 সনদ দেখো</a>`;
  };
}
const level = (p) => (p >= 90 ? "💎 Diamond Jewel" : p >= 75 ? "🥇 Gold Jewel" : p >= 60 ? "🥈 Silver Jewel" : "🌱 Rising Jewel");

/* ---------------- certificate ---------------- */
function viewCert() {
  const all = BOOK.stages.flatMap((s) => s.chapters);
  const doneCh = all.filter((c) => chapterPct(c.num) >= 60).length;
  const rv = store.get("rv", {}); const rvs = BOOK.stages.map((s) => rv[s.num]).filter((x) => x != null);
  const score = BOOK.has_exam ? store.get("exam", null) : rvs.length === BOOK.stages.length ? Math.round(rvs.reduce((a, b) => a + b, 0) / rvs.length) : null;
  const ready = UNLOCKED && doneCh === all.length && score != null;
  const name = store.get("name", "");
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>My Certificate</b></div><div class="wrap">
  <div class="card"><h3><span class="ic">🎓</span>সনদের শর্ত</h3>
   <div class="bn">✔ সব অধ্যায় অন্তত ৬০% সম্পন্ন: <b>${doneCh}/${all.length}</b><br>✔ ${BOOK.has_exam ? "Grand Jewel Exam দেওয়া" : "সব Jewel Check দেওয়া"}: <b>${score != null ? "হ্যাঁ (" + score + "%)" : "এখনো না"}</b></div>
   ${ready ? `<input class="inp" id="nm" placeholder="তোমার নাম (ইংরেজিতে)" value="${esc(name)}"><button class="btn gold" id="mk">🎓 সনদ তৈরি করো</button>` : `<div class="tip bn">শর্তগুলো পূরণ হলে এখানে তোমার নামে সনদ তৈরি হবে, ইনশাআল্লাহ!</div>`}</div>
  <div id="cert"></div></div>`;
  const mk = () => {
    const nm = ($("#nm").value || "").trim(); if (!nm) { toast("নাম লেখো"); return; } store.set("name", nm);
    const d = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    $("#cert").innerHTML = `<div class="certbox" id="certbox"><div class="cin">
      <div class="row center" style="gap:18px">${img("gem", 46)}<img src="img/logo.png" style="height:80px;border-radius:50%">${img("trophy", 46)}</div>
      <div class="ck">${esc(BOOK.title.toUpperCase())}</div><div class="ct">Certificate of <span>Achievement</span></div><div class="bnd ctb">কৃতিত্বের সনদ</div>
      <div>This is to certify that</div><div class="cn">${esc(nm)}</div>
      <div>has successfully completed<br><b>${esc(BOOK.title)}</b> · ${esc(BOOK.subtitle)}<br>${all.length} chapters · ${esc(BOOK.ages)}</div>
      <div class="cl">${level(score)} · ${score}%</div><div class="small">Date: ${d}</div>
      <div class="sig"><div><i></i>Parent / Teacher</div><div><i></i>Shahjalal Sultanate<br><small>English Doctor · Author</small></div></div>
      <div class="small">© English Doctor</div></div></div><div class="btnrow"><button class="btn" onclick="window.print()">🖨️ প্রিন্ট / PDF</button></div>`;
    say("Congratulations, " + nm + "! Keep shining!");
  };
  if (ready) { $("#mk").onclick = mk; if (name) mk(); }
}

/* ---------------- settings ---------------- */
function viewSettings() {
  const vs = ("speechSynthesis" in window) ? speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)) : [];
  APP.innerHTML = `<div class="topbar"><a href="#/" class="back">←</a><b>Settings</b></div><div class="wrap">
  <div class="card"><h3><span class="ic">🔊</span>কণ্ঠ ও গতি</h3>
   <select id="vc" class="inp">${vs.map((v) => `<option ${VOICE && v.name === VOICE.name ? "selected" : ""}>${esc(v.name)}</option>`).join("") || "<option>Default</option>"}</select>
   <label class="bn">গতি: <input type="range" id="rt" min="0.6" max="1.2" step="0.05" value="${store.get("rate", 0.9)}"></label><button class="btn" id="tst">▶ পরীক্ষা করো</button></div>
  <div class="card"><h3><span class="ic">📥</span>অফলাইন</h3><div class="bn small">সব অধ্যায় ও ছবি একবারে ডাউনলোড করে রাখো, যাতে ইন্টারনেট ছাড়াও চলে।</div><button class="btn" id="dl">📥 সব ডাউনলোড করো</button><div id="dlm" class="bn small"></div></div>
  <div class="card"><h3><span class="ic">🔓</span>আনলক</h3><div class="bn">${UNLOCKED ? "✅ পুরো বই খোলা আছে (" + esc(store.get("code", "")) + ")" : "এখন শুধু Chapter 1 খোলা।"}</div>${UNLOCKED ? "" : `<a class="btn gold" href="#/unlock">আনলক করো</a>`}</div>
  <div class="card"><h3><span class="ic">♻️</span>অগ্রগতি মুছে ফেলো</h3><button class="btn ghost" id="rs">সব অগ্রগতি মুছে দাও</button></div>
  <p class="afoot">${esc(BOOK.title)} · © English Doctor<br>Shahjalal Sultanate (English Doctor)</p></div>`;
  $("#vc").onchange = (e) => { store.set("voice", e.target.value); pickVoice(); };
  $("#rt").oninput = (e) => store.set("rate", +e.target.value);
  $("#tst").onclick = () => say("Assalamu Alaikum! Welcome to " + BOOK.title + ".");
  $("#rs").onclick = () => { if (confirm("সব অগ্রগতি মুছে যাবে। নিশ্চিত?")) { ["prog", "tot", "fun", "deed", "faces", "wr", "rv", "exam", "last"].forEach((k) => localStorage.removeItem(K(k))); toast("মুছে ফেলা হয়েছে"); } };
  $("#dl").onclick = async () => {
    const m = $("#dlm"); const list = await (await fetch("data/assets.json")).json(); let n = 0;
    const c = await caches.open(CACHE); for (const u of list) { try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (e) {} n++; if (n % 10 === 0) m.textContent = `${n}/${list.length}…`; }
    m.textContent = "✅ সব ডাউনলোড হয়েছে। এখন অফলাইনেও চলবে।";
  };
}

/* ---------------- install ---------------- */
let DEFER = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); DEFER = e; setupInstall(); });
function setupInstall() {
  const b = $("#installBtn"); if (!b) return;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (DEFER || ios) { b.hidden = false; b.onclick = async () => { if (DEFER) { DEFER.prompt(); await DEFER.userChoice; DEFER = null; b.hidden = true; } else toast("Safari-তে Share ⬆️ চেপে \"Add to Home Screen\" দাও"); }; }
}

/* ---------------- boot ---------------- */
let CACHE = "jewels";
(async function boot() {
  BOOK = await (await fetch("data/index.json")).json();
  CACHE = BOOK.id + "-v1";
  document.documentElement.dataset.book = BOOK.id;
  await checkUnlock();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  route();
})();
