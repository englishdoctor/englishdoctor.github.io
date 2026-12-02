// প্র্যাকটিস: the interview simulator (the board asks aloud, you answer and record, then hear yourself,
// check your answer and compare with the model answer), the question bank, and full mock interviews with
// the course's 50-mark scorecard.
import { registerRoutes, on, ls, render, go, toast, update, activity, rateAnswer, P, esc, bn, icon, shuffle, pick, speak, stopSpeaking,
  canRecord, startRecording, stopRecording, isRecording, canSpeakBn } from './core.js';
import { D, CATS, openQuestions, qOpen, isUnlocked, sectors, slidesTitled } from './data.js';
import { screen, section, btn, pbar, ring, stars, speakBtn, favBtn, emptyState, lockRow } from './ui.js';
import { unlockBanner } from './lock.js';

const isBn = (t) => /[ঀ-৿]/.test(t) && (t.match(/[ঀ-৿]/g) || []).length > (t.match(/[A-Za-z]/g) || []).length;
const practised = () => Object.keys(P.qa).length;
const avgStars = () => { const v = Object.values(P.qa).map((x) => x.best); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
export const randomQuestion = () => { const qs = openQuestions(); return qs.length ? qs[Math.floor(Math.random() * qs.length)] : null; };

// ---- hub -----------------------------------------------------------------------------------------
function hub() {
  const open = openQuestions();
  const total = D.meta.questions || D.questions.length;
  const cats = Object.entries(CATS).map(([k, [e, label]]) => {
    const n = open.filter((q) => q.cat === k).length;
    return `<a class="cat" href="#/bank/${k}"><span>${e}</span><b>${label}</b><small>${n ? `${bn(n)}টি প্রশ্ন` : '🔒 পুরো কোর্সে'}</small></a>`;
  }).join('');
  const best = Math.max(0, ...P.mocks.map((m) => m.score));
  const body = `<div class="card sim-hero">
      <p class="pill-y">ইন্টারভিউ সিমুলেটর</p>
      <h2>বোর্ড প্রশ্ন করবে, আপনি উত্তর দেবেন</h2>
      <p class="small">প্রশ্ন শুনুন → উত্তর রেকর্ড করুন → নিজের উত্তর শুনুন → মডেল উত্তরের সাথে মেলান</p>
      <a class="btn gold big wide" href="#/sim/random">${icon('mic')} এখনই একটি প্রশ্ন নিন</a></div>
    <div class="stats3"><div><b>${bn(practised())}</b><span>প্রশ্ন প্র্যাকটিস</span></div><div><b>${avgStars() ? bn(avgStars().toFixed(1)) : '–'}</b><span>গড় তারা</span></div>
      <div><b>${best ? `${bn(best)}/৫০` : '–'}</b><span>সেরা মক</span></div></div>
    <a class="card mock-card" href="#/mock"><span class="mk-e">🎭</span><div class="grow"><b>পূর্ণাঙ্গ মক ইন্টারভিউ</b>
      <p class="small muted">${isUnlocked() ? 'প্রবেশ থেকে বিদায়: পরিচয়, খাতভিত্তিক ৩টি, ১টি কঠিন প্রশ্ন, বোর্ডকে প্রশ্ন, তারপর ৫০ নম্বরের স্কোরকার্ড' : 'ফ্রিতে ৩ প্রশ্নের মিনি মক · পুরো কোর্সে পূর্ণাঙ্গ মক ও স্কোরকার্ড'}</p></div>${icon('next')}</a>
    ${section('প্রশ্নব্যাংক', `<span class="small muted">${bn(open.length)}/${bn(total)} খোলা</span>`)}
    <div class="cats">${cats}</div>
    ${P.fav.length ? `<a class="card row" href="#/bank/fav"><span class="mk-e">❤️</span><div class="grow"><b>সেভ করা প্রশ্ন</b><p class="small muted">${bn(P.fav.length)}টি</p></div>${icon('next')}</a>` : ''}
    ${unlockBanner(`ফ্রিতে ${bn(open.length)}টি প্রশ্ন খোলা। পুরো কোর্সে ${bn(total)}টি প্রশ্ন, ${bn(D.meta.answers || 41)}টির মডেল উত্তর।`)}`;
  return screen({ title: 'প্র্যাকটিস', subtitle: 'সিমুলেটর, প্রশ্নব্যাংক ও মক ইন্টারভিউ', backTo: '', body });
}

// ---- question bank ---------------------------------------------------------------------------------
function bank(cat = 'hr') {
  const isFav = cat === 'fav';
  const all = isFav ? P.fav.map((id) => D.q[id]).filter(Boolean) : D.questions.filter((q) => q.cat === cat);
  const [e, label] = isFav ? ['❤️', 'সেভ করা প্রশ্ন'] : CATS[cat] || ['', ''];
  const groups = {};
  for (const q of all) (groups[q.sector || ''] ??= []).push(q);
  const row = (q) => {
    const st = P.qa[q.id];
    return `<a class="qrow" href="#/sim/${q.id}"><span class="num">${q.answer ? '💡' : 'Q'}</span>
      <div class="grow"><p class="en">${esc(q.q)}</p>${q.alt ? `<p class="bn small muted">${esc(q.alt)}</p>` : ''}${st ? stars(st.best) : ''}</div>${icon('mic')}</a>`;
  };
  const openN = all.filter(qOpen).length;
  const body = `<p class="small muted">💡 = মডেল উত্তর আছে · প্রশ্নে চাপুন, সিমুলেটরে উত্তর দিন</p>
    ${Object.entries(groups).map(([g, qs]) => `${g ? section(g) : ''}<div class="qlist">${qs.filter(qOpen).map(row).join('')}</div>`).join('')}
    ${openN < all.length ? lockRow(`আরও ${bn(all.length - openN)}টি প্রশ্ন পুরো কোর্সে`, 'মডেল উত্তর ও "বোর্ড জানতে চায়" সহ') : ''}
    ${!all.length ? emptyState(e, 'এখানে এখনো কিছু নেই', isFav ? 'প্রশ্নের পাশে ❤️ চাপলে এখানে সেভ থাকবে।' : '') : ''}
    ${openN < all.length ? unlockBanner() : ''}`;
  return screen({ title: `${e} ${label}`, subtitle: `${bn(all.length)}টি প্রশ্ন`, backTo: '#/practice', body });
}

// ---- simulator -------------------------------------------------------------------------------------
const CHECKS = [
  ['direct', 'প্রশ্নের সরাসরি উত্তর দিয়েছি, ঘুরিয়ে বলিনি'],
  ['proof', 'একটি বাস্তব উদাহরণ বা সংখ্যা ছিল'],
  ['link', 'উত্তরটি পদ বা প্রতিষ্ঠানের সাথে যুক্ত করেছি'],
  ['voice', 'স্পষ্ট, শান্ত আর আত্মবিশ্বাসী কণ্ঠে বলেছি'],
];
const simState = () => ls('sim', () => ({ id: null, phase: 'ask', rec: null, secs: 0, checks: {}, showModel: false, saved: false }));
let tick = null;

function sim(id) {
  if (id === 'random') {
    const q = randomQuestion();
    if (q) { setTimeout(() => go(`#/sim/${q.id}`), 0); return ''; }
  }
  const q = D.q[id];
  if (!q || !qOpen(q)) {
    return screen({ title: 'সিমুলেটর', backTo: '#/practice', body: `${emptyState('🔒', 'এই প্রশ্নটি পুরো কোর্সে আছে', 'কিনলে সব প্রশ্ন, মডেল উত্তর আর পূর্ণাঙ্গ মক ইন্টারভিউ খুলে যাবে।')}${unlockBanner()}` });
  }
  const s = simState();
  if (s.id !== id) { Object.assign(s, { id, phase: 'ask', rec: null, secs: 0, checks: {}, showModel: false, saved: false }); }
  const [ce, cl] = CATS[q.cat] || ['', ''];
  const target = /about yourself|পরিচয় দিন|introduce/i.test(q.q) ? [60, 90] : [30, 90];
  const ask = `<div class="board"><div class="board-av">👔</div><div class="grow"><p class="q-label">বোর্ড জিজ্ঞেস করছে · ${ce} ${cl}${q.sector ? ` · ${esc(q.sector)}` : ''}</p>
      <p class="q-big">${esc(q.q)}</p>${q.alt ? `<p class="muted">${esc(q.alt)}</p>` : ''}</div></div>
    <div class="row center-row">${speakBtn(q.q)}${favBtn(q.id)}</div>
    ${isBn(q.q) && !canSpeakBn() ? '<p class="small muted center">এই ডিভাইসে বাংলা পড়ে শোনানোর ভয়েস নেই, প্রশ্নটি পড়ে নিন।</p>' : ''}`;
  let main = '';
  if (s.phase === 'ask' || s.phase === 'rec') {
    const live = s.phase === 'rec';
    main = `<div class="rec-box ${live ? 'live' : ''}">
        <p class="rec-time">${bn(Math.floor(s.secs / 60))}:${bn(String(s.secs % 60).padStart(2, '0'))}</p>
        <p class="small muted">লক্ষ্য: ${bn(target[0])}–${bn(target[1])} সেকেন্ড ${live && s.secs > target[1] ? '· <b class="warn">সময় বেশি হয়ে যাচ্ছে, গুছিয়ে শেষ করুন</b>' : ''}</p>
        <button class="mic ${live ? 'live' : ''}" data-act="sim-rec" aria-label="${live ? 'থামান' : 'রেকর্ড শুরু'}">${icon(live ? 'stop' : 'mic')}</button>
        <p class="small">${live ? 'বলা শেষ হলে থামান' : canRecord() ? 'চেপে উত্তর দেওয়া শুরু করুন (রেকর্ড হবে)' : 'চেপে টাইমার চালু করুন, তারপর জোরে উত্তর দিন'}</p></div>
      ${live ? '' : `<button class="link center wide small" data-act="sim-skip">রেকর্ড ছাড়াই মডেল উত্তর দেখুন</button>`}`;
  } else {
    const auto = Math.min(5, 1 + Object.values(s.checks).filter(Boolean).length);
    const lenMsg = !s.secs ? '' : s.secs < target[0] - 10 ? `উত্তর একটু ছোট হয়েছে (${bn(s.secs)} সেকেন্ড)। একটি উদাহরণ যোগ করুন।`
      : s.secs > target[1] + 15 ? `উত্তর লম্বা হয়েছে (${bn(s.secs)} সেকেন্ড)। ${bn(target[1])} সেকেন্ডের মধ্যে আনুন।` : `চমৎকার দৈর্ঘ্য: ${bn(s.secs)} সেকেন্ড ✓`;
    main = `${s.rec ? `<div class="card"><p class="q-label">🎧 নিজের উত্তর শুনুন</p><audio controls src="${s.rec}" class="audio"></audio></div>` : ''}
      ${lenMsg ? `<div class="len ${/✓/.test(lenMsg) ? 'ok' : ''}">⏱ ${lenMsg}</div>` : ''}
      <div class="card"><p class="q-label">✅ নিজের উত্তর যাচাই করুন</p>${CHECKS.map(([k, t]) => `<button class="check ${s.checks[k] ? 'on' : ''}" data-act="sim-check" data-arg="${k}"><span class="box">${s.checks[k] ? '✓' : ''}</span><span>${t}</span></button>`).join('')}
        <div class="row between"><span>আপনার রেটিং</span>${stars(auto)}</div></div>
      ${q.wants ? `<div class="wants"><b>🎯 বোর্ড জানতে চায়:</b> ${esc(q.wants)}</div>` : ''}
      ${q.answer ? `<div class="model"><p class="q-label">💡 মডেল উত্তর ${speakBtn(q.answer, { cls: 'mini' })}</p><p>${esc(q.answer)}</p>${q.answerBn ? `<p class="muted small">${esc(q.answerBn)}</p>` : ''}
        ${q.weak ? `<p class="small weak">✗ দুর্বল উত্তর: “${esc(q.weak)}”</p>` : ''}</div>`
        : '<div class="card small muted">এই প্রশ্নের মডেল উত্তর নেই। শেখা সূত্র ব্যবহার করুন: অভিজ্ঞতায় STAR, ছোট উত্তরে PAR, মতামতে PREP।</div>'}
      <div class="grid2">${btn('↺ আবার উত্তর দিন', 'sim-again', { cls: 'outline' })}${btn(s.saved ? 'পরের প্রশ্ন →' : 'সেভ করে পরেরটি →', 'sim-next')}</div>`;
  }
  return screen({ title: 'ইন্টারভিউ সিমুলেটর', subtitle: q.answer ? 'মডেল উত্তর সহ' : 'প্র্যাকটিস প্রশ্ন', backTo: '#/practice', body: ask + main });
}
async function recToggle(afterStop) {
  const s = simState();
  if (s.phase === 'rec') {
    clearInterval(tick);
    const r = canRecord() && isRecording() ? await stopRecording() : null;
    if (r) { s.rec = r.url; }
    s.phase = 'review';
    afterStop?.();
    render();
    return;
  }
  stopSpeaking();
  if (canRecord()) {
    try { await startRecording(); } catch { toast('মাইকের অনুমতি পাওয়া যায়নি। শুধু টাইমার দিয়ে অনুশীলন করুন।'); }
  }
  s.phase = 'rec'; s.secs = 0; s.rec = null;
  tick = setInterval(() => { s.secs++; if (location.hash.startsWith('#/sim/') || location.hash.startsWith('#/mock')) render(); }, 1000);
  render();
}
on('sim-rec', () => recToggle());
on('sim-skip', () => { const s = simState(); s.phase = 'review'; render(); });
on('sim-check', (k) => { const s = simState(); s.checks[k] = !s.checks[k]; render(); });
on('sim-again', () => { const s = simState(); Object.assign(s, { phase: 'ask', rec: null, secs: 0, checks: {}, saved: false }); render(); });
on('sim-next', () => {
  const s = simState();
  if (!s.saved) { rateAnswer(s.id, Math.min(5, 1 + Object.values(s.checks).filter(Boolean).length)); toast('সেভ হয়েছে ✓'); }
  const pool = openQuestions().filter((q) => q.id !== s.id);
  const nx = pool.find((q) => !P.qa[q.id]) || pool[Math.floor(Math.random() * pool.length)];
  if (nx) go(`#/sim/${nx.id}`);
});

// Read the question aloud when it first appears.
let spokenFor = '';
export function simAfterRender(route) {
  if (route.name === 'certificate') return;
  if (route.name === 'sim') {
    const s = simState();
    const q = D.q[route.args[0]];
    if (q && qOpen(q) && s.phase === 'ask' && spokenFor !== q.id) { spokenFor = q.id; setTimeout(() => speak(q.q), 300); }
  }
  if (route.name === 'mock') {
    const m = mockState();
    const k = `${m.at}:${m.i}`;
    if (m.stage === 'q' && m.phase === 'ask' && spokenFor !== k) { spokenFor = k; setTimeout(() => speak(m.qs[m.i].q), 300); }
  }
}

// ---- mock interview --------------------------------------------------------------------------------
const mockState = () => ls('mock', () => ({ stage: 'setup', sector: '', qs: [], i: 0, phase: 'ask', secs: 0, recs: [], crit: [], at: 0 }));
function buildMock(sector) {
  const open = openQuestions();
  const intro = D.q.s20 || open.find((q) => /about yourself/i.test(q.q));
  if (!isUnlocked()) return pick(open.filter((q) => q.answer), 3);
  const sec = shuffle(open.filter((q) => (sector ? q.sector === sector : q.cat === 'hr') && q.id !== intro?.id));
  const secQs = [...sec.filter((q) => q.answer), ...sec.filter((q) => !q.answer)].slice(0, 3);
  while (secQs.length < 3) { const x = pick(open.filter((q) => q.cat === 'hr' && !secQs.includes(q) && q !== intro), 1)[0]; if (!x) break; secQs.push(x); }
  const tough = pick(open.filter((q) => q.cat === 'stress'), 1);
  const ask = { id: 'ask', q: 'Do you have any questions for us?', alt: 'বোর্ডকে আপনার কোনো প্রশ্ন আছে?', answer: '', wants: 'একটি বুদ্ধিদীপ্ত প্রশ্ন করুন: পদের দায়িত্ব, প্রশিক্ষণ বা সফলতার মাপকাঠি নিয়ে।', cat: 'hr' };
  return [intro, ...secQs, ...tough, ask].filter(Boolean);
}
function scoreCriteria() {
  const sl = slidesTitled(/^Interview Satisfaction Scorecard/);
  return sl.flatMap((s) => s.rows.map((r) => r[1]));
}
function mock() {
  const m = mockState();
  let body = '';
  if (m.stage === 'setup') {
    const secs = sectors();
    body = `<div class="card sim-hero"><p class="pill-y">মক ইন্টারভিউ</p><h2>${isUnlocked() ? 'বাস্তব বোর্ডের মতো পূর্ণাঙ্গ ইন্টারভিউ' : 'মিনি মক: ৩টি প্রশ্ন'}</h2>
        <p class="small">${isUnlocked() ? 'প্রবেশ → পরিচয় → খাতভিত্তিক ৩টি → ১টি কঠিন প্রশ্ন → বোর্ডকে প্রশ্ন → বিদায় → স্কোরকার্ড' : 'মডেল উত্তরসহ ৩টি প্রশ্ন। পুরো কোর্সে খাত বেছে পূর্ণাঙ্গ মক আর ৫০ নম্বরের স্কোরকার্ড।'}</p></div>
      ${isUnlocked() ? `${section('আপনার খাত বেছে নিন')}<div class="chips">${['', ...secs].map((x) => `<button class="chip ${m.sector === x ? 'on' : ''}" data-act="mock-sector" data-arg="${esc(x)}">${esc(x || 'সাধারণ (HR)')}</button>`).join('')}</div>` : ''}
      ${btn('🚪 শুরু করুন', 'mock-start', { cls: 'wide big' })}
      ${P.mocks.length ? `${section('আগের মক ইন্টারভিউ')}<div class="card">${P.mocks.slice(-5).reverse().map((x) => `<div class="row between li"><span>${new Date(x.at).toLocaleDateString('en-GB')} · ${esc(x.sector || 'সাধারণ')}</span><b>${x.score ? `${bn(x.score)}/৫০` : `${bn(x.n)}টি প্রশ্ন`}</b></div>`).join('')}</div>` : ''}
      ${isUnlocked() ? '' : unlockBanner('পূর্ণাঙ্গ মক ইন্টারভিউ আর স্কোরকার্ড পুরো কোর্সে।')}`;
  } else if (m.stage === 'door') {
    body = `<div class="door"><div class="breath"><span>শ্বাস নিন</span></div><h2>Doorway Reset</h2>
      <p>দরজায় এক মুহূর্ত থামুন। একবার গভীর শ্বাস নিন, কাঁধ সোজা, হালকা হাসি।</p><p class="en">"May I come in, please?"</p>
      ${btn('ভেতরে যান →', 'mock-enter', { cls: 'wide big' })}</div>`;
  } else if (m.stage === 'q') {
    const q = m.qs[m.i];
    const live = m.phase === 'rec';
    body = `<div class="row between"><b>প্রশ্ন ${bn(m.i + 1)}/${bn(m.qs.length)}</b><span class="score-pill">🎭 মক</span></div>${pbar(m.i / m.qs.length)}
      <div class="board"><div class="board-av">👔</div><div class="grow"><p class="q-big">${esc(q.q)}</p>${q.alt ? `<p class="muted">${esc(q.alt)}</p>` : ''}</div></div>
      <div class="row center-row">${speakBtn(q.q)}</div>
      <div class="rec-box ${live ? 'live' : ''}"><p class="rec-time">${bn(Math.floor(m.secs / 60))}:${bn(String(m.secs % 60).padStart(2, '0'))}</p>
        <button class="mic ${live ? 'live' : ''}" data-act="mock-rec">${icon(live ? 'stop' : 'mic')}</button>
        <p class="small">${live ? 'উত্তর শেষ হলে থামান' : 'চেপে উত্তর দিন'}</p></div>`;
  } else if (m.stage === 'score') {
    const crit = scoreCriteria();
    if (!crit.length) { finishMock(m, 0); return mock(); }
    const total = m.crit.reduce((a, b) => a + (b || 0), 0);
    body = `<div class="card"><p class="title">ইন্টারভিউ সন্তুষ্টি স্কোরকার্ড</p><p class="small muted">প্রতিটিতে নিজেকে ১–৫ দিন (সৎভাবে!)</p></div>
      ${crit.map((c, i) => `<div class="crit"><p>${bn(i + 1)}. ${esc(c.en || '')}<br><small class="muted">${esc(c.bn || '')}</small></p>
        <div class="dots5">${[1, 2, 3, 4, 5].map((v) => `<button class="${m.crit[i] >= v ? 'on' : ''}" data-act="mock-crit" data-arg="${i}:${v}">${bn(v)}</button>`).join('')}</div></div>`).join('')}
      <div class="total">মোট: <b>${bn(total)}/${bn(crit.length * 5)}</b></div>
      ${btn('ফলাফল দেখুন', 'mock-finish', { cls: 'wide big', disabled: m.crit.filter(Boolean).length < crit.length })}`;
  } else {
    const last = P.mocks[P.mocks.length - 1];
    const crit = scoreCriteria();
    const weakest = crit.map((c, i) => [c, m.crit[i] || 0]).sort((a, b) => a[1] - b[1]).slice(0, 2);
    const sc = last?.score || 0;
    body = `<div class="res-card"><p class="res-emoji">${sc >= 40 ? '🏆' : sc >= 30 ? '👍' : '💪'}</p>
        <h2>${sc ? `${bn(sc)}/৫০` : 'মক সম্পন্ন!'}</h2><p>${sc >= 40 ? 'আপনি ইন্টারভিউয়ের জন্য প্রস্তুত!' : sc >= 30 ? 'ভালো! আরেকটু ঘষামাজা করলেই চমৎকার।' : sc ? 'চিন্তা নেই, প্রতিটি মক আপনাকে শক্তিশালী করছে।' : 'দারুণ শুরু! এবার উত্তরগুলো মডেল উত্তরের সাথে মেলান।'}</p></div>
      ${weakest.length && sc ? `<div class="wants"><b>🎯 পরের বার যেখানে নজর দেবেন:</b> ${weakest.map(([c]) => esc(c.bn || c.en)).join(', ')}</div>` : ''}
      ${section('আপনার উত্তর ও মডেল উত্তর')}
      ${m.qs.map((q, i) => `<div class="card review"><p class="q-label">প্রশ্ন ${bn(i + 1)}</p><p class="en"><b>${esc(q.q)}</b></p>
        ${m.recs[i] ? `<audio controls src="${m.recs[i]}" class="audio"></audio>` : ''}
        ${q.answer ? `<details><summary>💡 মডেল উত্তর</summary><p>${esc(q.answer)}</p></details>` : q.wants ? `<p class="small muted">🎯 ${esc(q.wants)}</p>` : ''}</div>`).join('')}
      ${q2SmartQuestions()}
      <div class="grid2">${btn('↺ আরেকটি মক', 'mock-reset', { cls: 'outline' })}<a class="btn" href="#/practice">প্র্যাকটিস</a></div>
      ${isUnlocked() ? '' : unlockBanner('পূর্ণাঙ্গ মক ইন্টারভিউ (খাত বেছে) আর ৫০ নম্বরের স্কোরকার্ড পুরো কোর্সে।')}`;
  }
  return screen({ title: 'মক ইন্টারভিউ', subtitle: m.stage === 'q' ? 'বোর্ড আপনার সামনে' : 'প্রবেশ থেকে বিদায়', backTo: '#/practice', body });
}
function q2SmartQuestions() {
  const sl = slidesTitled(/^10 Smart Questions/);
  if (!sl.length) return '';
  return `${section('বোর্ডকে করার মতো প্রশ্ন')}<div class="card">${sl.flatMap((s) => s.rows).map((r) => `<p class="en small li">${esc(r[1].en || '')}</p>`).join('')}</div>`;
}
function finishMock(m, score) {
  m.stage = 'done';
  update((p) => activity({ ...p, mocks: [...p.mocks, { at: m.at, sector: m.sector, score, n: m.qs.length, crit: m.crit }].slice(-50) }, 40 + score, 5));
}
on('mock-sector', (x) => { mockState().sector = x; render(); });
on('mock-start', () => { const m = mockState(); Object.assign(m, { stage: 'door', qs: buildMock(m.sector), i: 0, phase: 'ask', secs: 0, recs: [], crit: [], at: Date.now() }); render(); });
on('mock-enter', () => { const m = mockState(); m.stage = 'q'; render(); });
on('mock-rec', async () => {
  const m = mockState();
  if (m.phase === 'rec') {
    clearInterval(tick);
    const r = canRecord() && isRecording() ? await stopRecording() : null;
    m.recs[m.i] = r?.url || '';
    m.phase = 'ask'; m.secs = 0;
    if (m.i + 1 < m.qs.length) m.i++;
    else if (isUnlocked()) m.stage = 'score';
    else finishMock(m, 0);
    render();
    return;
  }
  stopSpeaking();
  if (canRecord()) { try { await startRecording(); } catch { toast('মাইকের অনুমতি পাওয়া যায়নি, টাইমার চলবে'); } }
  m.phase = 'rec'; m.secs = 0;
  tick = setInterval(() => { m.secs++; if (location.hash.startsWith('#/mock')) render(); }, 1000);
  render();
});
on('mock-crit', (arg) => { const [i, v] = arg.split(':').map(Number); mockState().crit[i] = v; render(); });
on('mock-finish', () => { const m = mockState(); finishMock(m, m.crit.reduce((a, b) => a + (b || 0), 0)); render(); });
on('mock-reset', () => { Object.assign(mockState(), { stage: 'setup' }); render(); });

registerRoutes({ practice: hub, bank, sim, mock });
export { practised, avgStars };
