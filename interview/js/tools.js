// টুলস: the course's worksheets turned into tools that remember what you write — pitch builder with the
// Third Take recorder, SWOT, box breathing, STAR story builder, 3-3-3 notes, district card, checklists,
// thank-you email, phrases & key terms, and the interview hacks.
import { registerRoutes, on, onInput, ls, render, toast, update, activity, setTool, P, esc, bn, icon, speak,
  canRecord, startRecording, stopRecording, isRecording } from './core.js';
import { D, isUnlocked, slidesTitled, FREE_DAYS } from './data.js';
import { screen, section, btn, pbar, speakBtn, bi, emptyState, lockRow } from './ui.js';
import { unlockBanner, purchaseHtml } from './lock.js';

const TOOLS = [
  ['pitch', '🎤', 'পিচ বিল্ডার', '"Tell me about yourself" ৬০–৯০ সেকেন্ডে, তিন টেক রেকর্ডসহ', 1],
  ['breath', '🫁', 'বক্স ব্রিদিং', 'ইন্টারভিউর আগে ভয় কমানোর ৪-৪-৪-৪ শ্বাস', 1],
  ['swot', '🧭', 'আমার SWOT', 'শক্তি, দুর্বলতা, সুযোগ, চ্যালেঞ্জ', 1],
  ['star', '⭐', 'STAR গল্প বিল্ডার', '"Tell me about a time…" প্রশ্নের প্রস্তুত গল্প', 3],
  ['n333', '🗒️', '3-3-3 নোট', 'প্রতিষ্ঠানের ৩ তথ্য, পদের ৩ তথ্য, বোর্ডকে ৩ প্রশ্ন', 2],
  ['district', '📍', 'এক মিনিটে জেলা কার্ড', 'ভাইভার জেলার প্রশ্নের প্রস্তুতি', 4],
  ['phrases', '💬', 'এক্সপ্রেশন ও শব্দ', 'দরকারি ইংরেজি বাক্য, আলোচনার বাক্য, গুরুত্বপূর্ণ শব্দ', 6],
  ['checks', '✅', 'চেকলিস্ট', 'আগের রাত, সকাল আর অনলাইন ইন্টারভিউ', 6],
  ['email', '✉️', 'ধন্যবাদ ইমেইল', 'ইন্টারভিউর পর ২৪ ঘণ্টার মধ্যে পাঠানোর ইমেইল', 7],
  ['hacks', '⚡', '৭টি ইন্টারভিউ হ্যাক', 'প্রতিটি দিনের একটি কার্যকর কৌশল', 1],
];
const toolOpen = (day) => isUnlocked() || FREE_DAYS.includes(day);
const T = (name, init) => (P.tools[name] ??= init());
const field = (tool, key, label, ph = '', rows = 1) => {
  const v = (P.tools[tool] || {})[key] || '';
  return `<label class="field"><span>${label}</span>${rows > 1 ? `<textarea rows="${rows}" data-input="t:${tool}:${key}" placeholder="${esc(ph)}">${esc(v)}</textarea>`
    : `<input data-input="t:${tool}:${key}" value="${esc(v)}" placeholder="${esc(ph)}">`}</label>`;
};
const words = (t) => (t || '').trim().split(/\s+/).filter(Boolean).length;
const secsFor = (t) => Math.round((words(t) / 130) * 60);

function hub() {
  const body = `<div class="tools">${TOOLS.map(([k, e, t, d, day]) => `<a class="tool ${toolOpen(day) ? '' : 'locked'}" href="#/tool/${k}">
    <span class="tool-e">${e}</span><b>${t}</b><small>${d}</small>${toolOpen(day) ? '' : `<span class="tlock">${icon('lock')}</span>`}</a>`).join('')}</div>${unlockBanner()}`;
  return screen({ title: 'টুলস', subtitle: 'বইয়ের ওয়ার্কশিট এখন অ্যাপে, সব সেভ থাকে', backTo: '', body });
}

function tool(k) {
  const def = TOOLS.find((x) => x[0] === k);
  if (!def) return hub();
  const [, e, title, desc, day] = def;
  if (!toolOpen(day)) {
    return screen({ title: `${e} ${title}`, backTo: '#/tools', body: `<div class="card"><p class="title">${esc(desc)}</p><p class="small muted">এই টুলটি কোর্সের দিন ${bn(day)} থেকে।</p></div>${purchaseHtml('এই টুলটি পুরো কোর্সে আছে')}` });
  }
  const body = { pitch, breath, swot, star, n333, district, phrases, checks, email, hacks }[k]();
  return screen({ title: `${e} ${title}`, subtitle: desc, backTo: '#/tools', body });
}

