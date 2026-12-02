// Welcome, home (readiness, interview countdown, today's question, quick actions) and আমি (profile, account, settings).
import { registerRoutes, on, onInput, ls, render, toast, update, P, today, currentStreak, updateSettings, resetAll,
  canInstall, install, isStandalone, isIos, canRecord, canSpeak, canSpeakBn, esc, bn, icon } from './core.js';
import { D, CATS, openQuestions, isUnlocked, sectors, SALES, LINKS, DAY_ICON, DAY_COLOR } from './data.js';
import { screen, section, btn, pbar, ring, stars, speakBtn } from './ui.js';
import { unlockBanner, unlockButton, googleBtn, buySteps } from './lock.js';
import { CLOUD } from './cloud.js';
import { dayCard, doneDays, nextDay, daySeen } from './course.js';
import { practised, avgStars } from './practice.js';

const SECTOR_CHOICES = ['BCS / সরকারি', 'ব্যাংক', 'MNC / FMCG', 'টেলিকম / IT', 'RMG', 'ফার্মা', 'এনজিও', 'শিক্ষকতা', 'স্বাস্থ্যসেবা', 'অন্যান্য'];

/** 0–100: days done 40%, questions practised 35% (out of 25), best mock 25%. */
export function readiness() {
  const days = doneDays() / 7;
  const qs = Math.min(1, practised() / 25) * (0.5 + avgStars() / 10);
  const mock = Math.max(0, ...P.mocks.map((m) => (m.score ? m.score / 50 : 0.5)));
  return Math.round((days * 0.4 + Math.min(1, qs) * 0.35 + mock * 0.25) * 100);
}
const daysLeft = () => {
  if (!P.target?.date) return null;
  const [y, m, d] = P.target.date.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) / 864e5) - today());
};

// ---- welcome -------------------------------------------------------------------------------------
function welcome() {
  const w = ls('welcome', () => ({ name: '', sector: '' }));
  return `<div class="welcome"><div class="w-hero">
      <img src="img/cover.webp" alt="Successful Interview Preparation বইয়ের প্রচ্ছদ" width="190" height="294">
      <p class="pill">7-DAY PREMIUM COURSE · অ্যাপ</p>
      <h1>Successful <span>Interview</span> Preparation</h1>
      <p class="tag-y">প্রতিটা ইন্টারভিউ হোক আত্মবিশ্বাসের সাথে, পূর্ণ হোক স্বপ্ন।</p>
      <div class="w-stats"><div><b>৭</b><span>দিনের কোর্স</span></div><div><b>${bn(D.meta.questions || 93)}</b><span>প্রশ্ন</span></div><div><b>${bn(D.meta.sectors || 11)}</b><span>খাত</span></div></div></div>
    <div class="content">
      <div class="w-feats">
        <div><span>🎤</span><b>ইন্টারভিউ সিমুলেটর</b><small>বোর্ড প্রশ্ন করবে, আপনি রেকর্ড করে উত্তর দেবেন</small></div>
        <div><span>💡</span><b>মডেল উত্তর</b><small>"বোর্ড জানতে চায়" সহ বাংলা ও ইংরেজিতে</small></div>
        <div><span>🎭</span><b>মক ইন্টারভিউ</b><small>প্রবেশ থেকে বিদায়, ৫০ নম্বরের স্কোরকার্ড</small></div>
        <div><span>🧰</span><b>পিচ, STAR, জেলা কার্ড</b><small>বইয়ের ওয়ার্কশিট এখন অ্যাপে</small></div>
      </div>
      <label class="field"><span>আপনার নাম (সার্টিফিকেটে যাবে)</span><input data-input="w-name" value="${esc(w.name)}" placeholder="যেমন: Tasnim Rahman" autocomplete="name"></label>
      <div><p class="label">কোন খাতে চাকরি খুঁজছেন?</p><div class="chips">${SECTOR_CHOICES.map((s) => `<button class="chip ${w.sector === s ? 'on' : ''}" data-act="w-sector" data-arg="${s}">${s}</button>`).join('')}</div></div>
      <button class="btn wide big" data-act="w-start">চলুন প্রস্তুতি শুরু করি →</button>
      <p class="muted small center">লেখক: Shahjalal Sultanate (English Doctor) · দিন ১ সম্পূর্ণ ফ্রি</p>
    </div></div>`;
}
onInput('w-name', (v) => { ls('welcome', () => ({})).name = v; });
on('w-sector', (s) => { ls('welcome', () => ({})).sector = s; render(); });
on('w-start', () => { const w = ls('welcome', () => ({})); update((p) => ({ ...p, onboarded: true, name: (w.name || '').trim(), target: { ...p.target, sector: w.sector || '' } })); });

