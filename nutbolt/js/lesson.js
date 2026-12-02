// A lesson, the book's four-step Nut Bolt method:
// ১ দেখো (phrases + pronunciation) → ২ বলো (say each one aloud 3 times, checked by the mic)
// → ৩ ব্যবহার করো (examples, sentence builder, your own sentence) → ৪ নিজে বলো (quiz).
import { registerRoutes, on, ls, render, go, replace, toast, update, activity, markLesson, lessonState, addCards,
  speak, listen, canListen, matchScore, stopListening, esc, hl, plain, bn, shuffle, pick, icon, P } from './core.js';
import { D, lesson, chapterOf, canOpen, isFree, CH_ICON, CH_COLOR } from './data.js';
import { screen, phraseRow, exampleRow, tipCard, stars, speakBtn, btn, pbar } from './ui.js';
import { purchaseHtml } from './lock.js';

const STEPS = [['see', 'দেখো', '👀'], ['say', 'বলো', '🎤'], ['use', 'ব্যবহার', '✍️'], ['quiz', 'কুইজ', '🏆']];
const PASS = 0.75;

function stepDone(n, s) {
  const st = lessonState(n);
  return { see: st.seen, say: (st.spoke || 0) >= 5, use: st.used, quiz: (st.stars || 0) > 0 }[s];
}

function stepper(n, cur) {
  return `<nav class="stepper" aria-label="ধাপ">${STEPS.map(([s, label, e], i) => `<a href="#/l/${n}/${s}" data-replace class="st ${s === cur ? 'on' : ''} ${stepDone(n, s) ? 'done' : ''}">
    <span class="st-n">${stepDone(n, s) ? '✓' : bn(i + 1)}</span><span>${e} ${label}</span></a>`).join('')}</nav>`;
}

function footer(n, cur) {
  const i = STEPS.findIndex(([s]) => s === cur);
  const prev = i > 0 ? `<a class="btn outline" href="#/l/${n}/${STEPS[i - 1][0]}" data-replace>${icon('prev')} আগের ধাপ</a>` : '<span></span>';
  const next = i < STEPS.length - 1 ? `<a class="btn" href="#/l/${n}/${STEPS[i + 1][0]}" data-replace>পরের ধাপ: ${STEPS[i + 1][1]} ${icon('next')}</a>` : '';
  return `<div class="step-foot">${prev}${next}</div>`;
}

function lockedLesson(L) {
  const c = D.chapter[L.ch];
  return screen({
    title: `পাঠ ${bn(L.n)}`, subtitle: `অধ্যায় ${bn(c.n)} · ${c.bn}`, backTo: `#/ch/${c.n}`,
    body: `<div class="card ch-mini" style="--c:${CH_COLOR[c.n]}"><span class="ch-e">${CH_ICON[c.n]}</span><div><p class="muted small">এই পাঠে যা শিখবেন</p>
      <p class="title">${esc(L.topic)}</p><p class="small muted">৫টি ফ্রেজ · উচ্চারণ · ৫টি উদাহরণ · কুইজ · নাট বল্টু টিপ</p></div></div>
      ${purchaseHtml('এই পাঠটি কেনার পর খুলবে')}`,
  });
}

function lessonScreen(nStr, step = 'see') {
  const n = Number(nStr);
  const L = lesson(n);
  if (!L) return go('#/chapters') || '';
  if (!canOpen(n) || L.stub) return lockedLesson(L);
  if (!STEPS.some(([s]) => s === step)) step = 'see';
  const c = chapterOf(n);
  const body = { see: seeStep, say: sayStep, use: useStep, quiz: quizStep }[step](L);
  const head = `<div class="l-head" style="--c:${CH_COLOR[c.n]}"><span class="ch-e">${CH_ICON[c.n]}</span>
    <div class="grow"><p class="small">অধ্যায় ${bn(c.n)} · ${esc(c.bn)}${isFree(n) ? ' · <b class="free-tag">ফ্রি পাঠ</b>' : ''}</p><h2>${esc(L.topic)}</h2></div></div>`;
  return screen({ title: `পাঠ ${bn(n)}/৭৮`, subtitle: c.en, backTo: `#/ch/${c.n}`, body: head + stepper(n, step) + body + (step === 'quiz' ? '' : footer(n, step)) });
}

