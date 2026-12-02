"""Builds the Nut Bolt web app (englishdoctor.github.io/nutbolt/) from the book's class deck.

    NUT_LOCK_KEY=<key> python3 -I tools/build.py path/to/book.pptx

1. Reads the deck (tools/parse_pptx.py): 10 chapters, 78 lessons, 390 phrases, examples, tips
   and the mega revision.
2. Writes content/free.json: every chapter and lesson title, and the full text of the free lessons
   only (FREE_LESSONS in js/data.js). This is the only content readable without buying.
3. Encrypts the whole book with AES-256-GCM into locked.enc.json. The key is never committed: it
   lives in Firestore (nut_content/key, readable only by enrolled buyers and admins) and is given
   to the admin once as the setup link. Pass the same key on every rebuild (NUT_LOCK_KEY, or a file
   named by NUT_LOCK_KEY_FILE); without one a new key is made and the setup link must be opened again.
4. Draws the icons, makes the cover image and writes sw.js with a new version.

Without the .pptx path only step 4 runs.
"""
import base64
import hashlib
import json
import os
import re
import secrets
import sys

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from parse_pptx import parse  # noqa: E402

SITE = "https://englishdoctor.github.io/nutbolt/"
BLUE = (13, 71, 201)
NAVY = (10, 42, 107)
GOLD = (255, 193, 7)


def b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def free_lessons():
    src = open(os.path.join(APP, "js/data.js"), encoding="utf-8").read()
    m = re.search(r"export const FREE_LESSONS = \[([^\]]*)\]", src)
    return [int(x) for x in re.findall(r"\d+", m.group(1))]


def with_mega(book):
    """Mega revision items are Bangla prompts; attach the phrase each one asks for."""
    by_bn = {}
    for l in book["lessons"]:
        for i, p in enumerate(l["phrases"]):
            by_bn.setdefault(p["bn"], f"{l['n']}.{i}")
    missing = [m for m in book["mega"] if m not in by_bn]
    if missing:
        raise SystemExit(f"mega revision items without a phrase: {missing}")
    book["mega"] = [by_bn[m] for m in book["mega"]]
    return book


def free_part(book, free):
    keep = set(free)
    lessons = [l if l["n"] in keep else {"n": l["n"], "ch": l["ch"], "topic": l["topic"], "stub": True} for l in book["lessons"]]
    return {"chapters": book["chapters"], "lessons": lessons, "mega": [], "megaCount": len(book["mega"])}


def get_key():
    k = os.environ.get("NUT_LOCK_KEY")
    path = os.environ.get("NUT_LOCK_KEY_FILE")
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
    kid = hashlib.sha256(raw).hexdigest()[:12]
    return {"v": 1, "kid": kid, "iv": b64u(iv), "ct": base64.b64encode(ct).decode()}


def build_content(pptx):
    book = with_mega(parse(pptx))
    free = free_lessons()
    os.makedirs(os.path.join(APP, "content"), exist_ok=True)
    with open(os.path.join(APP, "content/free.json"), "w", encoding="utf-8") as fh:
        json.dump(free_part(book, free), fh, ensure_ascii=False, separators=(",", ":"))
    key, new = get_key()
    enc = encrypt(book, key)
    with open(os.path.join(APP, "locked.enc.json"), "w") as fh:
        json.dump(enc, fh)
    n = sum(len(l["phrases"]) for l in book["lessons"])
    print(f"content: {len(book['lessons'])} lessons, {n} phrases; free lessons {free}; key id {enc['kid']}")
    if new:
        print("NEW KEY. Setup link for the admin (keep it private, open it once while signed in as admin):")
        print(f"  {SITE}#/setup/{key}")


# ---- icons: a yellow hex nut and bolt on the book's royal-blue tile -----------------------------

def hexagon(cx, cy, r, rot=0.0):
    import math
    return [(cx + r * math.cos(math.radians(60 * i + rot)), cy + r * math.sin(math.radians(60 * i + rot))) for i in range(6)]


