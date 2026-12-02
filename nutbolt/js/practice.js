// অনুশীলন: daily review (spaced flashcards), speed round, listening, sentence building, mega revision.
import { registerRoutes, on, ls, render, toast, update, activity, grade, dueKeys, BOX_NAMES, speak, listen, canListen, matchScore,
  stopListening, P, esc, hl, plain, bn, shuffle, pick, icon } from './core.js';
import { D, FREE_COUNT_BN, openPhrases, phrase, isUnlocked, canOpen } from './data.js';
import { screen, btn, pbar, speakBtn, emptyState } from './ui.js';
import { unlockBanner } from './lock.js';

const learnedPool = () => { const ks = Object.keys(P.cards); return ks.map(phrase).filter(Boolean); };
/** Phrases to practise: the ones already learned if there are enough, otherwise everything open. */
const pool = () => { const l = learnedPool(); return l.length >= 10 ? l : openPhrases(); };

function hub() {
  const due = dueKeys().length;
  const open = openPhrases().length;
  const card = (href, e, t, d, extra = '', locked = false) => `<a class="card pr-card ${locked ? 'locked' : ''}" href="${href}">
    <span class="pr-e">${e}</span><div class="grow"><b>${t}</b><p class="small muted">${d}</p>${extra}</div>${locked ? `<span class="lock-i">${icon('lock')}</span>` : icon('next')}</a>`;
  const body = `<div class="card pr-hero"><p class="title">প্রতিদিন ১০ মিনিট, ফ্রেজ জমবে আর মুখে আসবে</p>
      <p class="small">অনুশীলনের জন্য খোলা আছে <b>${bn(open)}</b>টি ফ্রেজ${isUnlocked() ? '' : ` (ফ্রি ${FREE_COUNT_BN}টি পাঠ)`}।</p></div>
    ${card('#/p/review', '🔁', 'আজকের রিভিশন', due ? `${bn(due)}টি ফ্রেজ আজ ঝালাই করার সময় হয়েছে` : 'আজ কোনো রিভিশন বাকি নেই। পাঠ শেষ করলে ফ্রেজ যোগ হবে।',
      due ? `<span class="pill-y">${bn(due)} বাকি</span>` : '')}
    ${card('#/p/speed', '⚡', 'দ্রুত রাউন্ড · ৬০ সেকেন্ড', 'বাংলা দেখে যত দ্রুত পারেন সঠিক ইংরেজি বাছুন', P.speedBest ? `<span class="small">সেরা: ${bn(P.speedBest)}</span>` : '')}
    ${card('#/p/listen', '🎧', 'শুনে বুঝুন', 'ইংরেজি ফ্রেজ শুনে বাংলা অর্থ বাছুন · ১০ প্রশ্ন', P.listenBest ? `<span class="small">সেরা: ${bn(P.listenBest)}/১০</span>` : '')}
    ${card('#/p/speak', '🎤', 'বলে বলে শিখুন', canListen() ? 'বাংলা দেখে ইংরেজিটা মাইকে বলুন, অ্যাপ মিলিয়ে দেখবে' : 'বাংলা দেখে ইংরেজিটা জোরে বলুন, তারপর মিলিয়ে নিন')}
    ${card('#/p/build', '🧩', 'বাক্য সাজান', 'এলোমেলো শব্দ সাজিয়ে পুরো বাক্য বানান')}
    ${card('#/p/mega', '🏆', 'মেগা রিভিশন · ৪৮ প্রশ্ন', isUnlocked() ? 'পুরো বইয়ের ৪টি দ্রুত রাউন্ড: বাংলা দেখো, ইংরেজি বলো!' : 'পুরো অ্যাপ কিনলে খুলবে',
      P.megaBest ? `<span class="small">সেরা: ${bn(P.megaBest)}/৪৮</span>` : '', !isUnlocked())}
    ${unlockBanner()}`;
  return screen({ title: 'অনুশীলন', subtitle: 'রিভিশন, খেলা আর মেগা রিভিশন', backTo: '', body });
}