// ---- ১ দেখো ------------------------------------------------------------------------------------
function seeStep(L) {
  if (!lessonState(L.n).seen) setTimeout(() => markLesson(L.n, { seen: true }, 5, 1), 0);
  const ps = L.phrases.map((p, i) => ({ ...p, key: `${L.n}.${i}` }));
  return `<div class="stack">
    <div class="row between"><p class="muted small grow">বাংলা দেখুন → ইংরেজি পড়ুন → 🔊 চেপে উচ্চারণ শুনুন। 🐢 চাপলে ধীরে।</p>
      <button class="btn small-btn" data-act="play-all" data-arg="${L.n}">${icon('play')} সব শুনুন</button></div>
    <div class="phrases">${ps.map((p, i) => phraseRow(p, i)).join('')}</div>
  </div>`;
}
let playing = 0;
on('play-all', (n) => {
  const L = lesson(Number(n));
  const run = ++playing;
  const step = (i) => {
    if (run !== playing || i >= L.phrases.length) { document.querySelectorAll('.phrase.now').forEach((e) => e.classList.remove('now')); return; }
    document.querySelectorAll('.phrase').forEach((e, j) => e.classList.toggle('now', j === i));
    speak(L.phrases[i].en, { onend: () => setTimeout(() => step(i + 1), 650) });
  };
  step(0);
});

// ---- ২ বলো -------------------------------------------------------------------------------------
const sayState = (n) => ls(`say:${n}`, () => ({ i: 0, count: [0, 0, 0, 0, 0], heard: '', status: '' }));
function sayStep(L) {
  const s = sayState(L.n);
  const p = L.phrases[s.i];
  const done = s.count.filter((c) => c >= 3).length;
  const dots = [0, 1, 2].map((k) => `<i class="${k < s.count[s.i] ? 'on' : ''}"></i>`).join('');
  const fb = s.status === 'listening' ? '<p class="say-fb listening">🎙️ শুনছি… এখন বলুন</p>'
    : s.status === 'ok' ? `<p class="say-fb ok">✓ চমৎকার! শুনেছি: “${esc(s.heard)}”</p>`
      : s.status === 'try' ? `<p class="say-fb try">আবার চেষ্টা করুন। শুনেছি: “${esc(s.heard || '…')}”</p>`
        : s.status === 'err' ? `<p class="say-fb try">মাইক চালু করা যায়নি। ব্রাউজারকে মাইকের অনুমতি দিন, অথবা জোরে বলে “বলেছি ✓” চাপুন।</p>` : '';
  return `<div class="stack">
    <p class="muted small">প্রতিটি ফ্রেজ জোরে <b>৩ বার</b> বলুন। ${canListen() ? 'মাইক চেপে বলুন, অ্যাপ শুনে মিলিয়ে দেখবে।' : 'বলার পর “বলেছি ✓” চাপুন।'}</p>
    <div class="say-progress">${L.phrases.map((_, k) => `<button class="sp ${k === s.i ? 'on' : ''} ${s.count[k] >= 3 ? 'done' : ''}" data-act="say-go" data-arg="${k}">${bn(k + 1)}</button>`).join('')}
      <span class="muted small">${bn(done)}/৫ সম্পন্ন</span></div>
    <div class="say-card">
      <p class="p-bn big">${esc(p.bn)}</p>
      <p class="p-en en big">${hl(p.en)}</p>
      <p class="p-say">উচ্চারণ: ${esc(p.say)}</p>
      <div class="row center-row">${speakBtn(p.en)}${speakBtn(p.en, { slow: true })}</div>
      <div class="dots" aria-label="${bn(s.count[s.i])}/৩ বার">${dots}</div>
      ${canListen() ? `<button class="mic ${s.status === 'listening' ? 'live' : ''}" data-act="say-mic" data-arg="${L.n}" aria-label="মাইকে বলুন">${icon('mic')}</button>
        <p class="small muted">মাইক চেপে বলুন</p>` : ''}
      ${fb}
      <button class="btn ${canListen() ? 'outline' : ''}" data-act="say-self" data-arg="${L.n}">বলেছি ✓</button>
    </div>
  </div>`;
}
function sayCount(n) {
  const s = sayState(n);
  s.count[s.i] = Math.min(3, s.count[s.i] + 1);
  const total = s.count.filter((c) => c >= 3).length;
  if (total > (lessonState(n).spoke || 0)) markLesson(n, { spoke: total }, 3, 1);
  if (s.count[s.i] >= 3) {
    const nextI = s.count.findIndex((c) => c < 3);
    setTimeout(() => {
      if (nextI >= 0) { s.i = nextI; s.status = ''; s.heard = ''; } else toast('দারুণ! ৫টি ফ্রেজই ৩ বার করে বলেছেন 🎉');
      render();
    }, 900);
  }
}
on('say-go', (k) => { const n = location.hash.split('/')[2]; Object.assign(sayState(n), { i: Number(k), status: '', heard: '' }); render(); });
on('say-self', (n) => { const s = sayState(n); s.status = ''; sayCount(n); render(); });
on('say-mic', async (n) => {
  const s = sayState(n);
  if (s.status === 'listening') { stopListening(); return; }
  s.status = 'listening'; s.heard = '';
  render();
  try {
    const heard = await listen();
    const target = lesson(Number(n)).phrases[s.i].en;
    s.heard = heard[0] || '';
    if (heard.length && matchScore(target, heard) >= PASS) { s.status = 'ok'; sayCount(n); } else s.status = 'try';
  } catch { s.status = 'err'; }
  render();
});