def draw_icon(size, scale, rounded):
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    bg = Image.new("RGBA", (s, s))
    g = ImageDraw.Draw(bg)
    for y in range(s):  # diagonal-ish vertical gradient, navy → royal blue
        t = y / s
        g.line([(0, y), (s, y)], fill=tuple(int(NAVY[i] + (BLUE[i] - NAVY[i]) * (1 - t)) for i in range(3)) + (255,))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22) if rounded else 0, fill=255)
    img.paste(bg, (0, 0), mask)
    d = ImageDraw.Draw(img)
    k = s * scale
    cx, cy = s / 2, s / 2
    # bolt: a slanted shaft with a hex head, behind the nut
    import math
    ang = math.radians(-35)
    dx, dy = math.cos(ang), math.sin(ang)
    px, py = -dy, dx
    w = 0.085 * k
    x0, y0 = cx - 0.30 * k * dx, cy - 0.30 * k * dy
    x1, y1 = cx + 0.34 * k * dx, cy + 0.34 * k * dy
    shaft = [(x0 + px * w, y0 + py * w), (x1 + px * w, y1 + py * w), (x1 - px * w, y1 - py * w), (x0 - px * w, y0 - py * w)]
    d.polygon(shaft, fill=(255, 255, 255, 235))
    for i in range(1, 6):  # thread lines
        tx, ty = x0 + (x1 - x0) * (0.35 + i * 0.11), y0 + (y1 - y0) * (0.35 + i * 0.11)
        d.line([(tx + px * w, ty + py * w), (tx - px * w, ty - py * w)], fill=(170, 190, 230, 255), width=max(2, int(s * 0.008)))
    d.polygon(hexagon(x0, y0, 0.16 * k, 15), fill=(255, 255, 255, 255))
    # nut
    d.polygon(hexagon(cx + 0.02 * k, cy + 0.02 * k, 0.27 * k, 0), fill=(200, 140, 0, 255))
    d.polygon(hexagon(cx, cy, 0.27 * k, 0), fill=GOLD + (255,))
    r = 0.115 * k
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=NAVY + (255,))
    r2 = 0.075 * k
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=BLUE + (255,))
    return img.resize((size, size), Image.LANCZOS)


def icons():
    out = os.path.join(APP, "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192, 0.95, True).save(os.path.join(out, "icon-192.png"))
    draw_icon(512, 0.95, True).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, 0.68, False).save(os.path.join(out, "maskable-512.png"))
    draw_icon(180, 0.85, False).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))


def cover(pptx):
    """The 3-D book cover from the first slide, small enough for phones."""
    import zipfile
    with zipfile.ZipFile(pptx) as z:
        rels = z.read("ppt/slides/_rels/slide1.xml.rels").decode()
        media = re.search(r'Target="\.\./media/([^"]+)"', rels).group(1)
        with z.open(f"ppt/media/{media}") as fh:
            im = Image.open(fh).convert("RGBA")
    im.thumbnail((480, 576), Image.LANCZOS)
    os.makedirs(os.path.join(APP, "img"), exist_ok=True)
    im.save(os.path.join(APP, "img/cover.webp"), "WEBP", quality=82, method=6)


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
    with open(os.path.join(APP, "sw.template.js"), encoding="utf-8") as fh:
        sw = fh.read()
    sw = sw.replace("'__VERSION__'", json.dumps(h.hexdigest()[:12])).replace("__FILES__", json.dumps(files, indent=1))
    with open(os.path.join(APP, "sw.js"), "w", encoding="utf-8") as fh:
        fh.write(sw)
    print(f"sw.js: {len(files)} files, version {h.hexdigest()[:12]}")


if __name__ == "__main__":
    pptx = sys.argv[1] if len(sys.argv) > 1 else None
    if pptx:
        build_content(pptx)
        cover(pptx)
    icons()
    service_worker()
