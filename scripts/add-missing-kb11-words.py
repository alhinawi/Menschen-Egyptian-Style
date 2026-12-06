#!/usr/bin/env python3
"""Add the word records a KB A1.1 page is missing.

A band word is an entry of src/scan-data/kb-a11/pN.json words[] whose centre lies
inside a box of src/native-kb11/overrides/pN.json keep[], edges inclusive. The page
json in src/native-kb11 is what renders, and a band word with no record there is a
printed word the reader cannot tap.

An appended record is given the same keys the generator gives a kept-region word:
t, x, y, w, h from scan-data, ph (the text of its printed line) and l (the line
index that line already carries). Nothing existing is touched: no record is
removed, no coordinate moves, no block, keep, field, audio or review value changes.
"""
import json, os, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# Scan-data reads the answer circles on p10 as the letters "oO". They are fields the
# reader taps, not printed words, so they never become tap words.
SKIP = {'oO'}


def kept(w, keep):
    cx = w['x'] + w['w'] / 2.0
    cy = w['y'] + w['h'] / 2.0
    for k in keep:
        if k[0] <= cx <= k[2] and k[1] <= cy <= k[3]:
            return True
    return False


def lines_of(words):
    """Cluster words into printed lines exactly as scripts/build-native-kb11.py does."""
    lines = []
    for r in sorted(words, key=lambda r: r['x']):
        cy = r['y'] + r['h'] / 2.0
        for L in lines:
            if abs(L['cy'] - cy) < max(r['h'], L['h']) * 0.6 and 0 <= r['x'] - L['xe'] < max(r['h'], L['h']) * 2.5:
                L['ws'].append(r)
                L['xe'] = r['x'] + r['w']
                L['cy'] = (L['cy'] + cy) / 2.0
                L['h'] = max(L['h'], r['h'])
                break
        else:
            lines.append({'cy': cy, 'h': r['h'], 'xe': r['x'] + r['w'], 'ws': [r]})
    return lines


def line_pass(words):
    """Give every word its line index l and, on a line of more than one word, its phrase ph.

    This is the generator's own pass. Fed p20's scan-data words it reproduces all 153
    committed kept-region records on that page key for key and value for value, which is
    how the append step knows it is emitting the shape the app renders.
    """
    for li, L in enumerate(lines_of(words)):
        txt = ' '.join(w['t'] for w in L['ws'])
        for w in L['ws']:
            if 'ph' not in w and len(L['ws']) > 1:
                w['ph'] = txt
            w['l'] = li
    return words


def add(page):
    page_file = '%s/src/native-kb11/p%d.json' % (ROOT, page)
    scan_file = '%s/src/scan-data/kb-a11/p%d.json' % (ROOT, page)
    over_file = '%s/src/native-kb11/overrides/p%d.json' % (ROOT, page)
    native = json.load(open(page_file))
    scan = json.load(open(scan_file))
    keep = json.load(open(over_file)).get('keep', []) if os.path.exists(over_file) else []
    have = collections.Counter(w['t'] for w in native['words'])
    added = []
    for w in scan['words']:
        if not kept(w, keep):
            continue
        if have[w['text']] > 0:
            have[w['text']] -= 1
            continue
        if w['text'] in SKIP:
            continue
        rec = {'t': w['text'], 'x': w['x'], 'y': w['y'], 'w': w['w'], 'h': w['h']}
        if w.get('phrase'):
            rec['ph'] = w['phrase']
        native['words'].append(rec)
        added.append(rec)
    if added:
        # The line pass runs over the whole page, and its result is written back to the
        # appended records only, so no existing record is touched.
        before = {id(w): dict(w) for w in native['words'] if w not in added}
        line_pass(native['words'])
        for w in native['words']:
            if w in added:
                continue
            old = before[id(w)]
            w.clear()
            w.update(old)
        native['words'] = [{'t': w['t'], 'x': w['x'], 'y': w['y'], 'w': w['w'], 'h': w['h'],
                            **({'ph': w['ph']} if 'ph' in w else {}), **({'l': w['l']} if 'l' in w else {}),
                            **{k: v for k, v in w.items() if k not in ('t', 'x', 'y', 'w', 'h', 'ph', 'l')}}
                           for w in native['words']]
        json.dump(native, open(page_file, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('p%d added %d records, words %d -> %d' % (page, len(added), len(native['words']) - len(added), len(native['words'])))
    return len(added)


if __name__ == '__main__':
    sel = [int(x) for x in sys.argv[1:]]
    if not sel:
        print('usage: add-missing-kb11-words.py PAGE [PAGE...]')
        raise SystemExit(2)
    total = 0
    for p in sel:
        total += add(p)
    print('total added', total)