// ---- spaced review: front = Bangla, back = English; "পেরেছি" moves it to the next box ------------
const rv = () => ls('review', () => ({ keys: shuffle(dueKeys()).slice(0, 20), i: 0, flip: false, ok: 0 }));
function review() {
  const s = rv();
  if (!s.keys.length || s.i >= s.keys.length) {
    const fin = s.keys.length > 0;
    return screen({ title: 'আজকের রিভিশন', backTo: '#/practice', body: fin
      ? `<div class="res-card"><p class="res-emoji">🎉</p><h2>${bn(s.ok)}/${bn(s.keys.length)} মনে ছিল</h2><p>ভুলে যাওয়াগুলো কাল আবার আসবে।</p></div>
        ${btn('আবার রিভিশন', 'rv-new', { cls: 'wide' })}<a class="btn outline wide" href="#/practice">অনুশীলনে ফিরুন</a>`
      : emptyState('✅', 'আজ রিভিশন বাকি নেই', 'পাঠের কুইজ শেষ করলে ফ্রেজগুলো ১-৩-৭-৩০ দিনের রিভিশনে যোগ হয়।') + `<a class="btn wide" href="#/p/speed">⚡ দ্রুত রাউন্ড খেলুন</a>` });
  }
  const p = phrase(s.keys[s.i]);
  const box = P.cards[p.key]?.box || 1;
  const body = `<div class="row between"><span class="muted small">${bn(s.i + 1)}/${bn(s.keys.length)}</span><span class="tag-box">ধাপ: ${BOX_NAMES[box]}</span></div>${pbar(s.i / s.keys.length)}
    <button class="flash ${s.flip ? 'flipped' : ''}" data-act="rv-flip">
      <p class="q-label">বাংলা দেখে ইংরেজিটা জোরে বলুন</p><p class="q-big">${esc(p.bn)}</p>
      ${s.flip ? `<p class="p-en en big">${hl(p.en)}</p><p class="p-say">${esc(p.say)}</p><p class="small en muted">${hl(p.ex.en)}</p>` : '<p class="muted small">উত্তর দেখতে চাপুন</p>'}
    </button>
    ${s.flip ? `<div class="row center-row">${speakBtn(p.en)}</div><div class="grid2">${btn('✗ ভুলে গেছি', 'rv-grade', { arg: '0', cls: 'red' })}${btn('✓ পেরেছি', 'rv-grade', { arg: '1', cls: 'green' })}</div>` : ''}`;
  return screen({ title: 'আজকের রিভিশন', subtitle: '১-৩-৭-৩০ দিনের পদ্ধতি', backTo: '#/practice', body });
}
on('rv-flip', () => { const s = rv(); if (!s.flip) { s.flip = true; speak(phrase(s.keys[s.i]).en); render(); } });
on('rv-grade', (ok) => { const s = rv(); grade(s.keys[s.i], ok === '1'); if (ok === '1') s.ok++; s.i++; s.flip = false; render(); });
on('rv-new', () => { const s = rv(); Object.assign(s, { keys: shuffle(dueKeys()).slice(0, 20), i: 0, flip: false, ok: 0 }); render(); });