// ---- pitch builder + Third Take recorder ----------------------------------------------------------
function pitch() {
  const p = P.tools.pitch || {};
  const brand = p.who || p.skill || p.value ? `I am a ${p.who || '…'} with ${p.skill || '…'} who ${p.value || '…'}.` : '';
  const full = [p.present, p.past, p.future].filter(Boolean).join(' ');
  const secs = secsFor(full);
  const takes = ls('takes', () => ({ list: [], rec: false, secs: 0 }));
  return `<div class="card"><p class="q-label">ধাপ ১ · পার্সোনাল ব্র্যান্ড স্টেটমেন্ট</p>
      <p class="small muted">সূত্র: I am a [পরিচয়] with [দক্ষতা/অভিজ্ঞতা] who [যে মূল্য যোগ করেন].</p>
      ${field('pitch', 'who', 'আপনি কে (who you are)', 'marketing graduate')}${field('pitch', 'skill', 'দক্ষতা বা অভিজ্ঞতা', 'strong presentation skills')}
      ${field('pitch', 'value', 'যে মূল্য যোগ করেন', 'can connect a brand with young customers')}
      ${brand ? `<div class="model"><p class="en">${esc(brand)}</p>${speakBtn(brand, { cls: 'mini' })}</div>` : ''}</div>
    <div class="card"><p class="q-label">ধাপ ২ · বর্তমান–অতীত–ভবিষ্যৎ সূত্র</p>
      ${field('pitch', 'present', 'বর্তমান (১৫–২০ সেকেন্ড): আপনি এখন কে', 'I recently completed my BBA in Marketing…', 2)}
      ${field('pitch', 'past', 'অতীত (৩০–৪০ সেকেন্ড): ১–২টি অর্জন, সংখ্যাসহ', 'I led a team of eight to run our first career fair with twelve companies…', 3)}
      ${field('pitch', 'future', 'ভবিষ্যৎ (১৫–২০ সেকেন্ড): কেন এই পদ ও প্রতিষ্ঠান', 'Now I want to start my career in a structured trainee programme like yours.', 2)}
      ${full ? `<div class="len ${secs >= 60 && secs <= 90 ? 'ok' : ''}">⏱ বলতে আনুমানিক ${bn(secs)} সেকেন্ড লাগবে ${secs < 60 ? '(একটু ছোট, একটি অর্জন যোগ করুন)' : secs > 90 ? '(একটু লম্বা, ছোট করুন)' : '✓ আদর্শ'}</div>
        <div class="model" id="pitch-text"><p class="en">${esc(full)}</p></div><div class="row">${speakBtn(full)}<button class="btn small-btn outline" data-act="copy" data-target="pitch-text">${icon('copy')} কপি</button></div>` : ''}</div>
    <div class="card"><p class="q-label">ধাপ ৩ · তিন টেক নিয়ম (Third Take Rule)</p>
      <p class="small muted">পিচটি পরপর তিনবার রেকর্ড করুন। তৃতীয় রেকর্ডিংটিই আপনার ইন্টারভিউ ভার্সন।</p>
      ${takes.list.map((t, i) => `<div class="take"><b>টেক ${bn(i + 1)}</b> · ${bn(t.secs)} সেকেন্ড<audio controls src="${t.url}" class="audio"></audio></div>`).join('')}
      ${takes.list.length < 3 ? `<button class="btn wide ${takes.rec ? 'red' : ''}" data-act="take">${icon(takes.rec ? 'stop' : 'mic')} ${takes.rec ? `থামান · ${bn(takes.secs)} সে.` : `টেক ${bn(takes.list.length + 1)} রেকর্ড করুন`}</button>`
        : `<div class="len ok">🎉 তিনটি টেক শেষ! তৃতীয়টি শুনুন, এটাই আপনার ইন্টারভিউ ভার্সন।</div>${btn('↺ নতুন করে তিন টেক', 'take-reset', { cls: 'outline wide' })}`}
      ${canRecord() ? '' : '<p class="small muted">এই ব্রাউজারে রেকর্ড করা যায় না; Chrome বা Safari ব্যবহার করুন।</p>'}</div>
    <a class="btn outline wide" href="#/sim/s20">${icon('mic')} সিমুলেটরে "Tell me about yourself" প্র্যাকটিস</a>`;
}
let takeTick = null;
on('take', async () => {
  const t = ls('takes', () => ({ list: [], rec: false, secs: 0 }));
  if (t.rec) {
    clearInterval(takeTick);
    const r = await stopRecording();
    t.rec = false;
    if (r) t.list.push(r);
    if (t.list.length === 3) update((p) => activity(p, 20, 3));
    render();
    return;
  }
  if (!canRecord()) { toast('এই ব্রাউজারে রেকর্ড করা যায় না'); return; }
  try { await startRecording(); } catch { toast('মাইকের অনুমতি দিন'); return; }
  t.rec = true; t.secs = 0;
  takeTick = setInterval(() => { t.secs++; if (location.hash === '#/tool/pitch') render(); }, 1000);
  render();
});
on('take-reset', () => { Object.assign(ls('takes', () => ({})), { list: [], rec: false, secs: 0 }); render(); });

