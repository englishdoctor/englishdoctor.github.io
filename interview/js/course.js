// The 7-day course: day list, a slide-by-slide reader that turns every kind of slide into something to
// read, hear or do, an end-of-day quiz made from the day's own content, and the course certificate.
import { registerRoutes, on, ls, render, replace, toast, update, activity, markSeen, P, esc, bn, icon, shuffle, pick, speak } from './core.js';
import { D, dayOpen, slideOpen, isUnlocked, DAY_ICON, DAY_COLOR } from './data.js';
import { screen, section, btn, pbar, ring, stars, speakBtn, bi, emptyState } from './ui.js';
import { purchaseHtml, unlockBanner } from './lock.js';

const day = (n) => D.days.find((d) => d.n === Number(n));
export const daySeen = (d) => d.slides.filter((s) => P.seen[s.n]).length;
export const dayDone = (n) => !!P.days[n]?.done;
export const doneDays = () => D.days.filter((d) => dayDone(d.n)).length;
export function nextDay() { return D.days.find((d) => !dayDone(d.n)) || null; }

// ---- day list ----------------------------------------------------------------------------------
export function dayCard(d) {
  const open = dayOpen(d.n);
  const seen = daySeen(d);
  const done = dayDone(d.n);
  return `<a class="day-card ${open ? '' : 'locked'} ${done ? 'done' : ''}" href="#/day/${d.n}/0" style="--c:${DAY_COLOR[d.n]}">
    <span class="day-no"><small>দিন</small><b>${bn(d.n)}</b></span>
    <div class="grow"><p class="day-en">${esc(d.en)}</p><b class="day-bn">${esc(d.bn)}</b>
      ${open ? `${pbar(seen / d.slides.length, 'thin')}<small class="muted">${done ? '✓ সম্পন্ন' : `${bn(seen)}/${bn(d.slides.length)} অংশ`}${P.days[d.n]?.quiz ? ` · কুইজ ${bn(P.days[d.n].quiz)}%` : ''}</small>`
        : `<small class="muted">🔒 ${bn(d.slides.length)}টি অংশ · কেনার পর খুলবে</small>`}</div>
    <span class="day-e">${DAY_ICON[d.n]}</span></a>`;
}
function course() {
  const body = `<div class="card course-hero"><div class="row">${ring(doneDays() / 7, 70, 8, `${bn(doneDays())}<small>/৭</small>`)}
      <div class="grow"><p class="title">৭ দিনের ইন্টারভিউ কোর্স</p><p class="small">প্রতিদিন একটি ক্লাস। শেষ করলেই সার্টিফিকেট।</p></div></div></div>
    <div class="day-list">${D.days.map(dayCard).join('')}</div>
    ${doneDays() === 7 ? `<a class="btn wide gold" href="#/certificate">🎓 আপনার সার্টিফিকেট</a>` : ''}
    ${unlockBanner()}`;
  return screen({ title: 'কোর্স', subtitle: 'Successful Interview Preparation · 7 Days', backTo: '', body });
}

// ---- slide renderers ---------------------------------------------------------------------------
const rows = (s) => s.rows || [];
const cellText = (c) => [c.en, c.bn].filter(Boolean).join(' · ');
const isDos = (s) => /^Do's and Don'ts/.test(s.title);
const isTerms = (s) => s.title === 'Key Terms';

function tableView(s) {
  if (isDos(s)) {
    return `<div class="dos">${rows(s).map((r) => `<div class="do">✓ ${bi(r[0])}</div><div class="dont">✗ ${bi(r[1])}</div>`).join('')}</div>`;
  }
  if (isTerms(s)) {
    const st = ls(`flip:${s.n}`, () => ({}));
    return `<p class="small muted">কার্ডে চাপুন: বাংলা অর্থ ও উদাহরণ দেখুন</p><div class="terms">${rows(s).map((r, i) => `<button class="term ${st[i] ? 'on' : ''}" data-act="flip" data-arg="${s.n}:${i}">
      <b class="en">${esc(r[0].en || '')}</b>${st[i] ? `<span>${esc(r[1].bn || r[1].en || '')}</span><small class="en">${esc(r[2]?.en || '')}</small>` : '<small class="muted">অর্থ দেখুন</small>'}</button>`).join('')}</div>`;
  }
  const head = s.head || [];
  return `<div class="rtable">${rows(s).map((r) => `<div class="rrow">${r.map((c, i) => `<div class="rcell ${i === 0 ? 'first' : ''}">
    ${i > 0 && head[i] ? `<span class="rlabel">${esc(cellText(head[i]))}</span>` : ''}${bi(c)}${c.en && /^"|^“|\?$/.test(c.en) ? speakBtn(c.en.replace(/^\d+\.\s*/, ''), { cls: 'mini' }) : ''}</div>`).join('')}</div>`).join('')}</div>
    ${(s.note || []).map((t) => `<p class="small muted">${esc(t)}</p>`).join('')}`;
}

