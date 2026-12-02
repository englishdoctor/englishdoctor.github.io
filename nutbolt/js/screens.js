// Welcome, home, chapters, a chapter, search, and the "আমি" (profile, account, settings) screen.
import { registerRoutes, on, onInput, ls, render, toast, update, P, today, todayDone, currentStreak, lessonState, dueKeys,
  updateSettings, resetAll, canInstall, install, isStandalone, isIos, canListen, canSpeak, esc, hl, bn, icon, plain } from './core.js';
import { D, FREE_LESSONS, FREE_COUNT_BN, isFree, canOpen, isUnlocked, openPhrases, phrase, CH_ICON, CH_COLOR, SALES, LINKS, TOTAL } from './data.js';
import { screen, section, muted, btn, pbar, ring, stars, phraseRow, speakBtn, emptyState } from './ui.js';
import { unlockBanner, unlockButton, googleBtn, buySteps } from './lock.js';
import { CLOUD } from './cloud.js';

const doneCount = () => Object.values(P.lessons).filter((l) => (l.stars || 0) > 0).length;
const starCount = () => Object.values(P.lessons).reduce((a, l) => a + (l.stars || 0), 0);
const chDone = (c) => c.lessons.filter((n) => (lessonState(n).stars || 0) > 0).length;
function nextLesson() {
  const open = D.lessons.filter((l) => canOpen(l.n));
  return open.find((l) => !(lessonState(l.n).stars > 0)) || null;
}

// ---- welcome (first visit) ---------------------------------------------------------------------
function welcome() {
  const w = ls('welcome', () => ({ name: '' }));
  return `<div class="welcome">
    <div class="w-hero"><img src="img/cover.webp" alt="স্পোকেন ইংলিশের নাট বল্টু বইয়ের প্রচ্ছদ" width="190" height="228">
      <p class="pill">লাইভ ক্লাস অ্যাপ · বাংলা টু ইংলিশ</p>
      <h1>স্পোকেন ইংলিশের <span>নাট বল্টু</span></h1>
      <p class="tag-y">No গ্রামার, No Tense, সরাসরি ইংলিশ!</p>
      <div class="w-stats"><div><b>৩৯০</b><span>ফ্রেজ</span></div><div><b>১০</b><span>অধ্যায়</span></div><div><b>৭৮</b><span>পাঠ</span></div></div>
    </div>
    <div class="content">
      <h2 class="w-q">ইংরেজি জানি, কিন্তু বলতে পারি না, কেন?</h2>
      <div class="w-compare">
        <div class="w-old"><p class="w-h">আগে যা হতো</p><ul><li>১২ বছর গ্রামার মুখস্থ</li><li>বলার আগে Tense খোঁজা</li><li>ভুলের ভয়ে চুপ থাকা</li><li>কথা আটকে যাওয়া</li></ul></div>
        <div class="w-new"><p class="w-h">এখন যা করবো</p><ul><li>শুধু ২–৩ শব্দের ফ্রেজ</li><li>বাংলা দেখে সরাসরি ইংরেজি</li><li>উচ্চারণসহ জোরে বলা</li><li>ফ্রেজ জুড়ে পুরো বাক্য</li></ul></div>
      </div>
      <label class="field"><span>আপনার নাম (ঐচ্ছিক)</span><input data-input="w-name" value="${esc(w.name)}" placeholder="যেমন: রাফি" autocomplete="given-name"></label>
      <button class="btn wide big" data-act="w-start">চলুন শুরু করি →</button>
      <p class="muted small center">লেখক: শাহজালাল সালতানাত (ইংলিশ ডক্টর) · ${FREE_COUNT_BN}টি পাঠ সম্পূর্ণ ফ্রি</p>
    </div></div>`;
}
onInput('w-name', (v) => { ls('welcome', () => ({})).name = v; });
on('w-start', () => update((p) => ({ ...p, onboarded: true, name: (ls('welcome', () => ({ name: '' })).name || '').trim() })));