// ---- box breathing -------------------------------------------------------------------------------
const PH = [['শ্বাস নিন', 'in'], ['ধরে রাখুন', 'hold'], ['ছাড়ুন', 'out'], ['থামুন', 'hold2']];
function breath() {
  const b = ls('breath', () => ({ run: false, ph: 0, sec: 4, rounds: 0 }));
  return `<div class="breath-box"><div class="bsq ${b.run ? `run ${PH[b.ph][1]}` : ''}"><span>${b.run ? PH[b.ph][0] : 'প্রস্তুত?'}</span><b>${b.run ? bn(b.sec) : ''}</b></div>
    <p class="small muted center">৪ সেকেন্ড শ্বাস নিন → ৪ ধরে রাখুন → ৪-এ ছাড়ুন → ৪ থামুন। ৪–৫ বার করলেই বুক ধড়ফড় কমে।</p>
    <p class="center"><b>রাউন্ড: ${bn(b.rounds)}</b></p>
    ${btn(b.run ? 'থামান' : '▶ শুরু করুন', 'breath', { cls: `wide big ${b.run ? 'red' : ''}` })}
    <div class="wants"><b>💬 নিজেকে বলুন:</b> "I'm not nervous, I'm excited." (আমি নার্ভাস নই, আমি উত্তেজিত।) ${speakBtn("I'm not nervous, I'm excited.", { cls: 'mini' })}</div></div>`;
}
let bTick = null;
on('breath', () => {
  const b = ls('breath', () => ({}));
  if (b.run) { clearInterval(bTick); b.run = false; render(); return; }
  Object.assign(b, { run: true, ph: 0, sec: 4 });
  bTick = setInterval(() => {
    b.sec--;
    if (b.sec <= 0) { b.ph = (b.ph + 1) % 4; b.sec = 4; if (b.ph === 0) { b.rounds++; if (b.rounds === 4) update((p) => activity(p, 5), { render: false }); } navigator.vibrate?.(40); }
    if (location.hash === '#/tool/breath') render(); else { clearInterval(bTick); b.run = false; }
  }, 1000);
  render();
});

// ---- worksheets ----------------------------------------------------------------------------------
const swot = () => `<div class="swot">
  <div class="sw s">${field('swot', 's', '💪 Strengths · শক্তি (অন্তত ৩টি)', 'নেতৃত্ব, Excel, উপস্থাপন…', 4)}</div>
  <div class="sw w">${field('swot', 'w', '🩹 Weaknesses · দুর্বলতা', 'পাবলিক স্পিকিং…', 4)}</div>
  <div class="sw o">${field('swot', 'o', '🌱 Opportunities · সুযোগ', 'টার্গেট চাকরিতে…', 4)}</div>
  <div class="sw t">${field('swot', 't', '⚠️ Threats · চ্যালেঞ্জ', 'প্রতিযোগিতা…', 4)}</div></div>
  ${field('swot', 'top', '⭐ সবচেয়ে বড় শক্তি (এটি পিচে যাবে)', '')}
  <a class="btn outline wide" href="#/tool/pitch">এবার পিচ বানান →</a>`;