function listView(s) {
  if (s.title === 'Homework') {
    return `<div class="checks">${s.items.map((it, i) => { const k = `${s.n}:${i}`; return `<button class="check ${P.homework[k] ? 'on' : ''}" data-act="hw" data-arg="${k}">
      <span class="box">${P.homework[k] ? '✓' : ''}</span>${bi(it)}</button>`; }).join('')}</div>`;
  }
  if (s.title === 'Say It Aloud') {
    return `<p class="small muted">প্রতিটি বাক্য শুনুন, তারপর জোরে দুবার বলুন।</p><div class="say">${s.items.map((it, i) => `<div class="say-row"><span class="num">${bn(i + 1)}</span>${bi(it)}${speakBtn(it.en)}</div>`).join('')}</div>`;
  }
  return `${s.head ? `<p class="list-head">${esc(cellText(s.head))}</p>` : ''}<ol class="nlist">${s.items.map((it) => `<li>${bi(it)}${s.head?.en === 'Sample questions' && it.en ? speakBtn(it.en, { cls: 'mini' }) : ''}</li>`).join('')}</ol>`;
}

function qaView(s) {
  const st = ls(`qa:${s.n}`, () => ({ show: false }));
  return `<div class="qcard"><p class="q-label">বোর্ডের প্রশ্ন</p><p class="q-big">${esc(s.q)} ${speakBtn(s.q, { cls: 'mini' })}</p>${s.alt ? `<p class="muted">${esc(s.alt)}</p>` : ''}</div>
    ${s.wants ? `<div class="wants"><b>🎯 বোর্ড জানতে চায়:</b> ${esc(s.wants)}</div>` : ''}
    <div class="grid2"><a class="btn" href="#/sim/s${s.n}">${icon('mic')} নিজে উত্তর দিন</a>${btn(st.show ? 'মডেল উত্তর লুকান' : '💡 মডেল উত্তর', 'qa-show', { arg: s.n, cls: 'outline' })}</div>
    ${st.show ? `<div class="model"><p class="q-label">মডেল উত্তর ${speakBtn(s.answer, { cls: 'mini' })}</p><p>${esc(s.answer)}</p></div>` : ''}`;
}

function wsView(s) {
  const st = ls(`ws:${s.n}`, () => ({ order: Math.random() < 0.5 ? ['weak', 'strong'] : ['strong', 'weak'], pick: null }));
  const card = (k, i) => {
    const res = st.pick === null ? '' : k === 'strong' ? 'right' : st.pick === k ? 'wrong' : 'dim';
    return `<button class="ans ${res}" data-act="ws-pick" data-arg="${s.n}:${k}" ${st.pick ? 'disabled' : ''}><span class="ans-l">${'কখ'[i]}</span><p>“${esc(s[k])}”</p>
      ${st.pick ? `<small>${k === 'strong' ? '✓ শক্তিশালী: ' : '✗ দুর্বল: '}${esc(k === 'strong' ? s.strongWhy : s.weakWhy)}</small>` : ''}</button>`;
  };
  return `<div class="qcard"><p class="q-label">প্রশ্ন</p><p class="q-big">${esc(s.q)}</p></div>
    <p class="small muted">${st.pick ? 'দেখুন কেন একটি উত্তর শক্তিশালী' : 'কোন উত্তরটি শক্তিশালী? চেপে বেছে নিন'}</p>
    ${st.order.map(card).join('')}${st.pick ? `<a class="btn outline wide" href="#/sim/s${s.n}">${icon('mic')} এবার নিজে উত্তর দিন</a>` : ''}`;
}

