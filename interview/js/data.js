// Course content, what is free, and the buying links.
// content/free.json ships with the app: Day 1 in full, a few free questions, and only the titles of the
// rest. The whole course is in locked.enc.json and opens for buyers (cloud.js).

/** Open without buying (tools/build.py reads both lists): all of Day 1, plus three common HR questions. */
export const FREE_DAYS = [1];
export const FREE_SLIDES = [65, 66, 67];

export const SALES = { price: '৩০০ টাকা', whatsapp: '8801682888114', number: '01682888114', page: 'English Doctor' };
export const LINKS = {
  site: 'https://englishdoctor.github.io/',
  facebook: 'https://www.facebook.com/englishdoctorb',
  whatsapp: `https://wa.me/${SALES.whatsapp}`,
};
/** Payment section of the English Doctor website; `?book=ivapp` pre-selects this app, `&email=` the login Gmail. */
export const PAYMENT_URL = 'https://englishdoctor.github.io/?book=ivapp#pay';
export const payHref = (email = '') => (email ? PAYMENT_URL.replace('#pay', `&email=${encodeURIComponent(email)}#pay`) : PAYMENT_URL);

export const DAY_ICON = ['', '💪', '🗺️', '🎯', '🇧🇩', '🏢', '🤝', '🏆'];
export const DAY_COLOR = ['', '#2E6BD8', '#00897B', '#7B3FE4', '#C62828', '#E07B00', '#AD1457', '#0E7C3A'];
export const CATS = {
  hr: ['💼', 'কমন HR প্রশ্ন'], stress: ['🔥', 'চাপের প্রশ্ন'], viva: ['🇧🇩', 'ভাইভা ও বাংলাদেশ'], sector: ['🏢', 'খাতভিত্তিক'],
  mock: ['🎭', 'মক ইন্টারভিউ'], hotseat: ['🪑', 'হট সিট'], jd: ['📄', 'JD থেকে প্রশ্ন'],
};

export const D = { days: [], questions: [], meta: {} };
let unlocked = false;
export const isUnlocked = () => unlocked;
export function setUnlocked(v) { unlocked = !!v; }

function index() {
  D.slide = {};
  D.dayOf = {};
  for (const d of D.days) for (const s of d.slides) { D.slide[s.n] = s; D.dayOf[s.n] = d.n; }
  D.q = Object.fromEntries(D.questions.map((q) => [q.id, q]));
}
export async function loadContent() {
  const r = await fetch('content/free.json');
  if (!r.ok) throw new Error('free.json');
  Object.assign(D, await r.json());
  index();
}
export function applyFullContent(full) {
  Object.assign(D, full);
  index();
}

export const dayOpen = (n) => isUnlocked() || FREE_DAYS.includes(Number(n));
export const slideOpen = (n) => isUnlocked() || FREE_SLIDES.includes(Number(n)) || FREE_DAYS.includes(D.dayOf[n]);
export const qOpen = (q) => !!q && slideOpen(q.n);
export const openQuestions = () => D.questions.filter(qOpen);
/** Slides of a given title (e.g. every "Key Terms" slide) that can be opened now. */
export const slidesTitled = (re) => D.days.flatMap((d) => d.slides).filter((s) => re.test(s.title) && slideOpen(s.n) && !s.stub);
export const sectors = () => [...new Set(D.questions.filter((q) => q.cat === 'sector' && q.sector).map((q) => q.sector))];
export const bnNum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