function star() {
  const s = P.tools.star || {};
  const story = ['s', 't', 'a', 'r'].map((k) => s[k]).filter(Boolean).join(' ');
  return `<div class="card small muted">অভিজ্ঞতার প্রশ্নে (Tell me about a time…) STAR: পরিস্থিতি → দায়িত্ব → আপনি নিজে কী করেছেন (সবচেয়ে বড় অংশ) → ফলাফল (সংখ্যাসহ)।</div>
    ${field('star', 'q', 'কোন প্রশ্নের জন্য?', 'Tell me about a time you met a tight deadline.')}
    ${field('star', 's', 'S · Situation (কোথায়, কখন: ১–২ বাক্য)', 'Our group report was due in three days…', 2)}
    ${field('star', 't', 'T · Task (আপনার দায়িত্ব)', 'I had to make sure it was complete.', 2)}
    ${field('star', 'a', 'A · Action (আপনি নিজে কী করেছেন)', 'I divided his part among the three of us…', 3)}
    ${field('star', 'r', 'R · Result (ফলাফল, সংখ্যাসহ)', 'We submitted on time and got an A-.', 2)}
    ${story ? `<div class="model" id="star-text"><p class="en">${esc(story)}</p></div><div class="row">${speakBtn(story)}<span class="small muted">আনুমানিক ${bn(secsFor(story))} সেকেন্ড</span>
      <button class="btn small-btn outline" data-act="copy" data-target="star-text">${icon('copy')} কপি</button></div>` : ''}`;
}

function n333() {
  const list = P.tools.n333 || [];
  const cur = ls('n333', () => ({ i: list.length ? list.length - 1 : -1 }));
  const note = list[cur.i];
  const f = (k, i, ph) => `<input data-input="n3:${cur.i}:${k}:${i}" value="${esc(note?.[k]?.[i] || '')}" placeholder="${esc(ph)}">`;
  return `<div class="card small muted">প্রতিটি ইন্টারভিউয়ের জন্য একটি নোট: প্রতিষ্ঠানের ৩টি তথ্য, পদের ৩টি তথ্য, বোর্ডকে করার ৩টি প্রশ্ন। "Why us?" আর "Any questions?"-এ আপনি আলাদা হবেন।</div>
    <div class="chips">${list.map((n, i) => `<button class="chip ${i === cur.i ? 'on' : ''}" data-act="n3-pick" data-arg="${i}">${esc(n.org || `নোট ${bn(i + 1)}`)}</button>`).join('')}
      <button class="chip" data-act="n3-new">+ নতুন</button></div>
    ${note ? `<label class="field"><span>প্রতিষ্ঠান ও পদ</span><input data-input="n3:${cur.i}:org" value="${esc(note.org || '')}" placeholder="যেমন: ABC Bank · Probationary Officer"></label>
      <div class="card"><p class="q-label">🏢 প্রতিষ্ঠানের ৩টি তথ্য</p>${[0, 1, 2].map((i) => f('org3', i, 'মিশন, নতুন উদ্যোগ, পুরস্কার…')).join('')}</div>
      <div class="card"><p class="q-label">💼 পদের ৩টি তথ্য</p>${[0, 1, 2].map((i) => f('role3', i, 'দায়িত্ব, দক্ষতা, প্রশিক্ষণ…')).join('')}</div>
      <div class="card"><p class="q-label">❓ বোর্ডকে ৩টি প্রশ্ন</p>${[0, 1, 2].map((i) => f('ask3', i, 'What training do new employees receive?')).join('')}</div>
      <button class="link small danger-t" data-act="n3-del">এই নোট মুছুন</button>` : emptyState('🗒️', 'প্রথম নোটটি বানান', '"+ নতুন" চাপুন।')}`;
}
on('n3-new', () => { update((p) => ({ ...p, tools: { ...p.tools, n333: [...(p.tools.n333 || []), { org: '', org3: [], role3: [], ask3: [] }] } })); ls('n333', () => ({})).i = (P.tools.n333 || []).length - 1; render(); });
on('n3-pick', (i) => { ls('n333', () => ({})).i = Number(i); render(); });
on('n3-del', (_a, el) => {
  if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'নিশ্চিত? আবার চাপুন'; return; }
  const c = ls('n333', () => ({}));
  update((p) => ({ ...p, tools: { ...p.tools, n333: (p.tools.n333 || []).filter((_, i) => i !== c.i) } }));
  c.i = (P.tools.n333 || []).length - 1; render();
});

