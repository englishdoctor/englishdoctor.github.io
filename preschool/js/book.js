// The book: welcome, the home with the four worlds, a world's pages, and the page viewer that shows each
// page exactly as designed and makes it interactive: tap a word to hear it, tap a dashed "লিখি" box to trace
// the letter, tap "আমি পেরেছি!" to earn the page's stars.
import { registerRoutes, on, onInput, ls, render, go, toast, update, P, speak, stopSpeaking, scriptOf, totalStars, pageStars, awardPage,
  currentStreak, esc, bn, icon, openModal, closeModal } from './core.js';
import { D, SECTIONS, pageOpen, sectionPages, sectionOf, isUnlocked, FREE_PAGES } from './data.js';
import { screen, stars, btn, pbar, friend, FRIENDS, celebrate } from './ui.js';
import { openTrace } from './trace.js';

const doneIn = (id) => sectionPages(id).filter((p) => pageStars(p.n) > 0).length;
export const nextPage = () => {
  const order = [...D.pages].sort((a, b) => a.n - b.n);
  return order.find((p) => pageOpen(p.n) && !pageStars(p.n) && p.n > 5) || order.find((p) => pageOpen(p.n) && !pageStars(p.n)) || null;
};

// ---- welcome -------------------------------------------------------------------------------------
function welcome() {
  const w = ls('welcome', () => ({ name: '', avatar: 'rafi' }));
  return `<div class="welcome">
    <img class="w-cover" src="img/cover.webp" alt="প্রি স্কুল গাইড বইয়ের প্রচ্ছদ" width="300" height="424">
    <h1><span class="c1">প্রি</span> <span class="c2">স্কুল</span> <span class="c3">গাইড</span></h1>
    <p class="w-sub">খেলতে খেলতে শিখি! <span class="en">Learn while you play!</span></p>
    <div class="card w-card">
      <label class="field"><span>সোনামণির নাম</span><input data-input="w-name" value="${esc(w.name)}" placeholder="যেমন: আয়ান" autocomplete="off"></label>
      <p class="label">কোন বন্ধুর সাথে খেলবে?</p>
      <div class="pick">${['rafi', 'mimi', 'tuni'].map((k) => `<button class="pick-f ${w.avatar === k ? 'on' : ''}" data-act="w-av" data-arg="${k}">${friend(k)}<b>${FRIENDS[k].name}</b></button>`).join('')}</div>
      <button class="btn big wide go-btn" data-act="w-start">চলো শুরু করি! ▶</button>
    </div>
    <p class="small muted center">প্লে, নার্সারি ও কেজি শিশুদের জন্য · লেখক: শাহজালাল সালতানাত (ইংলিশ ডক্টর)</p>
  </div>`;
}
onInput('w-name', (v) => { ls('welcome', () => ({})).name = v; });
on('w-av', (k) => { ls('welcome', () => ({})).avatar = k; speak(`আমি ${FRIENDS[k].name}`); render(); });
on('w-start', () => {
  const w = ls('welcome', () => ({}));
  update((p) => ({ ...p, onboarded: true, child: { name: (w.name || '').trim(), avatar: w.avatar || 'rafi' } }));
  speak(`স্বাগতম${w.name ? `, ${w.name}` : ''}! চলো, খেলতে খেলতে শিখি!`);
});

