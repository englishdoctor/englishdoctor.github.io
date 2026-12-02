// আঙুলে লিখি: a big faint letter in the book's font; the child traces it with a finger. The app measures how
// much of the letter is covered and how much ink went outside, then cheers and gives a star.
import { on, openModal, closeModal, speak, awardTrace, scriptOf, esc, icon } from './core.js';
import { D } from './data.js';
import { celebrate } from './ui.js';

const COLORS = ['#FF3E8A', '#1D6FE0', '#16A34A', '#FF8A1F', '#8B5CF6'];
const fontFor = (ch) => ({ ar: "'Noto Naskh Arabic', serif", en: 'Fredoka, sans-serif', bn: "'Baloo Da 2', sans-serif" }[scriptOf(ch)]);
let st = null;

export function openTrace(ch) {
  st = { ch, color: COLORS[Math.floor(Math.random() * COLORS.length)], drawing: false, mask: null, ink: null, done: false };
  const name = D.arLetters.find((x) => x.letter === ch)?.name || ch;
  openModal(`<div class="trace">
    <div class="tr-top"><b>আঙুলে লিখি: <span class="tr-ch">${esc(ch)}</span></b>
      <button class="round-btn" data-act="say" data-arg="${esc(name)}" aria-label="শুনি">${icon('speaker')}</button>
      <button class="round-btn" data-act="close-modal" aria-label="বন্ধ">${icon('close')}</button></div>
    <canvas id="tr" width="600" height="600" aria-label="লেখার জায়গা"></canvas>
    <div class="tr-colors">${COLORS.map((c) => `<button class="sw ${c === st.color ? 'on' : ''}" style="background:${c}" data-act="tr-color" data-arg="${c}" aria-label="রং"></button>`).join('')}</div>
    <div class="tr-btns"><button class="btn outline" data-act="tr-clear">↺ মুছি</button><button class="btn" data-act="tr-check">✓ হয়েছে!</button></div>
    <p class="small muted center">ধূসর বর্ণের ওপর দিয়ে আঙুল টেনে লেখো</p></div>`);
  speak(name);
  requestAnimationFrame(setup);
}

function setup() {
  const c = document.getElementById('tr');
  if (!c) return;
  const g = c.getContext('2d');
  // The letter's shape, for checking.
  const m = document.createElement('canvas');
  m.width = m.height = 600;
  const mg = m.getContext('2d');
  mg.fillStyle = '#000';
  mg.textAlign = 'center';
  mg.textBaseline = 'middle';
  const size = st.ch.length > 1 ? 300 : 420;
  mg.font = `700 ${size}px ${fontFor(st.ch)}`;
  mg.fillText(st.ch, 300, scriptOf(st.ch) === 'bn' ? 330 : 310);
  st.mask = mg.getImageData(0, 0, 600, 600).data;
  st.ink = document.createElement('canvas');
  st.ink.width = st.ink.height = 600;
  draw();
  const pos = (e) => { const r = c.getBoundingClientRect(); const t = e.touches?.[0] || e; return [((t.clientX - r.left) / r.width) * 600, ((t.clientY - r.top) / r.height) * 600]; };
  const ig = st.ink.getContext('2d');
  let last = null;
  const down = (e) => { e.preventDefault(); st.drawing = true; last = pos(e); stroke(last, last); };
  const move = (e) => { if (!st.drawing) return; e.preventDefault(); const p = pos(e); stroke(last, p); last = p; };
  function stroke(a, b) {
    ig.strokeStyle = st.color; ig.lineWidth = 46; ig.lineCap = 'round'; ig.lineJoin = 'round';
    ig.beginPath(); ig.moveTo(...a); ig.lineTo(...b); ig.stroke();
    draw();
  }
  c.addEventListener('pointerdown', down);
  c.addEventListener('pointermove', move);
  c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  function draw() {
    g.clearRect(0, 0, 600, 600);
    g.fillStyle = '#FFFBEB';
    g.fillRect(0, 0, 600, 600);
    g.save();
    g.setLineDash([14, 12]); g.strokeStyle = '#E5E7EB'; g.lineWidth = 3;
    g.strokeRect(20, 20, 560, 560);
    g.restore();
    g.globalAlpha = 0.22;
    g.drawImage(m, 0, 0);
    g.globalAlpha = 0.85;
    g.drawImage(st.ink, 0, 0);
    g.globalAlpha = 1;
  }
  st.redraw = draw;
}

function score() {
  const ink = st.ink.getContext('2d').getImageData(0, 0, 600, 600).data;
  let shape = 0; let covered = 0; let inked = 0; let outside = 0;
  for (let i = 3; i < ink.length; i += 16) {
    const inShape = st.mask[i] > 100;
    const has = ink[i] > 60;
    if (inShape) { shape++; if (has) covered++; }
    if (has) { inked++; if (!inShape) outside++; }
  }
  return { cover: shape ? covered / shape : 0, spill: inked ? outside / inked : 1 };
}

window.addEventListener('pointerup', () => { if (st) st.drawing = false; });
window.addEventListener('pointercancel', () => { if (st) st.drawing = false; });
on('tr-color', (c) => { if (!st) return; st.color = c; document.querySelectorAll('.tr-colors .sw').forEach((b) => b.classList.toggle('on', b.dataset.arg === c)); });
on('tr-clear', () => { if (!st) return; st.ink.getContext('2d').clearRect(0, 0, 600, 600); st.redraw(); });
on('tr-check', () => {
  if (!st) return;
  const { cover, spill } = score();
  if (cover > 0.5 && spill < 0.65) {
    awardTrace(st.ch);
    celebrate('সুন্দর লিখেছ!', 1);
    setTimeout(closeModal, 900);
  } else if (cover <= 0.5) {
    speak('আরও একটু লেখো, পুরো বর্ণটার ওপর দিয়ে আঙুল টানো');
  } else {
    speak('বর্ণের বাইরে চলে গেছে। মুছে আবার চেষ্টা করো');
  }
});