function district() {
  const d = P.tools.district || {};
  const speech = d.name ? [`আমার জেলা ${d.name}।`, d.famous && `${d.name} ${d.famous}-এর জন্য বিখ্যাত।`, d.places && `এখানে ${d.places} রয়েছে।`,
    d.people && `${d.people} এই জেলার কৃতী সন্তান।`, d.river && `জেলাটি ${d.river} নদীর তীরে।`].filter(Boolean).join(' ') : '';
  return `<div class="card small muted">ভাইভা বোর্ড প্রায়ই আপনার জেলা দিয়ে শুরু করে। ২–৩টি বিষয় গুছিয়ে বলুন। তথ্য জেলা তথ্য বাতায়ন বা বাংলাপিডিয়া থেকে যাচাই করুন।</div>
    ${field('district', 'name', 'জেলার নাম', 'রাজশাহী')}${field('district', 'famous', 'কীসের জন্য বিখ্যাত', 'আম আর রেশম শিল্প')}
    ${field('district', 'places', 'ঐতিহাসিক / দর্শনীয় স্থান', 'বরেন্দ্র গবেষণা জাদুঘর')}${field('district', 'people', 'কৃতী ব্যক্তি', '')}
    ${field('district', 'river', 'নদী', 'পদ্মা')}${field('district', 'war', 'মুক্তিযুদ্ধে জেলার ভূমিকা', '', 2)}
    ${speech ? `<div class="model"><p class="q-label">আপনার এক মিনিটের উত্তর</p><p>${esc(speech)} ${esc(d.war || '')}</p></div>
      <a class="btn outline wide" href="#/sim/s96">${icon('mic')} জেলার প্রশ্নে প্র্যাকটিস করুন</a>` : ''}`;
}