// ---- speed round: 60 seconds of Bangla → English choices ---------------------------------------
const sp = () => ls('speed', () => ({ state: 'ready', score: 0, wrong: 0, q: null, left: 60, timer: 0, flash: '' }));
function speedQ() {
  const all = pool();
  const p = all[Math.floor(Math.random() * all.length)];
  const same = openPhrases().filter((x) => x.n === p.n && x.key !== p.key);
  const others = pick(same.length >= 3 ? same : openPhrases().filter((x) => x.key !== p.key), 3);
  return { p, opts: shuffle([p, ...others].map((x) => plain(x.en))) };
}
function speed() {
  const s = sp();
  let body;
  if (s.state === 'ready') {
    body = `<div class="res-card"><p class="res-emoji">⚡</p><h2>৬০ সেকেন্ডের চ্যালেঞ্জ</h2><p>বাংলা ফ্রেজ দেখুন, সঠিক ইংরেজিটা চাপুন। প্রতিটি সঠিক উত্তরে ১ পয়েন্ট।</p>
      ${P.speedBest ? `<p class="small muted">আপনার সেরা: ${bn(P.speedBest)}</p>` : ''}</div>${btn('শুরু করুন ▶', 'sp-start', { cls: 'wide big' })}`;
  } else if (s.state === 'end') {
    body = `<div class="res-card"><p class="res-emoji">${s.score >= 15 ? '🏆' : '⚡'}</p><h2>${bn(s.score)} পয়েন্ট</h2>
      <p>${s.score > (s.prevBest || 0) ? 'নতুন রেকর্ড! 🎉' : `সেরা: ${bn(P.speedBest)}`}</p><p class="small muted">ভুল: ${bn(s.wrong)}</p></div>
      ${btn('আবার খেলুন', 'sp-start', { cls: 'wide' })}<a class="btn outline wide" href="#/practice">অনুশীলনে ফিরুন</a>`;
  } else {
    body = `<div class="row between"><span class="timer ${s.left <= 10 ? 'hot' : ''}">⏱ ${bn(s.left)}s</span><span class="score-pill">✓ ${bn(s.score)}</span></div>
      ${pbar(s.left / 60)}
      <div class="q-card ${s.flash}"><p class="q-label">ইংরেজিতে কী হবে?</p><p class="q-big">${esc(s.q.p.bn)}</p></div>
      <div class="opts">${s.q.opts.map((o, k) => `<button class="opt en" data-act="sp-pick" data-arg="${k}">${esc(o)}</button>`).join('')}</div>`;
  }
  return screen({ title: 'দ্রুত রাউন্ড', backTo: '#/practice', body });
}
on('sp-start', () => {
  const s = sp();
  clearInterval(s.timer);
  Object.assign(s, { state: 'play', score: 0, wrong: 0, left: 60, q: speedQ(), flash: '', prevBest: P.speedBest });
  s.timer = setInterval(() => {
    s.left--;
    if (s.left <= 0 || !location.hash.startsWith('#/p/speed')) {
      clearInterval(s.timer);
      if (s.state === 'play') {
        s.state = 'end';
        update((p) => activity({ ...p, speedBest: Math.max(p.speedBest, s.score) }, s.score * 2, Math.min(s.score, 10)));
        return;
      }
    }
    if (location.hash.startsWith('#/p/speed')) render();
  }, 1000);
  render();
});
on('sp-pick', (k) => {
  const s = sp();
  if (s.state !== 'play') return;
  const ok = s.q.opts[k] === plain(s.q.p.en);
  if (ok) s.score++; else { s.wrong++; toast(`সঠিক: ${plain(s.q.p.en)}`); }
  s.flash = ok ? 'flash-ok' : 'flash-bad';
  s.q = speedQ();
  render();
});

// ---- listening: hear English, choose the Bangla ------------------------------------------------
const li = () => ls('listen', () => newListen());
function newListen() {
  const all = pool();
  const qs = pick(all, Math.min(10, all.length)).map((p) => {
    const others = pick(openPhrases().filter((x) => x.key !== p.key && x.bn !== p.bn), 3);
    return { p, opts: shuffle([p.bn, ...others.map((x) => x.bn)]) };
  });
  return { qs, i: 0, score: 0, picked: null };
}
function listenScreen() {
  const s = li();
  if (s.i >= s.qs.length) {
    return screen({ title: 'শুনে বুঝুন', backTo: '#/practice', body: `<div class="res-card"><p class="res-emoji">🎧</p><h2>${bn(s.score)}/${bn(s.qs.length)} সঠিক</h2></div>
      ${btn('আবার খেলুন', 'li-new', { cls: 'wide' })}<a class="btn outline wide" href="#/practice">অনুশীলনে ফিরুন</a>` });
  }
  const q = s.qs[s.i];
  const answered = s.picked !== null;
  const body = `<div class="row between"><span class="muted small">প্রশ্ন ${bn(s.i + 1)}/${bn(s.qs.length)}</span><span class="score-pill">✓ ${bn(s.score)}</span></div>${pbar(s.i / s.qs.length)}
    <button class="listen-btn" data-act="li-play">${icon('speaker')}<span>শুনুন</span></button>
    <div class="row center-row"><button class="chip" data-act="li-slow">🐢 ধীরে শুনুন</button></div>
    <div class="opts">${q.opts.map((o, k) => `<button class="opt ${!answered ? '' : o === q.p.bn ? 'right' : k === s.picked ? 'wrong' : 'dim'}" data-act="li-pick" data-arg="${k}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${answered ? `<div class="explain"><p class="en">${hl(q.p.en)}</p><p class="small muted">${esc(q.p.say)}</p></div>${btn(s.i + 1 < s.qs.length ? 'পরের প্রশ্ন →' : 'ফলাফল', 'li-next', { cls: 'wide' })}` : ''}`;
  return screen({ title: 'শুনে বুঝুন', backTo: '#/practice', body });
}
on('li-play', () => { const s = li(); speak(s.qs[s.i].p.en); });
on('li-slow', () => { const s = li(); speak(s.qs[s.i].p.en, { slow: true }); });
on('li-pick', (k) => { const s = li(); if (s.picked !== null) return; s.picked = Number(k); if (s.qs[s.i].opts[k] === s.qs[s.i].p.bn) s.score++; render(); });
on('li-next', () => {
  const s = li();
  s.picked = null; s.i++;
  if (s.i >= s.qs.length) update((p) => activity({ ...p, listenBest: Math.max(p.listenBest, s.score) }, s.score * 2, s.score));
  else render();
});
on('li-new', () => { Object.assign(li(), newListen()); render(); });

