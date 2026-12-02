// খেলার মাঠ: games made from the book's own letters, pictures and numbers.
// শুনে খুঁজি (listen and find), ছবি দেখে বর্ণ, গুনে বলি, জোড়া মিলাও (memory), রং চিনি, যোগের খেলা.
// Each round is 5 turns; finishing a round wins a star.
import { registerRoutes, on, ls, render, go, speak, awardGame, P, esc, bn, icon, shuffle, pick } from './core.js';
import { D, isUnlocked } from './data.js';
import { screen, stars, btn, pbar, friend, celebrate } from './ui.js';

const COLORS = [['লাল', '#EF4444'], ['নীল', '#2563EB'], ['হলুদ', '#FACC15'], ['সবুজ', '#22C55E'], ['কমলা', '#F97316'],
  ['বেগুনি', '#8B5CF6'], ['গোলাপি', '#F472B6'], ['বাদামি', '#92400E'], ['সাদা', '#FFFFFF'], ['কালো', '#111827']];
const VOWELS = 'অআইঈউঊঋএঐওঔ';
const SETS = () => ({
  'bn-vowel': { name: 'স্বরবর্ণ', items: D.bnLetters.filter((x) => VOWELS.includes(x.letter)).map((x) => ({ show: x.letter, say: x.letter })) },
  'bn-cons': { name: 'ব্যঞ্জনবর্ণ', items: D.bnLetters.filter((x) => !VOWELS.includes(x.letter)).map((x) => ({ show: x.letter, say: x.letter })) },
  en: { name: 'A B C', items: D.enLetters.map((x) => ({ show: x.letter, say: x.letter[0], cls: 'en' })) },
  ar: { name: 'আরবি হরফ', items: D.arLetters.map((x) => ({ show: x.letter, say: x.name, cls: 'ar' })) },
  num: { name: 'সংখ্যা', items: D.numbers.map((x) => ({ show: x.digit, say: x.bn })) },
});
const picItems = () => [...D.bnLetters.map((x) => ({ letter: x.letter, word: x.word, svg: x.svg })), ...D.enLetters.map((x) => ({ letter: x.letter[0], word: x.word, svg: x.svg, cls: 'en' }))];
const countObjs = () => D.numbers.map((x) => ({ svg: x.svg, what: x.what.replace(/^[০-৯]+টি\s*/, '') }));
const maxCount = () => (isUnlocked() ? 10 : 5);
const toBn = (n) => bn(n);

const GAMES = [
  ['listen', '👂', 'শুনে খুঁজি', 'শোনো, তারপর ঠিক বর্ণটি ছোঁও'],
  ['picture', '🖼️', 'ছবি দেখে বর্ণ', 'ছবির নাম কোন বর্ণ দিয়ে শুরু?'],
  ['count', '🔢', 'গুনে বলি', 'কয়টি আছে? গুনে বলো'],
  ['memory', '🃏', 'জোড়া মিলাও', 'বর্ণ আর ছবির জোড়া খোঁজো'],
  ['colors', '🎨', 'রং চিনি', 'শোনো, তারপর রংটি ছোঁও'],
  ['add', '➕', 'যোগের খেলা', 'দুই দল মিলে কয়টি?'],
];

function hub() {
  const body = `<div class="g-hero">${friend('tuni')}<div><b>খেলার মাঠ</b><p>প্রতিটি খেলা শেষ করলে একটি তারকা!</p></div></div>
    <div class="games">${GAMES.map(([id, e, t, d]) => `<a class="game" href="#/game/${id}"><span class="g-e">${e}</span><b>${t}</b><small>${d}</small>
      ${P.games[id] ? `<span class="g-won">★ ${toBn(P.games[id])}</span>` : ''}</a>`).join('')}</div>
    ${isUnlocked() ? '' : `<div class="card center ask"><p class="small">ফ্রিতে কিছু বর্ণ ও সংখ্যা দিয়ে খেলা যায়। পুরো বইয়ে সব বর্ণ, আরবি হরফ আর ১০ পর্যন্ত গোনা।</p>
      <button class="btn outline" data-act="ask-parent">👪 বাবা-মাকে দেখাও</button></div>`}`;
  return screen({ title: 'খেলার মাঠ', backTo: '', body });
}

