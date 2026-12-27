/* AI GENIUS · English Doctor — Interactive Free Learning PWA */
(function () {
  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const bn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const TRACK_META = {
    '7-11': { label: '৭–১১ বছর', short: 'ক · জুনিয়র', full: 'ক. ৭–১১ বছর (জুনিয়র)' },
    '12-15': { label: '১২–১৫ বছর', short: 'খ · মিডল ও টিন', full: 'খ. ১২–১৫ বছর (মিডল ও টিন)' },
    '16-20': { label: '১৬–২০ বছর', short: 'গ · সিনিয়র ও তরুণ', full: 'গ. ১৬–২০ বছর (সিনিয়র ও তরুণ শিক্ষার্থী)' },
  };

  let DATA = null;
  let ALL_WEEKS = [];
  let ALL_GLOSSARY = [];
  let deferredInstallPrompt = null;
  let currentWeekTab = 'read';
  let currentGlossMode = 'flash';
  let flashIndex = 0;
  let flashFlipped = false;
  let flashFilter = 'all';
  let vocabQuizState = null;
  let mixedQuizState = null;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function copyText(text, okMsg = 'কপি হয়েছে!') {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }
  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch (_) {
      showToast('কপি করা যায়নি—টেক্সট নির্বাচন করে কপি করো');
    }
    ta.remove();
  }

  function speakEnglish(text) {
    if (!('speechSynthesis' in window)) {
      showToast('এই ব্রাউজারে অডিও উচ্চারণ সমর্থিত নয়');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch (_) {
      showToast('অডিও চালু করা যায়নি');
    }
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  }
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function applyPrefs() {
    const st = AGStore.get();
    document.documentElement.setAttribute('data-theme', st.theme || 'light');
    document.documentElement.setAttribute('data-font', st.fontSize || 'md');
    document.querySelectorAll('[data-font-btn]').forEach((b) => {
      b.classList.toggle('active', b.dataset.fontBtn === (st.fontSize || 'md'));
    });
    const tBtn = $('themeToggle');
    if (tBtn) {
      tBtn.textContent = st.theme === 'dark' ? '☀' : st.theme === 'sepia' ? '☾' : '◐';
      tBtn.title = st.theme === 'dark' ? 'লাইট থিম' : st.theme === 'sepia' ? 'ডার্ক থিম' : 'সেপিয়া থিম';
    }
  }

  function updateSidebarStats() {
    const st = AGStore.get();
    const done = st.completedWeeks.length;
    const pct = Math.round((done / ALL_WEEKS.length) * 100);
    if ($('sidePct')) $('sidePct').textContent = `${bn(pct)}%`;
    if ($('sideBar')) $('sideBar').style.width = `${pct}%`;
    if ($('sideWeeks')) $('sideWeeks').textContent = `${bn(done)}/${bn(ALL_WEEKS.length)} সপ্তাহ`;
    if ($('sideWords')) $('sideWords').textContent = `${bn(st.masteredWords.length)} শব্দ`;
  }

  function updateNavHighlight(routeBase) {
    const mapMore = ['safety', 'portfolio', 'certificate', 'settings', 'more'];
    document.querySelectorAll('.nav-link').forEach((a) => {
      const target = a.dataset.route;
      a.classList.toggle('active', target === routeBase || (routeBase === 'week' && target === 'lessons') || (routeBase === 'module' && target === 'lessons'));
    });
    document.querySelectorAll('.bnav-link').forEach((a) => {
      const target = a.dataset.route;
      const isActive =
        target === routeBase ||
        ((routeBase === 'week' || routeBase === 'module') && target === 'lessons') ||
        (target === 'more' && (mapMore.includes(routeBase) || routeBase === 'prompts'));
      a.classList.toggle('active', isActive);
    });
  }

  function setTopbar(title, showBack = false) {
    $('topTitle').textContent = title || '';
    $('backBtn').classList.toggle('hidden', !showBack);
    $('mobileBrand').classList.toggle('hidden', showBack);
  }

  function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then((choice) => {
        if (choice.outcome === 'accepted') {
          showToast('অ্যাপটি ইনস্টল হচ্ছে!');
          $('sideInstallBtn').classList.add('hidden');
        }
        deferredInstallPrompt = null;
      });
    } else if (isIOS() && !isStandalone()) {
      $('iosModal').classList.remove('hidden');
    } else {
      showToast('ব্রাউজার মেনু থেকে “Install app” বা “Add to Home Screen” বেছে নাও');
    }
  }

  function getModuleByWeek(wNum) {
    return DATA.modules.find((m) => m.weeks.some((w) => w.w === wNum));
  }
  function getWeekObj(wNum) {
    return ALL_WEEKS.find((w) => w.w === wNum);
  }

  /* =========================================================================
     VIEW 1: HOME
     ========================================================================= */
  function renderHome() {
    const st = AGStore.get();
    setTopbar('', false);
    const done = st.completedWeeks.length;
    const pct = Math.round((done / ALL_WEEKS.length) * 100);
    const nextW = ALL_WEEKS.find((w) => !st.completedWeeks.includes(w.w)) || ALL_WEEKS[0];
    const resumeW = getWeekObj(st.lastWeek) || nextW;
    const canInstall = !isStandalone() && (deferredInstallPrompt || isIOS());

    const modCards = DATA.modules.map((m) => {
      const mDone = m.weeks.filter((w) => st.completedWeeks.includes(w.w)).length;
      const mPct = Math.round((mDone / m.weeks.length) * 100);
      const wStart = bn(m.weeks[0].w);
      const wEnd = bn(m.weeks[m.weeks.length - 1].w);
      return `
        <a class="mod-card" href="#/module/${m.num}">
          <div class="mod-top"><span>মডিউল ${m.bnNum}</span><span>সপ্তাহ ${wStart}–${wEnd}</span></div>
          <h3>${esc(m.title)}</h3>
          <p>${esc(m.sub)}</p>
          <div class="bar-track"><div class="bar-fill" style="width:${mPct}%"></div></div>
          <div class="mod-foot"><span>${bn(mDone)}/${bn(m.weeks.length)} সম্পন্ন</span><strong>${bn(mPct)}%</strong></div>
        </a>
      `;
    }).join('');

    return `
      <section class="hero">
        <div class="hero-body">
          <div class="hero-kicker">সম্পূর্ণ ফ্রি · কোনো লগইন বা পেমেন্ট নেই</div>
          <h1 class="hero-title">AI GENIUS</h1>
          <p class="hero-sub">৭–২০ বছর বয়সী বাংলাদেশি শিক্ষার্থীদের জন্য ৪০ সপ্তাহের ইন্টারঅ্যাক্টিভ ও অফলাইন-উপযোগী AI শেখার অ্যাপ। পাঠ, শব্দকোষ, প্রম্পট ল্যাব ও কুইজ—সব এক জায়গায়।</p>
          <div class="hero-actions">
            <a class="btn hero-btn-main" href="#/week/${resumeW.w}">▶ সপ্তাহ ${bn(resumeW.w)} শুরু করো</a>
            <a class="btn hero-btn-ghost" href="#/glossary">শব্দকোষ ফ্ল্যাশকার্ড</a>
          </div>
        </div>
        <div class="hero-art">
          <img src="img/cover.jpg" alt="AI GENIUS প্রচ্ছদ">
        </div>
      </section>

      <div class="stat-row">
        <div class="stat-card"><div class="stat-val">${bn(done)}/${bn(ALL_WEEKS.length)}</div><div class="stat-lbl">সপ্তাহ সম্পন্ন (${bn(pct)}%)</div></div>
        <div class="stat-card"><div class="stat-val">${bn(st.masteredWords.length)}/২০০</div><div class="stat-lbl">শব্দ শেখা হয়েছে</div></div>
        <div class="stat-card"><div class="stat-val">${bn(st.xp || 0)}</div><div class="stat-lbl">শেখার পয়েন্ট (XP)</div></div>
        <div class="stat-card"><div class="stat-val">${bn(st.streakDays || 0)} দিন</div><div class="stat-lbl">ধারাবাহিক চর্চা</div></div>
      </div>

      ${canInstall ? `
      <div class="install-banner">
        <div>
          <strong>মোবাইল বা কম্পিউটারে অ্যাপটি ইনস্টল করো</strong>
          <span>Android, iPhone, iPad, Windows ও Mac-এ ইন্টারনেট ছাড়াই চলবে।</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="homeInstallBtn">ইনস্টল করো</button>
      </div>` : ''}

      <h2 class="sec-h2">তোমার বয়সস্তর বেছে নাও</h2>
      <div class="track-bar" role="group" aria-label="বয়সস্তর নির্বাচন">
        ${Object.entries(TRACK_META).map(([k, v]) => `
          <button type="button" class="pill-btn ${st.ageTrack === k ? 'active' : ''}" data-set-track="${k}">${v.short} (${v.label})</button>
        `).join('')}
      </div>

      <h2 class="sec-h2">৬টি মডিউল · ৪০ সপ্তাহের যাত্রা</h2>
      <div class="mod-grid">${modCards}</div>

      <div class="card" style="margin-top:16px;">
        <div class="eyebrow">দ্রুত অনুশীলন</div>
        <div class="hero-actions" style="margin-top:8px;">
          <a class="btn btn-teal btn-sm" href="#/quiz">মিশ্র কুইজ খেলো</a>
          <a class="btn btn-ochre btn-sm" href="#/prompts">প্রম্পট ল্যাব</a>
          <a class="btn btn-sm" href="#/safety">নিরাপদ AI নিয়ম</a>
          <a class="btn btn-sm" href="#/certificate">সমাপনী সনদপত্র</a>
        </div>
      </div>
    `;
  }

  /* =========================================================================
     VIEW 2: LESSONS LIST & MODULE DETAIL
     ========================================================================= */
  function renderLessons(filterModNum = null) {
    const st = AGStore.get();
    const selMod = filterModNum ? DATA.modules.find((m) => m.num === filterModNum) : null;
    setTopbar(selMod ? `মডিউল ${selMod.bnNum}: ${selMod.title}` : '৪০ সপ্তাহের পাঠ', !!selMod);

    const header = selMod
      ? `
        <div class="eyebrow">মডিউল ${selMod.bnNum} · সপ্তাহ ${bn(selMod.weeks[0].w)}–${bn(selMod.weeks[selMod.weeks.length - 1].w)}</div>
        <h1 class="page-h1">${esc(selMod.title)}</h1>
        <p class="page-sub">${esc(selMod.lead)}</p>
        <div class="card" style="margin-bottom:16px;">
          <strong style="color:var(--navy); display:block; margin-bottom:6px;">এই মডিউলে যা শিখবে</strong>
          <ul style="margin:0; padding-left:20px;">${selMod.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
          <p style="margin:10px 0 0; font-size:0.88rem; color:var(--muted);"><strong>প্রয়োজনীয় উপকরণ:</strong> ${esc(selMod.toolsNote)}</p>
        </div>
      `
      : `
        <h1 class="page-h1">৪০ সপ্তাহের সম্পূর্ণ পাঠ্যক্রম</h1>
        <p class="page-sub">যেকোনো সপ্তাহে ট্যাপ করে পাঠ, শব্দকোষ, বয়সভিত্তিক কাজ ও কুইজ শুরু করো।</p>
        <div class="toolbar">
          <input type="search" id="lessonSearch" class="search-input" placeholder="পাঠ বা বিষয় খুঁজো (যেমন: প্রম্পট, ছবি, ওয়েবসাইট, IELTS)...">
          <div class="track-bar" id="lessonFilterBar">
            <button type="button" class="pill-btn active" data-lf="all">সব (${bn(ALL_WEEKS.length)})</button>
            <button type="button" class="pill-btn" data-lf="todo">বাকি</button>
            <button type="button" class="pill-btn" data-lf="done">সম্পন্ন (${bn(st.completedWeeks.length)})</button>
            ${DATA.modules.map((m) => `<button type="button" class="pill-btn" data-lf="m${m.num}">মডিউল ${m.bnNum}</button>`).join('')}
          </div>
        </div>
      `;

    const weeksToShow = selMod ? selMod.weeks : ALL_WEEKS;
    const rows = weeksToShow.map((w) => {
      const m = getModuleByWeek(w.w);
      const isDone = st.completedWeeks.includes(w.w);
      const qScore = st.quizScores[String(w.w)];
      const badge = isDone ? '✓ সম্পন্ন' : qScore ? `কুইজ ${bn(qScore.best)}/${bn(qScore.total)}` : w.cls;
      return `
        <a class="week-row ${isDone ? 'done' : ''}" href="#/week/${w.w}" data-mod="m${m.num}" data-done="${isDone ? '1' : '0'}" data-search="${esc((w.title + ' ' + w.sub + ' ' + m.title + ' ' + w.glossary.map((g) => g.join(' ')).join(' ')).toLowerCase())}">
          <div class="week-num">${isDone ? '✓' : bn(w.w)}</div>
          <div class="week-info">
            <strong>সপ্তাহ ${bn(w.w)}: ${esc(w.title)}</strong>
            <span>${esc(w.sub)}</span>
          </div>
          <span class="week-badge">${esc(badge)}</span>
        </a>
      `;
    }).join('');

    const cpBlock = selMod ? `
      <div class="card" style="margin-top:18px; background:var(--mint); border-color:#9ecfc2;">
        <div class="eyebrow" style="color:var(--teal);">মডিউল সমাপনী যাচাই</div>
        <h3 style="margin:0 0 8px; color:var(--navy);">${esc(selMod.checkpointTitle)}</h3>
        <ul style="margin:0 0 12px; padding-left:20px;">${selMod.checkpointItems.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
        <p style="margin:0 0 12px; font-size:0.94rem;"><strong>প্রকল্প:</strong> ${esc(selMod.checkpointTask)}</p>
        <button type="button" class="btn ${st.completedCheckpoints.includes(selMod.num) ? 'btn-teal' : 'btn-primary'} btn-sm" id="cpToggleBtn" data-mod-num="${selMod.num}">
          ${st.completedCheckpoints.includes(selMod.num) ? '✓ মডিউল সমাপনী সম্পন্ন' : 'মডিউল সমাপনী সম্পন্ন চিহ্নিত করো'}
        </button>
      </div>
    ` : '';

    return `${header}<div class="week-list" id="weekList">${rows}</div>${cpBlock}`;
  }

  /* =========================================================================
     VIEW 3: INTERACTIVE WEEK LESSON PLAYER (5 TABS)
     ========================================================================= */
  function renderWeek(wNum, tab = 'read') {
    const wk = getWeekObj(wNum);
    if (!wk) return renderLessons();
    const mod = getModuleByWeek(wNum);
    const st = AGStore.get();
    AGStore.setLastWeek(wNum);
    currentWeekTab = tab;
    setTopbar(`সপ্তাহ ${bn(wNum)} · ${wk.title}`, true);

    const isDone = st.completedWeeks.includes(wNum);
    const tabs = [
      ['read', '১. মূল পাঠ'],
      ['practice', '২. ছক ও প্রম্পট'],
      ['glossary', `৩. শব্দকোষ (${bn(wk.glossary.length)})`],
      ['tracks', '৪. বয়সভিত্তিক কাজ'],
      ['quiz', '৫. কুইজ'],
    ];

    let body = '';
    if (tab === 'read') {
      body = `
        <div class="card">
          <div class="hook-box"><strong>ভেবে দেখো:</strong> ${esc(wk.hook)}</div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
            <h2 style="margin:0; font-size:1.15rem; color:var(--navy);">মূল আলোচনা</h2>
            <button type="button" class="btn btn-sm" id="readNextBtn" data-go-tab="practice">পরের ধাপ →</button>
          </div>
          ${wk.discussion.map((p) => `<p class="disc-p">${esc(p)}</p>`).join('')}
          <h2 style="margin:18px 0 8px; font-size:1.12rem; color:var(--navy);">প্রধান দিকগুলো</h2>
          <div class="point-grid">
            ${wk.points.map(([h, b], i) => `<div class="point-card"><strong>${bn(i + 1)}. ${esc(h)}</strong><span>${esc(b)}</span></div>`).join('')}
          </div>
          <div class="takeaway-banner">${esc(wk.takeaway)}</div>
        </div>
      `;
    } else if (tab === 'practice') {
      body = `
        <div class="card">
          <h2 style="margin:0 0 10px; font-size:1.14rem; color:var(--navy);">ব্যবহারিক নির্দেশিকা</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr>${wk.th.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>${wk.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>

          <div class="prompt-box">
            <div class="prompt-head">
              <strong>${esc(wk.sampleLabel)}</strong>
              <button type="button" class="btn btn-sm btn-ochre" id="copySampleBtn">কপি করো</button>
            </div>
            <div class="prompt-text" id="samplePromptText">${esc(wk.samplePrompt)}</div>
          </div>

          <h2 style="margin:18px 0 4px; font-size:1.1rem; color:var(--navy);">${esc(wk.tryTitle)}</h2>
          <p style="margin:0 0 8px; font-size:0.86rem; color:var(--muted);">তোমার লেখা স্বয়ংক্রিয়ভাবে এই ডিভাইসে সংরক্ষিত হবে।</p>
          ${wk.tryHints.map((h, i) => `
            <div class="try-field">
              <label for="tryNote${i}">${bn(i + 1)}. ${esc(h)}</label>
              <textarea id="tryNote${i}" class="text-area" data-note-key="w${wNum}_h${i}" placeholder="এখানে নিজের ভাষায় লেখো...">${esc(AGStore.getNote(`w${wNum}_h${i}`))}</textarea>
            </div>
          `).join('')}
          <div class="saved-hint" id="saveStatus">স্বয়ংক্রিয়ভাবে সংরক্ষণের জন্য প্রস্তুত</div>
        </div>
      `;
    } else if (tab === 'glossary') {
      body = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
            <div>
              <h2 style="margin:0; font-size:1.14rem; color:var(--navy);">এই অধ্যায়ের শব্দকোষ (English → বাংলা)</h2>
              <span style="font-size:0.84rem; color:var(--muted);">উচ্চারণ শুনতে 🔊 চাপো, শিখে গেলে টিক দাও।</span>
            </div>
            <a class="btn btn-sm" href="#/glossary">সব ২০০ শব্দ →</a>
          </div>
          <div class="gloss-list">
            ${wk.glossary.map(([en, bnt], i) => {
              const id = `w${wNum}:${i}`;
              const mastered = st.masteredWords.includes(id);
              const saved = st.bookmarkedWords.includes(id);
              return `
                <div class="gloss-item ${mastered ? 'mastered' : ''}">
                  <div class="gloss-main">
                    <strong>${esc(en)}</strong>
                    <span>${esc(bnt)}</span>
                  </div>
                  <div class="gloss-actions">
                    <button type="button" class="icon-btn" data-speak="${esc(en)}" title="উচ্চারণ শোনো" aria-label="${esc(en)} উচ্চারণ শোনো">🔊</button>
                    <button type="button" class="icon-btn" data-bm="${id}" title="বুকমার্ক">${saved ? '★' : '☆'}</button>
                    <button type="button" class="btn btn-sm ${mastered ? 'btn-teal' : ''}" data-master="${id}">${mastered ? '✓ জানি' : 'শিখছি'}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else if (tab === 'tracks') {
      body = `
        <div class="card">
          <h2 style="margin:0 0 6px; font-size:1.14rem; color:var(--navy);">বয়স অনুযায়ী আজকের কাজ</h2>
          <p style="margin:0 0 12px; font-size:0.88rem; color:var(--muted);">তোমার নির্বাচিত ধাপটি হাইলাইট করা আছে; চাইলে অন্য বয়সের কাজও দেখতে পারো।</p>
          ${Object.entries(TRACK_META).map(([tk, meta]) => {
            const active = st.ageTrack === tk;
            const doneT = AGStore.isTrackDone(wNum, tk);
            return `
              <div class="tier-card ${active ? 'selected' : ''}">
                <div class="tier-head">
                  <strong>${meta.full}</strong>
                  ${active ? '<span class="tier-tag">তোমার ধাপ</span>' : ''}
                </div>
                <p style="margin:0 0 10px; font-size:0.98rem;">${esc(wk.tracks[tk])}</p>
                <button type="button" class="btn btn-sm ${doneT ? 'btn-teal' : ''}" data-track-done="${tk}">
                  ${doneT ? '✓ এই কাজ সম্পন্ন' : 'কাজটি সম্পন্ন চিহ্নিত করো'}
                </button>
              </div>
            `;
          }).join('')}
          <div class="hook-box" style="margin:12px 0 0;"><strong>অনুশীলনের পরামর্শ:</strong> ${esc(wk.practiceTip)}</div>
        </div>
      `;
    } else if (tab === 'quiz') {
      const prev = st.quizScores[String(wNum)];
      body = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h2 style="margin:0; font-size:1.14rem; color:var(--navy);">ছোট্ট পরীক্ষা — সপ্তাহ ${bn(wNum)}</h2>
            ${prev ? `<span class="week-badge" style="background:var(--mint); color:var(--teal);">সেরা স্কোর: ${bn(prev.best)}/${bn(prev.total)}</span>` : ''}
          </div>
          <div id="wkQuizArea">
            ${wk.quiz.map((qObj, qi) => `
              <div class="quiz-card" data-qi="${qi}">
                <p class="quiz-q">${bn(qi + 1)}. ${esc(qObj.q)}</p>
                <div class="quiz-opts">
                  ${qObj.opts.map((opt, oi) => `
                    <button type="button" class="quiz-opt" data-wk-opt="${qi}:${oi}">${esc(opt)}</button>
                  `).join('')}
                </div>
                <div class="quiz-feedback" id="wkFb${qi}"></div>
              </div>
            `).join('')}
            <div id="wkQuizScore"></div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
              <button type="button" class="btn btn-primary" id="wkQuizCheck">উত্তর যাচাই করো</button>
              <button type="button" class="btn" id="wkQuizReset">আবার চেষ্টা করো</button>
            </div>
          </div>

          <div class="try-field" style="border-top:1px solid var(--border); padding-top:14px;">
            <label for="wkQ3">৩. সংক্ষিপ্ত কাজ: ${esc(wk.shortTask)}</label>
            <textarea id="wkQ3" class="text-area" data-note-key="w${wNum}_q3" placeholder="তোমার উত্তর বা ভাবনা এখানে লিখে রাখো...">${esc(AGStore.getNote(`w${wNum}_q3`))}</textarea>
            <div class="saved-hint" id="saveStatus">স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে</div>
          </div>
        </div>
      `;
    }

    const prevW = wNum > 1 ? wNum - 1 : null;
    const nextW = wNum < ALL_WEEKS.length ? wNum + 1 : null;
    return `
      <div class="eyebrow">মডিউল ${mod.bnNum} · ${esc(mod.title)} · সপ্তাহ ${bn(wNum)} (${esc(wk.cls)})</div>
      <h1 class="page-h1">${esc(wk.title)}</h1>
      <p class="page-sub">${esc(wk.sub)}</p>

      <div class="step-tabs" role="tablist">
        ${tabs.map(([id, lbl]) => `
          <button type="button" role="tab" aria-selected="${tab === id}" class="step-tab ${tab === id ? 'active' : ''}" data-wk-tab="${id}">${lbl}</button>
        `).join('')}
      </div>

      ${body}

      <div class="card" style="margin-top:14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div>
          <strong style="color:var(--navy);">${isDone ? 'সপ্তাহটি সম্পন্ন হয়েছে!' : 'এই সপ্তাহের পড়া শেষ হয়েছে?'}</strong>
          <div style="font-size:0.84rem; color:var(--muted);">সম্পন্ন করলে +২৫ XP ও অগ্রগতি বার আপডেট হবে।</div>
        </div>
        <button type="button" class="btn ${isDone ? 'btn-teal' : 'btn-primary'}" id="toggleWeekDone" data-week="${wNum}">
          ${isDone ? '✓ সম্পন্ন হয়েছে' : 'সপ্তাহ সম্পন্ন চিহ্নিত করো'}
        </button>
      </div>

      <div class="week-nav-foot">
        ${prevW ? `<a class="btn btn-sm" href="#/week/${prevW}">← সপ্তাহ ${bn(prevW)}</a>` : '<span></span>'}
        <a class="btn btn-sm" href="#/module/${mod.num}">মডিউল সূচি</a>
        ${nextW ? `<a class="btn btn-sm btn-primary" href="#/week/${nextW}">সপ্তাহ ${bn(nextW)} →</a>` : `<a class="btn btn-sm btn-teal" href="#/certificate">সনদপত্র →</a>`}
      </div>
    `;
  }

  /* =========================================================================
     VIEW 4: GLOSSARY LAB (200 TERMS — FLASHCARDS, VOCAB QUIZ, FULL LIST)
     ========================================================================= */
  function getFilteredGlossary() {
    const st = AGStore.get();
    if (flashFilter === 'bm') return ALL_GLOSSARY.filter((g) => st.bookmarkedWords.includes(g.id));
    if (flashFilter === 'todo') return ALL_GLOSSARY.filter((g) => !st.masteredWords.includes(g.id));
    if (flashFilter.startsWith('m')) {
      const mNum = Number(flashFilter.slice(1));
      return ALL_GLOSSARY.filter((g) => g.modNum === mNum);
    }
    return ALL_GLOSSARY;
  }

  function startVocabQuiz() {
    const pool = ALL_GLOSSARY.slice();
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const wrongs = [];
    while (wrongs.length < 3) {
      const cand = pool[Math.floor(Math.random() * pool.length)];
      if (cand.id !== pick.id && !wrongs.some((x) => x.bn === cand.bn)) wrongs.push(cand);
    }
    const options = [pick, ...wrongs].sort(() => Math.random() - 0.5);
    if (!vocabQuizState) vocabQuizState = { score: 0, total: 0, streak: 0 };
    vocabQuizState.current = pick;
    vocabQuizState.options = options;
    vocabQuizState.answered = false;
    vocabQuizState.pickedId = null;
  }

  function renderGlossary() {
    const st = AGStore.get();
    setTopbar('শব্দকোষ ল্যাব', false);

    let body = '';
    if (currentGlossMode === 'flash') {
      const list = getFilteredGlossary();
      if (flashIndex >= list.length) flashIndex = 0;
      const item = list[flashIndex];
      if (!item) {
        body = `<div class="card" style="text-align:center;"><p>এই ফিল্টারে কোনো শব্দ নেই।</p><button type="button" class="btn btn-sm" data-gfilter="all">সব ২০০ শব্দ দেখাও</button></div>`;
      } else {
        const mastered = st.masteredWords.includes(item.id);
        const bm = st.bookmarkedWords.includes(item.id);
        body = `
          <div class="track-bar" style="margin-bottom:12px;">
            <button type="button" class="pill-btn ${flashFilter === 'all' ? 'active' : ''}" data-gfilter="all">সব (${bn(ALL_GLOSSARY.length)})</button>
            <button type="button" class="pill-btn ${flashFilter === 'todo' ? 'active' : ''}" data-gfilter="todo">বাকি (${bn(ALL_GLOSSARY.length - st.masteredWords.length)})</button>
            <button type="button" class="pill-btn ${flashFilter === 'bm' ? 'active' : ''}" data-gfilter="bm">বুকমার্ক (${bn(st.bookmarkedWords.length)})</button>
            ${DATA.modules.map((m) => `<button type="button" class="pill-btn ${flashFilter === 'm' + m.num ? 'active' : ''}" data-gfilter="m${m.num}">ম. ${m.bnNum}</button>`).join('')}
          </div>
          <div style="text-align:center; font-size:0.86rem; color:var(--muted); margin-bottom:4px;">কার্ড ${bn(flashIndex + 1)} / ${bn(list.length)} · সপ্তাহ ${bn(item.week)}</div>
          <div class="flash-stage">
            <div class="flashcard ${flashFlipped ? 'flipped' : ''}" id="flashCard" role="button" tabindex="0" aria-label="কার্ড উল্টাতে ট্যাপ করো">
              <div class="flash-face">
                <div class="eyebrow">ENGLISH TERM</div>
                <div class="flash-term">${esc(item.en)}</div>
                <button type="button" class="btn btn-sm" style="margin-top:16px;" data-speak="${esc(item.en)}">🔊 উচ্চারণ শোনো</button>
                <div class="flash-hint">বাংলা অর্থ দেখতে কার্ডে ট্যাপ করো (বা Space চাপো)</div>
              </div>
              <div class="flash-face flash-back">
                <div class="eyebrow" style="color:var(--teal);">বাংলা অর্থ</div>
                <div class="flash-bn">${esc(item.bn)}</div>
                <div class="flash-hint">${esc(item.en)} · সপ্তাহ ${bn(item.week)}</div>
              </div>
            </div>
          </div>
          <div class="flash-controls">
            <button type="button" class="btn" id="flashPrev">← আগেরটি</button>
            <button type="button" class="btn" data-bm="${item.id}">${bm ? '★ সেভ করা' : '☆ বুকমার্ক'}</button>
            <button type="button" class="btn ${mastered ? 'btn-teal' : 'btn-primary'}" id="flashMaster">${mastered ? '✓ শিখে ফেলেছি' : 'জানি (+৫ XP)'}</button>
            <button type="button" class="btn" id="flashNext">পরেরটি →</button>
          </div>
        `;
      }
    } else if (currentGlossMode === 'match') {
      if (!vocabQuizState || !vocabQuizState.current) startVocabQuiz();
      const vq = vocabQuizState;
      body = `
        <div class="stat-row" style="grid-template-columns:repeat(3,1fr); margin:0 0 14px;">
          <div class="stat-card"><div class="stat-val">${bn(vq.score)}/${bn(vq.total)}</div><div class="stat-lbl">সঠিক উত্তর</div></div>
          <div class="stat-card"><div class="stat-val">${bn(vq.streak)}</div><div class="stat-lbl">চলমান ধারা</div></div>
          <div class="stat-card"><div class="stat-val">${bn(st.vocabBestStreak || 0)}</div><div class="stat-lbl">সেরা ধারা</div></div>
        </div>
        <div class="quiz-card">
          <div class="eyebrow">সঠিক বাংলা অর্থ বেছে নাও (সপ্তাহ ${bn(vq.current.week)})</div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin:6px 0 16px;">
            <div style="font-size:1.75rem; font-weight:700; color:var(--navy);">${esc(vq.current.en)}</div>
            <button type="button" class="btn btn-sm" data-speak="${esc(vq.current.en)}">🔊 শুনো</button>
          </div>
          <div class="quiz-opts" style="grid-template-columns:1fr;">
            ${vq.options.map((opt) => {
              let cls = 'quiz-opt';
              if (vq.answered) {
                if (opt.id === vq.current.id) cls += ' correct';
                else if (opt.id === vq.pickedId) cls += ' wrong';
              }
              return `<button type="button" class="${cls}" ${vq.answered ? 'disabled' : ''} data-vq-pick="${opt.id}">${esc(opt.bn)}</button>`;
            }).join('')}
          </div>
          ${vq.answered ? `
            <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
              <strong style="color:${vq.pickedId === vq.current.id ? 'var(--teal)' : 'var(--danger)'};">
                ${vq.pickedId === vq.current.id ? 'চমৎকার! একদম সঠিক।' : `সঠিক উত্তর: ${esc(vq.current.bn)}`}
              </strong>
              <button type="button" class="btn btn-primary" id="vqNextBtn">পরের শব্দ →</button>
            </div>` : ''}
        </div>
      `;
    } else {
      body = `
        <div class="toolbar">
          <input type="search" id="glossSearch" class="search-input" placeholder="ইংরেজি বা বাংলা শব্দ খুঁজো...">
        </div>
        <div class="gloss-list" id="glossAllList">
          ${ALL_GLOSSARY.map((g) => {
            const mastered = st.masteredWords.includes(g.id);
            const bm = st.bookmarkedWords.includes(g.id);
            return `
              <div class="gloss-item ${mastered ? 'mastered' : ''}" data-gsearch="${esc((g.en + ' ' + g.bn).toLowerCase())}">
                <div class="gloss-main">
                  <strong>${esc(g.en)} <small style="font-weight:500; color:var(--muted); font-size:0.78rem;">· সপ্তাহ ${bn(g.week)}</small></strong>
                  <span>${esc(g.bn)}</span>
                </div>
                <div class="gloss-actions">
                  <button type="button" class="icon-btn" data-speak="${esc(g.en)}" title="উচ্চারণ শোনো">🔊</button>
                  <button type="button" class="icon-btn" data-bm="${g.id}" title="বুকমার্ক">${bm ? '★' : '☆'}</button>
                  <button type="button" class="btn btn-sm ${mastered ? 'btn-teal' : ''}" data-master="${g.id}">${mastered ? '✓' : 'জানি'}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    return `
      <h1 class="page-h1">শব্দকোষ ল্যাব (২০০টি শব্দ)</h1>
      <p class="page-sub">প্রতিটি অধ্যায়ের জরুরি English → বাংলা শব্দ ফ্ল্যাশকার্ড ও কুইজের মাধ্যমে চর্চা করো।</p>
      <div class="step-tabs">
        <button type="button" class="step-tab ${currentGlossMode === 'flash' ? 'active' : ''}" data-gmode="flash">ফ্ল্যাশকার্ড</button>
        <button type="button" class="step-tab ${currentGlossMode === 'match' ? 'active' : ''}" data-gmode="match">শব্দ কুইজ</button>
        <button type="button" class="step-tab ${currentGlossMode === 'list' ? 'active' : ''}" data-gmode="list">সব ২০০ শব্দ</button>
      </div>
      ${body}
    `;
  }

  /* =========================================================================
     VIEW 5: QUIZ CENTER (MIXED PRACTICE + WEEKLY STATUS)
     ========================================================================= */
  function startMixedQuiz(count) {
    const pool = [];
    ALL_WEEKS.forEach((w) => {
      w.quiz.forEach((qObj, qi) => pool.push({ w: w.w, title: w.title, ...qObj, uid: `w${w.w}q${qi}` }));
    });
    const picked = pool.sort(() => Math.random() - 0.5).slice(0, count);
    mixedQuizState = { items: picked, idx: 0, score: 0, answers: {}, done: false };
    render();
  }

  function renderQuizCenter() {
    const st = AGStore.get();
    setTopbar('কুইজ প্র্যাকটিস', false);

    if (mixedQuizState) {
      const mq = mixedQuizState;
      if (mq.done) {
        const pct = Math.round((mq.score / mq.items.length) * 100);
        return `
          <h1 class="page-h1">মিশ্র কুইজের ফলাফল</h1>
          <div class="score-banner" style="font-size:1.15rem;">
            তুমি ${bn(mq.items.length)}টির মধ্যে ${bn(mq.score)}টি সঠিক উত্তর দিয়েছ (${bn(pct)}%)!
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:18px;">
            <button type="button" class="btn btn-primary" data-mix="${mq.items.length}">আবার খেলো</button>
            <button type="button" class="btn" id="exitMixedQuiz">কুইজ সেন্টারে ফেরো</button>
          </div>
          ${mq.items.map((it, i) => {
            const pick = mq.answers[i];
            const ansIdx = optAnsIndex(it);
            const ok = pick === ansIdx;
            return `
              <div class="quiz-card">
                <p class="quiz-q">${bn(i + 1)}. ${esc(it.q)} <small style="font-weight:500; color:var(--muted);">(সপ্তাহ ${bn(it.w)})</small></p>
                <div style="font-size:0.94rem; color:${ok ? 'var(--teal)' : 'var(--danger)'}; font-weight:600;">
                  ${ok ? '✓ তোমার উত্তর সঠিক: ' : '✗ সঠিক উত্তর: '}${esc(it.opts[ansIdx])}
                </div>
              </div>
            `;
          }).join('')}
        `;
      }
      const cur = mq.items[mq.idx];
      return `
        <div class="eyebrow">মিশ্র প্র্যাকটিস · প্রশ্ন ${bn(mq.idx + 1)}/${bn(mq.items.length)} · সপ্তাহ ${bn(cur.w)}</div>
        <div class="bar-track" style="margin-bottom:16px;"><div class="bar-fill" style="width:${Math.round((mq.idx / mq.items.length) * 100)}%"></div></div>
        <div class="quiz-card">
          <p class="quiz-q">${esc(cur.q)}</p>
          <div class="quiz-opts">
            ${cur.opts.map((opt, oi) => `<button type="button" class="quiz-opt" data-mix-pick="${oi}">${esc(opt)}</button>`).join('')}
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="exitMixedQuiz">বন্ধ করো</button>
      `;
    }

    const attempted = Object.keys(st.quizScores).length;
    return `
      <h1 class="page-h1">কুইজ প্র্যাকটিস সেন্টার</h1>
      <p class="page-sub">সব ৪০ সপ্তাহের ৮০টি MCQ থেকে মিশ্র কুইজ খেলো বা যেকোনো সপ্তাহ বেছে নাও।</p>

      <div class="card" style="background:var(--cream); margin-bottom:16px;">
        <div class="eyebrow">স্মার্ট মিশ্র অনুশীলন</div>
        <h2 style="margin:0 0 8px; font-size:1.18rem; color:var(--navy);">র‍্যান্ডম কুইজ শুরু করো</h2>
        <p style="margin:0 0 12px; font-size:0.92rem; color:var(--muted);">প্রতিটি খেলায় +১৫ XP পাবে ও শেষে ভুলগুলোর সঠিক উত্তর দেখতে পারবে।</p>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button type="button" class="btn btn-primary" data-mix="5">৫ প্রশ্নের দ্রুত কুইজ</button>
          <button type="button" class="btn btn-teal" data-mix="10">১০ প্রশ্নের চ্যালেঞ্জ</button>
          <button type="button" class="btn btn-ochre" data-mix="20">২০ প্রশ্নের মেগা টেস্ট</button>
        </div>
      </div>

      <div class="stat-row" style="grid-template-columns:repeat(2,1fr); margin:0 0 16px;">
        <div class="stat-card"><div class="stat-val">${bn(attempted)}/৪০</div><div class="stat-lbl">সপ্তাহের কুইজ দিয়েছ</div></div>
        <div class="stat-card"><div class="stat-val">${bn(st.mixedQuizRuns || 0)}</div><div class="stat-lbl">মিশ্র কুইজ সম্পন্ন</div></div>
      </div>

      <h2 class="sec-h2">সপ্তাহভিত্তিক কুইজ</h2>
      <div class="week-list">
        ${ALL_WEEKS.map((w) => {
          const qs = st.quizScores[String(w.w)];
          return `
            <a class="week-row ${qs && qs.best === qs.total ? 'done' : ''}" href="#/week/${w.w}/quiz">
              <div class="week-num">${bn(w.w)}</div>
              <div class="week-info">
                <strong>সপ্তাহ ${bn(w.w)}: ${esc(w.title)}</strong>
                <span>${qs ? `সেরা স্কোর: ${bn(qs.best)}/${bn(qs.total)}` : 'এখনো চেষ্টা করা হয়নি'}</span>
              </div>
              <span class="week-badge">${qs ? `${bn(qs.best)}/${bn(qs.total)}` : 'শুরু করো'}</span>
            </a>
          `;
        }).join('')}
      </div>
    `;
  }

  function optAnsIndex(qObj) {
    // qObj.ans is Bengali letter 'ক' | 'খ' | 'গ' | 'ঘ'
    const map = { 'ক': 0, 'খ': 1, 'গ': 2, 'ঘ': 3 };
    const key = String(qObj.ans || '').trim().charAt(0);
    if (key in map) return map[key];
    return 0;
  }

  /* =========================================================================
     VIEW 6: INTERACTIVE PROMPT LAB
     ========================================================================= */
  function assemblePrompt(tpl, vals) {
    return tpl.tpl.replace(/\{(\w+)\}/g, (_, k) => {
      if (vals[k] && vals[k].trim()) return vals[k].trim();
      const f = tpl.fields.find((x) => x.key === k);
      return `[${f ? f.label : k}]`;
    });
  }

  function renderPrompts() {
    setTopbar('প্রম্পট ল্যাব', false);
    return `
      <h1 class="page-h1">ইন্টারঅ্যাক্টিভ প্রম্পট ল্যাব</h1>
      <p class="page-sub">ফাঁকা ঘরগুলো পূরণ করলেই তোমার জন্য তৈরি প্রম্পট প্রস্তুত—এক ট্যাপে কপি করে যেকোনো AI-তে ব্যবহার করো।</p>
      <div class="lab-grid">
        ${DATA.promptTemplates.map((pt) => {
          const vals = {};
          pt.fields.forEach((f) => { vals[f.key] = AGStore.getNote(`pl_${pt.id}_${f.key}`); });
          return `
            <div class="lab-card" data-pid="${pt.id}">
              <div class="lab-cat">${esc(pt.cat)}</div>
              <h3>${esc(pt.title)}</h3>
              <div class="lab-fields">
                ${pt.fields.map((f) => `
                  <div>
                    <label for="pl_${pt.id}_${f.key}">${esc(f.label)}</label>
                    <input id="pl_${pt.id}_${f.key}" type="text" class="text-input" data-pl-id="${pt.id}" data-pl-key="${f.key}" placeholder="${esc(f.ph)}" value="${esc(vals[f.key])}">
                  </div>
                `).join('')}
              </div>
              <div class="lab-preview" id="prev_${pt.id}">${esc(assemblePrompt(pt, vals))}</div>
              <button type="button" class="btn btn-primary btn-sm" data-copy-lab="${pt.id}">প্রম্পট কপি করো</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  /* =========================================================================
     VIEW 7: SAFETY, PORTFOLIO, CERTIFICATE, SETTINGS, MORE
     ========================================================================= */
  function renderSafety() {
    const st = AGStore.get();
    setTopbar('নিরাপদ AI নিয়ম', false);
    return `
      <h1 class="page-h1">নিরাপদ AI-এর ১০টি মূল নিয়ম</h1>
      <p class="page-sub">প্রতিটি নিয়ম পড়ে টিক দাও—নিরাপদ ও সচেতন ব্যবহারকারী হয়ে ওঠার অঙ্গীকার (${bn(st.safetyChecked.length)}/১০)।</p>
      ${DATA.safetyRules.map((r, i) => {
        const chk = st.safetyChecked.includes(i);
        return `
          <label class="rule-item ${chk ? 'checked' : ''}">
            <input type="checkbox" data-safety="${i}" ${chk ? 'checked' : ''}>
            <span><strong>${bn(i + 1)}.</strong> ${esc(r)}</span>
          </label>
        `;
      }).join('')}
      <div class="hook-box" style="margin-top:14px;">
        <strong>প্রথম দিনের প্রস্তুতি:</strong> একটি খাতা ও কলম নাও এবং ফোনে বাংলা ও ইংরেজি কিবোর্ড (ভয়েস টাইপিংসহ) চালু রাখলেই তুমি তৈরি!
      </div>
    `;
  }

  function renderPortfolio() {
    setTopbar('আমার পোর্টফোলিও', false);
    return `
      <h1 class="page-h1">আমার প্রজেক্ট ও পোর্টফোলিও তালিকা</h1>
      <p class="page-sub">প্রতিটি মডিউলের সেরা কাজ ও শেখার অভিজ্ঞতা এখানে সংরক্ষণ করো (সব ডেটা শুধু তোমার ডিভাইসেই থাকে)।</p>
      ${DATA.modules.map((m) => {
        const p = AGStore.getPortfolio(m.num);
        return `
          <div class="card" style="margin-bottom:12px;">
            <div class="eyebrow">মডিউল ${m.bnNum} · ${esc(m.title)}</div>
            <div class="lab-fields">
              <div>
                <label>প্রকল্পের নাম</label>
                <input type="text" class="text-input" data-pf="${m.num}:title" value="${esc(p.title)}" placeholder="যেমন: আমার প্রথম ওয়েবসাইট">
              </div>
              <div>
                <label>তারিখ</label>
                <input type="date" class="text-input" data-pf="${m.num}:date" value="${esc(p.date)}">
              </div>
            </div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:var(--muted); margin-bottom:3px;">কী শিখেছি ও যা আরও ভালো করতে চাই</label>
            <textarea class="text-area" data-pf="${m.num}:note" placeholder="নিজের ভাষায় লেখো...">${esc(p.note)}</textarea>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderCertificate() {
    const st = AGStore.get();
    setTopbar('সমাপনী সনদপত্র', false);
    const done = st.completedWeeks.length;
    const displayName = st.learnerName.trim() || 'শিক্ষার্থীর নাম লিখো';
    return `
      <div class="no-print">
        <h1 class="page-h1">সমাপনী সনদপত্র</h1>
        <p class="page-sub">তোমার নাম লিখে প্রিন্ট বা PDF হিসেবে সংরক্ষণ করো। বর্তমানে সম্পন্ন: <strong>${bn(done)}/৪০ সপ্তাহ</strong>।</p>
        <div class="card" style="margin-bottom:16px; display:flex; gap:10px; flex-wrap:wrap; align-items:end;">
          <div style="flex:1; min-width:200px;">
            <label for="certNameInput" style="display:block; font-size:0.84rem; font-weight:600; color:var(--muted); margin-bottom:4px;">তোমার পূর্ণ নাম</label>
            <input id="certNameInput" type="text" class="text-input" value="${esc(st.learnerName)}" placeholder="যেমন: আয়েশা সিদ্দিকা">
          </div>
          <button type="button" class="btn btn-primary" id="printCertBtn">প্রিন্ট / PDF সেভ</button>
        </div>
      </div>

      <div class="cert-sheet">
        <div class="cert-inner">
          <div class="cert-kicker">ENGLISH DOCTOR · AI GENIUS</div>
          <h2 class="cert-title">সমাপনী সনদপত্র</h2>
          <p style="margin:0; font-size:1rem;">এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,</p>
          <div class="cert-name" id="certNamePreview">${esc(displayName)}</div>
          <p style="max-width:560px; margin:16px auto 0; font-size:1rem; line-height:1.65;">
            <strong>AI GENIUS by English Doctor</strong>-এর ৪০ সপ্তাহের ছয়টি মডিউল, অনুশীলন, ইংরেজি–বাংলা শব্দভাণ্ডার ও চূড়ান্ত প্রকল্পের পাঠ্যক্রমে অংশগ্রহণ করেছেন
            (${bn(done)}/৪০ সপ্তাহ সম্পন্ন · ${bn(st.masteredWords.length)}/২০০ শব্দ অর্জিত)।
          </p>
          <div class="cert-signs">
            <div>তারিখ</div>
            <div>অভিভাবক / শিক্ষক / মেন্টর</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMore() {
    setTopbar('আরও', false);
    return `
      <h1 class="page-h1">আরও টুল ও তথ্য</h1>
      <p class="page-sub">অনুশীলনের সহায়ক সব ফিচার সম্পূর্ণ ফ্রিতে উন্মুক্ত।</p>
      <div class="menu-list">
        <a class="menu-item" href="#/prompts"><span>⌘  ইন্টারঅ্যাক্টিভ প্রম্পট ল্যাব (১২টি)</span><span>→</span></a>
        <a class="menu-item" href="#/safety"><span>◈  নিরাপদ AI-এর ১০টি মূল নিয়ম</span><span>→</span></a>
        <a class="menu-item" href="#/portfolio"><span>★  আমার প্রজেক্ট ও পোর্টফোলিও</span><span>→</span></a>
        <a class="menu-item" href="#/certificate"><span>✦  সমাপনী সনদপত্র</span><span>→</span></a>
        <a class="menu-item" href="#/settings"><span>⚙  সেটিংস, ব্যাকআপ ও লেখক পরিচিতি</span><span>→</span></a>
      </div>
    `;
  }

  function renderSettings() {
    const st = AGStore.get();
    setTopbar('সেটিংস ও তথ্য', false);
    return `
      <h1 class="page-h1">সেটিংস ও বই পরিচিতি</h1>
      <div class="card" style="margin-bottom:14px;">
        <h2 style="margin:0 0 10px; font-size:1.1rem; color:var(--navy);">পড়ার পছন্দ</h2>
        <div style="margin-bottom:12px;">
          <div style="font-size:0.86rem; font-weight:600; color:var(--muted); margin-bottom:6px;">থিম</div>
          <div class="track-bar">
            <button type="button" class="pill-btn ${st.theme === 'light' ? 'active' : ''}" data-set-theme="light">লাইট</button>
            <button type="button" class="pill-btn ${st.theme === 'sepia' ? 'active' : ''}" data-set-theme="sepia">সেপিয়া</button>
            <button type="button" class="pill-btn ${st.theme === 'dark' ? 'active' : ''}" data-set-theme="dark">ডার্ক</button>
          </div>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:0.86rem; font-weight:600; color:var(--muted); margin-bottom:6px;">ফন্ট সাইজ</div>
          <div class="track-bar">
            <button type="button" class="pill-btn ${st.fontSize === 'sm' ? 'active' : ''}" data-set-font="sm">ছোট (A-)</button>
            <button type="button" class="pill-btn ${st.fontSize === 'md' ? 'active' : ''}" data-set-font="md">স্বাভাবিক (A)</button>
            <button type="button" class="pill-btn ${st.fontSize === 'lg' ? 'active' : ''}" data-set-font="lg">বড় (A+)</button>
          </div>
        </div>
        <div>
          <div style="font-size:0.86rem; font-weight:600; color:var(--muted); margin-bottom:6px;">বয়সস্তর</div>
          <div class="track-bar">
            ${Object.entries(TRACK_META).map(([k, v]) => `
              <button type="button" class="pill-btn ${st.ageTrack === k ? 'active' : ''}" data-set-track="${k}">${v.short} (${v.label})</button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:14px;">
        <h2 style="margin:0 0 8px; font-size:1.1rem; color:var(--navy);">অগ্রগতি ব্যাকআপ ও ইনস্টল</h2>
        <p style="margin:0 0 12px; font-size:0.88rem; color:var(--muted);">সব অগ্রগতি শুধু তোমার ডিভাইসে সেভ থাকে। ফোন বদলাতে চাইলে ব্যাকআপ ডাউনলোড করে রাখো।</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="exportBtn">ব্যাকআপ ডাউনলোড</button>
          <label class="btn btn-sm" style="margin:0;">ব্যাকআপ রিস্টোর<input type="file" id="importFile" accept=".json" hidden></label>
          <button type="button" class="btn btn-sm" id="settingsInstallBtn">অ্যাপ ইনস্টল নির্দেশনা</button>
          <button type="button" class="btn btn-sm btn-danger" id="resetBtn">সব অগ্রগতি মুছো</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:14px;">
        <div class="eyebrow">শিক্ষার্থীকে চিঠি</div>
        <h2 style="margin:0 0 8px; font-size:1.1rem; color:var(--navy);">ভবিষ্যতের নির্মাতা হয়ে ওঠো</h2>
        ${DATA.meta.letter.map((p) => `<p style="margin:0 0 10px; font-size:0.95rem;">${esc(p)}</p>`).join('')}
      </div>

      <div class="card">
        <div class="eyebrow">লেখক পরিচিতি</div>
        <h2 style="margin:0 0 8px; font-size:1.18rem; color:var(--navy);">${esc(DATA.meta.author)}</h2>
        ${DATA.meta.authorBio.map((p) => `<p style="margin:0 0 10px; font-size:0.95rem;">${esc(p)}</p>`).join('')}
        <p style="margin:8px 0 0; font-size:0.86rem; color:var(--muted);"><strong>উৎসর্গ:</strong> ${esc(DATA.meta.dedication)}</p>
        <p style="margin:8px 0 0; font-size:0.84rem; color:var(--muted);">Imagine. Create. Build. · © English Doctor</p>
      </div>
    `;
  }

  /* =========================================================================
     ROUTER & EVENT BINDINGS
     ========================================================================= */
  function parseRoute() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    return { base: parts[0] || 'home', arg1: parts[1], arg2: parts[2] };
  }

  function render() {
    if (!DATA) return;
    const { base, arg1, arg2 } = parseRoute();
    const view = $('appView');
    let html = '';
    if (base === 'home') html = renderHome();
    else if (base === 'lessons') html = renderLessons();
    else if (base === 'module') html = renderLessons(Number(arg1));
    else if (base === 'week') html = renderWeek(Number(arg1), arg2 || currentWeekTab || 'read');
    else if (base === 'glossary') html = renderGlossary();
    else if (base === 'quiz') html = renderQuizCenter();
    else if (base === 'prompts') html = renderPrompts();
    else if (base === 'safety') html = renderSafety();
    else if (base === 'portfolio') html = renderPortfolio();
    else if (base === 'certificate') html = renderCertificate();
    else if (base === 'more') html = renderMore();
    else if (base === 'settings') html = renderSettings();
    else html = renderHome();

    view.innerHTML = html;
    updateNavHighlight(base);
    updateSidebarStats();
    applyPrefs();
    bindViewEvents(base, arg1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function bindViewEvents(base, arg1) {
    const view = $('appView');

    // Home install
    const hi = $('homeInstallBtn');
    if (hi) hi.addEventListener('click', triggerInstall);
    const si = $('settingsInstallBtn');
    if (si) si.addEventListener('click', triggerInstall);

    // Track / Theme / Font buttons
    view.querySelectorAll('[data-set-track]').forEach((b) => {
      b.addEventListener('click', () => {
        AGStore.setPref('ageTrack', b.dataset.setTrack);
        showToast(`বয়সস্তর সেট হয়েছে: ${TRACK_META[b.dataset.setTrack].label}`);
        render();
      });
    });
    view.querySelectorAll('[data-set-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        AGStore.setPref('theme', b.dataset.setTheme);
        applyPrefs();
        render();
      });
    });
    view.querySelectorAll('[data-set-font]').forEach((b) => {
      b.addEventListener('click', () => {
        AGStore.setPref('fontSize', b.dataset.setFont);
        applyPrefs();
        render();
      });
    });

    // Speech buttons
    view.querySelectorAll('[data-speak]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        speakEnglish(b.dataset.speak);
      });
    });

    // Bookmark & Master buttons
    view.querySelectorAll('[data-bm]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const added = AGStore.toggleBookmark(b.dataset.bm);
        showToast(added ? 'শব্দটি বুকমার্ক হয়েছে' : 'বুকমার্ক সরানো হয়েছে');
        render();
      });
    });
    view.querySelectorAll('[data-master]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const added = AGStore.toggleMastered(b.dataset.master);
        showToast(added ? 'শব্দটি শেখা হয়ে গেছে (+৫ XP)' : 'তালিকা থেকে সরানো হয়েছে');
        render();
      });
    });

    // Lesson search & filter
    if (base === 'lessons') {
      let curFilter = 'all';
      const applyFilter = () => {
        const q = (($('lessonSearch') && $('lessonSearch').value) || '').trim().toLowerCase();
        view.querySelectorAll('.week-row').forEach((row) => {
          const matchQ = !q || row.dataset.search.includes(q);
          const matchF =
            curFilter === 'all' ||
            (curFilter === 'done' && row.dataset.done === '1') ||
            (curFilter === 'todo' && row.dataset.done === '0') ||
            row.dataset.mod === curFilter;
          row.classList.toggle('hidden', !(matchQ && matchF));
        });
      };
      if ($('lessonSearch')) $('lessonSearch').addEventListener('input', applyFilter);
      view.querySelectorAll('[data-lf]').forEach((b) => {
        b.addEventListener('click', () => {
          curFilter = b.dataset.lf;
          view.querySelectorAll('[data-lf]').forEach((x) => x.classList.toggle('active', x === b));
          applyFilter();
        });
      });
    }

    // Module checkpoint toggle
    const cpBtn = $('cpToggleBtn');
    if (cpBtn) {
      cpBtn.addEventListener('click', () => {
        const added = AGStore.toggleCheckpoint(Number(cpBtn.dataset.modNum));
        showToast(added ? 'অভিনন্দন! মডিউল সমাপনী সম্পন্ন (+৪০ XP)' : 'চিহ্ন সরানো হয়েছে');
        render();
      });
    }

    // Week Player events
    if (base === 'week') {
      const wNum = Number(arg1);
      const wk = getWeekObj(wNum);
      view.querySelectorAll('[data-wk-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          location.hash = `#/week/${wNum}/${b.dataset.wkTab}`;
        });
      });
      const rnb = $('readNextBtn');
      if (rnb) rnb.addEventListener('click', () => { location.hash = `#/week/${wNum}/practice`; });
      const csb = $('copySampleBtn');
      if (csb) csb.addEventListener('click', () => copyText(wk.samplePrompt, 'নমুনা প্রম্পট কপি হয়েছে!'));
      view.querySelectorAll('[data-note-key]').forEach((ta) => {
        ta.addEventListener('input', () => {
          AGStore.setNote(ta.dataset.noteKey, ta.value);
          if ($('saveStatus')) $('saveStatus').textContent = '✓ এই ডিভাইসে সংরক্ষিত হয়েছে';
        });
      });
      view.querySelectorAll('[data-track-done]').forEach((b) => {
        b.addEventListener('click', () => {
          const added = AGStore.toggleTrackDone(wNum, b.dataset.trackDone);
          showToast(added ? 'কাজটি সম্পন্ন চিহ্নিত (+১০ XP)' : 'চিহ্ন সরানো হয়েছে');
          render();
        });
      });
      const td = $('toggleWeekDone');
      if (td) {
        td.addEventListener('click', () => {
          const added = AGStore.toggleWeekDone(wNum);
          showToast(added ? 'সাবাশ! সপ্তাহ সম্পন্ন (+২৫ XP)' : 'সম্পন্ন চিহ্ন সরানো হয়েছে');
          render();
        });
      }

      // Weekly MCQ Quiz
      if (currentWeekTab === 'quiz') {
        const picks = [null, null];
        view.querySelectorAll('[data-wk-opt]').forEach((b) => {
          b.addEventListener('click', () => {
            const [qi, oi] = b.dataset.wkOpt.split(':').map(Number);
            picks[qi] = oi;
            view.querySelectorAll(`[data-wk-opt^="${qi}:"]`).forEach((x) => x.classList.toggle('picked', x === b));
          });
        });
        const checkBtn = $('wkQuizCheck');
        if (checkBtn) {
          checkBtn.addEventListener('click', () => {
            let score = 0;
            wk.quiz.forEach((qObj, qi) => {
              const ansIdx = optAnsIndex(qObj);
              const picked = picks[qi];
              view.querySelectorAll(`[data-wk-opt^="${qi}:"]`).forEach((x, oi) => {
                x.disabled = true;
                x.classList.remove('picked');
                if (oi === ansIdx) x.classList.add('correct');
                else if (oi === picked) x.classList.add('wrong');
              });
              const fb = $(`wkFb${qi}`);
              if (picked === ansIdx) {
                score++;
                fb.style.color = 'var(--teal)';
                fb.textContent = '✓ সঠিক উত্তর!';
              } else {
                fb.style.color = 'var(--danger)';
                fb.textContent = `✗ সঠিক উত্তর: ${qObj.opts[ansIdx]}`;
              }
            });
            AGStore.recordQuiz(wNum, score, wk.quiz.length, picks);
            updateSidebarStats();
            $('wkQuizScore').innerHTML = `<div class="score-banner">তোমার স্কোর: ${bn(score)} / ${bn(wk.quiz.length)} ${score === wk.quiz.length ? '— দারুণ!' : '— আবার চেষ্টা করে পূর্ণ নম্বর নাও!'}</div>`;
            checkBtn.disabled = true;
          });
        }
        const resetBtn = $('wkQuizReset');
        if (resetBtn) resetBtn.addEventListener('click', () => render());
      }
    }

    // Glossary Lab events
    if (base === 'glossary') {
      view.querySelectorAll('[data-gmode]').forEach((b) => {
        b.addEventListener('click', () => {
          currentGlossMode = b.dataset.gmode;
          if (currentGlossMode === 'match') startVocabQuiz();
          render();
        });
      });
      view.querySelectorAll('[data-gfilter]').forEach((b) => {
        b.addEventListener('click', () => {
          flashFilter = b.dataset.gfilter;
          flashIndex = 0;
          flashFlipped = false;
          render();
        });
      });
      const fc = $('flashCard');
      if (fc) {
        fc.addEventListener('click', () => {
          flashFlipped = !flashFlipped;
          fc.classList.toggle('flipped', flashFlipped);
        });
      }
      const fp = $('flashPrev');
      const fn = $('flashNext');
      const fm = $('flashMaster');
      const list = getFilteredGlossary();
      if (fp) fp.addEventListener('click', () => { flashIndex = (flashIndex - 1 + list.length) % list.length; flashFlipped = false; render(); });
      if (fn) fn.addEventListener('click', () => { flashIndex = (flashIndex + 1) % list.length; flashFlipped = false; render(); });
      if (fm && list[flashIndex]) {
        fm.addEventListener('click', () => {
          const added = AGStore.toggleMastered(list[flashIndex].id);
          showToast(added ? 'শিখে ফেলেছ! (+৫ XP)' : 'সরানো হয়েছে');
          render();
        });
      }
      view.querySelectorAll('[data-vq-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!vocabQuizState || vocabQuizState.answered) return;
          vocabQuizState.answered = true;
          vocabQuizState.pickedId = b.dataset.vqPick;
          vocabQuizState.total++;
          if (vocabQuizState.pickedId === vocabQuizState.current.id) {
            vocabQuizState.score++;
            vocabQuizState.streak++;
            AGStore.recordVocabStreak(vocabQuizState.streak);
          } else {
            vocabQuizState.streak = 0;
          }
          render();
        });
      });
      const vqn = $('vqNextBtn');
      if (vqn) vqn.addEventListener('click', () => { startVocabQuiz(); render(); });
      const gs = $('glossSearch');
      if (gs) {
        gs.addEventListener('input', () => {
          const q = gs.value.trim().toLowerCase();
          view.querySelectorAll('#glossAllList .gloss-item').forEach((it) => {
            it.classList.toggle('hidden', q && !it.dataset.gsearch.includes(q));
          });
        });
      }
    }

    // Quiz Center events
    if (base === 'quiz') {
      view.querySelectorAll('[data-mix]').forEach((b) => {
        b.addEventListener('click', () => startMixedQuiz(Number(b.dataset.mix)));
      });
      const ex = $('exitMixedQuiz');
      if (ex) ex.addEventListener('click', () => { mixedQuizState = null; render(); });
      view.querySelectorAll('[data-mix-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          const mq = mixedQuizState;
          const oi = Number(b.dataset.mixPick);
          const cur = mq.items[mq.idx];
          mq.answers[mq.idx] = oi;
          if (oi === optAnsIndex(cur)) mq.score++;
          if (mq.idx + 1 < mq.items.length) mq.idx++;
          else {
            mq.done = true;
            AGStore.incMixedQuiz();
          }
          render();
        });
      });
    }

    // Prompt Lab live assembly
    if (base === 'prompts') {
      view.querySelectorAll('[data-pl-id]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const pid = inp.dataset.plId;
          const key = inp.dataset.plKey;
          AGStore.setNote(`pl_${pid}_${key}`, inp.value);
          const pt = DATA.promptTemplates.find((x) => x.id === pid);
          const vals = {};
          pt.fields.forEach((f) => { vals[f.key] = AGStore.getNote(`pl_${pid}_${f.key}`); });
          $(`prev_${pid}`).textContent = assemblePrompt(pt, vals);
        });
      });
      view.querySelectorAll('[data-copy-lab]').forEach((b) => {
        b.addEventListener('click', () => {
          const txt = $(`prev_${b.dataset.copyLab}`).textContent;
          copyText(txt, 'প্রম্পট কপি হয়েছে!');
        });
      });
    }

    // Safety Pledge
    view.querySelectorAll('[data-safety]').forEach((cb) => {
      cb.addEventListener('change', () => {
        AGStore.toggleSafety(Number(cb.dataset.safety));
        render();
      });
    });

    // Portfolio inputs
    view.querySelectorAll('[data-pf]').forEach((el) => {
      el.addEventListener('input', () => {
        const [mNum, field] = el.dataset.pf.split(':');
        AGStore.setPortfolio(Number(mNum), field, el.value);
      });
    });

    // Certificate
    const cn = $('certNameInput');
    if (cn) {
      cn.addEventListener('input', () => {
        AGStore.setPref('learnerName', cn.value);
        $('certNamePreview').textContent = cn.value.trim() || 'শিক্ষার্থীর নাম লিখো';
      });
    }
    const pc = $('printCertBtn');
    if (pc) pc.addEventListener('click', () => window.print());

    // Backup / Restore / Reset
    const eb = $('exportBtn');
    if (eb) {
      eb.addEventListener('click', () => {
        const blob = new Blob([AGStore.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ai-genius-progress-backup.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('ব্যাকআপ ডাউনলোড হয়েছে!');
      });
    }
    const imf = $('importFile');
    if (imf) {
      imf.addEventListener('change', () => {
        const file = imf.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            AGStore.importJSON(String(reader.result));
            showToast('অগ্রগতি সফলভাবে রিস্টোর হয়েছে!');
            render();
          } catch (_) {
            showToast('ব্যাকআপ ফাইলটি সঠিক নয়');
          }
        };
        reader.readAsText(file);
      });
    }
    const rb = $('resetBtn');
    if (rb) {
      rb.addEventListener('click', () => {
        if (confirm('তুমি কি নিশ্চিত যে সব অগ্রগতি ও নোট মুছে ফেলবে?')) {
          AGStore.resetAll();
          showToast('সব অগ্রগতি মুছে ফেলা হয়েছে');
          render();
        }
      });
    }
  }

  // Global controls
  function initGlobals() {
    $('backBtn').addEventListener('click', () => {
      if (history.length > 1) history.back();
      else location.hash = '#/home';
    });
    $('themeToggle').addEventListener('click', () => {
      const order = ['light', 'sepia', 'dark'];
      const cur = AGStore.get().theme || 'light';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      AGStore.setPref('theme', next);
      applyPrefs();
    });
    document.querySelectorAll('[data-font-btn]').forEach((b) => {
      b.addEventListener('click', () => {
        AGStore.setPref('fontSize', b.dataset.fontBtn);
        applyPrefs();
      });
    });
    $('sideInstallBtn').addEventListener('click', triggerInstall);
    $('iosModalClose').addEventListener('click', () => $('iosModal').classList.add('hidden'));
    $('iosModal').addEventListener('click', (e) => {
      if (e.target === $('iosModal')) $('iosModal').classList.add('hidden');
    });

    // Keyboard shortcuts for desktop/Mac/Windows flashcard learners
    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key === 'Escape') $('iosModal').classList.add('hidden');
      const { base } = parseRoute();
      if (base === 'glossary' && currentGlossMode === 'flash') {
        if (e.code === 'Space' && $('flashCard')) {
          e.preventDefault();
          flashFlipped = !flashFlipped;
          $('flashCard').classList.toggle('flipped', flashFlipped);
        } else if (e.key === 'ArrowRight' && $('flashNext')) {
          $('flashNext').click();
        } else if (e.key === 'ArrowLeft' && $('flashPrev')) {
          $('flashPrev').click();
        }
      }
    });

    // PWA install prompt listener (Android / Windows Edge / macOS Chrome)
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (!isStandalone()) $('sideInstallBtn').classList.remove('hidden');
      if (parseRoute().base === 'home') render();
    });
    if (isIOS() && !isStandalone()) {
      $('sideInstallBtn').classList.remove('hidden');
    }

    window.addEventListener('hashchange', render);
  }

  async function boot() {
    applyPrefs();
    initGlobals();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    try {
      const res = await fetch('./data/curriculum.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      DATA = await res.json();
      ALL_WEEKS = DATA.modules.flatMap((m) => m.weeks);
      ALL_GLOSSARY = [];
      DATA.modules.forEach((m) => {
        m.weeks.forEach((w) => {
          w.glossary.forEach(([en, bnt], i) => {
            ALL_GLOSSARY.push({ id: `w${w.w}:${i}`, en, bn: bnt, week: w.w, modNum: m.num });
          });
        });
      });
      render();
    } catch (err) {
      $('appView').innerHTML = `<div class="card" style="text-align:center;"><h2>অ্যাপ ডেটা লোড হয়নি</h2><p>${esc(err.message)}</p><button type="button" class="btn btn-primary" onclick="location.reload()">আবার চেষ্টা করো</button></div>`;
    }
  }

  boot();
})();
