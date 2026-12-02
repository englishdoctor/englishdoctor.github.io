"""Builds the Successful Interview Preparation app (englishdoctor.github.io/interview/) from the class deck.

    IV_LOCK_KEY=<key> python3 -I tools/build.py path/to/course.pptx path/to/cover.jpg

1. Reads the deck (tools/parse_pptx.py): 7 days of slides, and gathers every interview question into one
   question bank (model answers, what the board wants, sector, mock interviews, hot-seat questions).
2. Writes content/free.json: Day 1 in full, the free questions (FREE_SLIDES in js/data.js), and only the
   titles of everything else. This is the only content readable without buying.
3. Encrypts the whole course with AES-256-GCM into locked.enc.json. The key lives in Firestore
   (iv_content/key, readable only by enrolled buyers and admins) and is given to the admin once as the setup
   link. Pass the same key on every rebuild (IV_LOCK_KEY, or a file named by IV_LOCK_KEY_FILE).
4. Makes the cover (app and website), draws the icons and writes sw.js with a new version.
"""
import base64
import hashlib
import json
import math
import os
import re
import secrets
import sys

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
SITE_ROOT = os.path.dirname(APP)
sys.path.insert(0, HERE)
from parse_pptx import parse  # noqa: E402

SITE = "https://englishdoctor.github.io/interview/"
NAVY = (14, 42, 84)
NAVY2 = (8, 23, 51)
GOLD = (242, 169, 59)

QA_CATS = {
    "Common HR Question": "hr", "Stress Question": "stress", "STAR in Action": "hr",
    "Name Question": "viva", "District Question": "viva", "Subject Question": "viva", "History Question": "viva",
    "Bank Viva Question": "viva", "Sensitive Question": "viva", "Situation Question": "viva", "Ethics Question": "viva",
    "Model Answer: Government Viva": "viva",
}


def b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def free_config():
    src = open(os.path.join(APP, "js/data.js"), encoding="utf-8").read()
    days = [int(x) for x in re.findall(r"\d+", re.search(r"export const FREE_DAYS = \[([^\]]*)\]", src).group(1))]
    slides = [int(x) for x in re.findall(r"\d+", re.search(r"export const FREE_SLIDES = \[([^\]]*)\]", src).group(1))]
    return days, slides


def questions(book):
    """One list of practice questions from every kind of slide that asks one."""
    out = []

    def add(**q):
        q.setdefault("alt", "")
        q.setdefault("wants", "")
        q.setdefault("answer", "")
        out.append(q)

    for day in book["days"]:
        sector = ""
        for s in day["slides"]:
            n, d, t = s["n"], day["n"], s["title"]
            if s["kind"] == "expect":
                sector = s["title"]
            if s["kind"] == "qa":
                cat = QA_CATS.get(t, "sector" if t.startswith("Model Answer") else "hr")
                add(id=f"s{n}", n=n, day=d, cat=cat, sector=sector if cat == "sector" else "", q=s["q"], alt=s["alt"],
                    wants=s["wants"], answer=s["answer"])
            elif s["kind"] == "ws":
                add(id=f"s{n}", n=n, day=d, cat="hr", sector="", q=s["q"], answer=s["strong"], wants=s["strongWhy"], weak=s["weak"])
            elif s["kind"] == "dialog" and t.startswith("Demo Mock"):
                turns = s["turns"]
                for i in range(0, len(turns) - 1, 2):
                    if turns[i]["who"] == "Board":
                        add(id=f"s{n}.{i}", n=n, day=d, cat="mock", sector=t.split(":", 1)[1].strip(), q=turns[i]["en"],
                            alt=turns[i]["bn"], answer=turns[i + 1]["en"], answerBn=turns[i + 1]["bn"])
            elif s["kind"] == "qlist":
                for i, it in enumerate(s["items"]):
                    add(id=f"s{n}.{i}", n=n, day=d, cat="hotseat", sector="", q=it["en"], alt=it["bn"])
            elif s["kind"] == "list" and s.get("head") and s["head"].get("en") == "Sample questions":
                for i, it in enumerate(s["items"]):
                    add(id=f"s{n}.{i}", n=n, day=d, cat="sector", sector=sector, q=it.get("en", ""), alt=it.get("bn", ""))
            elif s["kind"] == "table" and t.startswith("JD Keyword"):
                for i, r in enumerate(s["rows"]):
                    add(id=f"s{n}.{i}", n=n, day=d, cat="jd", sector="Territory Sales Officer", q=r[-1].get("en", ""),
                        alt="", wants=f"JD: {r[0].get('en', '')}")
    # A sample question that has a model answer on the next slide shows only once, with the answer.
    answered = {q["q"].strip().lower() for q in out if q["answer"]}
    out = [q for q in out if q["answer"] or q["q"].strip().lower() not in answered]
    return out


