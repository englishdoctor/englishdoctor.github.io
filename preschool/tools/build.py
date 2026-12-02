"""Builds the Pre-School Guide app (englishdoctor.github.io/preschool/) from the book's design canvas.

    PS_LOCK_KEY=<key> python3 -I tools/build.py path/to/canvas/project      # pages + game data + encryption
    node tools/render.js                                                     # cover and page thumbnails
    python3 -I tools/build.py                                                # icons + sw.js only

1. Reads the 100 artboards (`*.dc.html`, order and titles from canvas.json). Each page keeps its exact design:
   its markup becomes a page the app shows scaled to the screen, with tap-to-hear, tracing and stars added.
2. Pulls game data out of the pages: Bangla letters with their word, rhyme and picture, English letters,
   Arabic letters, numbers with their counting picture, and every labelled picture in the book.
3. Writes content/free.json (every page's title and section; the full page only for FREE_PAGES in js/data.js;
   game data limited to the free pages) and locked.enc.json (everything, AES-256-GCM). The key lives in
   Firestore (ps_content/key) and is given to the admin once as the setup link; reuse it on every rebuild.
4. Downloads the book's fonts (Baloo Da 2, Fredoka, Noto Naskh Arabic) so the app works offline.
"""
import base64
import hashlib
import html
import json
import os
import re
import secrets
import sys
import urllib.request

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
SITE = "https://englishdoctor.github.io/preschool/"
LOGO_BLOB = re.compile(r'/_blob/[0-9a-f]{32}')
SECTIONS = [  # (id, first page, last page, name)
    ("start", 1, 5, "শুরুর কথা"), ("bangla", 6, 29, "বাংলা"), ("english", 30, 53, "English"),
    ("math", 54, 75, "গণিত"), ("islam", 76, 94, "ইসলাম শিক্ষা"), ("final", 95, 100, "আমি পারি!"),
]
FONT_CSS = ("https://fonts.googleapis.com/css2?family=Baloo+Da+2:wght@500;700;800"
            "&family=Fredoka:wght@500;600;700&family=Noto+Naskh+Arabic:wght@500;700&display=swap")


def b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def free_pages():
    src = open(os.path.join(APP, "js/data.js"), encoding="utf-8").read()
    body = re.search(r"export const FREE_PAGES = \[([^\]]*)\]", src).group(1)
    return sorted(int(x) for x in re.findall(r"\d+", body))


def plain(s):
    s = re.sub(r"<br\s*/?>", "\n", s)
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def page_markup(src):
    inner = src[src.index("<x-dc>") + 6:src.index("</x-dc>")]
    inner = re.sub(r"<helmet>.*?</helmet>", "", inner, flags=re.S)
    return LOGO_BLOB.sub("img/logo.png", inner).strip()


def section_of(n):
    return next(s for s in SECTIONS if s[1] <= n <= s[2])[0]


# ---- game data ---------------------------------------------------------------------------------
LETTER_BLOCK = re.compile(
    r'<div (?:class="en" )?style="flex:none;width:1\d\dpx;height:1\d\dpx;[^"]*">([^<]+)</div>\s*'
    r'<svg role="img" aria-label="([^"]+)"(.*?)</svg>(.*?)(?=<div style="display:flex;gap:1\dpx(?:;align-items:center)?">)', re.S)


def svg_of(label, rest):
    return f'<svg role="img" aria-label="{label}"{rest}</svg>'


def letters(pages, lo, hi, lang):
    out = []
    for n in range(lo, hi + 1):
        for m in LETTER_BLOCK.finditer(pages[n]["src"]):
            lines = [plain(x) for x in re.findall(r"<div[^>]*>(.*?)</div>", m.group(4), re.S)]
            lines = [l for l in lines if l]
            item = {"n": n, "letter": html.unescape(m.group(1)).strip(), "word": m.group(2), "svg": svg_of(m.group(2), m.group(3))}
            if lang == "bn":
                item["rhyme"] = lines[1] if len(lines) > 1 else ""
            else:
                item["bn"] = lines[1] if len(lines) > 1 else ""
                item["sound"] = next((l for l in lines if l.startswith("Sound")), "")
                item["rhyme"] = lines[-1] if len(lines) > 2 else ""
            out.append(item)
    return out


