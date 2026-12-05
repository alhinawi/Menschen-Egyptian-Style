# AB B1.1 rebuild from the real Arbeitsbuch scans

Working notes so the work survives across runs. Nothing here is deployed.

## Source
Menschen, Deutsch als Fremdsprache, **Arbeitsbuch**, Hueber, ISBN 978-3-19-111903-4,
"mit 2 Audio-CDs" - the combined B1 Arbeitsbuch (three-volume edition), 229 printed pages.
Supplied by the owner as five PDF parts. The embedded page scans are the source; a page must
never be rendered, because every rendered page carries a red "This is trial version /
www.adultpdf.com" text object laid over it that is **not** part of the scan.

Each page holds exactly one embedded image (4680x3307 at 400 ppi, a few at 7016x4961).

## Page numbering
Printed page = PDF page - 2 (part 1's 40th page is printed 38). One book page per PDF page.

| part | PDF pages | printed pages |
|---|---|---|
| 01 | 1-40 | cover, title, 1-38 |
| 02 | 41-80 | 39-78 |
| 03 | 81-120 | 79-118 |
| 04 | 121-160 | 119-158 - **not supplied** |
| 05 | 161-200 | 159-198 |
| 06 | 201-232 | 199-229 + back cover |

## Contents map (the book's own Inhalt, printed 4-7)
Modul 1: L1 8-13, L2 14-19, L3 20-27, WH 28-31, Literatur 33
Modul 2: L4 34-41, L5 42-47, L6 48-53, WH 54-57, Literatur 59
Modul 3: L7 60-65, L8 66-71, L9 72-79, WH 80-83, Literatur 85
Modul 4: L10 86-93, L11 94-99, L12 100-105, WH 106-109, Literatur 111
Modul 5: L13 112-117 ... (B1.2 half)
Grammatikübersicht 216, Lösungsschlüssel zu den Tests 224

## B1.1 / B1.2 split
Lesson 13 starts at printed 112, so B1.1 = lessons 1-12, printed 1-111; B1.2 = printed 112-229.
The missing part 04 (printed 119-158) lies entirely in the B1.2 half, so the B1.1 rebuild needs
no missing page. The site's AB B1.2 is built from its own split-edition scan (lessons 13-24 at
printed 6-116) and is not touched by this work.

## Page assets (done)
`assets/ab-b11-p1.webp` .. `assets/ab-b11-p111.webp`, 111 files, 1100 px wide, webp q82,
rotated to portrait from the embedded scans, with a fixed trim of the scanner edge only
(0.5 % left and right, 0.4 % top, 1.5 % bottom), so 1100x1541. Built by `scripts/build-ab-b11-pages.py` (re-runnable; it maps printed page to source file).
The existing B1.2 assets are 1100x1466 (cropped tighter to the page block), so the two halves
differ by a few percent of height; the reader fits each page to its box, so this does not show.

## Next
1. Rewrite `ab-b11-m1..m5` in `src/library-data.ts` from the placeholder tokens [1]..[12] to the
   real printed ranges above, mirroring the shape `ab-b12-m*` uses (front matter, lessons,
   Modul-Plus, Anhang).
2. Give B1.1 the same page renderer B1.2 uses (`src/native-ab12/*`, not bare images).
3. Map every page and every Übung to its lesson and its audio track.
4. 390 wide Arabic and German previews before anything else. No deploy, no push to main.

## How each book renders today (checked 23:38)
- AB B1.2: `src/adapters/ab-b12-m1..m5.ts` mount the pages and set the Original link to
  `assets/ab-b12-p<page>.webp` (cover: `assets/ab-b12-cover.webp`); the pages themselves are
  native page components (`src/native-ab12/*`), so a B1.1 equivalent needs the same shape.
- AB B1.1 today: `src/adapters/ab-b11-shared.ts` (`makeMount` for `ab-b11-m1..m5`) is an
  **audio-only** reader - its own comment says "no scan page images (no #originalLink)", and its
  play buttons are transcript-keyed `assets/ab-b11-pistaNN.mp3`. The 13 page tokens are lesson
  indices, not printed pages.

## Open design question for the parent
Rebuilding B1.1 from the scans can go two ways:
(a) replace the audio-only pages with real scan pages (B1.2's shape) and re-attach the exercises
    and audio on top - the full rebuild; or
(b) keep the existing interactive pages and give each one its printed scan as the Original view,
    which needs the lesson page -> printed page mapping but replaces nothing.
Recommend (a) if the goal is the real book; (b) if the interactive pages are the value and the
scans are only the reference.

## Decision (23:38, from the owner via the parent)
Option (a): full rebuild. B1.1 gets the real printed pages, every page and every Übung in order,
tracks mapped, in B1.2's shape. The old audio-only B1.1 (`src/adapters/ab-b11-shared.ts` and the
placeholder `ab-b11-m1..m5` entries) is **not deleted** - it stays recoverable in git history
(commit `b4bf4b7f` is the last state before this work) and this note records where it lived.
Previews at 390 before anything deploys; QA review before it reaches him.

## Shape to copy from B1.2
`src/adapters/ab-b12-m1.ts`: St.PageFlip over the `.page` elements, `data-page="<printed>"`
drives the Original link to `assets/ab-b12-p<page>.webp`; pages come from the lesson JSON as
native page components (`src/native-ab12/*`); `.feedback` + `menschen-hybrid-check` handle the
exercise checking; play buttons carry `data-src` for the recording.
For B1.1 the same mount, pointing at `assets/ab-b11-p<printed>.webp` (built), with the page
components carrying the Übungen in printed order and the track mapping per Übung.
