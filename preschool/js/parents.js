// তারকা (star chart, badges, certificate) and বড়দের পাতা: a grown-up gate (a sum a small child can't read),
// then progress per part of the book, buying and account, settings, install, and the book's tips for parents.
import { registerRoutes, on, onInput, ls, render, go, toast, update, P, totalStars, pageStars, currentStreak, updateSettings, resetAll,
  canSpeak, canSpeakLang, canInstall, install, isStandalone, isIos, esc, bn, icon, openModal, closeModal } from './core.js';
import { D, SECTIONS, sectionPages, isUnlocked, SALES, LINKS, FREE_PAGES } from './data.js';
import { screen, stars, btn, pbar, friend, FRIENDS } from './ui.js';
import { purchaseHtml, googleBtn, buySteps, unlockButton } from './lock.js';
import { CLOUD } from './cloud.js';

const BADGES = [[10, '🐣', 'ছোট্ট ছানা'], [30, '🌟', 'উজ্জ্বল তারা'], [60, '🏅', 'সোনার মেডেল'], [120, '🏆', 'চ্যাম্পিয়ন'], [250, '👑', 'শেখার রাজা']];
const pagesDone = () => Object.keys(P.pages).length;
const bookDone = () => D.pages.filter((p) => p.n > 5).every((p) => pageStars(p.n) > 0);

// ---- stars ---------------------------------------------------------------------------------------
function starsScreen() {
  const t = totalStars();
  const next = BADGES.find(([n]) => t < n);
  const body = `<div class="star-hero">${friend(P.child.avatar || 'tuni', 'big')}<div><b>★ ${bn(t)}</b><p>তোমার মোট তারকা</p>
      ${next ? `<small>আর ${bn(next[0] - t)}টি তারকা পেলে ${next[1]} ${next[2]}!</small>` : '<small>সব ব্যাজ জিতেছ! 👑</small>'}</div></div>
    <div class="badges">${BADGES.map(([n, e, name]) => `<div class="bdg ${t >= n ? 'on' : ''}"><span>${e}</span><b>${name}</b><small>${bn(n)} তারকা</small></div>`).join('')}</div>
    <h2 class="sec">আমার তারকা চার্ট</h2>
    ${SECTIONS.filter((s) => s.id !== 'start').map((s) => `<div class="chart" style="--c:${s.color}"><div class="ch-h"><b>${s.name}</b><small>পৃষ্ঠা ${bn(s.from)}–${bn(s.to)}</small></div>
      <div class="ch-stars">${sectionPages(s.id).map((p) => `<a href="#/page/${p.n}" class="${pageStars(p.n) ? 'on' : ''}" title="পৃষ্ঠা ${bn(p.n)}">★</a>`).join('')}</div></div>`).join('')}
    <div class="card center">${bookDone() ? `<p class="title">🎓 পুরো বই শেষ! সার্টিফিকেট তোমার!</p><a class="btn big" href="#/certificate">সার্টিফিকেট দেখি</a>`
      : `<p class="small">সব পাতায় তারকা পেলে পাবে <b>সাফল্যের সার্টিফিকেট</b>!</p>${pbar(pagesDone() / 95)}<small class="muted">${bn(pagesDone())} পাতা শেষ</small>`}</div>`;
  return screen({ title: 'তারকা', backTo: '', body });
}

function certificate() {
  if (!bookDone()) return starsScreen();
  return screen({ title: 'সার্টিফিকেট', backTo: '#/stars', body: `<canvas id="cert" width="1123" height="794" class="cert"></canvas>
    <div class="row-btns">${btn(`${icon('download')} ছবি সেভ করি`, 'cert-save', { cls: 'big' })}</div>` });
}
export function drawCertificate() {
  const c = document.getElementById('cert');
  if (!c) return;
  const g = c.getContext('2d');
  g.fillStyle = '#FFF6DB'; g.fillRect(0, 0, 1123, 794);
  const cols = ['#FF3E8A', '#FF8A1F', '#FFD23F', '#3DDC84', '#3BB8FF', '#8B5CF6'];
  cols.forEach((col, i) => { g.fillStyle = col; g.fillRect((1123 / 6) * i, 0, 1123 / 6 + 1, 22); g.fillRect((1123 / 6) * i, 772, 1123 / 6 + 1, 22); });
  g.strokeStyle = '#1E1B4B'; g.lineWidth = 6; g.strokeRect(40, 50, 1043, 694);
  g.textAlign = 'center'; g.fillStyle = '#1E1B4B';
  g.font = "800 64px 'Baloo Da 2'"; g.fillStyle = '#E11D74'; g.fillText('সাফল্যের সার্টিফিকেট', 561, 170);
  g.font = "600 30px Fredoka"; g.fillStyle = '#7C3AED'; g.fillText('Certificate of Success', 561, 215);
  g.font = "700 30px 'Baloo Da 2'"; g.fillStyle = '#1E1B4B'; g.fillText('এই সার্টিফিকেট দেওয়া হলো', 561, 300);
  g.font = "800 72px 'Baloo Da 2'"; g.fillStyle = '#1D6FE0'; g.fillText(P.child.name || 'আমাদের সোনামণি', 561, 395);
  g.font = "700 28px 'Baloo Da 2'"; g.fillStyle = '#1E1B4B';
  g.fillText('প্রি স্কুল গাইডের বাংলা, English, গণিত ও ইসলাম শিক্ষা', 561, 470);
  g.fillText(`সফলভাবে শেষ করার জন্য · মোট ${bn(totalStars())}টি তারকা!`, 561, 515);
  g.font = "800 40px 'Baloo Da 2'"; g.fillStyle = '#EA580C'; g.fillText('শাবাশ! তুমি পেরেছ!', 561, 600);
  g.font = "600 22px 'Baloo Da 2'"; g.fillStyle = '#44403C';
  g.fillText(`শাহজালাল সালতানাত (ইংলিশ ডক্টর) · ${new Date().toLocaleDateString('en-GB')}`, 561, 700);
}
on('cert-save', () => { const c = document.getElementById('cert'); const a = document.createElement('a'); a.download = 'preschool-certificate.png'; a.href = c.toDataURL('image/png'); a.click(); });

