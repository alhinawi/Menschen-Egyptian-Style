#!/usr/bin/env python3
"""Build the AB B1.1 lesson JSONs from the printed-page scans, in AB B1.2's shape.

Both books keep their page sections inside a container div, so the honest way to give B1.1 the
same shape is to start from the matching B1.2 file and swap the page nodes for the B1.1 printed
pages. Header, footer and audio stay exactly as they are; the cover gets the real B1.1 scan.

Pages come from src/scan-data/ab-b11/p<printed>.json and assets/ab-b11-p<printed>.webp.
Ranges come from the book's own Inhalt (printed 4-7).
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LESSONS = os.path.join(ROOT, 'src', 'lessons')

# module -> (template module, first printed page, last printed page)
MODULES = {
    'ab-b11-m1': ('ab-b12-m1', 3, 33),
    'ab-b11-m2': ('ab-b12-m2', 34, 59),
    'ab-b11-m3': ('ab-b12-m3', 60, 85),
    'ab-b11-m4': ('ab-b12-m4', 86, 111),
}


def page_node(printed: int):
    return ["section", {
        "class": f"page batch p{printed} fidelityScan",
        "data-page": str(printed),
        "id": f"p{printed}",
        "data-native-book": "ab-b11",
    }, [["HybridScan", {"book": "ab-b11", "page": str(printed)}, []]]]


def page_lists(node, out):
    """Every list that directly holds page sections, deepest first."""
    if isinstance(node, list):
        holds = [c for c in node if isinstance(c, list) and len(c) == 3 and isinstance(c[1], dict) and 'data-page' in c[1]]
        if holds:
            out.append(node)
        for child in node:
            page_lists(child, out)
    return out


def rewrite_cover(node):
    for child in node:
        if isinstance(child, list) and child[0] == 'img' and isinstance(child[1], dict) and 'src' in child[1]:
            child[1]['src'] = 'assets/ab-b11-cover.webp'
            child[1]['alt'] = 'Menschen B1.1 Arbeitsbuch · Original cover'
        elif isinstance(child, list) and isinstance(child[1], dict) and 'coverEyebrow' in str(child[1].get('class', '')):
            child[2] = ['ARBEITSBUCH · B1.1']
        elif isinstance(child, list) and len(child) == 3:
            rewrite_cover(child[2])


def build(slug, template_slug, first, last):
    data = json.load(open(os.path.join(LESSONS, template_slug + '.json')))
    lists = page_lists(data, [])
    if len(lists) != 1:
        raise SystemExit(f'{slug}: expected one list of page sections in {template_slug}, found {len(lists)}')
    container = lists[0]
    index = [i for i, c in enumerate(container) if isinstance(c, list) and len(c) == 3 and isinstance(c[1], dict) and 'data-page' in c[1]]
    start, end = index[0], index[-1]
    is_page = lambda c: isinstance(c, list) and len(c) == 3 and isinstance(c[1], dict) and 'data-page' in c[1]
    front = [json.loads(json.dumps(c)) for c in container[start:end + 1] if is_page(c) and str(c[1]['data-page']) in ('abcover', 'howto')]
    if len(front) != 2:
        raise SystemExit(f'{slug}: expected a cover and a how-to page in {template_slug}, found {len(front)}')
    rewrite_cover(front[0][2])
    pages = [page_node(p) for p in range(first, last + 1)]
    keepers = [json.loads(json.dumps(c)) for c in container[start:end + 1] if not is_page(c) and isinstance(c, (list, str))]
    container[start:end + 1] = keepers + front + pages
    with open(os.path.join(LESSONS, slug + '.json'), 'w') as handle:
        json.dump(data, handle, ensure_ascii=False, separators=(',', ':'))
    return len(pages)


if __name__ == '__main__':
    total = 0
    for slug, (template_slug, first, last) in MODULES.items():
        count = build(slug, template_slug, first, last)
        total += count
        print(f'{slug}: {count} printed pages, {first}-{last}')
    print(f'{total} pages in total')
