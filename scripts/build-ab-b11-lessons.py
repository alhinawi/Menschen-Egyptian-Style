#!/usr/bin/env python3
"""Build the AB B1.1 lesson JSONs from the printed-page scans.

Each module keeps the header, cover and how-to page it already has, and gets one
scan page node per printed page in its range, in the shape AB B1.2 uses:

    ["section", {"class":"page batch p<printed> fidelityScan", "data-page":"<printed>",
                 "id":"p<printed>", "data-native-book":"ab-b11"},
      [["HybridScan", {"book":"ab-b11", "page":"<printed>"}, []]]]

The pages themselves live in src/scan-data/ab-b11/p<printed>.json, and the images in
assets/ab-b11-p<printed>.webp. Ranges come from the book's own Inhalt.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS = os.path.join(ROOT, 'src', 'lessons')

# module -> list of (label, first, last); a single page is (label, n, n)
MODULES = {
    'ab-b11-m1': [('Inhalt', 3, 7), ('Lektion 1', 8, 13), ('Lektion 2', 14, 19), ('Lektion 3', 20, 27), ('Modul-Plus', 28, 33)],
    'ab-b11-m2': [('Lektion 4', 34, 41), ('Lektion 5', 42, 47), ('Lektion 6', 48, 53), ('Modul-Plus', 54, 59)],
    'ab-b11-m3': [('Lektion 7', 60, 65), ('Lektion 8', 66, 71), ('Lektion 9', 72, 79), ('Modul-Plus', 80, 85)],
    'ab-b11-m4': [('Lektion 10', 86, 93), ('Lektion 11', 94, 99), ('Lektion 12', 100, 105), ('Modul-Plus', 106, 111)],
}


def scan_page(printed: int):
    return ["section", {
        "class": f"page batch p{printed} fidelityScan",
        "data-page": str(printed),
        "id": f"p{printed}",
        "data-native-book": "ab-b11",
    }, [["HybridScan", {"book": "ab-b11", "page": str(printed)}, []]]]


def front_matter(slug, existing):
    """The module header as it stands, then the cover and the how-to page in the shape B1.2 uses,
    with the cover pointing at the real AB B1.1 scan."""
    header = None
    for node in existing:
        if isinstance(node, list) and len(node) == 3 and node[0] == 'header':
            header = node
            break
    if header is None:
        raise SystemExit(f'{slug}: no header node in the existing file')
    template = json.load(open(os.path.join(LESSONS, 'ab-b12-m1.json')))
    cover = howto = None
    for node in template:
        if isinstance(node, list) and len(node) == 3 and isinstance(node[1], dict):
            page = str(node[1].get('data-page', ''))
            if page == 'abcover' and cover is None:
                cover = json.loads(json.dumps(node))
            elif page == 'howto' and howto is None:
                howto = json.loads(json.dumps(node))
    if cover is None or howto is None:
        raise SystemExit(f'{slug}: no cover or how-to page in the B1.2 template')
    cover[1]['data-native-book'] = 'ab-b11'
    cover[2] = _replace_cover(cover[2])
    return [header, cover, howto]


def _replace_cover(children):
    out = []
    for child in children:
        if isinstance(child, list) and child[0] == 'img' and isinstance(child[1], dict) and 'src' in child[1]:
            child = [child[0], dict(child[1], src='assets/ab-b11-cover.webp', alt='Menschen B1.1 Arbeitsbuch · Original cover'), child[2]]
        elif isinstance(child, list) and child[0] == 'div' and isinstance(child[1], dict) and 'coverEyebrow' in str(child[1].get('class', '')):
            child = [child[0], child[1], ['ARBEITSBUCH · B1.1']]
        elif isinstance(child, list):
            child = [child[0], child[1], _replace_cover(child[2])] if len(child) == 3 else child
        out.append(child)
    return out


def build(slug, ranges):
    path = os.path.join(LESSONS, slug + '.json')
    existing = json.load(open(path))
    front = front_matter(slug, existing)
    pages = []
    for _, first, last in ranges:
        pages.extend(scan_page(p) for p in range(first, last + 1))
    out = front + pages
    with open(path, 'w') as handle:
        json.dump(out, handle, ensure_ascii=False, separators=(',', ':'))
    return len(pages), [p for p in range(ranges[0][1], ranges[-1][2] + 1)]


if __name__ == '__main__':
    total = 0
    for slug, ranges in MODULES.items():
        count, pages = build(slug, ranges)
        total += count
        print(f'{slug}: {count} pages, printed {pages[0]}-{pages[-1]}')
    print(f'{total} pages in total')
