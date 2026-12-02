"""Reads the "Successful Interview Preparation · 7-Day Course" class deck (.pptx) into structured content.

Every slide becomes one dict with a `kind` that the app knows how to show and practise:
cover (start of a day), activity, qa (question + what the board wants + model answer), ws (weak vs strong
answer), dialog (board/candidate), qlist (question bank), hack, table, list, compare, expect, points, text.
Trainer-only slides (class plan, end of day) are left out.
"""
import json
import re
import sys

from pptx import Presentation

BN_RE = re.compile(r"[ঀ-৿]")


def is_bn(s):
    letters = [c for c in s if c.isalpha()]
    return bool(letters) and sum(1 for c in letters if BN_RE.match(c)) / len(letters) > 0.15


def cell(s):
    """'English | বাংলা' cells become {en, bn}; one-language cells fill the matching side."""
    s = s.strip().replace("\n", " ")
    if " | " in s:
        a, b = s.split(" | ", 1)
        return {"en": a.strip(), "bn": b.strip()}
    return {"bn": s} if is_bn(s) else {"en": s}


def slide_items(slide):
    texts, tables = [], []

    def walk(sh):
        if sh.shape_type == 6:
            for c in sh.shapes:
                walk(c)
            return
        if getattr(sh, "has_table", False) and sh.has_table:
            tables.append([[c.text for c in r.cells] for r in sh.table.rows])
            return
        if sh.has_text_frame:
            if sh.is_placeholder and sh.placeholder_format.type is not None and "SLIDE_NUMBER" in str(sh.placeholder_format.type):
                return
            for p in sh.text_frame.paragraphs:
                t = p.text.strip()
                if t:
                    texts.append(t)

    for sh in slide.shapes:
        walk(sh)
    if texts and re.fullmatch(r"\d+", texts[-1]):
        texts = texts[:-1]
    return texts, tables


def pairs(lines):
    """[en, bn, en, bn…] → [{en, bn}], tolerating a missing translation."""
    out, i = [], 0
    while i < len(lines):
        a = lines[i]
        if not is_bn(a) and i + 1 < len(lines) and is_bn(lines[i + 1]):
            out.append({"en": a, "bn": lines[i + 1]})
            i += 2
        else:
            out.append({"bn": a} if is_bn(a) else {"en": a})
            i += 1
    return out


def numbered(lines):
    items, cur = [], None
    for t in lines:
        if re.fullmatch(r"\d{1,2}", t):
            cur = []
            items.append(cur)
        elif cur is not None:
            cur.append(t)
    out = []
    for it in items:
        p = pairs(it)
        out.append(p[0] if len(p) == 1 else {"en": " ".join(x.get("en", "") for x in p).strip(), "bn": " ".join(x.get("bn", "") for x in p).strip()})
    return out