// ---- home ----------------------------------------------------------------------------------------
function home() {
  const nx = nextPage();
  const name = P.child.name;
  const worlds = SECTIONS.filter((s) => s.id !== 'start');
  return `<header class="kid-hero">
      <div class="kh-av" data-act="say" data-arg="${esc(`হ্যালো${name ? ` ${name}` : ''}! আমি ${FRIENDS[P.child.avatar]?.name || 'রাফি'}`)}">${friend(P.child.avatar || 'rafi')}</div>
      <div class="grow"><p class="kh-hi">হ্যালো${name ? `, ${esc(name)}` : ''}!</p><h1>আজ কী শিখবে?</h1></div>
      <a class="kh-stars" href="#/stars"><b>★ ${bn(totalStars())}</b><small>তারকা</small></a>
    </header>
    <main class="content">
      ${nx ? `<a class="next-card" href="#/page/${nx.n}" style="--c:${sectionOf(nx.n).color}">
        <img src="img/thumbs/p${nx.n}.webp" alt="" width="84" height="119"><div class="grow"><small>পরের পাতা · পৃষ্ঠা ${bn(nx.n)}</small><b>${esc(nx.title)}</b><span class="go-pill">▶ খুলি</span></div></a>` : ''}
      <div class="worlds">${worlds.map((s) => {
        const pages = sectionPages(s.id);
        return `<a class="world" href="#/world/${s.id}" style="--c:${s.color};--k:${s.ink}"><span class="w-ic">${s.icon}</span>
          <b>${s.name}</b>${pbar(doneIn(s.id) / pages.length)}<small>${bn(doneIn(s.id))}/${bn(pages.length)} পাতা</small></a>`;
      }).join('')}</div>
      <a class="game-banner" href="#/games">${friend('tuni')}<div class="grow"><b>খেলার মাঠ</b><small>শুনে খুঁজি, ছবি মিলাই, গুনি, জোড়া মিলাই…</small></div><span class="go-pill">▶</span></a>
      <a class="start-row" href="#/world/start">☀️ শুরুর কথা: প্রচ্ছদ, অভিভাবকের পাতা, বন্ধুদের সাথে পরিচয়</a>
      ${currentStreak() > 1 ? `<p class="streak">🔥 টানা ${bn(currentStreak())} দিন শিখছ!</p>` : ''}
    </main>`;
}

function world(id) {
  const s = SECTIONS.find((x) => x.id === id);
  if (!s) return home();
  const pages = sectionPages(id);
  const body = `<div class="w-head" style="--c:${s.color};--k:${s.ink}"><span class="w-ic">${s.icon}</span><div><b>${s.name}</b><small>পৃষ্ঠা ${bn(s.from)}–${bn(s.to)} · ${bn(doneIn(id))}/${bn(pages.length)} শেষ</small></div></div>
    <div class="thumbs">${pages.map((p) => {
      const open = pageOpen(p.n);
      return `<a class="thumb ${open ? '' : 'locked'}" href="#/page/${p.n}"><span class="t-img"><img src="img/thumbs/p${p.n}.webp" alt="" loading="lazy" width="240" height="340">${open ? '' : `<span class="t-lock">${icon('lock')}</span>`}</span>
        <span class="t-n">${bn(p.n)}</span><small>${esc(p.title)}</small>${open ? stars(pageStars(p.n)) : ''}</a>`;
    }).join('')}</div>`;
  return screen({ title: s.name, backTo: '#/home', body });
}