// ---- speak practice: Bangla → say the English aloud --------------------------------------------
const sk = () => ls('speak', () => ({ qs: pick(pool(), 10), i: 0, show: false, ok: 0, status: '', heard: '' }));
function speakScreen() {
  const s = sk();
  if (s.i >= s.qs.length) {
    return screen({ title: 'বলে বলে শিখুন', backTo: '#/practice', body: `<div class="res-card"><p class="res-emoji">🎤</p><h2>${bn(s.ok)}/${bn(s.qs.length)} সঠিক বলেছেন</h2><p>জোরে বলাই আত্মবিশ্বাসের চাবিকাঠি!</p></div>
      ${btn('আবার', 'sk-new', { cls: 'wide' })}<a class="btn outline wide" href="#/practice">অনুশীলনে ফিরুন</a>` });
  }
  const p = s.qs[s.i];
  const fb = s.status === 'listening' ? '<p class="say-fb listening">🎙️ শুনছি… এখন বলুন</p>'
    : s.status === 'ok' ? `<p class="say-fb ok">✓ সঠিক! শুনেছি: “${esc(s.heard)}”</p>` : s.status === 'try' ? `<p class="say-fb try">শুনেছি: “${esc(s.heard || '…')}”। আবার চেষ্টা করুন।</p>` : '';
  const body = `<div class="row between"><span class="muted small">${bn(s.i + 1)}/${bn(s.qs.length)}</span><span class="score-pill">✓ ${bn(s.ok)}</span></div>${pbar(s.i / s.qs.length)}
    <div class="say-card"><p class="q-label">ইংরেজিতে বলুন</p><p class="q-big">${esc(p.bn)}</p>
      ${s.show || s.status === 'ok' ? `<p class="p-en en big">${hl(p.en)}</p><p class="p-say">${esc(p.say)}</p>${speakBtn(p.en)}` : `<button class="chip" data-act="sk-show">💡 উত্তর দেখুন</button>`}
      ${canListen() ? `<button class="mic ${s.status === 'listening' ? 'live' : ''}" data-act="sk-mic" aria-label="মাইকে বলুন">${icon('mic')}</button>` : ''}
      ${fb}</div>
    <div class="grid2">${canListen() ? '' : btn('✗ পারিনি', 'sk-next', { arg: '0', cls: 'outline' })}${btn(canListen() ? 'পরেরটি →' : '✓ পেরেছি', 'sk-next', { arg: canListen() ? '' : '1', cls: canListen() ? 'wide span2' : 'green' })}</div>`;
  return screen({ title: 'বলে বলে শিখুন', backTo: '#/practice', body });
}
on('sk-show', () => { const s = sk(); s.show = true; speak(s.qs[s.i].en); render(); });
on('sk-mic', async () => {
  const s = sk();
  if (s.status === 'listening') { stopListening(); return; }
  s.status = 'listening'; render();
  try {
    const heard = await listen();
    s.heard = heard[0] || '';
    const ok = heard.length && matchScore(s.qs[s.i].en, heard) >= 0.75;
    if (ok && s.status !== 'ok') { s.ok++; update((p) => activity(p, 4), { render: false }); }
    s.status = ok ? 'ok' : 'try';
  } catch { s.status = ''; toast('মাইক চালু করা যায়নি'); }
  render();
});
on('sk-next', (ok) => {
  const s = sk();
  if (ok === '1') { s.ok++; update((p) => activity(p, 4), { render: false }); }
  Object.assign(s, { i: s.i + 1, show: false, status: '', heard: '' });
  render();
});
on('sk-new', () => { Object.assign(sk(), { qs: pick(pool(), 10), i: 0, show: false, ok: 0, status: '', heard: '' }); render(); });

