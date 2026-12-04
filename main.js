// English Doctor — small progressive enhancements (site works without JS)
(function () {
  // Change this to the real WhatsApp number (country code, digits only)
  var WHATSAPP_NUMBER = '8801682888114';
  var EMAIL = 'englishdoctorbd@gmail.com';

  // Social / app links. Paste a URL to show that link everywhere on the page;
  // links left empty stay hidden, so the site never shows a dead link.
  var LINKS = {
    facebook: 'https://www.facebook.com/share/1CMyw5BAVg/?mibextid=wwXIfr',
    youtube: '',
    instagram: '',
    linkedin: '',
    play: ''   // Google Play page of the Vocabsolution app, once it is live
  };
  document.querySelectorAll('[data-link]').forEach(function (a) {
    var url = LINKS[a.dataset.link];
    if (url) a.href = url; else a.hidden = true;
  });

  document.getElementById('yr').textContent = new Date().getFullYear();

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', false); }
  });

  // Course filter tabs
  var tabs = document.querySelectorAll('.tab');
  var cards = document.querySelectorAll('.card');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('is-active'); });
      tab.classList.add('is-active');
      var f = tab.dataset.filter;
      cards.forEach(function (c) {
        c.hidden = f !== 'all' && c.dataset.mode.split(' ').indexOf(f) === -1;
      });
    });
  });

  function toBn(n) { return String(n); }

  function countUp(el) {
    var target = +el.dataset.count, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1400, 1);
      el.textContent = toBn(Math.floor(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Count-up animation for the stats (numbers are already correct in the HTML)
  var counters = document.querySelectorAll('[data-count]');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { io.observe(el); });
  }

  // "Enroll" buttons pre-select the course in the contact form
  var form = document.getElementById('contactForm');
  document.querySelectorAll('[data-course]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = form.elements.subject, v = a.dataset.course;
      for (var k = 0; k < sel.options.length; k++) if (sel.options[k].text === v) sel.selectedIndex = k;
    });
  });

  // Contact form: build the message, then offer real WhatsApp / email links
  var result = document.getElementById('formResult');
  var preview = document.getElementById('msgPreview');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var body = 'Name: ' + d.get('name') + '\nEmail: ' + d.get('email') +
      (d.get('phone') ? '\nPhone: ' + d.get('phone') : '') + '\nSubject: ' + d.get('subject') +
      '\n\n' + d.get('message');
    document.getElementById('sendWa').href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(body);
    document.getElementById('sendMail').href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(d.get('subject')) + '&body=' + encodeURIComponent(body);
    preview.value = body;
    result.hidden = false;
    result.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    // Also deliver the message straight to the English Doctor inbox (FormSubmit, no visitor action needed).
    // WhatsApp cannot be sent automatically from a website, so the WhatsApp button stays for that.
    var status = document.getElementById('mailStatus');
    if (d.get('_honey')) return;   // spam bot
    saveToInbox({ type: 'enquiry', name: d.get('name'), phone: d.get('phone'), email: d.get('email'), subject: d.get('subject'), message: d.get('message') });
    status.textContent = 'ইমেইলে পাঠানো হচ্ছে…';
    fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: 'Website enquiry: ' + d.get('subject') + ' — ' + d.get('name'),
        _template: 'table', _captcha: 'false', _replyto: d.get('email'),
        Name: d.get('name'), Phone: d.get('phone') || '-', Email: d.get('email'),
        Subject: d.get('subject'), Message: d.get('message'), Page: location.href
      })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && String(j.success) !== 'false'; }); })
      .then(function (ok) {
        status.innerHTML = ok ? '✓ আপনার বার্তা English Doctor-এর ইমেইলে পৌঁছে গেছে। দ্রুত উত্তর পেতে WhatsApp-এও পাঠাতে পারেন।'
          : 'ইমেইল পাঠানো যায়নি। নিচের WhatsApp বা Email বোতাম দিয়ে পাঠান।';
        status.className = 'form__status ' + (ok ? 'is-ok' : 'is-bad');
      })
      .catch(function () { status.textContent = 'ইমেইল পাঠানো যায়নি। নিচের WhatsApp বা Email বোতাম দিয়ে পাঠান।'; status.className = 'form__status is-bad'; });
  });
  document.getElementById('copyMsg').addEventListener('click', function (ev) {
    var btn = ev.currentTarget;
    function done() { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy message'; }, 1500); }
    function fallback() { preview.focus(); preview.select(); }
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(preview.value).then(done, fallback); else fallback();
    } catch (err) { fallback(); }
  });
  // ===== Shop: bKash / Nagad payment (one-tap send) =====
  var PAY_NUMBER = '01682888114';
  var bookSel = document.getElementById('p-book');
  var due = document.getElementById('payDue');
  var guide = document.getElementById('pay-guide');
  var guideApp = document.getElementById('guideApp');
  var guideAmount = document.getElementById('guideAmount');
  var openApp = document.getElementById('openApp');
  var methodInput = document.getElementById('p-method');
  var isAndroid = /Android/i.test(navigator.userAgent);
  var bnDigits = '০১২৩৪৫৬৭৮৯';
  function bn(n) { return String(n).replace(/\d/g, function (d) { return bnDigits[d]; }); }

  // ===== Inbox: every enquiry and payment form is also saved to Firestore → enquiries,
  // where the admin reads it at /inbox/ (Google login, admins only). No SDK needed here: one REST call.
  var FS_PROJECT = 'password-to-english', FS_KEY = 'AIzaSyA6v5B7oEjybw9jryrux-4HxAI3phqWmjU';
  function saveToInbox(o) {
    var id = ''; var al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    var rnd = new Uint8Array(20); (window.crypto || window.msCrypto).getRandomValues(rnd);
    for (var i = 0; i < 20; i++) id += al[rnd[i] % al.length];
    var fields = { read: { booleanValue: false }, status: { stringValue: 'new' }, page: { stringValue: location.href.slice(0, 300) } };
    Object.keys(o).forEach(function (k) { var v = o[k]; if (v === null || v === undefined || v === '') return; fields[k] = { stringValue: String(v).slice(0, k === 'message' ? 3000 : 300) }; });
    var name = 'projects/' + FS_PROJECT + '/databases/(default)/documents/enquiries/' + id;
    return fetch('https://firestore.googleapis.com/v1/projects/' + FS_PROJECT + '/databases/(default)/documents:commit?key=' + FS_KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ update: { name: name, fields: fields }, currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: 'created', setToServerValue: 'REQUEST_TIME' }] }] })
    }).then(function (r) {
      if (!r.ok) r.text().then(function (t) { console.warn('[inbox] save failed', r.status, t); });
      return r.ok;
    }).catch(function (e) { console.warn('[inbox] save failed', e); return false; });
  }

  // Inbox button in the header: for a signed-in admin (set by /inbox/) show the unread count
  (function () {
    var badge = document.getElementById('inboxBadge');
    var admin = false; try { admin = localStorage.getItem('ed.admin') === '1'; } catch (e) {}
    if (!badge || !admin) return;
    function load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
    var v = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
    load(v + 'app-compat.js').then(function () { return load(v + 'auth-compat.js'); }).then(function () { return load(v + 'firestore-compat.js'); }).then(function () {
      firebase.initializeApp({ apiKey: FS_KEY, authDomain: FS_PROJECT + '.firebaseapp.com', projectId: FS_PROJECT });
      firebase.auth().onAuthStateChanged(function (u) {
        if (!u) return;
        firebase.firestore().collection('enquiries').where('read', '==', false).limit(99).onSnapshot(function (s) {
          var n = s.size; badge.textContent = n > 98 ? '99+' : String(n).replace(/\d/g, function (d) { return bnDigits[d]; }); badge.hidden = !n;
        }, function () {});
      });
    }).catch(function () {});
  })();
  function price() { return bookSel.options[bookSel.selectedIndex].dataset.price; }
  function syncPrice() {
    due.innerHTML = 'পাঠাতে হবে: <b>৳' + bn(price()) + '</b>';
    guideAmount.textContent = '৳' + bn(price());
    document.querySelectorAll('.qrAmount').forEach(function (el) { el.textContent = '৳' + bn(price()); });
    // Apps are unlocked by email login, so ask for the buyer's email only when an app is chosen
    var needsEmail = !!bookSel.options[bookSel.selectedIndex].dataset.needsEmail;
    var emailField = document.getElementById('emailField');
    var emailInput = document.getElementById('p-email');
    emailField.hidden = !needsEmail;
    emailInput.required = needsEmail;
  }
  bookSel.addEventListener('change', syncPrice);
  document.querySelectorAll('[data-book]').forEach(function (a) {
    a.addEventListener('click', function () { bookSel.value = a.dataset.book; syncPrice(); });
  });
  // Pre-select a product from the link, e.g. ?book=ptapp#pay from the Password to English app
  var wanted = (new URLSearchParams(location.search).get('book') || '').replace(/[^a-z0-9_-]/gi, '');
  if (wanted && bookSel.querySelector('option[value="' + wanted + '"]')) { bookSel.value = wanted; syncPrice(); }
  // The apps send the buyer's login Gmail (?email=…), so the confirmation names the right account
  var wantedEmail = (new URLSearchParams(location.search).get('email') || '').trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(wantedEmail)) document.getElementById('p-email').value = wantedEmail.toLowerCase();
  // Land on a linked section (e.g. #pay) after images load, so the page doesn't stop short
  if (location.hash.length > 1) {
    window.addEventListener('load', function () {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }

  // Resolves true only when the number really reached the clipboard
  function copyNumber() {
    function legacy() {
      try {
        var t = document.createElement('textarea');
        t.value = PAY_NUMBER; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(t);
        return !!ok;
      } catch (err) { return false; }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(PAY_NUMBER).then(function () { return true; }, function () { return legacy(); });
      }
    } catch (err) { /* fall through */ }
    return Promise.resolve(legacy());
  }
  var guideCopy = document.getElementById('guideCopy');
  function showCopyResult(ok) {
    guideCopy.innerHTML = ok
      ? '✓ নম্বর <b>01682-888114</b> কপি হয়েছে'
      : 'নম্বরটি লিখে নিন: <b>01682-888114</b>';
    guideCopy.classList.toggle('payguide__ok--manual', !ok);
  }

  document.querySelectorAll('[data-wallet]').forEach(function (w) {
    w.addEventListener('click', function (e) {
      e.preventDefault();
      var name = w.dataset.wallet;
      copyNumber().then(showCopyResult);
      methodInput.value = w.dataset.method;
      guideApp.textContent = name;
      syncPrice();
      document.querySelectorAll('[data-wallet]').forEach(function (x) { x.classList.toggle('is-picked', x === w); });
      guide.hidden = false;
      if (isAndroid) {
        // Button opens the wallet app on Android only when the buyer taps it (after reading the steps)
        openApp.href = 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=' + w.dataset.app + ';end';
        openApp.textContent = name + ' অ্যাপ খুলুন';
        openApp.hidden = false;
      }
      guide.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    });
  });

  var payForm = document.getElementById('payForm');
  var payResult = document.getElementById('payResult');
  var payPreview = document.getElementById('payPreview');
  payForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(payForm);
    var item = bookSel.options[bookSel.selectedIndex].text;
    var msg = 'আসসালামু আলাইকুম, আমি পেমেন্ট করেছি।\n' +
      'কিনেছি: ' + item + '\n' +
      'মাধ্যম: ' + d.get('method') + ' (Send Money to ' + PAY_NUMBER + ')\n' +
      'টাকা: ৳' + price() + '\n' +
      'TrxID: ' + String(d.get('trx')).trim().toUpperCase() + '\n' +
      'নাম: ' + d.get('name') +
      (d.get('email') && !document.getElementById('emailField').hidden ? '\nঅ্যাপে লগইনের ইমেইল: ' + String(d.get('email')).trim() : '');
    var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
    document.getElementById('payWa').href = url;
    if (!payForm.dataset.saved || payForm.dataset.saved !== String(d.get('trx')).trim().toUpperCase()) {
      payForm.dataset.saved = String(d.get('trx')).trim().toUpperCase();
      saveToInbox({ type: 'payment', name: d.get('name'), email: (!document.getElementById('emailField').hidden && d.get('email')) ? String(d.get('email')).trim().toLowerCase() : '',
        item: item, amount: price(), trx: payForm.dataset.saved, method: d.get('method') });
    }
    payPreview.value = msg;
    payResult.hidden = false;
    payResult.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  });
  document.getElementById('payCopy').addEventListener('click', function (ev) {
    var btn = ev.currentTarget;
    try {
      navigator.clipboard.writeText(payPreview.value).then(function () {
        btn.textContent = 'কপি হয়েছে ✓'; setTimeout(function () { btn.textContent = 'বার্তা কপি করুন'; }, 1500);
      }, function () { payPreview.focus(); payPreview.select(); });
    } catch (err) { payPreview.focus(); payPreview.select(); }
  });
})();

