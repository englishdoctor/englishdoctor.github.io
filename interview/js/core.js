// App shell: progress store, hash router, rendering, event delegation, dialogs, speech, recording, icons.
// Plain ES modules, no framework or build step, like the other English Doctor apps.

// ---- helpers -----------------------------------------------------------------------------------
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const bn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** The deck's yellow-highlighted words are stored as {word}; show them as <mark>. */
export const hl = (s) => esc(s).replace(/\{([^}]*)\}/g, '<mark>$1</mark>');
export const plain = (s) => String(s ?? '').replace(/[{}]/g, '');
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (a, n) => shuffle(a).slice(0, n);
export const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

// ---- icons (Material Symbols shapes, inline so the app works offline) --------------------------
const IC = {
  home: 'M4 21V9l8-6 8 6v12h-6v-7h-4v7Z',
  book: 'M21 5c-1.1-.35-2.3-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1Zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5Z',
  bolt: 'M11 21h-1l1-7H7.5c-.88 0-.33-.75-.31-.78C8.48 10.94 10.42 7.54 13.01 3h1l-1 7h3.51c.4 0 .62.19.4.66C12.97 17.55 11 21 11 21Z',
  person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20Z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19Zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14Z',
  speaker: 'M3 9v6h4l5 5V4L7 9Zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02ZM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77Z',
  mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3Zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72Z',
  check: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8Z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2Zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2Zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1Z',
  arrow: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8Z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12Z',
  play: 'M8 5v14l11-7Z',
  stop: 'M6 6h12v12H6Z',
  chat: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2Z',
  copy: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12Zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2Zm0 16H8V7h11Z',
  timer: 'M15 1H9v2h6Zm-4 13h2V8h-2Zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0 0 12 4a9 9 0 1 0 9 9c0-2.12-.74-4.07-1.97-5.61ZM12 20a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z',
  work: 'M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2Zm-6 0h-4V4h4Z',
  replay: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8Z',
  star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21Z',
  heart: 'm12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54Z',
  heartOff: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3Zm-4.4 15.55-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05Z',
  download: 'M19 9h-4V3H9v6H5l7 7Zm-14 9v2h14v-2Z',
  next: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6Z',
  prev: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12Z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61ZM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6Z',
};
export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[name]}"/></svg>`;

