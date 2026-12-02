// Renders the cover (app + website) and a small thumbnail of every page from tools/.pages.json.
//   node tools/render.js        (after tools/build.py has read the canvas)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const APP = path.dirname(__dirname);
const pages = JSON.parse(fs.readFileSync(path.join(APP, 'tools/.pages.json'), 'utf8'));
const fontsCss = fs.readFileSync(path.join(APP, 'css/fonts.css'), 'utf8').replaceAll('../fonts/', `file://${APP}/fonts/`);
const doc = (html) => `<!doctype html><html><head><meta charset="utf-8"><style>${fontsCss}
body{margin:0}.en{font-family:Fredoka,sans-serif}.ar{font-family:'Noto Naskh Arabic',serif}</style></head>
<body>${html.replaceAll('img/logo.png', `file://${APP}/img/logo.png`)}</body></html>`;
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 794, height: 1123 } });
  const out = path.join(APP, 'tools/.render');
  fs.mkdirSync(out, { recursive: true });
  for (const p of pages) {
    const f = path.join(out, `p${p.n}.html`);
    fs.writeFileSync(f, doc(p.html));
    await page.goto(`file://${f}`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, `p${String(p.n).padStart(3, '0')}.png`) });
  }
  await b.close();
  console.log(`rendered ${pages.length} pages`);
})();