// ---- phrases, checklists, email, hacks (from the course's own slides) -----------------------------
function phrases() {
  const blocks = [];
  for (const s of slidesTitled(/^Useful Interview Expressions/)) blocks.push(...s.rows.map((r) => ({ tag: r[0].en, en: r[1].en, bn: r[2].bn })));
  const nego = slidesTitled(/^Negotiation Phrases/).flatMap((s) => s.items);
  const say = slidesTitled(/^Say It Aloud/).flatMap((s) => s.items);
  const terms = slidesTitled(/^Key Terms/).flatMap((s) => s.rows.map((r) => ({ en: r[0].en, bn: r[1].bn, ex: r[2]?.en })));
  const row = (x) => `<div class="say-row">${x.tag ? `<span class="tag">${esc(x.tag)}</span>` : ''}${bi(x)}${speakBtn(x.en)}</div>`;
  return `${blocks.length ? `${section('দরকারি ইন্টারভিউ এক্সপ্রেশন')}<div class="say">${blocks.map(row).join('')}</div>` : ''}
    ${nego.length ? `${section('বেতন ও অফার নিয়ে আলোচনার বাক্য')}<div class="say">${nego.map(row).join('')}</div>` : ''}
    ${say.length ? `${section('জোরে বলুন (Say It Aloud)')}<div class="say">${say.map(row).join('')}</div>` : ''}
    ${terms.length ? `${section('গুরুত্বপূর্ণ শব্দ')}<div class="say">${terms.map((t) => `<div class="say-row"><div class="bi"><p class="en"><b>${esc(t.en)}</b> · ${esc(t.bn)}</p><p class="small muted en">${esc(t.ex || '')}</p></div>${speakBtn(t.en)}</div>`).join('')}</div>` : ''}`;
}
function checks() {
  const lists = [...slidesTitled(/^Night Before/), ...slidesTitled(/^Online Interview Checklist/)];
  const c = P.tools.checks || {};
  const items = (s) => (s.kind === 'points' ? s.items : s.items || []).map((it, i) => ({ k: `${s.n}:${i}`, it }));
  const all = lists.flatMap(items);
  const done = all.filter((x) => c[x.k]).length;
  return `<div class="row between"><b>প্রস্তুতি</b><span>${bn(done)}/${bn(all.length)}</span></div>${pbar(all.length ? done / all.length : 0)}
    ${lists.map((s) => `${section(s.bn || s.title)}<div class="checks">${items(s).map(({ k, it }) => `<button class="check ${c[k] ? 'on' : ''}" data-act="chk" data-arg="${k}"><span class="box">${c[k] ? '✓' : ''}</span>${bi(it)}</button>`).join('')}</div>`).join('')}
    ${btn('↺ সব টিক মুছুন (পরের ইন্টারভিউর জন্য)', 'chk-reset', { cls: 'outline wide' })}`;
}
on('chk', (k) => { const c = { ...(P.tools.checks || {}) }; if (c[k]) delete c[k]; else c[k] = 1; setTool('checks', c, { render: true }); });
on('chk-reset', () => setTool('checks', {}, { render: true }));
function email() {
  const e = P.tools.email || {};
  const name = P.name || '[Your Name]';
  const text = `Subject: Thank you – Interview for ${e.role || '[Position]'} Position

Dear ${e.to || '[Interviewer\'s name]'},

Thank you for meeting me today. I enjoyed learning about ${e.topic || '[one topic you discussed]'}, and our conversation made me even more excited to contribute to your team at ${e.org || '[Organisation]'}.

${e.extra ? `${e.extra}\n\n` : ''}Thank you again for your time and consideration. I look forward to hearing from you.

Best regards,
${name}${e.phone ? `\n${e.phone}` : ''}`;
  return `<div class="card small muted">কর্পোরেট, এনজিও ও বেসরকারি চাকরিতে ২৪ ঘণ্টার মধ্যে পাঠান। সংক্ষিপ্ত রাখুন, আলোচনার একটি বিষয় উল্লেখ করুন। সরকারি নিয়োগে প্রয়োজন নেই।</div>
    ${field('email', 'to', 'যাঁকে লিখছেন', 'Mr. Rahman')}${field('email', 'role', 'পদ', 'Management Trainee')}${field('email', 'org', 'প্রতিষ্ঠান', 'ABC Limited')}
    ${field('email', 'topic', 'আলোচনার একটি বিষয়', 'your new retailer programme')}${field('email', 'extra', 'আরেকটি বাক্য (ঐচ্ছিক)', '', 2)}${field('email', 'phone', 'আপনার ফোন (ঐচ্ছিক)', '')}
    <pre class="mail" id="mail-text">${esc(text)}</pre>
    <div class="grid2"><button class="btn" data-act="copy" data-target="mail-text">${icon('copy')} কপি করুন</button>
      <a class="btn outline" href="mailto:?subject=${encodeURIComponent(text.split('\n')[0].replace('Subject: ', ''))}&body=${encodeURIComponent(text.split('\n').slice(2).join('\n'))}">✉️ ইমেইল অ্যাপে খুলুন</a></div>`;
}
function hacks() {
  const hs = D.days.flatMap((d) => d.slides.filter((s) => s.kind === 'hack').map((s) => ({ s, d })));
  return hs.map(({ s, d }) => (s.stub ? lockRow(`দিন ${bn(d.n)}-এর হ্যাক`, 'পুরো কোর্সে খুলবে')
    : `<div class="hack"><span class="hack-i">⚡</span><p class="small">দিন ${bn(d.n)}</p><p class="hack-rule en">${esc(s.rule)}</p><p>${esc(s.why)}</p>${s.how ? `<div class="hack-how"><b>কীভাবে:</b> ${esc(s.how)}</div>` : ''}</div>`)).join('')
    + (isUnlocked() ? '' : unlockBanner('বাকি ৬টি ইন্টারভিউ হ্যাক পুরো কোর্সে।'));
}

// Every tool field saves as you type.
document.addEventListener('input', (ev) => {
  const k = ev.target.dataset?.input;
  if (!k) return;
  if (k.startsWith('t:')) {
    const [, tool, key] = k.split(':');
    setTool(tool, { ...(P.tools[tool] || {}), [key]: ev.target.value });
    clearTimeout(ev.target._t);
    ev.target._t = setTimeout(render, 600);
  } else if (k.startsWith('n3:')) {
    const [, i, key, j] = k.split(':');
    const list = [...(P.tools.n333 || [])];
    const n = { ...list[i] };
    if (j === undefined) n[key] = ev.target.value; else { n[key] = [...(n[key] || [])]; n[key][j] = ev.target.value; }
    list[i] = n;
    setTool('n333', list);
  }
});

registerRoutes({ tools: hub, tool });
export { TOOLS };