def arabic(pages):
    out = []
    for n in range(80, 85):
        toks = [t.strip() for t in re.split(r"<[^>]+>", pages[n]["src"]) if t.strip()]
        for i, t in enumerate(toks[:-2]):
            if re.fullmatch(r"[০-৯]+", t) and re.fullmatch(r"[؀-ۿ]", toks[i + 2]):
                out.append({"n": n, "name": toks[i + 1], "letter": toks[i + 2]})
    return out


def numbers(pages):
    out = []
    for n in range(55, 65):
        src = pages[n]["src"]
        digit = plain(re.search(r'width:170px;height:170px;[^"]*">([^<]+)</div>', src).group(1))
        title = plain(re.search(r'font-size:46px;font-weight:800;line-height:1.1">(.*?)</div>', src, re.S).group(1))
        en = plain(re.search(r'<div class="en" style="font-size:30px;[^"]*">(.*?)</div>', src, re.S).group(1))
        sent = plain(re.search(r'font-size:21px;font-weight:600;color:#44403C">(.*?)</div>', src, re.S).group(1))
        cnt = re.search(r'গুনে দেখো: (.*?)</div>(.*?)</div></div>', src, re.S)
        obj = re.search(r'(<svg aria-hidden="true".*?</svg>)', cnt.group(2), re.S).group(1)
        out.append({"n": n, "digit": digit, "bn": title.split("—")[-1].strip(), "en": en, "line": sent, "what": plain(cnt.group(1)), "svg": obj})
    return out


def pictures(pages):
    """Every labelled picture in the book (letters, animals, fruits, family…), first one of each label."""
    out = {}
    for n, p in pages.items():
        for m in re.finditer(r'<svg role="img" aria-label="([^"]+)"(.*?)</svg>', p["src"], re.S):
            label = m.group(1)
            if label not in out and len(label) < 30 and n > 5:
                out[label] = {"n": n, "label": label, "svg": svg_of(label, m.group(2))}
    return list(out.values())


def build_content(project):
    canvas = json.load(open(os.path.join(project, "canvas.json"), encoding="utf-8"))
    pages = {}
    for i, f in enumerate(canvas["order"], 1):
        src = open(os.path.join(project, f), encoding="utf-8").read()
        title = canvas["boards"][f].get("title", f)
        pages[i] = {"n": i, "file": f, "title": re.sub(r"^[০-৯]+\s*", "", title), "section": section_of(i), "src": src}
    full = {
        "pages": [{"n": p["n"], "title": p["title"], "section": p["section"], "html": page_markup(p["src"])} for p in pages.values()],
        "bnLetters": letters(pages, 7, 22, "bn"),
        "enLetters": letters(pages, 31, 43, "en"),
        "arLetters": arabic(pages),
        "numbers": numbers(pages),
        "pictures": pictures(pages),
    }
    free = set(free_pages())
    pub = {
        "pages": [p if p["n"] in free else {k: p[k] for k in ("n", "title", "section")} for p in full["pages"]],
        **{k: [x for x in full[k] if x["n"] in free] for k in ("bnLetters", "enLetters", "arLetters", "numbers", "pictures")},
        "meta": {k: len(full[k]) for k in ("pages", "bnLetters", "enLetters", "arLetters", "numbers", "pictures")},
    }
    full["meta"] = pub["meta"]
    os.makedirs(os.path.join(APP, "content"), exist_ok=True)
    with open(os.path.join(APP, "content/free.json"), "w", encoding="utf-8") as fh:
        json.dump(pub, fh, ensure_ascii=False, separators=(",", ":"))
    key, new = get_key()
    enc = encrypt(full, key)
    with open(os.path.join(APP, "locked.enc.json"), "w") as fh:
        json.dump(enc, fh)
    with open(os.path.join(APP, "tools/.pages.json"), "w", encoding="utf-8") as fh:  # for render.js (not published)
        json.dump(full["pages"], fh, ensure_ascii=False)
    print(f"content: {pub['meta']}; free pages {sorted(free)}; key id {enc['kid']}")
    if new:
        print("NEW KEY. Setup link for the admin (keep it private, open it once while signed in as admin):")
        print(f"  {SITE}#/setup/{key}")


