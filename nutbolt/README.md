# স্পোকেন ইংলিশের নাট বল্টু — web app (PWA)

The app version of the book by Shahjalal Saltanat (English Doctor): 10 chapters, 78 lessons, 390 phrases with
Bangla pronunciation, 390 example sentences, 78 tips and the 48-question mega revision. Each lesson follows the
book's four steps: দেখো (phrases, listen), বলো (say each phrase 3 times, checked with the microphone),
ব্যবহার করো (examples, sentence builder, your own sentence) and নিজে বলো (a 10-question quiz with stars).
Practice: spaced daily review (1-3-7-30 days), a 60-second speed round, listening, speaking, sentence building
and the mega revision. Works offline and installs on Android, iPhone/iPad, Windows and Mac.

Live at https://englishdoctor.github.io/nutbolt/ (served from this website repository by GitHub Pages).
Plain HTML, CSS and JavaScript modules, no framework or build step for the page itself.

## Build

    NUT_LOCK_KEY=<key> python3 -I tools/build.py path/to/book.pptx
    python3 -m http.server 8765            # open http://localhost:8765

The build reads the class deck (.pptx), writes `content/free.json` (titles of every lesson and the full text of
the free lessons) and `locked.enc.json` (the whole book, AES-256-GCM encrypted), makes the cover and icons and
gives `sw.js` a new version. Use the same key on every build; it is the last part of the admin's setup link and
is never committed. Needs `python-pptx`, `cryptography` and `Pillow`.

## Free version, login and unlocking

`js/data.js` → `FREE_LESSONS` lists the 11 open lessons and `SALES` the price. Everything else needs a buyer's
account, exactly like the Password to English and Vocabsolution apps and in the same Firebase project:
Google login → `nut_enrollments/{gmail}` (set by the admin at `#/admin` after payment) → the key in
`nut_content/key` → the whole book opens, also offline. "Unlock" buttons open the website's payment section with
`?book=nutapp` and the login Gmail filled in. Setup and daily steps: [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Files

- `index.html`, `manifest.webmanifest`, `sw.js` (generated from `sw.template.js`), `firebase-config.js`
- `js/core.js` store, router, speech · `js/data.js` content, free list, prices · `js/cloud.js` login, unlock, sync
- `js/screens.js` home, chapters, search, profile · `js/lesson.js` the four lesson steps · `js/practice.js` practice modes
- `js/lock.js` buying · `js/admin.js` admin panel and one-time setup · `js/ui.js` shared parts · `css/app.css`
- `tools/parse_pptx.py` reads the deck · `tools/build.py` builds everything
