// Book content, what is free, and the buying links.
// content/free.json ships with the app: the title of every page, the full design of the free pages and the
// games' data from those pages. The whole book is in locked.enc.json and opens for buyers (cloud.js).

/** Pages open without buying (tools/build.py reads this list): a taste of every part of the book. */
export const FREE_PAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 30, 31, 32, 54, 55, 56, 57, 76, 77, 78, 98];

export const SALES = { price: '২৫০ টাকা', whatsapp: '8801682888114', number: '01682888114', page: 'English Doctor' };
export const LINKS = {
  site: 'https://englishdoctor.github.io/',
  facebook: 'https://www.facebook.com/englishdoctorb',
  whatsapp: `https://wa.me/${SALES.whatsapp}`,
};
/** Payment section of the English Doctor website; `?book=psapp` pre-selects this app, `&email=` the login Gmail. */
export const PAYMENT_URL = 'https://englishdoctor.github.io/?book=psapp#pay';
export const payHref = (email = '') => (email ? PAYMENT_URL.replace('#pay', `&email=${encodeURIComponent(email)}#pay`) : PAYMENT_URL);

export const SECTIONS = [
  { id: 'bangla', name: 'বাংলা', en: 'Bangla', from: 6, to: 29, color: '#3DDC84', ink: '#14532D', icon: 'অ' },
  { id: 'english', name: 'English', en: 'English', from: 30, to: 53, color: '#3BB8FF', ink: '#0C2D6B', icon: 'Aa' },
  { id: 'math', name: 'গণিত', en: 'Math', from: 54, to: 75, color: '#FF8A1F', ink: '#431407', icon: '১২৩' },
  { id: 'islam', name: 'ইসলাম শিক্ষা', en: 'Islam', from: 76, to: 94, color: '#2DD4BF', ink: '#134E4A', icon: 'ا ب' },
  { id: 'final', name: 'আমি পারি!', en: 'Review', from: 95, to: 100, color: '#8B5CF6', ink: '#FFFFFF', icon: '★' },
  { id: 'start', name: 'শুরুর কথা', en: 'Start', from: 1, to: 5, color: '#FFD23F', ink: '#422006', icon: '☀' },
];

export const D = { pages: [], bnLetters: [], enLetters: [], arLetters: [], numbers: [], pictures: [], meta: {} };
let unlocked = false;
export const isUnlocked = () => unlocked;
export function setUnlocked(v) { unlocked = !!v; }
function index() { D.page = Object.fromEntries(D.pages.map((p) => [p.n, p])); }
export async function loadContent() {
  const r = await fetch('content/free.json');
  if (!r.ok) throw new Error('free.json');
  Object.assign(D, await r.json());
  index();
}
export function applyFullContent(full) { Object.assign(D, full); index(); }
export const pageOpen = (n) => isUnlocked() || FREE_PAGES.includes(Number(n));
export const sectionPages = (id) => { const s = SECTIONS.find((x) => x.id === id); return D.pages.filter((p) => p.n >= s.from && p.n <= s.to); };
export const sectionOf = (n) => SECTIONS.find((s) => n >= s.from && n <= s.to);
export const bnNum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