// ---- progress store (localStorage; synced to the account after login, see cloud.js) ------------
const KEY = 'interview.progress.v1';
const DEFAULT_SETTINGS = { theme: 'light', fontScale: 1, rate: 0.95, accent: 'US', answerLang: 'en' };
const fresh = () => ({
  onboarded: false, name: '', target: { sector: '', role: '', date: '' },
  xp: 0, streak: 0, bestStreak: 0, lastActiveDay: 0, todayDay: 0, todayCount: 0,
  seen: {}, // slide number → 1
  days: {}, // day → { done, quiz }
  qa: {}, // question id → { tries, best (1–5), last }
  mocks: [], // { at, sector, score, crit: [1–5 × 10] }
  homework: {}, fav: [], tools: {},
  settings: { ...DEFAULT_SETTINGS },
});
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = { ...fresh(), ...JSON.parse(raw) }; p.settings = { ...DEFAULT_SETTINGS, ...p.settings }; return p; }
  } catch { /* private mode or damaged: start fresh */ }
  return fresh();
}
export let P = load();
const listeners = new Set();
export const subscribe = (f) => listeners.add(f);
function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* storage blocked */ } }
export function update(fn, { render: r = true } = {}) {
  P = fn(P);
  save();
  listeners.forEach((f) => f({ render: r }));
}
/** Counts work for the daily goal, XP and the streak. */
export function activity(p, xp, count = 1) {
  const t = today();
  const streak = p.lastActiveDay === t ? p.streak : p.lastActiveDay === t - 1 ? p.streak + 1 : 1;
  return { ...p, xp: p.xp + xp, streak, bestStreak: Math.max(p.bestStreak, streak), lastActiveDay: t, todayDay: t,
    todayCount: (p.todayDay === t ? p.todayCount : 0) + count };
}
export const todayDone = () => (P.todayDay === today() ? P.todayCount : 0);
export const currentStreak = () => (P.lastActiveDay >= today() - 1 ? P.streak : 0);
export const markSeen = (n) => { if (!P.seen[n]) update((p) => activity({ ...p, seen: { ...p.seen, [n]: 1 } }, 2, 1), { render: false }); };
export function rateAnswer(id, stars) {
  update((p) => {
    const q = p.qa[id] || { tries: 0, best: 0 };
    return activity({ ...p, qa: { ...p.qa, [id]: { tries: q.tries + 1, best: Math.max(q.best, stars), last: Date.now() } } }, 5 + stars * 2, 1);
  });
}
export const setTool = (name, value, opts = { render: false }) => update((p) => ({ ...p, tools: { ...p.tools, [name]: value } }), opts);
export const toggleFav = (k) => update((p) => ({ ...p, fav: p.fav.includes(k) ? p.fav.filter((x) => x !== k) : [...p.fav, k] }));
export const updateSettings = (patch) => update((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
export const replaceProgress = (p) => update(() => ({ ...fresh(), ...p, onboarded: true, settings: P.settings }));
export const resetAll = () => update((p) => ({ ...fresh(), onboarded: true, name: p.name, target: p.target, settings: p.settings }));

// ---- speech: board voice (English or Bangla), the browser's recogniser, and recording -----------
const isBnText = (s) => /[ঀ-৿]/.test(s) && (s.match(/[ঀ-৿]/g) || []).length > (s.match(/[A-Za-z]/g) || []).length;
function voiceFor(lang) {
  const vs = window.speechSynthesis?.getVoices() || [];
  if (lang === 'bn') return vs.find((v) => /^bn/i.test(v.lang)) || null;
  const want = P.settings.accent === 'UK' ? /^en[-_]GB/i : /^en[-_]US/i;
  return vs.find((v) => want.test(v.lang) && /google|natural|online|samantha|daniel/i.test(v.name))
    || vs.find((v) => want.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.addEventListener?.('voiceschanged', () => {}); }
export const canSpeak = () => 'speechSynthesis' in window;
/** True if this device can read Bangla aloud. */
export const canSpeakBn = () => !!voiceFor('bn');
export function speak(text, { slow = false, onend } = {}) {
  if (!canSpeak() || !text) { onend?.(); return false; }
  const t = plain(text);
  const lang = isBnText(t) ? 'bn' : 'en';
  const v = voiceFor(lang);
  if (lang === 'bn' && !v) { onend?.(); return false; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  if (v) u.voice = v;
  u.lang = v?.lang || (lang === 'bn' ? 'bn-BD' : P.settings.accent === 'UK' ? 'en-GB' : 'en-US');
  u.rate = (P.settings.rate || 0.95) * (slow ? 0.7 : 1);
  if (onend) { u.onend = onend; u.onerror = onend; }
  speechSynthesis.speak(u);
  return true;
}
export const stopSpeaking = () => { if (canSpeak()) speechSynthesis.cancel(); };

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!Rec;
let rec = null;
/** Listens in English (or Bangla) until stopped; calls onText with the words so far. */
export function listenLive(lang, onText) {
  return new Promise((resolve, reject) => {
    if (!Rec) { reject(new Error('unsupported')); return; }
    try { rec?.abort(); } catch { /* none running */ }
    rec = new Rec();
    rec.lang = lang === 'bn' ? 'bn-BD' : P.settings.accent === 'UK' ? 'en-GB' : 'en-US';
    rec.interimResults = true;
    rec.continuous = true;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += `${e.results[i][0].transcript} `; else interim += e.results[i][0].transcript;
      }
      onText?.((finalText + interim).trim());
    };
    rec.onerror = (e) => (['no-speech', 'aborted'].includes(e.error) ? null : reject(new Error(e.error)));
    rec.onend = () => resolve(finalText.trim());
    rec.start();
  });
}
export const stopListening = () => { try { rec?.stop(); } catch { /* idle */ } };

// Voice recording of an answer, played back afterwards (MediaRecorder works on Android, iPhone and computers).
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
let media = null;
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  const mr = new MediaRecorder(stream);
  mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }))); }; });
  mr.start();
  media = { mr, done, started: Date.now() };
  return media;
}
/** Stops the recording; resolves with { url, seconds }. */
export async function stopRecording() {
  if (!media) return null;
  const m = media;
  media = null;
  if (m.mr.state !== 'inactive') m.mr.stop();
  return { url: await m.done, seconds: Math.round((Date.now() - m.started) / 1000) };
}
export const isRecording = () => !!media;

// ---- router, rendering and events --------------------------------------------------------------
const routes = {};
const acts = {};
const inputs = {};
const local = {};
let modalHtml = null;
let navigated = false;
export const registerRoutes = (r) => Object.assign(routes, r);
export const on = (name, fn) => { acts[name] = fn; };
export const onInput = (name, fn) => { inputs[name] = fn; };
/** Per-screen state that lives until the page reloads (quiz progress, filters…). */
export const ls = (key, init) => (local[key] ??= init());
export const resetLocal = (prefix) => Object.keys(local).forEach((k) => { if (k.startsWith(prefix)) delete local[k]; });
export const go = (path) => { location.hash = path; };
export const replace = (path) => { history.replaceState(history.state, '', path); render(); };
export function back(fallback = '#/home') { if (navigated && history.length > 1) history.back(); else location.hash = fallback; }
export function openModal(html) { modalHtml = html; render(); }
export function closeModal() { modalHtml = null; render(); }
let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
const bootHooks = [];
export const onBoot = (fn) => bootHooks.push(fn);