def free_part(book, free_days, free_slides):
    keep = set(free_slides)
    days = []
    for day in book["days"]:
        if day["n"] in free_days:
            days.append(day)
            continue
        days.append({**day, "slides": [s if s["n"] in keep else {"n": s["n"], "title": s["title"], "bn": s["bn"], "kind": s["kind"], "stub": True}
                                        for s in day["slides"]]})
    qs = book["questions"]
    free_q = [q for q in qs if q["day"] in free_days or q["n"] in keep]
    return {"days": days, "questions": free_q, "meta": book["meta"]}


def get_key():
    k = os.environ.get("IV_LOCK_KEY")
    path = os.environ.get("IV_LOCK_KEY_FILE")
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


def build_content(pptx):
    book = parse(pptx)
    book["questions"] = questions(book)
    qs = book["questions"]
    book["meta"] = {
        "questions": len(qs), "answers": sum(1 for q in qs if q["answer"]), "slides": sum(len(d["slides"]) for d in book["days"]),
        "hacks": sum(1 for d in book["days"] for s in d["slides"] if s["kind"] == "hack"),
        "sectors": len({q["sector"] for q in qs if q["cat"] == "sector"}),
    }
    free_days, free_slides = free_config()
    os.makedirs(os.path.join(APP, "content"), exist_ok=True)
    with open(os.path.join(APP, "content/free.json"), "w", encoding="utf-8") as fh:
        json.dump(free_part(book, free_days, free_slides), fh, ensure_ascii=False, separators=(",", ":"))
    key, new = get_key()
    enc = encrypt(book, key)
    with open(os.path.join(APP, "locked.enc.json"), "w") as fh:
        json.dump(enc, fh)
    print(f"content: {book['meta']}; free days {free_days} + slides {free_slides}; key id {enc['kid']}")
    if new:
        print("NEW KEY. Setup link for the admin (keep it private, open it once while signed in as admin):")
        print(f"  {SITE}#/setup/{key}")


def cover(path):
    im = Image.open(path).convert("RGB")
    a = im.copy()
    a.thumbnail((480, 742), Image.LANCZOS)
    os.makedirs(os.path.join(APP, "img"), exist_ok=True)
    a.save(os.path.join(APP, "img/cover.webp"), "WEBP", quality=84, method=6)
    w = im.copy()
    w.thumbnail((640, 990), Image.LANCZOS)
    w.save(os.path.join(SITE_ROOT, "assets/books/interview.jpg"), "JPEG", quality=84, optimize=True, progressive=True)


def draw_icon(size, scale, rounded):
    """A gold speech bubble with a tick on the cover's navy: "answer with confidence"."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    bg = Image.new("RGBA", (s, s))
    g = ImageDraw.Draw(bg)
    for y in range(s):
        t = y / s
        g.line([(0, y), (s, y)], fill=tuple(int(NAVY[i] + (NAVY2[i] - NAVY[i]) * t) for i in range(3)) + (255,))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22) if rounded else 0, fill=255)
    img.paste(bg, (0, 0), mask)
    d = ImageDraw.Draw(img)
    k = s * scale
    cx, cy = s / 2, s / 2 - 0.03 * k
    w, h = 0.62 * k, 0.46 * k
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=int(0.12 * k), fill=GOLD + (255,))
    d.polygon([(cx - 0.16 * k, cy + h / 2 - 2), (cx - 0.02 * k, cy + h / 2 - 2), (cx - 0.2 * k, cy + h / 2 + 0.14 * k)], fill=GOLD + (255,))
    lw = max(4, int(0.07 * k))
    d.line([(cx - 0.15 * k, cy + 0.0 * k), (cx - 0.04 * k, cy + 0.1 * k), (cx + 0.17 * k, cy - 0.11 * k)], fill=NAVY + (255,), width=lw, joint="curve")
    for x, y in ((cx - 0.15 * k, cy), (cx + 0.17 * k, cy - 0.11 * k)):
        d.ellipse([x - lw / 2, y - lw / 2, x + lw / 2, y + lw / 2], fill=NAVY + (255,))
    return img.resize((size, size), Image.LANCZOS)


def icons():
    out = os.path.join(APP, "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192, 0.95, True).save(os.path.join(out, "icon-192.png"))
    draw_icon(512, 0.95, True).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, 0.68, False).save(os.path.join(out, "maskable-512.png"))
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
    if len(sys.argv) > 2:
        cover(sys.argv[2])
    icons()
    service_worker()