// ---- a round of 5 turns ------------------------------------------------------------------------
const R = () => ls('round', () => ({ game: '', set: '', i: 0, q: null, wrong: -1, ok: false, mem: null }));
function newTurn(r) {
  r.wrong = -1; r.ok = false;
  const g = r.game;
  if (g === 'listen') {
    const items = SETS()[r.set].items;
    const target = items[Math.floor(Math.random() * items.length)];
    r.q = { target, opts: shuffle([target, ...pick(items.filter((x) => x !== target), Math.min(3, items.length - 1))]), prompt: target.say };
  } else if (g === 'picture') {
    const items = picItems();
    const target = items[Math.floor(Math.random() * items.length)];
    const others = pick([...new Set(items.filter((x) => x.letter !== target.letter && !!x.cls === !!target.cls).map((x) => x.letter))], 3);
    r.q = { target, opts: shuffle([target.letter, ...others]), prompt: `এটা কী? ${target.word}। ${target.word} কোন বর্ণ দিয়ে শুরু?` };
  } else if (g === 'count') {
    const o = countObjs()[Math.floor(Math.random() * countObjs().length)];
    const k = 1 + Math.floor(Math.random() * maxCount());
    const opts = shuffle([k, ...pick([...Array(maxCount()).keys()].map((x) => x + 1).filter((x) => x !== k), 3)]);
    r.q = { o, k, opts, prompt: `${o.what} কয়টি আছে? গুনে বলো।` };
  } else if (g === 'colors') {
    const target = COLORS[Math.floor(Math.random() * COLORS.length)];
    r.q = { target, opts: shuffle([target, ...pick(COLORS.filter((x) => x !== target), 3)]), prompt: `${target[0]} রং কোনটি?` };
  } else if (g === 'add') {
    const o = countObjs()[Math.floor(Math.random() * countObjs().length)];
    const m = maxCount();
    const a = 1 + Math.floor(Math.random() * (m - 1));
    const b = 1 + Math.floor(Math.random() * Math.max(1, m - a));
    const k = a + b;
    const opts = shuffle([k, ...pick([...Array(m + 2).keys()].map((x) => x + 1).filter((x) => x !== k), 3)]);
    r.q = { o, a, b, k, opts, prompt: `${toBn(a)} আর ${toBn(b)} মিলে কয়টি?` };
  }
  setTimeout(() => speak(r.q.prompt), 250);
}
function memoryDeck() {
  const items = pick(picItems(), 6);
  const cards = shuffle(items.flatMap((x, i) => [{ id: i, kind: 'l', x }, { id: i, kind: 'p', x }]));
  return { cards, open: [], matched: [], moves: 0 };
}

function game(id, set) {
  if (typeof set !== 'string') set = '';
  const def = GAMES.find((g) => g[0] === id);
  if (!def) return hub();
  const r = R();
  if (id === 'listen' && !set) {
    const sets = SETS();
    const body = `<p class="big-q">কী দিয়ে খেলবে?</p><div class="sets">${Object.entries(sets).map(([k, s]) => {
      const ok = s.items.length >= 3;
      return ok ? `<a class="set" href="#/game/listen/${k}"><b>${esc(s.name)}</b><small>${toBn(s.items.length)}টি</small></a>`
        : `<button class="set locked" data-act="ask-parent"><b>${esc(s.name)}</b><small>🔒 পুরো বইয়ে</small></button>`;
    }).join('')}</div>`;
    return screen({ title: def[2], backTo: '#/games', body });
  }
  if (r.game !== id || r.set !== (set || '') || (!r.q && !r.mem)) {
    Object.assign(r, { game: id, set: set || '', i: 0, q: null, mem: null });
    if (id === 'memory') r.mem = memoryDeck(); else newTurn(r);
  }
  let body;
  if (id === 'memory') {
    const m = r.mem;
    const done = m.matched.length === m.cards.length;
    body = `<p class="big-q">${done ? 'সব জোড়া মিলেছে!' : 'দুটি কার্ড খোলো: বর্ণ আর তার ছবি'}</p>
      <div class="mem">${m.cards.map((c, i) => {
        const shown = m.open.includes(i) || m.matched.includes(i);
        return `<button class="mcard ${shown ? 'shown' : ''} ${m.matched.includes(i) ? 'ok' : ''}" data-act="mem" data-arg="${i}" aria-label="কার্ড">
          ${shown ? (c.kind === 'l' ? `<span class="ml ${c.x.cls || ''}">${esc(c.x.letter)}</span>` : `<span class="mp">${c.x.svg}</span>`) : '<span class="mq">?</span>'}</button>`;
      }).join('')}</div>
      ${done ? `<div class="row-btns">${btn('↺ আবার খেলি', 'g-again', { cls: 'big' })}<a class="btn outline big" href="#/games">খেলার মাঠ</a></div>` : ''}`;
  } else if (r.i >= 5) {
    body = `<div class="win">${friend('tuni', 'big')}<h2>দারুণ খেলেছ!</h2>${stars(1, 1)}<p>একটি তারকা পেলে!</p></div>
      <div class="row-btns">${btn('↺ আবার খেলি', 'g-again', { cls: 'big' })}<a class="btn outline big" href="#/games">খেলার মাঠ</a></div>`;
  } else {
    const q = r.q;
    const optBtn = (label, k, extra = '', cls = '', style = '') => `<button class="opt-tile ${cls} ${r.wrong === k ? 'shake' : ''} ${r.ok && extra === 'right' ? 'right' : ''}" ${style ? `style="${style}"` : ''} data-act="g-pick" data-arg="${k}" ${label ? '' : `aria-label="রং ${k + 1}"`}>${label}</button>`;
    let stage = '';
    let opts = '';
    if (id === 'listen') {
      stage = `<button class="listen-big" data-act="g-say">${icon('speaker')}<span>আবার শুনি</span></button>`;
      opts = q.opts.map((o, k) => optBtn(`<span class="${o.cls || ''}">${esc(o.show)}</span>`, k, o === q.target ? 'right' : '')).join('');
    } else if (id === 'picture') {
      stage = `<button class="pic-big" data-act="g-say">${q.target.svg}</button><p class="pic-word">${esc(q.target.word)}</p>`;
      opts = q.opts.map((o, k) => optBtn(`<span class="${q.target.cls || ''}">${esc(o)}</span>`, k, o === q.target.letter ? 'right' : '')).join('');
    } else if (id === 'count') {
      stage = `<div class="objs" data-act="g-say">${Array.from({ length: q.k }, () => `<span class="obj">${q.o.svg}</span>`).join('')}</div>`;
      opts = q.opts.map((o, k) => optBtn(toBn(o), k, o === q.k ? 'right' : '')).join('');
    } else if (id === 'colors') {
      stage = `<button class="listen-big" data-act="g-say">${icon('speaker')}<span>${esc(q.target[0])}</span></button>`;
      opts = q.opts.map((o, k) => optBtn('', k, o === q.target ? 'right' : '', 'swatch', `background:${o[1]}`)).join('');
    } else if (id === 'add') {
      stage = `<div class="sum" data-act="g-say"><div class="objs">${Array.from({ length: q.a }, () => `<span class="obj">${q.o.svg}</span>`).join('')}</div>
        <b class="plus">+</b><div class="objs">${Array.from({ length: q.b }, () => `<span class="obj">${q.o.svg}</span>`).join('')}</div><b class="plus">= ?</b></div>`;
      opts = q.opts.map((o, k) => optBtn(toBn(o), k, o === q.k ? 'right' : '')).join('');
    }
    body = `<div class="turns">${Array.from({ length: 5 }, (_, k) => `<i class="${k < r.i ? 'on' : ''}">★</i>`).join('')}</div>
      <div class="stage">${stage}</div><div class="opts-grid">${opts}</div>`;
  }
  return screen({ title: def[2], backTo: id === 'listen' ? '#/game/listen' : '#/games', body, cls: 'game-screen' });
}

