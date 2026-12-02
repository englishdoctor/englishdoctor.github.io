// Shared building blocks: screens with a top bar, cards, buttons, rings, speak buttons, bilingual text.
import { icon, esc, bn, on, speak, P, toggleFav, toast } from './core.js';

export function screen({ title, subtitle = '', backTo = '#/home', actions = '', body, hero = '' }) {
  return `<header class="bar">${backTo ? `<button class="icon-btn" data-act="back" data-arg="${esc(backTo)}" aria-label="পেছনে">${icon('back')}</button>` : ''}
    <div class="bar-t"><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>${actions}</header>
    ${hero}<main class="content">${body}</main>`;
}
export const section = (text, extra = '') => `<div class="sec"><h2>${esc(text)}</h2>${extra}</div>`;
export const muted = (text) => `<p class="muted">${esc(text)}</p>`;
export function btn(text, act, { arg = '', cls = '', disabled = false } = {}) {
  return `<button class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}" ${disabled ? 'disabled' : ''}>${text}</button>`;
}
export const pbar = (f, cls = '') => `<div class="pbar ${cls}"><i style="width:${Math.round(Math.min(1, Math.max(0, f)) * 100)}%"></i></div>`;
export function ring(f, size = 60, stroke = 7, inner = '', color = 'var(--gold)') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, f))}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${inner}</b></span>`;
}
export const stars = (n, of = 5) => `<span class="stars" aria-label="${bn(n)} তারা">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
export const speakBtn = (text, { slow = false, cls = '' } = {}) =>
  `<button class="icon-btn speak ${cls}" data-act="speak" data-arg="${esc(text)}" data-slow="${slow ? 1 : ''}" aria-label="${slow ? 'ধীরে শুনুন' : 'শুনুন'}">${slow ? '<span class="turtle">🐢</span>' : icon('speaker')}</button>`;
export const favBtn = (key) => {
  const f = P.fav.includes(key);
  return `<button class="icon-btn fav ${f ? 'on' : ''}" data-act="fav" data-arg="${key}" aria-label="${f ? 'সেভ থেকে সরান' : 'সেভ করুন'}">${icon(f ? 'heart' : 'heartOff')}</button>`;
};
/** English line with its Bangla meaning under it (either may be missing). */
export const bi = (o, { big = false, say = false } = {}) => `<div class="bi ${big ? 'big' : ''}">
  ${o.en ? `<p class="en">${esc(o.en)}${say ? ` ${speakBtn(o.en, { cls: 'mini' })}` : ''}</p>` : ''}${o.bn ? `<p class="bn">${esc(o.bn)}</p>` : ''}</div>`;
export const emptyState = (emoji, title, body = '') => `<div class="empty"><div class="emoji">${emoji}</div><h3>${esc(title)}</h3>${body ? `<p class="muted">${esc(body)}</p>` : ''}</div>`;
export const lockRow = (title, sub = '') => `<button class="card row lock-row" data-act="buy" data-arg="">
  <span class="lock-b small">${icon('lock')}</span><div class="grow"><b>${esc(title)}</b>${sub ? `<p class="small muted">${esc(sub)}</p>` : ''}</div>${icon('next')}</button>`;

on('speak', (text, el) => { if (!speak(text, { slow: !!el.dataset.slow })) toast('এই ডিভাইসে বাংলা পড়ে শোনানোর ভয়েস নেই'); });
on('fav', (key) => toggleFav(key));
on('copy', async (_a, el) => {
  const t = document.getElementById(el.dataset.target)?.innerText || '';
  try { await navigator.clipboard.writeText(t); toast('কপি হয়েছে ✓'); } catch { toast('কপি করা যায়নি, লেখাটি চেপে ধরে কপি করুন'); }
});