// ---- grown-up gate -------------------------------------------------------------------------------
const gate = () => ls('gate', () => ({ ok: false, a: 0, b: 0 }));
function gateHtml(next = '#/parents') {
  const g = gate();
  g.a = 6 + Math.floor(Math.random() * 7); g.b = 5 + Math.floor(Math.random() * 8);
  const ans = g.a + g.b;
  const opts = [ans, ans + 1, ans - 2, ans + 3].sort(() => Math.random() - 0.5);
  return `<div class="gate"><p class="title">বড়দের জন্য</p><p class="small muted">এগিয়ে যেতে যোগফলটি বেছে নিন</p>
    <p class="gate-q">${bn(g.a)} + ${bn(g.b)} = ?</p><div class="gate-opts">${opts.map((o) => `<button class="btn outline" data-act="gate-pick" data-arg="${o}:${ans}:${next}">${bn(o)}</button>`).join('')}</div></div>`;
}
on('ask-parent', () => openModal(`<button class="icon-btn close" data-act="close-modal" aria-label="বন্ধ">${icon('close')}</button>${gateHtml('#/parents/buy')}`));
on('gate-pick', (arg) => {
  const [o, ans, ...rest] = arg.split(':');
  if (o === ans) { gate().ok = true; closeModal(); go(rest.join(':')); } else { toast('আবার চেষ্টা করুন'); closeModal(); }
});