// ---- home ----------------------------------------------------------------------------------------
function home() {
  const r = readiness();
  const dl = daysLeft();
  const nd = nextDay();
  const qs = openQuestions().filter((q) => q.answer);
  const qd = qs.length ? qs[today() % qs.length] : null;
  const hello = P.name ? `আসসালামু আলাইকুম, ${esc(P.name.split(' ')[0])}!` : 'আসসালামু আলাইকুম!';
  const plan = dl === null ? '' : dl < 0 ? 'ইন্টারভিউ কেমন হলো? ১০ মিনিটের মধ্যে কী কী প্রশ্ন এসেছিল লিখে রাখুন।'
    : dl === 0 ? 'আজই ইন্টারভিউ! বক্স ব্রিদিং করুন, পিচটা একবার বলুন, ৩০–৪৫ মিনিট আগে পৌঁছান। শুভকামনা! 🤲'
      : dl === 1 ? 'কাল ইন্টারভিউ: চেকলিস্ট মিলিয়ে নিন, পিচ "তিন টেক" করুন, ৭ ঘণ্টা ঘুমান।'
        : `প্রতিদিন একটি দিনের ক্লাস আর ৫টি প্রশ্ন প্র্যাকটিস করুন।${dl < 7 - doneDays() ? ' সময় কম, তাই সিমুলেটর আর মক ইন্টারভিউতে বেশি জোর দিন।' : ''}`;
  return `<header class="home-hero">
      <div class="hh-text"><p class="hh-hello">${hello}</p>
        <h1>Successful <span>Interview</span> Preparation</h1>
        <div class="hh-chips"><span>🔥 ${bn(currentStreak())} দিন</span><span>⚡ ${bn(P.xp)} XP</span>${P.target?.sector ? `<span>🎯 ${esc(P.target.sector)}</span>` : ''}</div></div>
      <img class="hh-cover" src="img/cover.webp" alt="" width="120" height="186">
    </header>
    <main class="content">
      <div class="card ready">${ring(r / 100, 78, 9, `${bn(r)}<small>%</small>`)}
        <div class="grow"><p class="title">ইন্টারভিউ রেডিনেস</p>
          <p class="small muted">${bn(doneDays())}/৭ দিন · ${bn(practised())}টি প্রশ্ন প্র্যাকটিস · মক ${P.mocks.length ? `${bn(P.mocks.length)}বার` : 'বাকি'}</p>
          <p class="small">${r < 30 ? 'শুরুটা দারুণ হোক! দিন ১ দিয়ে শুরু করুন।' : r < 70 ? 'ভালো এগোচ্ছেন। সিমুলেটরে আরও প্রশ্ন দিন।' : 'আপনি প্রায় প্রস্তুত! একটি মক ইন্টারভিউ দিন।'}</p></div></div>
      <div class="card countdown">${dl === null
        ? `<div class="row"><span class="cd-e">📅</span><div class="grow"><b>আপনার ইন্টারভিউ কবে?</b><p class="small muted">তারিখ দিলে প্রতিদিনের প্রস্তুতি পরিকল্পনা পাবেন</p></div></div>
           <input type="date" class="date-in" data-change="set-date" min="${new Date().toISOString().slice(0, 10)}">`
        : `<div class="row"><span class="cd-n"><b>${dl < 0 ? '✓' : bn(dl)}</b><small>${dl < 0 ? 'শেষ' : dl === 0 ? 'আজ!' : 'দিন বাকি'}</small></span>
           <div class="grow"><b>${dl > 0 ? 'ইন্টারভিউ কাউন্টডাউন' : dl === 0 ? 'আজ আপনার ইন্টারভিউ' : 'ইন্টারভিউ হয়ে গেছে'}</b><p class="small">${plan}</p></div>
           <button class="icon-btn" data-act="clear-date" aria-label="তারিখ মুছুন">${icon('close')}</button></div>`}</div>
      ${nd ? `<a class="card continue" href="#/day/${nd.n}/${Math.min(daySeen(nd), nd.slides.length - 1)}" style="--c:${DAY_COLOR[nd.n]}">
          <span class="ch-e">${DAY_ICON[nd.n]}</span><div class="grow"><p class="small muted">${daySeen(nd) ? 'চালিয়ে যান' : 'পরের ক্লাস'} · দিন ${bn(nd.n)}</p>
          <p class="title">${esc(nd.bn)}</p><p class="small muted en">${esc(nd.en)}</p></div><span class="go">${icon('play')}</span></a>` : ''}
      <div class="quick">
        <a href="#/sim/random"><span>🎤</span><b>সিমুলেটর</b></a><a href="#/mock"><span>🎭</span><b>মক ইন্টারভিউ</b></a>
        <a href="#/tool/pitch"><span>🗣️</span><b>পিচ বিল্ডার</b></a><a href="#/tool/breath"><span>🫁</span><b>ভয় কমান</b></a>
      </div>
      ${qd ? `<div class="card qday"><p class="pod-l">✨ আজকের প্রশ্ন · ${(CATS[qd.cat] || ['', ''])[1]}</p>
        <p class="q-big">${esc(qd.q)}</p>${qd.alt ? `<p class="muted small">${esc(qd.alt)}</p>` : ''}
        <div class="grid2"><a class="btn" href="#/sim/${qd.id}">${icon('mic')} উত্তর দিন</a>${speakBtn(qd.q, { cls: 'btnlike' })}</div></div>` : ''}
      ${section('৭ দিনের কোর্স', '<a class="link small" href="#/course">সব দেখুন →</a>')}
      <div class="day-list">${D.days.slice(0, 3).map(dayCard).join('')}</div>
      ${unlockBanner()}
    </main>`;
}
on('set-date', (v) => update((p) => ({ ...p, target: { ...p.target, date: v } })));
on('clear-date', () => update((p) => ({ ...p, target: { ...p.target, date: '' } })));

