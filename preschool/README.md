# প্রি স্কুল গাইড — web app (PWA)

The app version of the 100-page Pre-School Guide by Shahjalal Sultanate (English Doctor), for play, nursery and KG.
Every page is shown exactly as designed (its own markup, fonts and pictures), scaled to the screen, and made
interactive: tap any word, letter or picture to hear it (Bangla, English or Arabic voice), tap a dashed "লিখি" box
to trace the letter with a finger (the app checks the tracing), tap "আমি পেরেছি!" to earn the page's stars; swipe
between pages. Games built from the book's own letters, pictures and numbers: listen and find, picture to letter,
counting, memory pairs, colours and addition. Star chart, badges and a named certificate. A grown-up gate guards
the parents' page (progress, buying, account, settings). Works offline; installs on phones, tablets and computers.

Live at https://englishdoctor.github.io/preschool/.

## Build

    PS_LOCK_KEY=<key> python3 -I tools/build.py path/to/canvas/project   # pages, game data, encryption, fonts
    node tools/render.js                                                  # cover and page thumbnails (Playwright)
    python3 -I tools/build.py                                             # icons and sw.js

`path/to/canvas/project` holds the design canvas's `canvas.json` and its 100 `*.dc.html` artboards.
Free pages: `js/data.js` → `FREE_PAGES`. Locking works like the other English Doctor apps (same Firebase project;
`ps_enrollments`, `ps_content/key`, `ps_users`). Setup and daily steps: [FIREBASE_SETUP.md](FIREBASE_SETUP.md).
