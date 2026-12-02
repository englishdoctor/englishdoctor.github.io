// Shared parts for the kids' screens: top bar, friends (the book's own characters), stars, celebration.
import { icon, esc, bn, on, speak, openModal, closeModal, toast } from './core.js';

export function screen({ title, backTo = '#/home', body, cls = '', actions = '' }) {
  return `<header class="bar">${backTo ? `<a class="round-btn" href="${esc(backTo)}" aria-label="পেছনে">${icon('back')}</a>` : '<span class="bar-sun" aria-hidden="true"></span>'}
    <h1>${esc(title)}</h1>${actions}</header><main class="content ${cls}">${body}</main>`;
}
export const stars = (n, of = 3) => `<span class="stars" aria-label="${bn(n)} তারকা">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
export const btn = (text, act, { arg = '', cls = '' } = {}) => `<button class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${text}</button>`;
export const pbar = (f) => `<div class="pbar"><i style="width:${Math.round(Math.min(1, Math.max(0, f)) * 100)}%"></i></div>`;

// The book's friends, drawn exactly as on page 4.
export const FRIENDS = {
  rafi: { name: 'রাফি', svg: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#DBEAFE"/><path d="M50 200 Q54 132 100 132 Q146 132 150 200Z" fill="#3B82F6"/><circle cx="100" cy="90" r="44" fill="#F5C9A0"/><path d="M54 88 Q56 38 100 40 Q144 38 146 88 Q130 60 100 62 Q70 60 54 88Z" fill="#3B2314"/><circle cx="84" cy="94" r="5" fill="#1E1B4B"/><circle cx="116" cy="94" r="5" fill="#1E1B4B"/><circle cx="72" cy="108" r="7" fill="#FB7185" opacity="0.6"/><circle cx="128" cy="108" r="7" fill="#FB7185" opacity="0.6"/><path d="M86 112 Q100 126 114 112" fill="none" stroke="#1E1B4B" stroke-width="4" stroke-linecap="round"/></svg>' },
  mimi: { name: 'মিমি', svg: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#FCE7F3"/><path d="M48 200 L70 134 L130 134 L152 200Z" fill="#EC4899"/><circle cx="50" cy="80" r="18" fill="#3B2314"/><circle cx="150" cy="80" r="18" fill="#3B2314"/><circle cx="54" cy="60" r="9" fill="#FFD23F"/><circle cx="146" cy="60" r="9" fill="#FFD23F"/><circle cx="100" cy="92" r="44" fill="#F5C9A0"/><path d="M56 94 Q56 40 100 42 Q144 40 144 94 Q128 62 100 62 Q72 62 56 94Z" fill="#3B2314"/><circle cx="84" cy="96" r="5" fill="#1E1B4B"/><circle cx="116" cy="96" r="5" fill="#1E1B4B"/><circle cx="72" cy="110" r="7" fill="#FB7185" opacity="0.6"/><circle cx="128" cy="110" r="7" fill="#FB7185" opacity="0.6"/><path d="M87 114 Q100 126 113 114" fill="none" stroke="#1E1B4B" stroke-width="4" stroke-linecap="round"/></svg>' },
  tuni: { name: 'টুনি পাখি', svg: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#FEF9C3"/><ellipse cx="94" cy="118" rx="52" ry="40" fill="#FACC15"/><ellipse cx="84" cy="124" rx="28" ry="18" fill="#F97316"/><circle cx="136" cy="84" r="28" fill="#FACC15"/><circle cx="144" cy="80" r="6" fill="#1E1B4B"/><path d="M162 84 L184 90 L162 96Z" fill="#F97316"/><path d="M44 112 L18 98 L24 130Z" fill="#F97316"/><line x1="90" y1="156" x2="86" y2="176" stroke="#C2410C" stroke-width="5" stroke-linecap="round"/><line x1="106" y1="156" x2="110" y2="176" stroke="#C2410C" stroke-width="5" stroke-linecap="round"/></svg>' },
  doctor: { name: 'ডক্টর ভাইয়া', svg: '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#E0E7FF"/><path d="M46 200 Q50 128 100 128 Q150 128 154 200Z" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="4"/><path d="M88 130 L100 160 L112 130Z" fill="#1D6FE0"/><path d="M72 140 Q66 176 92 178" fill="none" stroke="#1E1B4B" stroke-width="5" stroke-linecap="round"/><circle cx="94" cy="178" r="7" fill="#FFD23F" stroke="#1E1B4B" stroke-width="3"/><circle cx="100" cy="86" r="42" fill="#E8B48A"/><path d="M58 84 Q58 40 100 42 Q142 40 142 84 Q130 58 100 60 Q72 58 58 84Z" fill="#1F1A17"/><circle cx="84" cy="88" r="12" fill="none" stroke="#1E1B4B" stroke-width="4"/><circle cx="116" cy="88" r="12" fill="none" stroke="#1E1B4B" stroke-width="4"/><line x1="96" y1="88" x2="104" y2="88" stroke="#1E1B4B" stroke-width="4"/><circle cx="84" cy="88" r="4" fill="#1E1B4B"/><circle cx="116" cy="88" r="4" fill="#1E1B4B"/><path d="M86 108 Q100 120 114 108" fill="none" stroke="#1E1B4B" stroke-width="4" stroke-linecap="round"/></svg>' },
};
export const friend = (k, cls = '') => `<span class="friend ${cls}">${FRIENDS[k]?.svg || FRIENDS.tuni.svg}</span>`;

const PRAISE = ['শাবাশ!', 'দারুণ!', 'খুব ভালো!', 'চমৎকার!', 'বাহ্‌, তুমি পেরেছ!'];
/** Tuni flies in, says well done, and stars rain. */
export function celebrate(text = '', starsWon = 1) {
  const word = PRAISE[Math.floor(Math.random() * PRAISE.length)];
  speak(`${word} ${text}`.trim());
  const host = document.createElement('div');
  host.className = 'celebrate';
  host.innerHTML = `<div class="confetti">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${Math.random() * 100}vw;--d:${(Math.random() * 0.8).toFixed(2)}s;--c:${['#FF3E8A', '#FF8A1F', '#FFD23F', '#3DDC84', '#3BB8FF', '#8B5CF6'][i % 6]}">${i % 3 ? '★' : '●'}</i>`).join('')}</div>
    <div class="cheer">${friend('tuni', 'big')}<p>${word}</p><b>${'★'.repeat(Math.min(5, starsWon))}</b></div>`;
  document.body.appendChild(host);
  navigator.vibrate?.([30, 40, 30]);
  setTimeout(() => host.remove(), 2200);
}

on('say', (text) => { if (!speak(text)) toast('এই ফোনে এই ভাষার কণ্ঠ নেই'); });
export { openModal, closeModal };
export const section = (text) => `<h2 class="sec">${esc(text)}</h2>`;
export const muted = (text) => `<p class="muted">${esc(text)}</p>`;