// ---- sentence building across the open lessons -------------------------------------------------
const bd = () => ls('pbuild', () => newSentence(0));
function newSentence(done) {
  const p = pick(pool(), 1)[0];
  const words = plain(p.ex.en).split(/\s+/);
  return { p, tiles: shuffle(words.map((w, id) => ({ id, w }))), picked: [], result: '', done };
}
function build() {
  const s = bd();
  const picked = s.picked.map((id) => s.tiles.find((t) => t.id === id));
  const left = s.tiles.filter((t) => !s.picked.includes(t.id));
  const body = `<p class="muted small">সাজানো বাক্য: ${bn(s.done)}</p>
    <div class="card build"><p class="q-label">বাংলা বাক্যটি ইংরেজিতে সাজান</p><p class="title">${esc(s.p.ex.bn)}</p>
      <div class="slot ${s.result}">${picked.length ? picked.map((t) => `<button class="tile in" data-act="pb-un" data-arg="${t.id}">${esc(t.w)}</button>`).join('') : '<span class="muted small">শব্দগুলো ঠিক ক্রমে চাপুন</span>'}</div>
      <div class="tiles">${left.map((t) => `<button class="tile" data-act="pb-pick" data-arg="${t.id}">${esc(t.w)}</button>`).join('')}</div>
      ${s.result === 'ok' ? `<p class="say-fb ok">✓ একদম ঠিক! ${speakBtn(s.p.ex.en)}</p>` : s.result === 'bad' ? `<p class="say-fb try">ঠিক বাক্য: <b class="en">${esc(plain(s.p.ex.en))}</b></p>` : ''}
      <p class="small muted">সূত্র: <b class="en">${hl(s.p.en)}</b> = ${esc(s.p.bn)}</p></div>
    <div class="grid2">${btn('↺ আবার', 'pb-reset', { cls: 'outline' })}${btn('পরের বাক্য →', 'pb-next')}</div>`;
  return screen({ title: 'বাক্য সাজান', backTo: '#/practice', body });
}
on('pb-pick', (id) => {
  const s = bd();
  if (s.result) return;
  s.picked.push(Number(id));
  if (s.picked.length === s.tiles.length) {
    const ok = s.picked.map((x) => s.tiles.find((t) => t.id === x).w).join(' ') === plain(s.p.ex.en).split(/\s+/).join(' ');
    s.result = ok ? 'ok' : 'bad';
    if (ok) { s.done++; speak(s.p.ex.en); update((p) => activity(p, 5), { render: false }); }
  }
  render();
});
on('pb-un', (id) => { const s = bd(); if (s.result === 'ok') return; s.result = ''; s.picked = s.picked.filter((x) => x !== Number(id)); render(); });
on('pb-reset', () => { const s = bd(); s.picked = []; s.result = ''; render(); });
on('pb-next', () => { const s = bd(); Object.assign(s, newSentence(s.done)); render(); });

