// Book content, what is free, and the buying links.
// content/free.json ships with the app: every chapter and lesson title, and the full text of the
// free lessons. The rest of the book is in locked.enc.json and opens for buyers (cloud.js).

/**
 * Lessons open without buying (tools/build.py reads this list): one from each of five chapters, plus six
 * linkers & connectives lessons from chapter 6 that matter most when speaking (all but 41).
 */
export const FREE_LESSONS = [1, 18, 40, 42, 43, 44, 45, 46, 52, 63, 77];

export const SALES = { price: '২০০ টাকা', priceShort: '৳২০০', whatsapp: '8801682888114', number: '01682888114', page: 'English Doctor' };
export const LINKS = {
  site: 'https://englishdoctor.github.io/',
  facebook: 'https://www.facebook.com/englishdoctorb',
  whatsapp: `https://wa.me/${SALES.whatsapp}`,
};
/**
 * Payment section of the English Doctor website. `?book=nutapp` pre-selects this app in its
 * "বই বা অ্যাপ বাছুন" list, as the other apps do with `ptapp` and `app`; `&email=` fills in the
 * Gmail the buyer logs in with, so the admin enrols the right account.
 */
export const PAYMENT_URL = 'https://englishdoctor.github.io/?book=nutapp#pay';
export const payHref = (email = '') => (email ? PAYMENT_URL.replace('#pay', `&email=${encodeURIComponent(email)}#pay`) : PAYMENT_URL);

// The deck's chapter icons (clock, pin, link, eye, cube, exchange, comments, puzzle, store, heart).
export const CH_ICON = ['', '⏰', '📍', '🔗', '👀', '📦', '🔀', '💬', '🧩', '🏪', '💛'];
export const CH_COLOR = ['', '#0D47C9', '#00897B', '#7B3FE4', '#E65100', '#2E7D32', '#C2185B', '#0277BD', '#6D4C41', '#D84315', '#AD1457'];

export const D = { chapters: [], lessons: [], mega: [], megaCount: 48 };
let unlocked = false;
export const isUnlocked = () => unlocked;
export function setUnlocked(v) { unlocked = !!v; }

function index() {
  D.byN = Object.fromEntries(D.lessons.map((l) => [l.n, l]));
  D.chapter = Object.fromEntries(D.chapters.map((c) => [c.n, c]));
}

export async function loadContent() {
  const r = await fetch('content/free.json');
  if (!r.ok) throw new Error('free.json');
  Object.assign(D, await r.json());
  index();
}
/** After unlocking: the whole book replaces the free part. */
export function applyFullContent(full) {
  Object.assign(D, full, { megaCount: full.mega.length });
  index();
}

export const isFree = (n) => FREE_LESSONS.includes(Number(n));
export const canOpen = (n) => isUnlocked() || isFree(n);
export const lesson = (n) => D.byN[n];
export const chapterOf = (n) => D.chapter[D.byN[n].ch];
/** Every phrase that can be opened now, with its key "lesson.index". */
export function openPhrases() {
  const out = [];
  for (const l of D.lessons) {
    if (l.stub || !canOpen(l.n)) continue;
    l.phrases.forEach((p, i) => out.push({ ...p, key: `${l.n}.${i}`, n: l.n, ex: l.examples[i] }));
  }
  return out;
}
export function phrase(key) {
  const [n, i] = key.split('.').map(Number);
  const l = D.byN[n];
  if (!l || l.stub) return null;
  return { ...l.phrases[i], key, n, ex: l.examples[i] };
}
export const FREE_COUNT_BN = String(FREE_LESSONS.length).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
export const TOTAL = { lessons: 78, phrases: 390, chapters: 10 };