function dialogView(s) {
  return `<div class="chat">${s.turns.map((t) => `<div class="bubble ${t.who === 'Board' ? 'b-board' : 'b-me'}"><span class="who">${t.who === 'Board' ? '👔 বোর্ড' : '🙋 প্রার্থী'}</span>
    ${t.en ? `<p class="en">${esc(t.en)}</p>` : ''}${t.bn ? `<p class="bn">${esc(t.bn)}</p>` : ''}</div>`).join('')}</div>
    <button class="btn outline wide" data-act="play-dialog" data-arg="${s.n}">${icon('play')} কথোপকথনটি শুনুন</button>`;
}

function activityView(s) {
  const t = ls(`timer:${s.n}`, () => ({ left: 0, run: false }));
  return `<div class="activity"><p class="act-tag">✍️ নিজে করুন${s.min ? ` · ${bn(s.min)} মিনিট` : ''}</p>
    <ol class="nlist">${s.steps.map((it) => `<li>${bi(it)}</li>`).join('')}</ol>
    ${s.min ? `<button class="btn ${t.run ? 'red' : 'outline'} wide" data-act="act-timer" data-arg="${s.n}:${s.min}">${icon('timer')} ${t.run ? `থামান · ${bn(Math.floor(t.left / 60))}:${bn(String(t.left % 60).padStart(2, '0'))}` : `${bn(s.min)} মিনিটের টাইমার চালু করুন`}</button>` : ''}
    <p class="small muted">একা অনুশীলন করছেন? সঙ্গীর কাজটি নিজেই করুন, অথবা প্র্যাকটিস ট্যাবের সিমুলেটরে রেকর্ড করে নিজেকে শুনুন।</p></div>`;
}

const hackView = (s) => `<div class="hack"><span class="hack-i">⚡</span><p class="hack-rule en">${esc(s.rule)}</p><p>${esc(s.why)}</p>
  ${s.how ? `<div class="hack-how"><b>কীভাবে প্রয়োগ করবেন:</b> ${esc(s.how)}</div>` : ''}${speakBtn(s.rule)}</div>`;
const compareView = (s) => `<div class="compare">${s.cols.map((c, i) => `<div class="col ${i ? 'b' : 'a'}"><p class="col-h">${esc(cellText(c.head))}</p>
  ${c.items.map((it) => `<div class="col-i">${bi(it)}</div>`).join('')}</div>`).join('')}</div>`;
const expectView = (s) => `<div class="expect"><p class="col-h">${esc(cellText(s.head))}</p>${s.items.map((t) => `<p class="tick">✓ ${esc(t)}</p>`).join('')}
  ${s.tip ? `<div class="wants"><b>💡 টিপস:</b> ${esc(s.tip)}</div>` : ''}</div>`;
const pointsView = (s) => `<div class="points">${s.items.map((it, i) => `<div class="point"><span class="pt-n">${bn(i + 1)}</span><div><b class="en">${esc(it.en)}</b><p>${esc(it.bn)}</p></div></div>`).join('')}</div>`;
const textView = (s) => `<div class="textv">${s.paras.map((t) => (/[ঀ-৿]/.test(t) && (t.match(/[ঀ-৿]/g) || []).length > (t.match(/[A-Za-z]/g) || []).length
  ? `<p class="bn-p">${esc(t)}</p>` : `<p class="en-p">${esc(t)}</p>`)).join('')}</div>`;

export function slideView(s) {
  return { table: tableView, list: listView, qa: qaView, ws: wsView, dialog: dialogView, activity: activityView, hack: hackView,
    compare: compareView, expect: expectView, points: pointsView, text: textView, qlist: (x) => `<div class="qlist">${x.items.map((it, i) => `<a class="qrow" href="#/sim/s${x.n}.${i}">
      <span class="num">Q</span>${bi(it)}${icon('mic')}</a>`).join('')}</div>` }[s.kind]?.(s) || '';
}