// ---- mega revision: the book's 4 rounds × 12 -------------------------------------------------
const mg = () => ls('mega', () => ({ round: 0, i: 0, flip: false, ok: 0, log: [] }));
function mega() {
  if (!isUnlocked()) {
    return screen({ title: 'মেগা রিভিশন', backTo: '#/practice', body: `<div class="res-card"><p class="res-emoji">🏆</p><h2>৪ রাউন্ড · ৪৮ প্রশ্ন</h2>
      <p>পুরো বইয়ের ১০টি অধ্যায় থেকে বাছাই করা ফ্রেজ। বাংলা দেখো, ইংরেজি বলো, দ্রুত রাউন্ড!</p></div>${unlockBanner('মেগা রিভিশন পুরো অ্যাপের অংশ।')}` });
  }
  const s = mg();
  const items = D.mega.map(phrase).filter(Boolean);
  if (!s.round) {
    return screen({ title: 'মেগা রিভিশন', subtitle: 'বাংলা দেখো, ইংরেজি বলো: দ্রুত রাউন্ড!', backTo: '#/practice', body: `<div class="res-card"><p class="res-emoji">🏆</p>
      <h2>৪টি রাউন্ড, প্রতিটিতে ১২টি ফ্রেজ</h2><p>প্রতিটি বাংলা দেখে ইংরেজিটা জোরে বলুন, তারপর চেপে মিলিয়ে নিন।</p>${P.megaBest ? `<p class="small muted">সেরা: ${bn(P.megaBest)}/৪৮</p>` : ''}</div>
      <div class="grid2">${[1, 2, 3, 4].map((r) => btn(`রাউন্ড ${bn(r)}`, 'mg-round', { arg: r, cls: r === 1 ? '' : 'outline' })).join('')}</div>
      ${btn('▶ সব ৪৮টি একসাথে', 'mg-round', { arg: 'all', cls: 'wide' })}` });
  }
  const list = s.round === 'all' ? items : items.slice((s.round - 1) * 12, s.round * 12);
  if (s.i >= list.length) {
    return screen({ title: 'মেগা রিভিশন', backTo: '#/practice', body: `<div class="res-card"><p class="res-emoji">${s.ok >= list.length * 0.8 ? '🏆' : '💪'}</p>
      <h2>${bn(s.ok)}/${bn(list.length)} পেরেছেন</h2><p>${s.ok === list.length ? 'নিখুঁত! আপনি সত্যিকারের নাট বল্টু মাস্টার!' : 'যেগুলো পারেননি, সেগুলো রিভিশন তালিকায় যোগ হয়েছে।'}</p></div>
      ${btn('অন্য রাউন্ড', 'mg-home', { cls: 'wide' })}` });
  }
  const p = list[s.i];
  const body = `<div class="row between"><span class="muted small">${s.round === 'all' ? 'সব' : `রাউন্ড ${bn(s.round)}/৪`} · ${bn(s.i + 1)}/${bn(list.length)}</span><span class="score-pill">✓ ${bn(s.ok)}</span></div>${pbar(s.i / list.length)}
    <button class="flash mega-card ${s.flip ? 'flipped' : ''}" data-act="mg-flip"><span class="mg-n">${bn((s.round === 'all' ? 0 : (s.round - 1) * 12) + s.i + 1)}</span>
      <p class="q-big">${esc(p.bn)}</p>${s.flip ? `<p class="p-en en big">${hl(p.en)}</p><p class="p-say">${esc(p.say)}</p>` : '<p class="muted small">জোরে বলুন, তারপর চাপুন</p>'}</button>
    ${s.flip ? `<div class="grid2">${btn('✗ পারিনি', 'mg-grade', { arg: '0', cls: 'red' })}${btn('✓ পেরেছি', 'mg-grade', { arg: '1', cls: 'green' })}</div>` : ''}`;
  return screen({ title: 'মেগা রিভিশন', backTo: '#/practice', body });
}
on('mg-round', (r) => { Object.assign(mg(), { round: r === 'all' ? 'all' : Number(r), i: 0, flip: false, ok: 0 }); render(); });
on('mg-home', () => { Object.assign(mg(), { round: 0 }); render(); });
on('mg-flip', () => { const s = mg(); if (s.flip) return; s.flip = true; const items = D.mega.map(phrase).filter(Boolean);
  const list = s.round === 'all' ? items : items.slice((s.round - 1) * 12, s.round * 12); speak(list[s.i].en); render(); });
on('mg-grade', (ok) => {
  const s = mg();
  const items = D.mega.map(phrase).filter(Boolean);
  const list = s.round === 'all' ? items : items.slice((s.round - 1) * 12, s.round * 12);
  const key = list[s.i].key;
  if (ok === '1') s.ok++;
  else update((p) => ({ ...p, cards: { ...p.cards, [key]: { box: 1, due: 0 } } }), { render: false });
  s.i++; s.flip = false;
  if (s.i >= list.length && s.round === 'all') update((p) => activity({ ...p, megaBest: Math.max(p.megaBest, s.ok) }, s.ok * 2, 10), { render: false });
  else update((p) => activity(p, ok === '1' ? 2 : 0), { render: false });
  render();
});

registerRoutes({
  practice: hub,
  p: (mode) => ({ review, speed, listen: listenScreen, speak: speakScreen, build, mega }[mode] || hub)(),
});
export { canOpen };