// ---- ৩ ব্যবহার করো ---------------------------------------------------------------------------
const useState = (n) => ls(`use:${n}`, () => ({ hide: false, shown: [] }));
const buildState = (n, L) => ls(`build:${n}`, () => newBuild(L, Math.floor(Math.random() * L.examples.length)));
function newBuild(L, ex) {
  const words = plain(L.examples[ex].en).split(/\s+/);
  return { ex, tiles: shuffle(words.map((w, id) => ({ id, w }))), picked: [], result: '' };
}
function useStep(L) {
  const u = useState(L.n);
  const b = buildState(L.n, L);
  const target = plain(L.examples[b.ex].en);
  const picked = b.picked.map((id) => b.tiles.find((t) => t.id === id));
  const left = b.tiles.filter((t) => !b.picked.includes(t.id));
  if (!lessonState(L.n).used) setTimeout(() => markLesson(L.n, { used: true }, 5, 1), 0);
  return `<div class="stack">
    <div class="row between"><h3 class="h3">বাক্যে ব্যবহার: উদাহরণে দেখি</h3>
      <label class="switch"><input type="checkbox" data-change="use-hide" data-arg="${L.n}" ${u.hide ? 'checked' : ''}><span>নিজে বলুন মোড</span></label></div>
    ${u.hide ? '<p class="muted small">বাংলা দেখে ইংরেজি বাক্যটা নিজে বলুন, তারপর চেপে মিলিয়ে নিন।</p>' : ''}
    <div class="examples">${L.examples.map((e, i) => exampleRow(e, { hideEn: u.hide && !u.shown.includes(i), id: `${L.n}:${i}` })).join('')}</div>

    <h3 class="h3">🧩 বাক্য সাজান</h3>
    <div class="card build">
      <p class="muted small">বাংলা: <b class="on-c">${esc(L.examples[b.ex].bn)}</b></p>
      <div class="slot ${b.result}">${picked.length ? picked.map((t) => `<button class="tile in" data-act="b-un" data-arg="${L.n}:${t.id}">${esc(t.w)}</button>`).join('') : '<span class="muted small">নিচের শব্দগুলো ঠিক ক্রমে চাপুন</span>'}</div>
      <div class="tiles">${left.map((t) => `<button class="tile" data-act="b-pick" data-arg="${L.n}:${t.id}">${esc(t.w)}</button>`).join('')}</div>
      ${b.result === 'ok' ? `<p class="say-fb ok">✓ একদম ঠিক! ${speakBtn(target)}</p>` : b.result === 'bad' ? `<p class="say-fb try">ক্রমটা মেলেনি। ঠিক বাক্য: <b class="en">${esc(target)}</b></p>` : ''}
      <div class="row">${btn('↺ আবার', 'b-reset', { arg: L.n, cls: 'outline' })}${btn('আরেকটি বাক্য →', 'b-next', { arg: L.n, cls: 'outline' })}</div>
    </div>

    <h3 class="h3">✍️ নিজের একটা বাক্য বানান</h3>
    <div class="card">
      <p class="small muted">এই পাঠের যেকোনো ফ্রেজ দিয়ে নিজের জীবনের একটা বাক্য লিখুন, তারপর জোরে বলুন। অ্যাপে জমা থাকবে।</p>
      <textarea class="note" rows="2" data-input="note-${L.n}" placeholder="যেমন: ${esc(plain(L.examples[0].en))}">${esc(P.notes[L.n] || '')}</textarea>
      ${P.notes[L.n] ? `<div class="row">${speakBtn(P.notes[L.n])}<span class="small muted">আপনার বাক্যটা শুনুন</span></div>` : ''}
    </div>
    ${tipCard(L.tip)}
  </div>`;
}
on('use-hide', (_v, el) => { const u = useState(el.dataset.arg); u.hide = el.checked; u.shown = []; render(); });
on('reveal', (id) => { const [n, i] = id.split(':'); const u = useState(n); u.shown.push(Number(i)); speak(lesson(Number(n)).examples[i].en); render(); });
on('b-pick', (arg) => {
  const [n, id] = arg.split(':').map(Number);
  const L = lesson(n);
  const b = buildState(n, L);
  if (b.result) return;
  b.picked.push(id);
  if (b.picked.length === b.tiles.length) {
    const said = b.picked.map((x) => b.tiles.find((t) => t.id === x).w).join(' ');
    const ok = said === plain(L.examples[b.ex].en).split(/\s+/).join(' ');
    b.result = ok ? 'ok' : 'bad';
    if (ok) { speak(L.examples[b.ex].en); update((p) => activity(p, 5)); }
  }
  render();
});
on('b-un', (arg) => { const [n, id] = arg.split(':').map(Number); const b = buildState(n, lesson(n)); if (b.result === 'ok') return; b.result = ''; b.picked = b.picked.filter((x) => x !== id); render(); });
on('b-reset', (n) => { const b = buildState(Number(n), lesson(Number(n))); b.picked = []; b.result = ''; render(); });
on('b-next', (n) => {
  const L = lesson(Number(n));
  const b = buildState(Number(n), L);
  Object.assign(b, newBuild(L, (b.ex + 1) % L.examples.length));
  render();
});
document.addEventListener('input', (e) => {
  const k = e.target.dataset?.input;
  if (!k?.startsWith('note-')) return;
  const n = k.slice(5);
  const v = e.target.value;
  update((p) => { const notes = { ...p.notes }; if (v.trim()) notes[n] = v; else delete notes[n]; return { ...p, notes }; }, { render: false });
});

