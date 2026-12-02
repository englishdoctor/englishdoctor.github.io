"""Reads the "স্পোকেন ইংলিশের নাট বল্টু" class deck (.pptx) into structured content.

Each lesson is three slides: phrases (ধাপ ১), examples (ধাপ ২), quiz and tip (ধাপ ৩).
Words highlighted in yellow in the deck are wrapped in {…} so the app can highlight them too.
"""
import json, re, sys
from pptx import Presentation
from pptx.oxml.ns import qn

BN = str.maketrans('০১২৩৪৫৬৭৮৯', '0123456789')

def para_text(p):
    out = ''
    for r in p.runs:
        hl = r._r.find(qn('a:rPr'))
        is_hl = hl is not None and hl.find(qn('a:highlight')) is not None
        t = r.text
        if is_hl and t.strip():
            lead = t[:len(t) - len(t.lstrip())]; trail = t[len(t.rstrip()):]
            out += lead + '{' + t.strip() + '}' + trail
        else:
            out += t
    return out.replace('}{', '').replace('} {', ' ')

def texts(slide):
    res = []
    def walk(sh):
        if sh.shape_type == 6:
            for c in sh.shapes: walk(c)
            return
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                t = para_text(p).strip()
                if t: res.append(t)
    for sh in slide.shapes: walk(sh)
    return res

def parse(path):
    prs = Presentation(path)
    slides = [texts(s) for s in prs.slides]
    plain = lambda s: s.replace('{', '').replace('}', '')
    isnum = lambda s: re.fullmatch(r'[০-৯]+', plain(s)) is not None

    chapters, lessons = [], []
    cur = None
    for i, T in enumerate(slides, 1):
        h = plain(T[0])
        if h == 'অধ্যায়' and len(T) > 3:
            # chapter intro: অধ্যায়, n, titleBn, titleEn, blurb, 'এক ঝলক • ...', previews..., 1..10, page
            n = int(plain(T[1]).translate(BN))
            blurb = plain(T[4])
            prev = [plain(x) for x in T[6:] if '→' in x]
            cur = {'n': n, 'bn': plain(T[2]), 'en': plain(T[3]), 'blurb': blurb, 'glance': plain(T[5]),
                   'preview': [[a.strip() for a in x.split('→')] for x in prev], 'lessons': []}
            chapters.append(cur)
            continue
        m = re.match(r'অধ্যায় ([০-৯]+)\s+•\s+পাঠ ([০-৯]+)/৭৮\s+•\s+ধাপ ([০-৯]):', h)
        if not m:
            continue
        ln = int(m.group(2).translate(BN)); step = int(m.group(3).translate(BN))
        body = T[1:]
        if body and isnum(body[-1]): body = body[:-1]
        if step == 1:
            L = {'n': ln, 'ch': cur['n'], 'topic': plain(body[0]), 'phrases': [], 'examples': [], 'tip': ''}
            rest = body[1:]
            j = 0
            while j < len(rest):
                if isnum(rest[j]):
                    L['phrases'].append({'bn': plain(rest[j+1]), 'en': rest[j+2], 'say': plain(rest[j+3])})
                    j += 4
                else:
                    print('?? phrase', i, rest[j:], file=sys.stderr); break
            lessons.append(L); cur['lessons'].append(ln)
        elif step == 2:
            L = lessons[-1]; rest = body[1:]
            assert len(rest) % 2 == 0, (i, rest)
            for j in range(0, len(rest), 2):
                L['examples'].append({'en': rest[j], 'bn': plain(rest[j+1])})
        elif step == 3:
            L = lessons[-1]
            k = body.index('নাট বল্টু টিপ')
            L['tip'] = plain(' '.join(body[k+1:]))

    for L in lessons:
        if len(L['phrases']) != 5 or len(L['examples']) != 5 or not L['tip']:
            print('CHECK', L['n'], len(L['phrases']), len(L['examples']), file=sys.stderr)
    # mega revision items (slides with heading 'মেগা রিভিশন')
    mega = []
    for T in slides:
        if plain(T[0]).startswith('মেগা রিভিশন'):
            b = T[2:]
            if b and isnum(b[-1]) and len(b) % 3 == 1: b = b[:-1]
            for j in range(0, len(b) - 2, 3):
                mega.append(plain(b[j+1]))
    return {'chapters': chapters, 'lessons': lessons, 'mega': mega}


if __name__ == '__main__':
    d = parse(sys.argv[1])
    json.dump(d, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
    print(len(d['chapters']), 'chapters', len(d['lessons']), 'lessons', len(d['mega']), 'mega')