// ---- page viewer ---------------------------------------------------------------------------------
function pageView(nStr) {
  const n = Number(nStr);
  const p = D.page[n];
  if (!p) return home();
  const s = sectionOf(n);
  const prev = n > 1 ? n - 1 : null;
  const next = n < 100 ? n + 1 : null;
  const nav = `<div class="pnav">${prev ? `<a class="round-btn big" href="#/page/${prev}" data-replace aria-label="আগের পাতা">${icon('prev')}</a>` : '<span></span>'}
    <span class="p-num">পৃষ্ঠা ${bn(n)}/১০০ ${pageStars(n) ? stars(pageStars(n)) : ''}</span>
    ${next ? `<a class="round-btn big" href="#/page/${next}" data-replace aria-label="পরের পাতা">${icon('next')}</a>` : '<span></span>'}</div>`;
  let body;
  if (!pageOpen(n) || !p.html) {
    body = `<div class="locked-page"><img src="img/thumbs/p${n}.webp" alt="" width="240" height="340"><span class="lp-lock">${icon('lock')}</span></div>
      <div class="card center ask"><p class="title">এই পাতাটি পুরো বইয়ে আছে</p><p class="small">বাবা-মাকে দেখাও, তাঁরা খুলে দিতে পারবেন।</p>
      <button class="btn wide" data-act="ask-parent">👪 বাবা-মাকে ডাকি</button></div>`;
  } else {
    body = `<div class="page-wrap" id="pw"><div class="page" id="pg" data-n="${n}">${p.html}</div></div>
      <p class="hint">👆 যেকোনো লেখায় ছুঁয়ে শোনো · <b>লিখি</b> ঘরে ছুঁয়ে আঙুলে লেখো · <b>আমি পেরেছি!</b> ছুঁয়ে তারকা নাও</p>`;
  }
  return screen({ title: p.title, backTo: `#/world/${s.id}`, body: nav + body + nav, cls: 'page-screen' });
}
export function fitPage() {
  const w = document.getElementById('pw');
  const pg = document.getElementById('pg');
  if (!w || !pg) return;
  const k = Math.min(1, w.clientWidth / 794);
  pg.style.transform = `scale(${k})`;
  w.style.height = `${1123 * k}px`;
}
window.addEventListener('resize', fitPage);

// Tap-to-hear, tracing and stars on the book page itself.
const LETTER = (ch) => D.bnLetters.find((x) => x.letter === ch) || D.enLetters.find((x) => x.letter === ch || x.letter[0] === ch) || null;
document.addEventListener('click', (e) => {
  const pg = e.target.closest('#pg');
  if (!pg) return;
  const n = Number(pg.dataset.n);
  let el = e.target.closest('div,span,b,p') || e.target;
  // "আমি পেরেছি!" box: the page's stars.
  const done = [...pg.querySelectorAll('div')].find((d) => d.textContent.trim() === 'আমি পেরেছি!');
  if (done && done.parentElement.contains(e.target)) {
    awardPage(n, 3);
    celebrate('তিনটি তারকা পেলে!', 3);
    return;
  }
  // Dashed writing boxes: trace the letter.
  const box = e.target.closest('span');
  if (box && /dashed/.test(box.getAttribute('style') || '') && box.textContent.trim().length <= 3 && box.textContent.trim()) {
    openTrace(box.textContent.trim());
    return;
  }
  // Pictures say their name.
  const svg = e.target.closest('svg[aria-label]');
  if (svg) { say(svg.getAttribute('aria-label')); flash(svg); return; }
  if (el.textContent.trim().length > 200) el = e.target;
  let t = (el?.innerText || '').trim();
  if (!t) return;
  if (t.length <= 3) {
    const L = LETTER(t);
    if (L) t = L.word && scriptOf(t) === 'bn' ? `${L.letter}। ${L.letter}-তে ${L.word}` : `${t[0]}. ${t[0]} for ${L.word}`;
    const A = D.arLetters.find((x) => x.letter === t);
    if (A) t = A.name;
  }
  say(t);
  flash(el);
});
function say(t) { if (!speak(t)) toast(scriptOf(t) === 'ar' ? 'এই ফোনে আরবি কণ্ঠ নেই' : 'এই ফোনে বাংলা কণ্ঠ নেই; বড়দের পাতায় দেখো'); }
function flash(el) { el.classList?.add('tapped'); setTimeout(() => el.classList?.remove('tapped'), 600); }

// Swipe between pages.
let touch = null;
document.addEventListener('touchstart', (e) => { if (e.target.closest('#pg')) touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch[0];
  const dy = e.changedTouches[0].clientY - touch[1];
  touch = null;
  if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)) {
    const n = Number(location.hash.split('/')[2]);
    const to = dx < 0 ? n + 1 : n - 1;
    if (to >= 1 && to <= 100) { history.replaceState(null, '', `#/page/${to}`); render(); }
  }
}, { passive: true });

registerRoutes({ welcome, home, world, page: pageView });