// ---- ৪ কুইজ: বাংলা দেখে ইংরেজি, শূন্যস্থান, শুনে বোঝা -------------------------------------------
const firstMark = (s) => (s.match(/\{([^}]*)\}/) || [])[1] || '';
function blankOptions(L, answer) {
  const pool = new Set();
  L.examples.forEach((e) => { const m = firstMark(e.en); if (m) pool.add(m); });
  L.phrases.forEach((p) => { const m = firstMark(p.en); if (m) pool.add(m); });
  for (const n of D.chapter[L.ch].lessons) {
    const o = lesson(n);
    if (pool.size >= 8 || !o || o.stub) continue;
    o.examples.forEach((e) => { const m = firstMark(e.en); if (m) pool.add(m); });
  }
  ['in', 'on', 'at', 'for', 'with', 'from', 'to', 'by'].forEach((w) => { if (pool.size < 4) pool.add(w); });
  pool.delete(answer);
  const lowerAns = answer.toLowerCase();
  const others = [...pool].filter((w) => w.toLowerCase() !== lowerAns);
  return shuffle([answer, ...pick(others, 3)]);
}
function makeQuiz(L) {
  const qs = [];
  L.phrases.forEach((p, i) => qs.push({ t: 'bn2en', i, prompt: p.bn, answer: plain(p.en), opts: shuffle(L.phrases.map((x) => plain(x.en))), say: p.en }));
  pick([0, 1, 2, 3, 4], 3).forEach((i) => {
    const e = L.examples[i];
    const m = firstMark(e.en);
    if (!m) return;
    const blanked = esc(e.en.replace(`{${m}}`, '\u0000').replace(/[{}]/g, '')).replace('\u0000', '<span class="blank">_____</span>');
    qs.push({ t: 'blank', i, promptHtml: blanked, hint: e.bn, answer: m, opts: blankOptions(L, m), say: e.en });
  });
  pick([0, 1, 2, 3, 4], 2).forEach((i) => qs.push({ t: 'listen', i, answer: L.phrases[i].bn, opts: shuffle(L.phrases.map((x) => x.bn)), say: L.phrases[i].en }));
  return { qs: shuffle(qs), i: 0, score: 0, picked: null, done: false, heard: '', mic: '' };
}
const quizState = (n) => ls(`quiz:${n}`, () => makeQuiz(lesson(Number(n))));