// ---- parents' page -------------------------------------------------------------------------------
function accountCard() {
  const u = CLOUD.user;
  if (CLOUD.status === 'off') return '';
  const status = isUnlocked() ? '<span class="ok-tag">✓ পুরো বই খোলা</span>' : '<span class="free-tag">ফ্রি সংস্করণ</span>';
  if (!u) return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div><p class="small muted">লগইন করলে সন্তানের অগ্রগতি সব ডিভাইসে থাকে। কেনার পর এই Gmail-এ পুরো বই খোলে।</p>${googleBtn()}</div>`;
  return `<div class="card stack"><div class="row between"><b>অ্যাকাউন্ট</b>${status}</div><p class="small">লগইন: <b>${esc(u.email)}</b></p>
    ${isUnlocked() ? '' : buySteps()}
    <div class="row">${CLOUD.admin ? '<a class="btn outline" href="#/admin">⚙️ অ্যাডমিন</a>' : ''}${btn('লগআউট', 'signout', { cls: 'outline' })}</div></div>`;
}
function parents(sub) {
  if (typeof sub !== 'string') sub = '';
  const g = gate();
  if (!g.ok) return screen({ title: 'বড়দের পাতা', backTo: '#/home', body: gateHtml(sub ? `#/parents/${sub}` : '#/parents') });
  const s = P.settings;
  const opt = (k, cur, list) => list.map(([v, l]) => `<button class="chip ${String(cur) === String(v) ? 'on' : ''}" data-act="set" data-arg="${k}:${v}">${l}</button>`).join('');
  const voices = `${canSpeakLang('bn') ? '✓ বাংলা' : '✗ বাংলা'} · ${canSpeakLang('en') ? '✓ English' : '✗ English'} · ${canSpeakLang('ar') ? '✓ আরবি' : '✗ আরবি'}`;
  const body = `${sub === 'buy' && !isUnlocked() ? purchaseHtml('পুরো বই খুলুন: ১০০ পৃষ্ঠা, সব খেলা') : ''}
    <div class="card"><div class="row"><span class="p-av">${friend(P.child.avatar || 'rafi')}</span><div class="grow">
      <label class="field"><span>সন্তানের নাম (সার্টিফিকেটে যাবে)</span><input data-input="child-name" value="${esc(P.child.name)}"></label></div></div>
      <div class="chips">${['rafi', 'mimi', 'tuni'].map((k) => `<button class="chip ${P.child.avatar === k ? 'on' : ''}" data-act="set-av" data-arg="${k}">${FRIENDS[k].name}</button>`).join('')}</div></div>
    <h2 class="sec">অগ্রগতি</h2>
    <div class="stats"><div><b>${bn(pagesDone())}</b><span>পাতা শেষ</span></div><div><b>${bn(totalStars())}</b><span>তারকা</span></div>
      <div><b>${bn(P.plays)}</b><span>খেলা</span></div><div><b>${bn(currentStreak())}</b><span>দিনের ধারা</span></div></div>
    ${SECTIONS.filter((x) => x.id !== 'start').map((x) => { const ps = sectionPages(x.id); const d = ps.filter((p) => pageStars(p.n)).length;
      return `<div class="prog"><b>${x.name}</b>${pbar(d / ps.length)}<small>${bn(d)}/${bn(ps.length)}</small></div>`; }).join('')}
    <p class="small muted">আঙুলে লেখা বর্ণ: ${bn(Object.keys(P.traced).length)}টি · প্রতিদিন ১৫–২০ মিনিট, একদিনে ১–২ পৃষ্ঠাই যথেষ্ট।</p>
    <h2 class="sec">পুরো বই ও অ্যাকাউন্ট</h2>
    ${isUnlocked() ? '' : `<div class="card unlock-card"><p><b>ফ্রিতে ${bn(FREE_PAGES.length)}টি পৃষ্ঠা খোলা।</b> বাকি ${bn(100 - FREE_PAGES.length)}টি পৃষ্ঠা, সব বর্ণ, আরবি হরফ আর সব খেলা খুলতে পুরো বই নিন।</p>${unlockButton()}
      <button class="link small center wide" data-act="buy" data-arg="">কীভাবে কিনবেন? · আগেই কিনেছেন?</button></div>`}
    ${accountCard()}
    ${isStandalone() ? '' : `<div class="card stack"><b>📲 অ্যাপটি ফোনে ইনস্টল করুন</b>${canInstall() ? btn(`${icon('download')} এখনই ইনস্টল`, 'install', { cls: 'wide' })
      : isIos() ? '<p class="small">iPhone/iPad: Safari-তে শেয়ার (□↑) → <b>Add to Home Screen</b>।</p>' : '<p class="small">Android (Chrome): ⋮ মেনু → <b>Install app</b>।</p>'}</div>`}
    <h2 class="sec">সেটিংস</h2>
    <div class="card stack"><div><p class="label">শব্দ</p><div class="chips">${opt('sound', s.sound, [[true, '🔊 চালু'], [false, '🔇 বন্ধ']])}</div></div>
      <div><p class="label">পড়ে শোনানোর গতি</p><div class="chips">${opt('rate', s.rate, [[0.7, 'ধীরে'], [0.85, 'স্বাভাবিক'], [1, 'দ্রুত']])}</div></div>
      <p class="small muted">এই ফোনের কণ্ঠ: ${voices}${canSpeakLang('bn') ? '' : '<br>বাংলা শুনতে: Settings → Text-to-speech → Google → বাংলা ভয়েস ডাউনলোড করুন।'}</p></div>
    <a class="card row" href="#/page/3"><span class="p-ic">📖</span><div class="grow"><b>অভিভাবক ও শিক্ষকের জন্য</b><p class="small muted">বইয়ের ৩ নম্বর পৃষ্ঠা: কীভাবে পড়াবেন</p></div>${icon('next')}</a>
    <div class="card about"><img src="img/cover.webp" alt="" width="80" height="113"><div class="grow"><b>প্রি স্কুল গাইড · Pre-School Guide</b>
      <p class="small">লেখক: শাহজালাল সালতানাত (ইংলিশ ডক্টর)</p><p class="small muted">প্লে, নার্সারি ও কেজি · বাংলা • English • গণিত • ইসলাম শিক্ষা</p>
      <div class="wrap"><a class="chip" href="${LINKS.site}" target="_blank" rel="noopener">🌐 ওয়েবসাইট</a><a class="chip" href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${SALES.number}</a></div></div></div>
    <button class="link small center wide danger-t" data-act="reset">অগ্রগতি মুছে নতুন করে শুরু</button>`;
  return screen({ title: 'বড়দের পাতা', backTo: '', body });
}
on('set', (arg) => { const [k, v] = arg.split(':'); updateSettings({ [k]: k === 'rate' ? Number(v) : v === 'true' }); });
on('set-av', (k) => update((p) => ({ ...p, child: { ...p.child, avatar: k } })));
onInput('child-name', (v) => update((p) => ({ ...p, child: { ...p.child, name: v } }), { render: false }));
on('install', async () => { if (await install()) toast('ইনস্টল হচ্ছে…'); });
on('reset', (_a, el) => { if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'নিশ্চিত? আবার চাপুন'; return; } resetAll(); toast('মুছে ফেলা হয়েছে'); });

registerRoutes({ stars: starsScreen, certificate, parents });