// ---- home --------------------------------------------------------------------------------------
function phraseOfDay() {
  const all = openPhrases();
  return all.length ? all[today() % all.length] : null;
}
function home() {
  const nx = nextLesson();
  const done = doneCount();
  const streak = currentStreak();
  const goal = P.dailyGoal || 15;
  const td = todayDone();
  const pod = phraseOfDay();
  const due = dueKeys().length;
  const hello = P.name ? `আসসালামু আলাইকুম, ${esc(P.name)}!` : 'আসসালামু আলাইকুম!';
  const cont = nx ? `<a class="card continue" href="#/l/${nx.n}/${lessonState(nx.n).seen ? (lessonState(nx.n).used ? 'quiz' : 'say') : 'see'}">
      <span class="ch-e big" style="--c:${CH_COLOR[nx.ch]}">${CH_ICON[nx.ch]}</span>
      <div class="grow"><p class="small muted">${lessonState(nx.n).seen ? 'চালিয়ে যান' : 'পরের পাঠ'} · পাঠ ${bn(nx.n)}${isFree(nx.n) && !isUnlocked() ? ' · ফ্রি' : ''}</p>
        <p class="title">${esc(nx.topic)}</p><p class="small muted">${esc(D.chapter[nx.ch].bn)}</p></div>
      <span class="go">${icon('play')}</span></a>`
    : isUnlocked() ? `<div class="card center"><p class="title">🏆 অভিনন্দন! ৭৮টি পাঠই শেষ।</p><p class="muted small">এখন অনুশীলন ট্যাবে মেগা রিভিশন দিন।</p></div>`
      : `<div class="card center"><p class="title">🎉 ফ্রি ${FREE_COUNT_BN}টি পাঠ শেষ!</p><p class="muted small">বাকি ${bn(78 - FREE_LESSONS.length)}টি পাঠ খুলতে পুরো অ্যাপ নিন।</p>${unlockButton()}</div>`;
  return `<header class="home-hero">
      <div class="hh-text"><p class="hh-hello">${hello}</p>
        <h1>স্পোকেন ইংলিশের <span>নাট বল্টু</span></h1>
        <p class="tag-y">No গ্রামার, No Tense, সরাসরি ইংলিশ!</p>
        <div class="hh-chips"><span>🔥 ${bn(streak)} দিন</span><span>⭐ ${bn(starCount())}</span><span>⚡ ${bn(P.xp)} XP</span></div></div>
      <img class="hh-cover" src="img/cover.webp" alt="" width="150" height="180">
    </header>
    <main class="content">
      <div class="card today">
        ${ring(done / TOTAL.lessons, 64, 7, `${bn(done)}<small>/৭৮</small>`)}
        <div class="grow"><p class="title">আপনার অগ্রগতি</p>
          <p class="small muted">আজকের লক্ষ্য: ${bn(Math.min(td, goal))}/${bn(goal)} কাজ</p>${pbar(td / goal)}
          ${due ? `<a class="small link" href="#/p/review">🔁 আজ ${bn(due)}টি ফ্রেজ রিভিশন বাকি →</a>` : ''}</div>
      </div>
      ${cont}
      ${pod ? `<div class="card pod"><p class="pod-l">✨ আজকের ফ্রেজ</p>
        <div class="row"><div class="grow"><p class="p-bn">${esc(pod.bn)}</p><p class="p-en en">${hl(pod.en)}</p><p class="p-say">🔊 ${esc(pod.say)}</p></div>${speakBtn(pod.en)}</div>
        <p class="pod-ex en">${hl(pod.ex.en)}</p><p class="small muted">${esc(pod.ex.bn)}</p></div>` : ''}
      ${section('শেখার পদ্ধতি: ৪ ধাপের নাট বল্টু মেথড')}
      <div class="method">${[['👀', 'দেখো', 'বাংলা → ইংরেজি, সাথে উচ্চারণ'], ['🎤', 'বলো', 'প্রতিটি ফ্রেজ জোরে ৩ বার'], ['✍️', 'ব্যবহার করো', 'উদাহরণ পড়ো, নিজের বাক্য বানাও'], ['🏆', 'নিজে বলো', 'কুইজে বাংলা দেখে ইংরেজি বলো']]
        .map(([e, t, d], i) => `<div class="m-step"><span class="m-n">${bn(i + 1)}</span><span class="m-e">${e}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
      <p class="motto">⚡ ভুল হবেই, থেমো না। ফ্রেজ জমাতে থাকো, আত্মবিশ্বাস নিজেই আসবে।</p>
      ${isUnlocked() ? '' : section('ফ্রি পাঠ: এখনই শুরু করুন')}
      ${isUnlocked() ? '' : `<div class="free-strip">${FREE_LESSONS.map((n) => { const l = D.byN[n]; return `<a class="free-l" href="#/l/${n}/see" style="--c:${CH_COLOR[l.ch]}">
        <span class="ch-e">${CH_ICON[l.ch]}</span><b>পাঠ ${bn(n)}</b><span>${esc(l.topic)}</span>${stars(lessonState(n).stars || 0)}</a>`; }).join('')}</div>`}
      ${unlockBanner()}
      ${section('১০টি অধ্যায়', '<a class="link small" href="#/chapters">সব দেখুন →</a>')}
      ${chapterGrid()}
    </main>`;
}

function chapterGrid() {
  return `<div class="ch-grid">${D.chapters.map((c) => {
    const d = chDone(c);
    const free = c.lessons.filter(isFree).length;
    const badge = isUnlocked() ? '' : free ? `<span class="badge-free">${bn(free)}টি ফ্রি</span>` : `<span class="badge-lock">${icon('lock')}</span>`;
    return `<a class="ch-card" href="#/ch/${c.n}" style="--c:${CH_COLOR[c.n]}">${badge}
      <span class="ch-no">${bn(c.n)}</span><span class="ch-e">${CH_ICON[c.n]}</span>
      <b>${esc(c.bn)}</b><small>${esc(c.en)}</small>${pbar(d / c.lessons.length, 'thin')}<small class="muted">${bn(d)}/${bn(c.lessons.length)} পাঠ</small></a>`;
  }).join('')}</div>`;
}

function chapters() {
  return screen({ title: 'অধ্যায়সমূহ', subtitle: '১০টি অধ্যায় · ৭৮টি পাঠ · ৩৯০টি ফ্রেজ', backTo: '',
    body: `${unlockBanner()}${chapterGrid()}` });
}

function chapter(nStr) {
  const c = D.chapter[Number(nStr)];
  if (!c) return chapters();
  const rows = c.lessons.map((n) => {
    const l = D.byN[n];
    const st = lessonState(n);
    const open = canOpen(n);
    return `<a class="lesson-row ${open ? '' : 'locked'}" href="#/l/${n}/see">
      <span class="lr-n" style="--c:${CH_COLOR[c.n]}">${(st.stars || 0) > 0 ? '✓' : bn(n)}</span>
      <div class="grow"><p class="small muted">পাঠ ${bn(n)}${isFree(n) && !isUnlocked() ? ' · <b class="free-tag">ফ্রি</b>' : ''}</p><b>${esc(l.topic)}</b></div>
      ${open ? stars(st.stars || 0) : `<span class="lock-i">${icon('lock')}</span>`}</a>`;
  }).join('');
  const hero = `<div class="ch-hero" style="--c:${CH_COLOR[c.n]}"><div class="ch-big"><small>অধ্যায়</small><b>${bn(c.n)}</b></div>
    <div class="grow"><h2>${esc(c.bn)}</h2><p class="ch-en">${esc(c.en)}</p><p class="small">${esc(c.blurb)}</p></div></div>`;
  return screen({
    title: `অধ্যায় ${bn(c.n)}`, subtitle: c.bn, backTo: '#/chapters', hero,
    body: `<div class="card glance"><p class="pod-l">${esc(c.glance)}</p>${c.preview.map(([b, e]) => `<p>${esc(b)} <span class="arr">→</span> <b class="en">${esc(e)}</b></p>`).join('')}</div>
      <div class="lesson-list">${rows}</div>${c.lessons.every(canOpen) ? '' : unlockBanner('এই অধ্যায়ের সব পাঠ খুলতে পুরো অ্যাপ নিন।')}`,
  });
}

// ---- search ------------------------------------------------------------------------------------
function search() {
  const q = ls('search', () => ({ q: '' })).q.trim().toLowerCase();
  let body = `<div class="search-box">${icon('search')}<input type="search" data-input="search" value="${esc(q)}" placeholder="বাংলা বা ইংরেজিতে লিখুন… যেমন: আগে, before" autofocus></div>`;
  if (!q) {
    const favs = P.fav.map(phrase).filter(Boolean);
    body += favs.length ? `${section(`❤️ প্রিয় ফ্রেজ (${bn(favs.length)})`)}<div class="phrases">${favs.map((p, i) => phraseRow(p, i)).join('')}</div>`
      : emptyState('🔎', 'যেকোনো ফ্রেজ খুঁজুন', 'বাংলা, ইংরেজি বা উচ্চারণ লিখে খুঁজুন। ❤️ চাপলে ফ্রেজটি এখানে প্রিয় তালিকায় থাকবে।');
  } else {
    const hits = openPhrases().filter((p) => [p.bn, plain(p.en), p.say, plain(p.ex.en), p.ex.bn].some((s) => s.toLowerCase().includes(q)));
    const lessons = D.lessons.filter((l) => l.topic.toLowerCase().includes(q));
    body += hits.length ? `<p class="muted small">${bn(hits.length)}টি ফ্রেজ পাওয়া গেছে</p><div class="phrases">${hits.slice(0, 60).map((p, i) => `<a class="hit-l small" href="#/l/${p.n}/see">পাঠ ${bn(p.n)} →</a>${phraseRow(p, i)}`).join('')}</div>`
      : emptyState('🤔', 'কোনো ফ্রেজ পাওয়া যায়নি', isUnlocked() ? 'অন্য বানানে চেষ্টা করুন।' : `ফ্রি সংস্করণে শুধু ${FREE_COUNT_BN}টি পাঠের ফ্রেজে খোঁজা যায়।`);
    if (lessons.length) body += `${section('মিলে যাওয়া পাঠ')}<div class="lesson-list">${lessons.map((l) => `<a class="lesson-row ${canOpen(l.n) ? '' : 'locked'}" href="#/l/${l.n}/see">
      <span class="lr-n" style="--c:${CH_COLOR[l.ch]}">${bn(l.n)}</span><div class="grow"><b>${esc(l.topic)}</b><p class="small muted">${esc(D.chapter[l.ch].bn)}</p></div>
      ${canOpen(l.n) ? '' : `<span class="lock-i">${icon('lock')}</span>`}</a>`).join('')}</div>`;
    if (!isUnlocked()) body += unlockBanner('পুরো অ্যাপে ৩৯০টি ফ্রেজ আর ৩৯০টি উদাহরণে খুঁজতে পারবেন।');
  }
  return screen({ title: 'খুঁজুন', subtitle: 'ফ্রেজ, উদাহরণ ও পাঠ', backTo: '', body });
}
onInput('search', (v) => { ls('search', () => ({ q: '' })).q = v; render(); });

// ---- আমি: profile, badges, account, settings, install, about --------------------------------
const BADGES = [
  ['🌱', 'প্রথম পাঠ', 'একটি পাঠের কুইজ পাস', () => doneCount() >= 1],
  ['🔩', 'নাট টাইট', '৫টি পাঠ শেষ', () => doneCount() >= 5],
  ['🏅', 'অধ্যায় জয়', 'একটি অধ্যায়ের সব পাঠ শেষ', () => D.chapters.some((c) => chDone(c) === c.lessons.length)],
  ['🌟', 'তিন তারা', 'কোনো কুইজে ৩ তারা', () => Object.values(P.lessons).some((l) => l.stars === 3)],
  ['🔥', '৭ দিনের ধারা', 'টানা ৭ দিন অনুশীলন', () => P.bestStreak >= 7],
  ['⚡', 'দ্রুতগতি', 'দ্রুত রাউন্ডে ১৫+', () => P.speedBest >= 15],
  ['🎤', 'বক্তা', '২০টি পাঠে ৫টি ফ্রেজই বলা', () => Object.values(P.lessons).filter((l) => (l.spoke || 0) >= 5).length >= 20],
  ['🏆', 'নাট বল্টু মাস্টার', '৭৮টি পাঠই শেষ', () => doneCount() >= 78],
];

function accountCard() {
  const u = CLOUD.user;
  if (CLOUD.status === 'off') return '';
  const status = isUnlocked() ? '<span class="ok-tag">✓ পুরো অ্যাপ খোলা</span>' : '<span class="free-tag">ফ্রি সংস্করণ</span>';
  if (!u) {
    return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div>
      <p class="small muted">লগইন করলে অগ্রগতি সব ডিভাইসে থাকে। কেনার পর এই Gmail-এ পুরো অ্যাপ খোলে।</p>${googleBtn()}</div>`;
  }
  return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div>
    <p class="small">লগইন: <b class="en">${esc(u.email)}</b></p>
    ${CLOUD.status === 'checking' ? muted('যাচাই করা হচ্ছে…') : ''}
    ${isUnlocked() ? (CLOUD.enrolled?.expMs ? `<p class="small muted">মেয়াদ: ${bn(new Date(CLOUD.enrolled.expMs).toLocaleDateString('en-GB'))} পর্যন্ত</p>` : '')
      : buySteps()}
    <div class="row">${CLOUD.admin ? '<a class="btn outline" href="#/admin">⚙️ অ্যাডমিন প্যানেল</a>' : ''}${btn('লগআউট', 'signout', { cls: 'outline' })}</div></div>`;
}

function installCard() {
  if (isStandalone()) return '';
  const how = canInstall() ? btn(`${icon('download')} এখনই ইনস্টল করুন`, 'install', { cls: 'wide' })
    : isIos() ? '<p class="small">iPhone/iPad: Safari-তে নিচের <b>শেয়ার</b> বাটন (□↑) → <b>Add to Home Screen</b>।</p>'
      : '<p class="small">Android (Chrome): উপরের ⋮ মেনু → <b>Install app</b> বা <b>Add to Home screen</b>। কম্পিউটার: ঠিকানার ঘরের ডানে ইনস্টল আইকন।</p>';
  return `<div class="card stack install"><b>📲 অ্যাপটি ফোনে ইনস্টল করুন</b><p class="small muted">একবার ইনস্টল করলে আইকন থেকে খুলবে, ইন্টারনেট ছাড়াও চলবে।</p>${how}</div>`;
}

function me() {
  const s = P.settings;
  const opt = (name, cur, list) => list.map(([v, l]) => `<button class="chip ${String(cur) === String(v) ? 'on' : ''}" data-act="set" data-arg="${name}:${v}">${l}</button>`).join('');
  const earned = BADGES.filter((b) => b[3]());
  const body = `
    <div class="card profile"><span class="avatar">${esc((P.name || 'ই').slice(0, 1))}</span>
      <div class="grow"><input class="name-in" data-input="me-name" value="${esc(P.name)}" placeholder="আপনার নাম লিখুন" aria-label="নাম">
        <p class="small muted">${isUnlocked() ? 'পুরো অ্যাপ' : 'ফ্রি সংস্করণ'} · ${bn(P.xp)} XP</p></div></div>
    <div class="stats">
      <div><b>${bn(doneCount())}</b><span>পাঠ শেষ</span></div><div><b>${bn(starCount())}</b><span>তারা</span></div>
      <div><b>${bn(Object.keys(P.cards).length)}</b><span>ফ্রেজ শেখা</span></div><div><b>${bn(currentStreak())}</b><span>দিনের ধারা</span></div>
    </div>
    ${section(`ব্যাজ (${bn(earned.length)}/${bn(BADGES.length)})`)}
    <div class="badges">${BADGES.map(([e, t, d, f]) => `<div class="bdg ${f() ? 'on' : ''}" title="${esc(d)}"><span>${e}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
    ${section('অ্যাকাউন্ট ও কেনা')}
    ${accountCard()}
    ${isUnlocked() ? '' : unlockBanner()}
    ${installCard()}
    ${section('সেটিংস')}
    <div class="card stack settings">
      <div><p class="label">থিম</p><div class="chips">${opt('theme', s.theme, [['light', '☀️ লাইট'], ['dark', '🌙 ডার্ক'], ['system', 'ফোনের মতো']])}</div></div>
      <div><p class="label">লেখার আকার</p><div class="chips">${opt('fontScale', s.fontScale, [[0.9, 'ছোট'], [1, 'স্বাভাবিক'], [1.12, 'বড়'], [1.25, 'আরও বড়']])}</div></div>
      <div><p class="label">উচ্চারণের গতি</p><div class="chips">${opt('rate', s.rate, [[0.7, 'ধীর'], [0.9, 'স্বাভাবিক'], [1.05, 'দ্রুত']])}</div></div>
      <div><p class="label">উচ্চারণের ধরন</p><div class="chips">${opt('accent', s.accent, [['US', '🇺🇸 আমেরিকান'], ['UK', '🇬🇧 ব্রিটিশ']])}</div></div>
      <div><p class="label">দৈনিক লক্ষ্য</p><div class="chips">${opt('dailyGoal', P.dailyGoal, [[10, 'হালকা ১০'], [15, 'নিয়মিত ১৫'], [25, 'সিরিয়াস ২৫']])}</div></div>
      <p class="small muted">${canSpeak() ? '🔊 উচ্চারণ শোনা চালু' : '🔇 এই ব্রাউজারে উচ্চারণ শোনা যায় না'} · ${canListen() ? '🎤 মাইকে বলা চালু' : '🎤 মাইকে বলা এই ব্রাউজারে নেই (Chrome বা Safari ব্যবহার করুন)'}</p>
    </div>
    ${section('বই ও লেখক')}
    <div class="card about"><img src="img/cover.webp" alt="" width="80" height="96"><div class="grow">
      <b>স্পোকেন ইংলিশের নাট বল্টু</b><p class="small">লেখক: শাহজালাল সালতানাত (ইংলিশ ডক্টর)</p>
      <p class="small muted">Prepositions · Linkers · Connectives · Collocations · Daily Phrases</p>
      <div class="wrap"><a class="chip" href="${LINKS.site}" target="_blank" rel="noopener">🌐 ওয়েবসাইট</a><a class="chip" href="${LINKS.facebook}" target="_blank" rel="noopener">Facebook</a>
        <a class="chip" href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${SALES.number}</a></div></div></div>
    <button class="link small center wide danger-t" data-act="reset">অগ্রগতি মুছে নতুন করে শুরু</button>
    <p class="center small muted">English Doctor · Learn · Practice · Speak · Succeed</p>`;
  return screen({ title: 'আমি', subtitle: 'অগ্রগতি, অ্যাকাউন্ট ও সেটিংস', backTo: '', body });
}
on('set', (arg) => {
  const [k, v] = arg.split(':');
  if (k === 'dailyGoal') update((p) => ({ ...p, dailyGoal: Number(v) }));
  else updateSettings({ [k]: ['fontScale', 'rate'].includes(k) ? Number(v) : v });
});
onInput('me-name', (v) => update((p) => ({ ...p, name: v }), { render: false }));
on('install', async () => { if (await install()) toast('ইনস্টল হচ্ছে…'); });
on('reset', (_a, el) => {
  if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'নিশ্চিত? আবার চাপুন'; return; }
  resetAll(); toast('অগ্রগতি মুছে ফেলা হয়েছে');
});

registerRoutes({ welcome, home, chapters, ch: chapter, search, me });