// ---- the reader --------------------------------------------------------------------------------
function reader(nStr, iStr = '0') {
  const d = day(nStr);
  if (!d) return course();
  const i = Math.max(0, Math.min(Number(iStr) || 0, d.slides.length));
  if (i === d.slides.length) return dayEnd(d);
  const s = d.slides[i];
  const locked = s.stub || !slideOpen(s.n);
  if (!locked) setTimeout(() => markSeen(s.n), 0);
  const head = `<div class="day-head" style="--c:${DAY_COLOR[d.n]}"><span>${DAY_ICON[d.n]} দিন ${bn(d.n)}</span><span>${bn(i + 1)}/${bn(d.slides.length)}</span></div>${pbar((i + 1) / d.slides.length)}`;
  const body = locked
    ? `${head}<div class="slide"><h2 class="s-title">${esc(s.title)}</h2>${s.bn ? `<p class="s-bn">${esc(s.bn)}</p>` : ''}</div>
       <div class="card lock-peek"><p class="title">🔒 দিন ${bn(d.n)}-এর এই অংশটি পুরো কোর্সে আছে</p><p class="small muted">এই দিনে যা আছে:</p>
       <ul class="peek">${d.slides.slice(0, 14).map((x) => `<li>${esc(x.bn || x.title)}</li>`).join('')}${d.slides.length > 14 ? '<li>…আরও অনেক</li>' : ''}</ul></div>${purchaseHtml(`দিন ${bn(d.n)} খুলতে পুরো কোর্স নিন`)}`
    : `${head}<article class="slide k-${s.kind}"><h2 class="s-title">${esc(s.title.replace(/\s+\|\s+.*/, ''))}</h2>${s.bn ? `<p class="s-bn">${esc(s.bn)}</p>` : ''}${slideView(s)}</article>`;
  const nav = `<div class="pager">${i > 0 ? `<a class="btn outline" href="#/day/${d.n}/${i - 1}" data-replace>${icon('prev')} আগে</a>` : `<a class="btn outline" href="#/course">${icon('prev')} কোর্স</a>`}
    <a class="btn" href="#/day/${d.n}/${i + 1}" data-replace>${i + 1 < d.slides.length ? 'পরে' : 'দিনের কুইজ'} ${icon('next')}</a></div>`;
  return screen({ title: `দিন ${bn(d.n)}: ${d.bn}`, subtitle: d.en, backTo: '#/course', body: body + nav });
}