def classify(title, bn, body, tables):
    joined = "\n".join(body)
    if title.startswith("Interview Hack"):
        how = next((t for t in body if t.startswith("কীভাবে প্রয়োগ করবেন")), "")
        rest = [t for t in body if t != how]
        return {"kind": "hack", "rule": rest[0] if rest else "", "why": " ".join(rest[1:]),
                "how": how.split(":", 1)[-1].strip()}
    if "ACTIVITY" in body:
        k = body.index("ACTIVITY")
        mins = next((t for t in body[:k] if re.fullmatch(r"\d+", t)), "")
        return {"kind": "activity", "min": int(mins) if mins else 0, "steps": numbered(body[k + 1:])}
    if "MODEL ANSWER" in body:
        k = body.index("MODEL ANSWER")
        head = body[:k]
        wants = next((t for t in head if t.startswith("বোর্ড জানতে চায়")), "")
        qs = [t for t in head if t != wants]
        return {"kind": "qa", "q": qs[0] if qs else "", "alt": qs[1] if len(qs) > 1 else "",
                "wants": wants.split(":", 1)[-1].strip(), "answer": " ".join(body[k + 1:]).strip().strip('"“”')}
    if any(t.startswith("Q: ") for t in body) and any("Weak" in t for t in body):
        q = next(t for t in body if t.startswith("Q: "))[3:]
        wi = next(i for i, t in enumerate(body) if "Weak" in t and "|" in t)
        si = next(i for i, t in enumerate(body) if "Strong" in t and "|" in t)
        weak, strong = body[wi + 1:si], body[si + 1:]
        return {"kind": "ws", "q": q, "weak": weak[0].strip('"“”') if weak else "", "weakWhy": " ".join(weak[1:]),
                "strong": strong[0].strip('"“”') if strong else "", "strongWhy": " ".join(strong[1:])}
    if "Board" in body and "Candidate" in body:
        turns, who, buf = [], None, []
        for t in body:
            if t in ("Board", "Candidate"):
                if who:
                    turns.append({"who": who, **_merge(pairs(buf))})
                who, buf = t, []
            else:
                buf.append(t)
        if who:
            turns.append({"who": who, **_merge(pairs(buf))})
        return {"kind": "dialog", "turns": turns}
    if any(re.fullmatch(r"Q\d+", t) for t in body):
        items, cur = [], None
        for t in body:
            if re.fullmatch(r"Q\d+", t):
                cur = []
                items.append(cur)
            elif cur is not None:
                cur.append(t)
        return {"kind": "qlist", "items": [_merge(pairs(it)) for it in items]}
    if tables:
        rows = tables[0]
        return {"kind": "table", "head": [cell(c) for c in rows[0]], "rows": [[cell(c) for c in r] for r in rows[1:]],
                "note": [t for t in body]}
    if any(re.fullmatch(r"\d{1,2}", t) for t in body[:2]) or (body and "|" in body[0] and len(body) > 1 and re.fullmatch(r"\d{1,2}", body[1])):
        head = cell(body[0]) if body and "|" in body[0] else None
        return {"kind": "list", "head": head, "items": numbered(body)}
    heads = [i for i, t in enumerate(body) if "|" in t and len(t) < 80]
    if len(heads) == 2 and heads[0] == 0:
        cols = []
        for a, b in ((heads[0], heads[1]), (heads[1], len(body))):
            cols.append({"head": cell(body[a]), "items": pairs(body[a + 1:b])})
        return {"kind": "compare", "cols": cols}
    if len(heads) == 1 and heads[0] == 0:
        tip = next((t for t in body if t.startswith("টিপস")), "")
        items = [t for t in body[1:] if t != tip]
        return {"kind": "expect", "head": cell(body[0]), "items": items, "tip": tip.split(":", 1)[-1].strip()}
    p = pairs(body)
    if len(p) >= 2 and all("en" in x and "bn" in x for x in p) and all(len(x["en"]) < 70 for x in p):
        return {"kind": "points", "items": p}
    return {"kind": "text", "paras": body}


def _merge(p):
    return {"en": " ".join(x.get("en", "") for x in p).strip(), "bn": " ".join(x.get("bn", "") for x in p).strip()}


def parse(path):
    prs = Presentation(path)
    days, day = [], None
    for n, slide in enumerate(prs.slides, 1):
        texts, tables = slide_items(slide)
        if not texts:
            continue
        title = texts[0]
        if title.startswith("Successful Interview Preparation"):
            m = re.search(r"DAY (\d+)", texts[1])
            day = {"n": int(m.group(1)), "en": texts[3], "bn": texts[4], "slides": []}
            days.append(day)
            continue
        if title.startswith("End of Day") or title.startswith("Today's Class Plan"):
            continue
        bn = texts[1] if len(texts) > 1 and is_bn(texts[1]) else ""
        body = texts[2:] if bn else texts[1:]
        if title.startswith("Interview Hack"):
            bn, body = "ইন্টারভিউ হ্যাক", texts[1:]
        s = {"n": n, "title": title, "bn": bn, **classify(title, bn, body, tables)}
        day["slides"].append(s)
    return {"days": days}


if __name__ == "__main__":
    d = parse(sys.argv[1])
    json.dump(d, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
    import collections
    c = collections.Counter(s["kind"] for day in d["days"] for s in day["slides"])
    print(len(d["days"]), "days", sum(len(x["slides"]) for x in d["days"]), "slides", dict(c))
