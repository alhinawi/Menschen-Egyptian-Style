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

## Exact B1.2 shape, measured (00:05)
A B1.2 scan page is one node, nothing else:

    ["section", {"class":"page batch p3 fidelityScan","data-page":"3","id":"p3","data-native-book":"ab-b12"},
      [["HybridScan", {"book":"ab-b12","page":"3"}, []]]]

The front matter is two hand-written nodes: `section.page.bookCover[data-page=abcover]` (coverFrame with
`assets/ab-b12-cover.webp`) and `section.page.howtoPage[data-page=howto]` (the Arabic how-to page).
`library-data.ts` prepends `abcover, howto` for every `ab-*` module (`pagesFor`, line ~144), so the lesson
JSONs only carry the printed pages.

`HybridScan` does not read images itself: it takes `data: ScanData` from `src/scan-data/registry.ts`
(`scanData`), which is keyed by book and page and has folders `src/scan-data/ab-b12`, `kb-b11`, ... and
no `ab-b11` folder yet. So the rebuild needs, per printed page, a scan-data entry for `ab-b11` that points
at `assets/ab-b11-p<printed>.webp`, before the generated page nodes render anything.

## Plan for the rebuild (agreed order, not started)
1. `src/scan-data/ab-b11/`: one entry per printed page 1-111, page image + no boxes at first (an empty box
   set is what a plain scan page needs), and the `ab-b11` row in `registry.ts`.
2. Generate `src/lessons/ab-b11-m1..m5.json`: `header` as today, `abcover` pointing at
   `assets/ab-b11-cover.webp`, the same `howtoPage`, then one node per printed page in range.
3. `src/library-data.ts` ranges, to land in the same commit as (2) so the drawer and the pages agree:
   m1 Inhalt 3-7 + L1 8-13 + L2 14-19 + L3 20-27 + Modul-Plus 28-33
   m2 L4 34-41 + L5 42-47 + L6 48-53 + Modul-Plus 54-59
   m3 L7 60-65 + L8 66-71 + L9 72-79 + Modul-Plus 80-85
   m4 L10 86-93 + L11 94-99 + L12 100-105 + Modul-Plus 106-111
   m5 keeps the all-tracks page (audio only, no printed page range).
4. Adapter: replace the audio-only `makeMount` with the `ab-b12-m*` mount shape, Original link to
   `assets/ab-b11-p<page>.webp` and `assets/ab-b11-cover.webp` for `abcover`; keep the transcript-keyed
   `pistaNN.mp3` buttons as the per-Übung audio on top of the pages.
5. Übung and track mapping per printed page, then 390 AR/DE previews and QA. No deploy.

## Container shape, measured 01:00
Both B1.1 and B1.2 lesson JSONs are a flat top-level list (`header`, a container `div`, `footer`,
another `div`, `audio`, strings); the page nodes are not top level. In `ab-b12-m1.json` the 31 page
sections sit at depth 7 inside the container div, and `ab-b11-m1.json` today has no page sections at
all (it is the old audio-only layout). So the generator must rebuild the pages inside the container,
or, simpler and truer to "B1.2's shape", start from the matching `ab-b12-mN.json` and replace its page
nodes with the B1.1 printed pages (rewriting `data-native-book`, `id`, `class`, and the `HybridScan`
book/page), keeping header, footer and audio untouched. The cover node needs
`assets/ab-b11-cover.webp` and the eyebrow "ARBEITSBUCH · B1.1".

`scripts/build-ab-b11-lessons.py` is a first attempt that assumed top-level page nodes; it refuses to
write rather than guess, and needs the container-aware rewrite above.

## State at 01:02
Done on the branch: 111 scan-data pages (with `groups` and `matchings` present, HybridScan filters them),
the five lesson JSONs generated from the ab-b12 templates by `scripts/build-ab-b11-lessons.py`
(109 printed pages, 3-111), `ab-b11-m1..m4.ts` adapters copied from `ab-b12-m1..m4.ts` with the book id
swapped, and the `library-data.ts` ranges from the Inhalt.

Not working yet: the page renders nothing and throws `window.initMeanings is not a function` and
`Cannot set properties of null (setting 'value')`. The B1.2 adapter queries elements that its own lesson
file provides; the B1.1 file now carries B1.2's header and footer, so the missing piece is one of those
hooks, most likely the meanings bootstrap the B1.2 page shell loads. Next step: diff the B1.2 header and
footer and the `initMeanings` bootstrap against what the B1.1 file carries, then re-run the 390 preview.

## Fixed audio player (owner's choice: option 1, exactly Netzwerky)
Measured: the per-exercise play buttons are `.listen` controls inside the page markup, so they scroll
and scale with the page; the dock (`.audioDock`, fixed, z 35, bottom 78px / 110px on small screens) is
already anchored. Netzwerky has no in-page player at all: its player is a fixed pill above a fixed
bottom bar (`components/Reader.tsx`, `fixed inset-x-0 bottom-16 ... rounded-full`).

Plan for option 1:
1. Hide `.listen` in the reader on the printed-page lessons (CSS only, `display:none` under the reader
   themes), so no control floats over a scan.
2. Make the dock always present on those lessons, with the track list for the current lesson reachable
   from it (a small sheet listing the lesson's tracks, each one a row that plays in the same player).
3. Track source per lesson comes from the existing per-lesson audio data (`data-src` values that the
   `.listen` buttons carry today), so nothing new has to be authored for the audio itself.
4. B1.1 note: the new scan pages carry no `.listen` markup at all, so B1.1 gets the dock and its track
   sheet directly; the mapping is the per-Übung list already in `src/lessons/ab-b11-m5.json` (33 tracks,
   each with its Lektion and Übung).
Option 2 (a small marker per exercise that opens the fixed player on that track) stays available if
teachers miss the per-exercise buttons; it is a smaller change on top of this one.
