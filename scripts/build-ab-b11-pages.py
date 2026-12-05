#!/usr/bin/env python3
"""Build the AB B1.1 page assets from the embedded scans of the combined B1
Arbeitsbuch (never from a rendered page, so no watermark).

printed page N  ->  assets/ab-b11-p{N}.webp, 1100 px wide, webp q82,
                    rotated to portrait.

Source mapping (printed = PDF - 2; pages/<part>-<index>.jpg is 0-based):
  printed 1-38   -> p1-{N+1}
  printed 39-78  -> p2-{N-39}
  printed 79-118 -> p3-{N-79}
  printed 159-198-> p4-{N-159}
  printed 199-229-> p5-{N-199}
"""
import os
import subprocess
import sys
from PIL import Image

SRC = '/downloads/pally/pages'
OUT = '/tmp/mes-ui/assets'


def source_for(n):
    if 1 <= n <= 38:
        return '%s/p1-%03d.jpg' % (SRC, n + 1)
    if 39 <= n <= 78:
        return '%s/p2-%03d.jpg' % (SRC, n - 39)
    if 79 <= n <= 118:
        return '%s/p3-%03d.jpg' % (SRC, n - 79)
    if 159 <= n <= 198:
        return '%s/p4-%03d.jpg' % (SRC, n - 159)
    if 199 <= n <= 229:
        return '%s/p5-%03d.jpg' % (SRC, n - 199)
    return None


def alt(n):
    base = source_for(n)
    if base and base.endswith('.jpg') and not os.path.exists(base):
        return base[:-4] + '.pbm'
    return base


def build(n):
    src = alt(n)
    if not src or not os.path.exists(src):
        return 'missing %s' % (src,)
    dst = '%s/ab-b11-p%d.webp' % (OUT, n)
    im = Image.open(src)
    im = im.convert('RGB').rotate(-90, expand=True)
    w, h = im.size
    # trim the scanner edge only (the dark strip along the sheet), never page content
    im = im.crop((int(w * 0.005), int(h * 0.004), w - int(w * 0.005), h - int(h * 0.015)))
    w, h = im.size
    im = im.resize((1100, int(h * 1100 / w)), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=82, method=5)
    return 'ok %dx%d %d KB' % (im.size[0], im.size[1], os.path.getsize(dst) // 1024)


if __name__ == '__main__':
    lo = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    hi = int(sys.argv[2]) if len(sys.argv) > 2 else 111
    done = bad = 0
    for n in range(lo, hi + 1):
        r = build(n)
        if r.startswith('ok'):
            done += 1
        else:
            bad += 1
            print(n, r)
    print('built', done, 'failed', bad, 'range', lo, hi)
