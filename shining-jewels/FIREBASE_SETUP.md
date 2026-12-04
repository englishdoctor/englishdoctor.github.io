# Junior Jewels ও Shining Jewels: তালা ও কেনার ব্যবস্থা (Firebase)

অন্য English Doctor অ্যাপগুলো যে Firebase প্রজেক্টে আছে (`password-to-english`), এই দুটি অ্যাপও সেটাই ব্যবহার করে।
Google লগইন, অনুমোদিত ডোমেইন আর অ্যাডমিন তালিকা (`admins`) আগে থেকেই তৈরি। নতুন করে শুধু দুটি কাজ, একবারই।

## কী খোলা, কী তালাবদ্ধ
- **খোলা (সবার জন্য, লগইন ছাড়া):** Chapter 1-এর তিনটি ক্লাস।
- **তালাবদ্ধ:** বাকি ১৭টি অধ্যায়, তিনটি Revision ও Jewel Check, (Book 2-এ) Grand Jewel Exam আর সনদ।
  এগুলো `locked.enc.json` ফাইলে গোপন কোডে (AES-256-GCM) আছে।

## ধাপ ১ · নিরাপত্তার নিয়ম (Rules) হালনাগাদ (একবার)
1. https://console.firebase.google.com/project/password-to-english/firestore/rules খুলুন।
2. সেখানে যা আছে সব মুছে এই ফোল্ডারের `firestore.rules` ফাইলের **পুরো** লেখা বসান।
   আগের সব অ্যাপের নিয়ম এতে হুবহু আছে, শুধু `jj_` (Junior Jewels) ও `sj_` (Shining Jewels) যোগ হয়েছে।
3. **Publish** চাপুন।

## ধাপ ২ · পুরো অ্যাপ চালু করা (প্রতিটি অ্যাপে একবার)
1. Claude-এর দেওয়া **চালু করার লিংক** (`…/junior-jewels/#/setup/…` ও `…/shining-jewels/#/setup/…`)
   অ্যাডমিন Gmail দিয়ে লগইন করা অবস্থায় খুলুন।
2. অ্যাডমিন প্যানেলে "তালাবদ্ধ অংশ চালু আছে" লেখা এলে কাজ শেষ।

⚠️ চালু করার লিংক কাউকে দেবেন না, এর ভেতরেই চাবি আছে। নিরাপদে রেখে দিন।

## প্রতিদিনের কাজ: ক্রেতা ভর্তি
1. ক্রেতা অ্যাপে "পুরো বই খুলুন" থেকে Gmail দিয়ে লগইন করে পেমেন্ট পাতায় যান (অ্যাপ আর Gmail আগে থেকেই বসানো থাকে)।
2. টাকা মিলিয়ে **অ্যাডমিন প্যানেল** খুলুন → Gmail, নাম, মেয়াদ → **ভর্তি নিশ্চিত করুন**।
   - Junior Jewels: https://englishdoctor.github.io/junior-jewels/#/admin
   - Shining Jewels: https://englishdoctor.github.io/shining-jewels/#/admin
   - দুটি অ্যাপের প্যাকেজ কিনলে দুটি প্যানেলেই একই Gmail ভর্তি করুন।
3. ক্রেতাকে অ্যাপে **"আবার যাচাই করুন"** চাপতে বলুন। পুরো বই সঙ্গে সঙ্গে খুলে যাবে, তাঁর সব ডিভাইসে।

## Firebase-এ কোথায় কী
| কাজ | Junior Jewels | Shining Jewels |
|---|---|---|
| ক্রেতার তালিকা | `jj_enrollments` | `sj_enrollments` |
| খোলার চাবি | `jj_content/key` | `sj_content/key` |
| শিক্ষার্থীর অগ্রগতি | `jj_users` | `sj_users` |
| অ্যাডমিন | `admins` (সব অ্যাপের জন্য একই) | |
