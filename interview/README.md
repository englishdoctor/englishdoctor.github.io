# Successful Interview Preparation — web app (PWA)

The app version of the 7-Day Premium Course Book by Shahjalal Sultanate (English Doctor), made from the class deck:
7 days, every slide turned into something to read, hear or do (model answers with "what the board wants", weak vs
strong answers, board–candidate dialogues, do's and don'ts, key terms, interview hacks, timed activities, homework),
an end-of-day quiz built from each day's slides, and a course certificate.

Practice: an interview simulator (the board asks aloud, you record your answer, play it back, check it and compare it
with the model answer), a question bank of every question in the course (HR, stress, viva & Bangladesh, 11 sectors,
hot seat, JD questions, mock interviews), and full mock interviews from entry to exit with the 50-mark scorecard.
Tools: pitch builder with the Third Take recorder, box breathing, SWOT, STAR story builder, 3-3-3 notes, one-minute
district card, checklists, thank-you email, phrases and key terms, the 7 interview hacks. Interview countdown and an
interview-readiness score on the home screen. Works offline; installs on Android, iPhone/iPad, Windows and Mac.

Live at https://englishdoctor.github.io/interview/ (served from this website repository by GitHub Pages).

## Build

    IV_LOCK_KEY=<key> python3 -I tools/build.py path/to/course.pptx path/to/cover.jpg
    python3 -m http.server 8772            # open http://localhost:8772

Writes `content/free.json` (Day 1 and the free questions, titles of everything else), `locked.enc.json` (the whole
course, AES-256-GCM), the cover (`img/cover.webp` and the website's `assets/books/interview.jpg`), icons and `sw.js`.
Use the same key on every build; it is the last part of the admin's setup link and is never committed.

## Free version, login and unlocking

`js/data.js` → `FREE_DAYS`, `FREE_SLIDES` and `SALES`. Everything else needs a buyer's account, exactly like the other
English Doctor apps, in the same Firebase project: Google login → `iv_enrollments/{gmail}` (set by the admin at
`#/admin`) → the key in `iv_content/key` → the whole course opens, also offline. "Unlock" buttons open the website's
payment section with `?book=ivapp`. Setup and daily steps: [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Files

- `js/core.js` store, router, speech, recording · `js/data.js` content, free lists, prices · `js/cloud.js` login, unlock, sync
- `js/screens.js` welcome, home, profile · `js/course.js` days, slide reader, day quiz, certificate
- `js/practice.js` simulator, question bank, mock interview · `js/tools.js` tools · `js/lock.js` buying · `js/admin.js` admin
- `tools/parse_pptx.py` reads the deck · `tools/build.py` builds everything