// ---- আমি -----------------------------------------------------------------------------------------
const BADGES = [
  ['🌱', 'শুরু হলো', 'দিন ১ সম্পন্ন', () => !!P.days[1]?.done],
  ['🎤', 'প্রথম উত্তর', 'সিমুলেটরে একটি প্রশ্ন', () => practised() >= 1],
  ['🔟', 'দশে দশ', '১০টি প্রশ্ন প্র্যাকটিস', () => practised() >= 10],
  ['🌟', 'পাঁচ তারা', 'কোনো উত্তরে ৫ তারা', () => Object.values(P.qa).some((q) => q.best >= 5)],
  ['🎭', 'মক যোদ্ধা', 'একটি মক ইন্টারভিউ', () => P.mocks.length >= 1],
  ['🏅', '৪০+ স্কোর', 'মক স্কোরকার্ডে ৪০+', () => P.mocks.some((m) => m.score >= 40)],
  ['🔥', '৭ দিনের ধারা', 'টানা ৭ দিন অনুশীলন', () => P.bestStreak >= 7],
  ['🎓', 'কোর্স সম্পন্ন', '৭টি দিনই শেষ', () => doneDays() >= 7],
];
function accountCard() {
  const u = CLOUD.user;
  if (CLOUD.status === 'off') return '';
  const status = isUnlocked() ? '<span class="ok-tag">✓ পুরো কোর্স খোলা</span>' : '<span class="free-tag">ফ্রি সংস্করণ</span>';
  if (!u) return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div><p class="small muted">লগইন করলে অগ্রগতি সব ডিভাইসে থাকে। কেনার পর এই Gmail-এ পুরো কোর্স খোলে।</p>${googleBtn()}</div>`;
  return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div><p class="small">লগইন: <b class="en">${esc(u.email)}</b></p>
    ${CLOUD.status === 'checking' ? '<p class="muted">যাচাই করা হচ্ছে…</p>' : ''}
    ${isUnlocked() ? (CLOUD.enrolled?.expMs ? `<p class="small muted">মেয়াদ: ${bn(new Date(CLOUD.enrolled.expMs).toLocaleDateString('en-GB'))} পর্যন্ত</p>` : '') : buySteps()}
    <div class="row">${CLOUD.admin ? '<a class="btn outline" href="#/admin">⚙️ অ্যাডমিন প্যানেল</a>' : ''}${btn('লগআউট', 'signout', { cls: 'outline' })}</div></div>`;
}
function installCard() {
  if (isStandalone()) return '';
  const how = canInstall() ? btn(`${icon('download')} এখনই ইনস্টল করুন`, 'install', { cls: 'wide' })
    : isIos() ? '<p class="small">iPhone/iPad: Safari-তে নিচের <b>শেয়ার</b> বাটন (□↑) → <b>Add to Home Screen</b>।</p>'
      : '<p class="small">Android (Chrome): উপরের ⋮ মেনু → <b>Install app</b>। কম্পিউটার: ঠিকানার ঘরের ডানে ইনস্টল আইকন।</p>';
  return `<div class="card stack"><b>📲 অ্যাপটি ইনস্টল করুন</b><p class="small muted">আইকন থেকে খুলবে, ইন্টারনেট ছাড়াও চলবে।</p>${how}</div>`;
}
function me() {
  const s = P.settings;
  const opt = (name, cur, list) => list.map(([v, l]) => `<button class="chip ${String(cur) === String(v) ? 'on' : ''}" data-act="set" data-arg="${name}:${v}">${l}</button>`).join('');
  const earned = BADGES.filter((b) => b[3]());
  const body = `<div class="card profile"><span class="avatar">${esc((P.name || 'ই').slice(0, 1))}</span>
      <div class="grow"><input class="name-in" data-input="me-name" value="${esc(P.name)}" placeholder="আপনার নাম (সার্টিফিকেটে যাবে)" aria-label="নাম">
        <p class="small muted">${isUnlocked() ? 'পুরো কোর্স' : 'ফ্রি সংস্করণ'} · ${bn(P.xp)} XP</p></div></div>
    <div><p class="label">টার্গেট খাত</p><div class="chips">${SECTOR_CHOICES.map((x) => `<button class="chip ${P.target?.sector === x ? 'on' : ''}" data-act="me-sector" data-arg="${x}">${x}</button>`).join('')}</div></div>
    <div class="stats"><div><b>${bn(doneDays())}/৭</b><span>দিন</span></div><div><b>${bn(practised())}</b><span>প্রশ্ন</span></div>
      <div><b>${bn(P.mocks.length)}</b><span>মক</span></div><div><b>${bn(readiness())}%</b><span>রেডিনেস</span></div></div>
    ${section(`ব্যাজ (${bn(earned.length)}/${bn(BADGES.length)})`)}
    <div class="badges">${BADGES.map(([e, t, d, f]) => `<div class="bdg ${f() ? 'on' : ''}"><span>${e}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
    ${doneDays() >= 7 ? '<a class="btn gold wide" href="#/certificate">🎓 সার্টিফিকেট দেখুন</a>' : ''}
    ${section('অ্যাকাউন্ট ও কেনা')}${accountCard()}${isUnlocked() ? '' : unlockBanner()}${installCard()}
    ${section('সেটিংস')}
    <div class="card stack settings">
      <div><p class="label">থিম</p><div class="chips">${opt('theme', s.theme, [['light', '☀️ লাইট'], ['dark', '🌙 ডার্ক'], ['system', 'ফোনের মতো']])}</div></div>
      <div><p class="label">লেখার আকার</p><div class="chips">${opt('fontScale', s.fontScale, [[0.9, 'ছোট'], [1, 'স্বাভাবিক'], [1.12, 'বড়'], [1.25, 'আরও বড়']])}</div></div>
      <div><p class="label">বোর্ডের কণ্ঠের গতি</p><div class="chips">${opt('rate', s.rate, [[0.8, 'ধীর'], [0.95, 'স্বাভাবিক'], [1.1, 'দ্রুত']])}</div></div>
      <div><p class="label">ইংরেজি উচ্চারণ</p><div class="chips">${opt('accent', s.accent, [['US', '🇺🇸 আমেরিকান'], ['UK', '🇬🇧 ব্রিটিশ']])}</div></div>
      <p class="small muted">${canSpeak() ? '🔊 বোর্ডের প্রশ্ন শোনা চালু' : '🔇 এই ব্রাউজারে শোনা যায় না'}${canSpeak() && !canSpeakBn() ? ' (বাংলা ভয়েস নেই)' : ''} · ${canRecord() ? '🎙️ রেকর্ড চালু' : '🎙️ এই ব্রাউজারে রেকর্ড নেই'}</p>
    </div>
    ${section('বই ও লেখক')}
    <div class="card about"><img src="img/cover.webp" alt="" width="80" height="124"><div class="grow">
      <b>Successful Interview Preparation</b><p class="small">7-Day Premium Course Book · by English Doctor</p>
      <p class="small">লেখক: Shahjalal Sultanate (English Doctor)</p>
      <p class="small muted">BCS · Bank · MNC · Telecom · RMG · Pharma · NGO · IT · Healthcare</p>
      <div class="wrap"><a class="chip" href="${LINKS.site}" target="_blank" rel="noopener">🌐 ওয়েবসাইট</a><a class="chip" href="${LINKS.facebook}" target="_blank" rel="noopener">Facebook</a>
        <a class="chip" href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${SALES.number}</a></div></div></div>
    <button class="link small center wide danger-t" data-act="reset">অগ্রগতি মুছে নতুন করে শুরু</button>`;
  return screen({ title: 'আমি', subtitle: 'অগ্রগতি, অ্যাকাউন্ট ও সেটিংস', backTo: '', body });
}
on('set', (arg) => { const [k, v] = arg.split(':'); updateSettings({ [k]: ['fontScale', 'rate'].includes(k) ? Number(v) : v }); });
on('me-sector', (x) => update((p) => ({ ...p, target: { ...p.target, sector: x } })));
onInput('me-name', (v) => update((p) => ({ ...p, name: v }), { render: false }));
on('install', async () => { if (await install()) toast('ইনস্টল হচ্ছে…'); });
on('reset', (_a, el) => {
  if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'নিশ্চিত? আবার চাপুন'; return; }
  resetAll(); toast('অগ্রগতি মুছে ফেলা হয়েছে');
});

registerRoutes({ welcome, home, me });
export { sectors };