function quizStep(L) {
  const q = quizState(L.n);
  if (q.done) return quizResult(L, q);
  const cur = q.qs[q.i];
  const answered = q.picked !== null;
  const label = { bn2en: 'বাংলা দেখে ইংরেজিটা বলুন বা বেছে নিন', blank: 'শূন্যস্থানে সঠিক শব্দ বসান', listen: 'শুনে বলুন, বাংলায় কী বোঝায়?' }[cur.t];
  const prompt = cur.t === 'bn2en' ? `<p class="q-big">${esc(cur.prompt)}</p>`
    : cur.t === 'blank' ? `<p class="q-sent en">${cur.promptHtml}</p><p class="muted small">${esc(cur.hint)}</p>`
      : `<button class="listen-btn" data-act="q-play" data-arg="${L.n}">${icon('speaker')}<span>আবার শুনুন</span></button>`;
  const opts = cur.opts.map((o, k) => {
    const st = !answered ? '' : o === cur.answer ? 'right' : k === q.picked ? 'wrong' : 'dim';
    return `<button class="opt ${st} ${cur.t === 'listen' ? '' : 'en'}" data-act="q-pick" data-arg="${L.n}:${k}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  const mic = cur.t === 'bn2en' && canListen() && !answered
    ? `<button class="btn outline mic-inline ${q.mic === 'listening' ? 'live' : ''}" data-act="q-mic" data-arg="${L.n}">${icon('mic')} ${q.mic === 'listening' ? 'শুনছি…' : 'বলে উত্তর দিন'}</button>` : '';
  return `<div class="stack quiz">
    <div class="row between"><span class="muted small">প্রশ্ন ${bn(q.i + 1)}/${bn(q.qs.length)}</span><span class="score-pill">✓ ${bn(q.score)}</span></div>
    ${pbar(q.i / q.qs.length)}
    <div class="q-card"><p class="q-label">${label}</p>${prompt}</div>
    ${mic}${q.mic === 'miss' ? `<p class="say-fb try">শুনেছি: “${esc(q.heard || '…')}”। আবার বলুন, অথবা নিচ থেকে বেছে নিন।</p>` : ''}
    <div class="opts">${opts}</div>
    ${answered ? `<div class="explain">${speakBtn(cur.say)}<p class="en">${hl(cur.say)}</p></div>
      <button class="btn wide" data-act="q-next" data-arg="${L.n}">${q.i + 1 < q.qs.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন'}</button>` : ''}
  </div>`;
}
function answer(n, ok, k) {
  const q = quizState(n);
  q.picked = k;
  if (ok) q.score++;
  speak(q.qs[q.i].say);
  render();
}
on('q-pick', (arg) => { const [n, k] = arg.split(':'); const q = quizState(n); if (q.picked !== null) return; answer(n, q.qs[q.i].opts[k] === q.qs[q.i].answer, Number(k)); });
on('q-play', (n) => { const q = quizState(n); speak(q.qs[q.i].say); });
on('q-mic', async (n) => {
  const q = quizState(n);
  if (q.mic === 'listening') { stopListening(); return; }
  q.mic = 'listening'; render();
  try {
    const heard = await listen();
    const cur = q.qs[q.i];
    q.heard = heard[0] || '';
    if (heard.length && matchScore(cur.say, heard) >= PASS) { q.mic = ''; toast('🎤 সঠিক উচ্চারণ!'); answer(n, true, cur.opts.indexOf(cur.answer)); return; }
    q.mic = 'miss';
  } catch { q.mic = ''; toast('মাইক চালু করা যায়নি'); }
  render();
});
on('q-next', (n) => {
  const q = quizState(n);
  q.picked = null; q.mic = ''; q.heard = '';
  if (q.i + 1 < q.qs.length) q.i++;
  else finishQuiz(Number(n), q);
  render();
});
function finishQuiz(n, q) {
  q.done = true;
  const st = q.score >= 9 ? 3 : q.score >= 7 ? 2 : q.score >= 5 ? 1 : 0;
  q.stars = st;
  const prev = lessonState(n);
  markLesson(n, { best: Math.max(prev.best || 0, q.score), stars: Math.max(prev.stars || 0, st), at: Date.now() }, q.score * 3, 5);
  if (st > 0) addCards(lesson(n).phrases.map((_, i) => `${n}.${i}`));
}
function nextLessonN(n) {
  for (let k = n + 1; k <= 78; k++) if (canOpen(k)) return k;
  return null;
}
function quizResult(L, q) {
  const msg = q.stars === 3 ? 'অসাধারণ! আপনি এই পাঠের নাট বল্টু টাইট করে ফেলেছেন!' : q.stars === 2 ? 'খুব ভালো! আরেকবার দিলে ৩ তারা নিশ্চিত।'
    : q.stars === 1 ? 'ভালো শুরু! ফ্রেজগুলো আরেকবার জোরে বলে কুইজটা আবার দিন।' : 'ভুল হবেই, থামবেন না! “দেখো” আর “বলো” ধাপ আবার করে কুইজ দিন।';
  const nx = nextLessonN(L.n);
  return `<div class="stack result">
    <div class="res-card">${q.stars >= 2 ? '<div class="confetti" aria-hidden="true"></div>' : ''}
      <p class="res-emoji">${['💪', '👍', '🌟', '🏆'][q.stars]}</p>
      <h2>${bn(q.score)}/${bn(q.qs.length)} সঠিক</h2>${stars(q.stars)}
      <p>${msg}</p><p class="small muted">+${bn(q.score * 3)} XP${q.stars ? ' · ফ্রেজগুলো রিভিশন তালিকায় যোগ হয়েছে' : ' · ৫টি সঠিক হলে পাঠটি শেষ হবে'}</p></div>
    ${tipCard(L.tip)}
    <div class="grid2">${btn('↺ আবার কুইজ', 'q-again', { arg: L.n, cls: 'outline' })}
      ${nx ? `<a class="btn" href="#/l/${nx}/see">পরের পাঠ ${icon('next')}</a>` : `<button class="btn" data-act="buy" data-arg="">🔓 পরের পাঠ খুলুন</button>`}</div>
  </div>`;
}
on('q-again', (n) => { resetQuiz(n); render(); });
function resetQuiz(n) { const q = quizState(n); Object.assign(q, makeQuiz(lesson(Number(n)))); }

// Play the sound of a listening question as soon as it appears.
let lastPlayed = '';
export function lessonAfterRender(route) {
  if (route.name !== 'l' || route.args[1] !== 'quiz') return;
  const n = route.args[0];
  if (!canOpen(n)) return;
  const q = quizState(n);
  const id = `${n}:${q.i}:${q.done}`;
  if (!q.done && q.qs[q.i].t === 'listen' && q.picked === null && lastPlayed !== id) { lastPlayed = id; setTimeout(() => speak(q.qs[q.i].say), 250); }
}

registerRoutes({ l: lessonScreen });
export { STEPS, stepDone };
// Links marked data-replace move between steps without growing the back stack.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-replace]');
  if (!a) return;
  e.preventDefault();
  replace(a.getAttribute('href'));
});