def get_key():
    k = os.environ.get("PS_LOCK_KEY")
    path = os.environ.get("PS_LOCK_KEY_FILE")
    if not k and path and os.path.exists(path):
        k = open(path).read().strip()
    if k:
        return k, False
    k = b64u(secrets.token_bytes(32))
    if path:
        with open(path, "w") as fh:
            fh.write(k)
    return k, True


def encrypt(full, key):
    raw = base64.urlsafe_b64decode(key + "=" * (-len(key) % 4))
    iv = secrets.token_bytes(12)
    ct = AESGCM(raw).encrypt(iv, json.dumps(full, ensure_ascii=False, separators=(",", ":")).encode(), None)
    return {"v": 1, "kid": hashlib.sha256(raw).hexdigest()[:12], "iv": b64u(iv), "ct": base64.b64encode(ct).decode()}


def fonts():
    """The book's fonts, Bengali / Latin / Arabic subsets only, saved next to the app."""
    req = urllib.request.Request(FONT_CSS, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"})
    css = urllib.request.urlopen(req, timeout=30).read().decode()
    out = []
    for block in re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S):
        subset, rule = block
        if subset not in ("bengali", "latin", "arabic"):
            continue
        url = re.search(r"url\((https://[^)]+)\)", rule).group(1)
        name = f"{re.search(r'font-family: .([^;]+).;', rule).group(1).replace(' ', '')}-{re.search(r'font-weight: (\d+)', rule).group(1)}-{subset}.woff2"
        path = os.path.join(APP, "fonts", name)
        if not os.path.exists(path):
            with open(path, "wb") as fh:
                fh.write(urllib.request.urlopen(url, timeout=30).read())
        out.append(rule.replace(url, f"../fonts/{name}"))
    with open(os.path.join(APP, "css/fonts.css"), "w") as fh:
        fh.write("/* The book's fonts (Google Fonts, SIL Open Font License), saved for offline use by tools/build.py */\n" + "\n".join(out) + "\n")
    print(f"fonts: {len(out)} files")


def draw_icon(size, scale, rounded):
    """A yellow sun over a rainbow on the book's cream, like the cover."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22) if rounded else 0, fill=(255, 246, 219, 255))
    k = s * scale
    cx, cy = s / 2, s / 2 + 0.16 * k
    for i, col in enumerate([(255, 62, 138), (255, 138, 31), (255, 210, 63), (61, 220, 132), (59, 184, 255), (139, 92, 246)]):
        r = 0.42 * k - i * 0.055 * k
        d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=col + (255,))
    r = 0.42 * k - 6 * 0.055 * k
    d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=(255, 246, 219, 255))
    d.rectangle([cx - 0.46 * k, cy, cx + 0.46 * k, cy + 0.2 * k], fill=(74, 222, 128, 255))
    sr = 0.11 * k
    d.ellipse([cx - sr, cy - 0.27 * k - sr, cx + sr, cy - 0.27 * k + sr], fill=(255, 210, 63, 255), outline=(255, 176, 0, 255), width=max(2, int(s * 0.01)))
    return img.resize((size, size), Image.LANCZOS)


def icons():
    out = os.path.join(APP, "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192, 0.95, True).save(os.path.join(out, "icon-192.png"))
    draw_icon(512, 0.95, True).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, 0.7, False).save(os.path.join(out, "maskable-512.png"))
    draw_icon(180, 0.85, False).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))


def service_worker():
    files = ["./", "index.html", "manifest.webmanifest", "firebase-config.js", "locked.enc.json"]
    for folder in ("css", "js", "content", "fonts", "icons", "img"):
        for dirpath, _, names in os.walk(os.path.join(APP, folder)):
            for n in sorted(names):
                files.append(os.path.relpath(os.path.join(dirpath, n), APP).replace(os.sep, "/"))
    h = hashlib.sha256()
    for f in files[1:]:
        with open(os.path.join(APP, f), "rb") as fh:
            h.update(f.encode() + fh.read())
    sw = open(os.path.join(APP, "sw.template.js"), encoding="utf-8").read()
    sw = sw.replace("'__VERSION__'", json.dumps(h.hexdigest()[:12])).replace("__FILES__", json.dumps(files, indent=1))
    with open(os.path.join(APP, "sw.js"), "w", encoding="utf-8") as fh:
        fh.write(sw)
    print(f"sw.js: {len(files)} files, version {h.hexdigest()[:12]}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        build_content(sys.argv[1])
        fonts()
    icons()
    service_worker()