export const TABS = [['home', 'হোম', 'home'], ['course', 'কোর্স', 'book'], ['practice', 'প্র্যাকটিস', 'mic'], ['tools', 'টুলস', 'bolt'], ['me', 'আমি', 'person']];
export function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, q] = raw.split('?');
  const parts = path.split('/').map(decodeURIComponent);
  return { name: parts[0], args: parts.slice(1), query: new URLSearchParams(q || '') };
}
function nav(cur) {
  return `<nav class="tabbar" aria-label="মূল মেনু">${TABS.map(([r, label, ic]) => `<a href="#/${r}" class="tab ${cur === r ? 'on' : ''}" ${cur === r ? 'aria-current="page"' : ''}>
    <span class="ti">${icon(ic)}</span><span>${label}</span></a>`).join('')}</nav>`;
}
let lastHash = null;
const scrolls = {};
export function render() {
  const view = document.getElementById('app');
  const route = parseRoute();
  let html;
  if (!P.onboarded && !['admin', 'setup'].includes(route.name)) html = routes.welcome();
  else {
    const fn = routes[route.name] || routes.home;
    try { html = fn(...route.args, route.query); } catch (e) { console.error(e); html = routes.home(); }
  }
  const isTab = P.onboarded && TABS.some(([r]) => r === route.name);
  const a = document.activeElement;
  const focusId = a?.dataset?.input || null;
  const sel = focusId ? [a.selectionStart, a.selectionEnd] : null;
  view.innerHTML = html + (isTab ? nav(route.name) : '') +
    (modalHtml ? `<div class="scrim" data-act="close-modal"><div class="dialog" role="dialog" aria-modal="true" data-act="noop">${modalHtml}</div></div>` : '');
  document.body.classList.toggle('has-tabs', isTab);
  if (focusId) {
    const el = view.querySelector(`[data-input="${CSS.escape(focusId)}"]`);
    if (el) { el.focus(); try { el.setSelectionRange(...sel); } catch { /* not text */ } }
  }
  if (location.hash !== lastHash) { window.scrollTo(0, scrolls[location.hash] || 0); lastHash = location.hash; }
  routes.afterRender?.(route);
}

export function applyTheme() {
  const t = P.settings.theme;
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.fontSize = `${100 * (P.settings.fontScale || 1)}%`;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#081733' : '#0E2A54';
}

// ---- install -----------------------------------------------------------------------------------
let installEvent = null;
export const canInstall = () => !!installEvent;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function install() {
  if (!installEvent) return false;
  installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  render();
  return outcome === 'accepted';
}

export async function start(loadContent) {
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = acts[el.dataset.act];
    if (!f) return;
    e.preventDefault();
    if (el.dataset.act === 'noop') { e.stopPropagation(); return; }
    f(el.dataset.arg ?? '', el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el.value, el);
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el && acts[el.dataset.change]) acts[el.dataset.change](el.value, el, e);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalHtml) closeModal();
    if (e.target.matches('input, textarea, select')) return;
    routes.onKey?.(e, parseRoute());
  });
  on('close-modal', closeModal);
  on('noop', () => {});
  on('back', (fb) => back(fb || '#/home'));
  window.addEventListener('hashchange', () => { navigated = true; modalHtml = null; stopSpeaking(); stopListening(); if (isRecording()) stopRecording(); render(); });
  window.addEventListener('scroll', () => { scrolls[location.hash] = window.scrollY; }, { passive: true });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; render(); });
  window.addEventListener('appinstalled', () => { installEvent = null; toast('অ্যাপ ইনস্টল হয়েছে ✓'); });
  subscribe(({ render: r }) => { applyTheme(); if (r) render(); });
  try {
    await loadContent();
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="boot"><p>কন্টেন্ট লোড করা যায়নি। ইন্টারনেট সংযোগ দিয়ে একবার খুলুন, তারপর অফলাইনেও চলবে।</p>
      <button class="btn" onclick="location.reload()">আবার চেষ্টা করুন</button></div>`;
    return;
  }
  for (const f of bootHooks) await f();
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
  navigator.storage?.persist?.().catch(() => {});
}
