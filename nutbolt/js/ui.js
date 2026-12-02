// Shared building blocks: screens with a top bar, cards, buttons, rings, speak buttons, phrase rows.
import { icon, esc, hl, bn, on, speak, P, toggleFav } from './core.js';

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
export function ring(f, size = 56, stroke = 6, inner = '', color = 'var(--gold)') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, f))}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${inner}</b></span>`;
}
export const stars = (n, of = 3) => `<span class="stars" aria-label="${bn(n)} তারা">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
export const speakBtn = (text, { slow = false, cls = '' } = {}) =>
  `<button class="icon-btn speak ${slow ? 'slow' : ''} ${cls}" data-act="speak" data-arg="${esc(text)}" data-slow="${slow ? 1 : ''}" aria-label="${slow ? 'ধীরে শুনুন' : 'শুনুন'}">${slow ? '<span class="turtle">🐢</span>' : icon('speaker')}</button>`;
export const favBtn = (key) => {
  const f = P.fav.includes(key);
  return `<button class="icon-btn fav ${f ? 'on' : ''}" data-act="fav" data-arg="${key}" aria-label="${f ? 'প্রিয় থেকে সরান' : 'প্রিয় তালিকায় রাখুন'}">${icon(f ? 'heart' : 'heartOff')}</button>`;
};

/** One phrase as in the deck: number, Bangla → English (keyword highlighted), Bangla pronunciation. */
export function phraseRow(p, i, { fav = true } = {}) {
  return `<div class="phrase">
    <span class="num">${bn(i + 1)}</span>
    <div class="grow"><p class="p-bn">${esc(p.bn)}</p>
      <p class="p-en en">${hl(p.en)}</p>
      <p class="p-say">🔊 ${esc(p.say)}</p></div>
    <div class="p-act">${speakBtn(p.en)}${speakBtn(p.en, { slow: true })}${fav && p.key ? favBtn(p.key) : ''}</div>
  </div>`;
}
export function exampleRow(e, { hideEn = false, id = '' } = {}) {
  return `<div class="example">
    <span class="ex-i">💬</span>
    <div class="grow">${hideEn ? `<button class="reveal" data-act="reveal" data-arg="${id}">ইংরেজিটা নিজে বলুন, তারপর দেখতে চাপুন</button>` : `<p class="en ex-en">${hl(e.en)}</p>`}
      <p class="ex-bn">${esc(e.bn)}</p></div>
    ${hideEn ? '' : speakBtn(e.en)}
  </div>`;
}
export const tipCard = (tip) => `<div class="tip"><span class="tip-i">💡</span><div><b>নাট বল্টু টিপ</b><p>${hl(tip)}</p></div></div>`;
export const emptyState = (emoji, title, body = '') => `<div class="empty"><div class="emoji">${emoji}</div><h3>${esc(title)}</h3>${body ? `<p class="muted">${esc(body)}</p>` : ''}</div>`;

on('speak', (text, el) => speak(text, { slow: !!el.dataset.slow }));
on('fav', (key) => toggleFav(key));