// ---- end of the day: a short quiz built from the day's own slides -------------------------------
function makeQuiz(d) {
  const qs = [];
  const slides = d.slides.filter((s) => !s.stub && slideOpen(s.n));
  for (const s of slides) {
    if (s.kind === 'ws') qs.push({ p: `“${s.q}” প্রশ্নে কোন উত্তরটি শক্তিশালী?`, opts: shuffle([s.strong, s.weak]), a: s.strong });
    if (isDos(s)) for (const r of rows(s)) {
      qs.push({ p: `${r[0].bn || r[0].en}`, opts: ['✓ করবেন', '✗ করবেন না'], a: '✓ করবেন' });
      qs.push({ p: `${r[1].bn || r[1].en}`, opts: ['✓ করবেন', '✗ করবেন না'], a: '✗ করবেন না' });
    }
    if (isTerms(s)) {
      const all = rows(s).map((r) => r[1].bn || '');
      for (const r of rows(s)) qs.push({ p: `“${r[0].en}” শব্দের অর্থ কী?`, opts: shuffle([r[1].bn, ...pick(all.filter((x) => x !== r[1].bn), 3)]), a: r[1].bn });
    }
    if (s.kind === 'compare' && s.cols.length === 2) {
      const [a, b] = s.cols;
      for (const c of [a, b]) for (const it of c.items) qs.push({ p: it.bn || it.en, opts: [cellText(a.head), cellText(b.head)], a: cellText(c.head) });
    }
  }
  return { qs: pick(qs, Math.min(8, qs.length)), i: 0, score: 0, picked: null };
}
function dayEnd(d) {
  if (!dayOpen(d.n)) return reader(d.n, 0);
  const q = ls(`dq:${d.n}`, () => makeQuiz(d));
  let body;
  if (!q.qs.length || q.i >= q.qs.length) {
    const pct = q.qs.length ? Math.round((q.score / q.qs.length) * 100) : 100;
    if (!dayDone(d.n) || (P.days[d.n]?.quiz || 0) < pct) {
      setTimeout(() => update((p) => activity({ ...p, days: { ...p.days, [d.n]: { done: true, quiz: Math.max(pct, p.days[d.n]?.quiz || 0) } } }, 30, 3)), 0);
    }
    const nd = D.days.find((x) => x.n === d.n + 1);
    const hack = d.slides.find((s) => s.kind === 'hack');
    body = `<div class="res-card"><p class="res-emoji">${pct >= 75 ? '🏆' : '💪'}</p><h2>দিন ${bn(d.n)} সম্পন্ন!</h2>
        ${q.qs.length ? `<p>কুইজে ${bn(q.score)}/${bn(q.qs.length)} সঠিক</p>` : ''}<p class="small">+৩০ XP · আপনার প্রস্তুতি আরও এক ধাপ এগোল</p></div>
      ${hack && !hack.stub ? `${section('আজকের ইন্টারভিউ হ্যাক')}${hackView(hack)}` : ''}
      <div class="grid2">${btn('↺ আবার কুইজ', 'dq-again', { arg: d.n, cls: 'outline' })}
      ${nd ? `<a class="btn" href="#/day/${nd.n}/0">দিন ${bn(nd.n)} ${icon('next')}</a>` : `<a class="btn gold" href="#/certificate">🎓 সার্টিফিকেট</a>`}</div>
      <a class="btn outline wide" href="#/practice">${icon('mic')} সিমুলেটরে প্র্যাকটিস করুন</a>`;
  } else {
    const c = q.qs[q.i];
    const ans = q.picked !== null;
    body = `<div class="row between"><b>দিন ${bn(d.n)}-এর কুইজ</b><span class="score-pill">${bn(q.i + 1)}/${bn(q.qs.length)}</span></div>${pbar(q.i / q.qs.length)}
      <div class="qcard"><p class="q-big">${esc(c.p)}</p></div>
      <div class="opts">${c.opts.map((o, k) => `<button class="opt ${!ans ? '' : o === c.a ? 'right' : k === q.picked ? 'wrong' : 'dim'}" data-act="dq-pick" data-arg="${d.n}:${k}" ${ans ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${ans ? btn(q.i + 1 < q.qs.length ? 'পরের প্রশ্ন →' : 'ফলাফল', 'dq-next', { arg: d.n, cls: 'wide' }) : ''}`;
  }
  return screen({ title: `দিন ${bn(d.n)}: শেষ ধাপ`, subtitle: d.bn, backTo: `#/day/${d.n}/${d.slides.length - 1}`, body });
}
on('dq-pick', (arg) => { const [n, k] = arg.split(':').map(Number); const q = ls(`dq:${n}`, () => ({})); if (q.picked !== null) return; q.picked = k; if (q.qs[q.i].opts[k] === q.qs[q.i].a) q.score++; render(); });
on('dq-next', (n) => { const q = ls(`dq:${n}`, () => ({})); q.picked = null; q.i++; render(); });
on('dq-again', (n) => { Object.assign(ls(`dq:${n}`, () => ({})), makeQuiz(day(n))); render(); });

// ---- interactions --------------------------------------------------------------------------------
on('flip', (arg) => { const [n, i] = arg.split(':'); const st = ls(`flip:${n}`, () => ({})); st[i] = !st[i]; if (st[i]) speak(rows(D.slide[n])[i][0].en); render(); });
on('hw', (k) => update((p) => { const h = { ...p.homework }; if (h[k]) delete h[k]; else h[k] = 1; return activity({ ...p, homework: h }, h[k] ? 3 : 0, 0); }));
on('qa-show', (n) => { const st = ls(`qa:${n}`, () => ({})); st.show = !st.show; render(); });
on('ws-pick', (arg) => { const [n, k] = arg.split(':'); const st = ls(`ws:${n}`, () => ({})); if (st.pick) return; st.pick = k; if (k === 'strong') toast('ঠিক ধরেছেন! 🎯'); render(); });
let dialogRun = 0;
on('play-dialog', (n) => {
  const turns = D.slide[n].turns;
  const run = ++dialogRun;
  const next = (i) => { if (run !== dialogRun || i >= turns.length) return; speak(turns[i].en || turns[i].bn, { onend: () => setTimeout(() => next(i + 1), 400) }); };
  next(0);
});
const timers = {};
on('act-timer', (arg) => {
  const [n, min] = arg.split(':').map(Number);
  const t = ls(`timer:${n}`, () => ({}));
  if (t.run) { clearInterval(timers[n]); t.run = false; render(); return; }
  t.left = min * 60; t.run = true;
  timers[n] = setInterval(() => {
    t.left--;
    if (t.left <= 0) { clearInterval(timers[n]); t.run = false; toast('⏰ সময় শেষ!'); navigator.vibrate?.(300); }
    if (location.hash.startsWith('#/day/')) render();
  }, 1000);
  render();
});

// ---- certificate ---------------------------------------------------------------------------------
function certificate() {
  const done = doneDays();
  if (done < 7) {
    return screen({ title: 'সার্টিফিকেট', backTo: '#/course', body: `${emptyState('🎓', 'কোর্স শেষ করলেই সার্টিফিকেট', `৭ দিনের মধ্যে ${bn(done)} দিন সম্পন্ন হয়েছে। প্রতিটি দিনের শেষ ধাপ (কুইজ) শেষ করুন।`)}
      ${isUnlocked() ? '' : unlockBanner('দিন ২–৭ খুললেই সার্টিফিকেট পাওয়া যাবে।')}` });
  }
  return screen({ title: 'সার্টিফিকেট', backTo: '#/course', body: `<canvas id="cert" width="1200" height="850" class="cert"></canvas>
    <div class="grid2">${btn(`${icon('download')} ছবি সেভ করুন`, 'cert-save')}<a class="btn outline" href="#/me">নাম বদলান</a></div>` });
}
export function drawCertificate() {
  const c = document.getElementById('cert');
  if (!c) return;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 1200, 850);
  grd.addColorStop(0, '#0E2A54'); grd.addColorStop(1, '#081733');
  g.fillStyle = grd; g.fillRect(0, 0, 1200, 850);
  g.strokeStyle = '#F2A93B'; g.lineWidth = 10; g.strokeRect(30, 30, 1140, 790);
  g.lineWidth = 2; g.strokeRect(50, 50, 1100, 750);
  g.textAlign = 'center';
  g.fillStyle = '#F2A93B'; g.font = '700 30px "Hind Siliguri", sans-serif'; g.fillText('CERTIFICATE OF COMPLETION', 600, 150);
  g.fillStyle = '#fff'; g.font = '700 54px "Hind Siliguri", sans-serif'; g.fillText('Successful Interview Preparation', 600, 235);
  g.font = '400 28px "Hind Siliguri", sans-serif'; g.fillStyle = '#C9D6F0'; g.fillText('7-Day Course · English Doctor', 600, 285);
  g.fillText('This is to certify that', 600, 380);
  g.fillStyle = '#F2A93B'; g.font = '700 64px "Hind Siliguri", sans-serif'; g.fillText(P.name || 'Interview Candidate', 600, 470);
  g.fillStyle = '#fff'; g.font = '400 28px "Hind Siliguri", sans-serif';
  g.fillText('has completed all 7 days: self-knowledge, recruitment, answering, viva,', 600, 545);
  g.fillText('sector questions, presence, and mock interviews.', 600, 585);
  g.font = '400 30px "Hind Siliguri", sans-serif'; g.fillStyle = '#F2A93B';
  g.fillText('প্রতিটা ইন্টারভিউ হোক আত্মবিশ্বাসের সাথে, পূর্ণ হোক স্বপ্ন।', 600, 665);
  g.fillStyle = '#C9D6F0'; g.font = '400 24px "Hind Siliguri", sans-serif';
  g.fillText(`Shahjalal Sultanate (English Doctor) · ${new Date().toLocaleDateString('en-GB')}`, 600, 745);
}
on('cert-save', () => {
  const c = document.getElementById('cert');
  const a = document.createElement('a');
  a.download = 'interview-certificate.png'; a.href = c.toDataURL('image/png'); a.click();
});

registerRoutes({ course, day: reader, certificate });