function rightAnswer(r, k) {
  const q = r.q;
  return { listen: () => q.opts[k] === q.target, picture: () => q.opts[k] === q.target.letter, count: () => q.opts[k] === q.k,
    colors: () => q.opts[k] === q.target, add: () => q.opts[k] === q.k }[r.game]();
}
on('g-pick', (karg) => {
  const r = R();
  if (r.ok) return;
  const k = Number(karg);
  if (rightAnswer(r, k)) {
    r.ok = true;
    speak(['ঠিক!', 'শাবাশ!', 'বাহ্‌!', 'দারুণ!'][Math.floor(Math.random() * 4)]);
    navigator.vibrate?.(30);
    render();
    setTimeout(() => {
      r.i++;
      if (r.i >= 5) { awardGame(r.game); celebrate('একটি তারকা পেলে!', 1); render(); return; }
      newTurn(r); render();
    }, 900);
  } else {
    r.wrong = k;
    speak('আবার চেষ্টা করো');
    navigator.vibrate?.([60, 40, 60]);
    render();
    setTimeout(() => { r.wrong = -1; render(); }, 600);
  }
});
on('g-say', () => { const r = R(); if (r.q) speak(r.q.prompt); });
on('g-again', () => { const r = R(); r.q = null; r.mem = null; r.i = 0; render(); });
let memBusy = false;
on('mem', (iStr) => {
  const m = R().mem;
  const i = Number(iStr);
  if (memBusy || m.open.includes(i) || m.matched.includes(i)) return;
  const c = m.cards[i];
  speak(c.kind === 'l' ? c.x.letter : c.x.word);
  m.open.push(i);
  if (m.open.length === 2) {
    const [a, b] = m.open.map((x) => m.cards[x]);
    memBusy = true;
    setTimeout(() => {
      if (a.id === b.id && a.kind !== b.kind) {
        m.matched.push(...m.open);
        speak(a.x.cls ? `${a.x.letter} for ${a.x.word}` : `${a.x.letter}-তে ${a.x.word}`);
        if (m.matched.length === m.cards.length) { awardGame('memory'); celebrate('সব জোড়া মিলেছে!', 1); }
      }
      m.open = [];
      memBusy = false;
      render();
    }, 900);
  }
  render();
});

registerRoutes({ games: hub, game });
