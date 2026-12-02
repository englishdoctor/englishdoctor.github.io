// Everything around the locked part: the unlock button (straight to the payment section of the
// English Doctor website), the three buying steps, and the buy dialog.
import { on, openModal, toast, render, icon, esc, P } from './core.js';
import { SALES, payHref, isUnlocked, D, bnNum } from './data.js';
import { CLOUD, signIn, signOut, checkAccess } from './cloud.js';

const INCLUDED = () => [
  '৭ দিনের পূর্ণাঙ্গ ইন্টারভিউ কোর্স, পুরোটা অ্যাপে',
  `${bnNum(D.meta.questions || 93)}টি প্রশ্ন, ${bnNum(D.meta.answers || 41)}টির মডেল উত্তর ও "বোর্ড জানতে চায়"`,
  `${bnNum(D.meta.sectors || 11)}টি খাত: BCS, ব্যাংক, MNC, টেলিকম, RMG, ফার্মা, এনজিও…`,
  'ইন্টারভিউ সিমুলেটর: শুনুন, বলুন, রেকর্ড করে নিজেকে শুনুন',
  'পূর্ণাঙ্গ মক ইন্টারভিউ ও ৫০ নম্বরের স্কোরকার্ড',
  '৭টি ইন্টারভিউ হ্যাক, এক্সপ্রেশন, চেকলিস্ট ও ইমেইল টেমপ্লেট',
  'কোর্স শেষে সার্টিফিকেট · ইন্টারনেট ছাড়াই চলে',
];

const email = () => (CLOUD.user?.email || '').toLowerCase();

export function waLink() {
  const who = email() ? ` আমার লগইন Gmail: ${email()}` : P.name ? ` আমার নাম ${P.name}।` : '';
  const text = `আসসালামু আলাইকুম। আমি "Successful Interview Preparation" অ্যাপটি ${SALES.price}য় কিনতে চাই।${who}`;
  return `https://wa.me/${SALES.whatsapp}?text=${encodeURIComponent(text)}`;
}

export const unlockButton = (label = `🔓 পুরো অ্যাপ আনলক করুন · ${SALES.price}`, cls = '') =>
  `<a class="btn unlock wide ${cls}" href="${esc(payHref(email()))}" target="_blank" rel="noopener">${label}</a>`;

export const googleBtn = (text = 'Google দিয়ে লগইন করুন') =>
  `<button class="btn google wide" data-act="signin"><span class="g">G</span>${text}</button>`;

export function buySteps() {
  const signed = !!CLOUD.user;
  const lapsed = CLOUD.enrolled && CLOUD.enrolled.lapsed;
  return `<ol class="steps">
    <li class="${signed ? 'done' : ''}"><b>Gmail দিয়ে লগইন করুন</b>
      ${signed ? `<p class="small">✓ লগইন: <span class="en">${esc(email())}</span></p>`
        : `<p class="small muted">যে Gmail দিয়ে লগইন করবেন, সেটিতেই পুরো কোর্স খুলবে।</p>${googleBtn()}`}</li>
    <li><b>ওয়েবসাইটে ${SALES.price} পেমেন্ট করুন</b>
      <p class="small muted">বাংলা QR, bKash বা Nagad। ফর্মে TrxID আর একই Gmail লিখুন।</p>${unlockButton(`💳 পেমেন্ট পাতায় যান · ${SALES.price}`)}</li>
    <li><b>পেমেন্ট নিশ্চিত হলে আবার যাচাই করুন</b>
      <p class="small muted">${lapsed ? 'আপনার মেয়াদ শেষ বা অ্যাকাউন্ট বন্ধ আছে। নবায়নের জন্য যোগাযোগ করুন।' : 'সাধারণত কয়েক ঘণ্টার মধ্যে নিশ্চিত করা হয়। তারপর ৭ দিনের পুরো কোর্স খুলে যাবে।'}</p>
      ${signed ? `<button class="btn outline wide" data-act="recheck">🔄 আবার যাচাই করুন</button>` : ''}</li>
  </ol>`;
}

export function purchaseHtml(title = 'এই অংশটি কেনার পর খুলবে') {
  return `<div class="buy">
    <div class="buy-top"><img src="img/cover.webp" alt="" width="96" height="115"><div>
      <h2>${esc(title)}</h2>
      <p class="buy-price">পুরো অ্যাপ মাত্র <b>${SALES.price}</b></p>
      <p class="small muted">একবার কিনলে আজীবন · ফোন, ট্যাবলেট ও কম্পিউটারে</p></div></div>
    <ul class="ticks">${INCLUDED().map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${buySteps()}
    <a class="btn outline wide" href="${waLink()}" target="_blank" rel="noopener">💬 প্রশ্ন থাকলে WhatsApp করুন</a>
    <p class="muted small center">WhatsApp / bKash / Nagad: <b>${SALES.number}</b> · Facebook পেজ: ${SALES.page}</p>
  </div>`;
}

/** A compact banner for lists and the home screen. */
export const unlockBanner = (text = 'দিন ১ সম্পূর্ণ ফ্রি। দিন ২–৭, পুরো প্রশ্নব্যাংক আর মক ইন্টারভিউ খুলতে পুরো অ্যাপ নিন।') =>
  isUnlocked() ? '' : `<div class="card unlock-card"><div class="row"><span class="lock-b">${icon('lock')}</span>
    <p class="grow">${esc(text)}</p></div>${unlockButton()}
    <button class="link small center wide" data-act="buy" data-arg="">কীভাবে কিনবেন? · আগেই কিনেছেন?</button></div>`;

on('buy', (title) => openModal(`<button class="icon-btn close" data-act="close-modal" aria-label="বন্ধ করুন">${icon('close')}</button>${purchaseHtml(title || 'পুরো অ্যাপ খুলুন')}`));
on('signin', async () => { const msg = await signIn(); if (msg) toast(msg); });
on('signout', async () => { await signOut(); toast('লগআউট হয়েছে'); render(); });
on('recheck', async () => {
  await checkAccess();
  toast(isUnlocked() ? 'পুরো কোর্স খুলে গেছে 🎉' : CLOUD.status === 'offline' ? 'ইন্টারনেট সংযোগ নেই' : 'এখনো নিশ্চিত হয়নি। একটু পরে আবার চেষ্টা করুন।');
});
export { signOut };
