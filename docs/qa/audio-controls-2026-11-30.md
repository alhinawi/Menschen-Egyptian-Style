# Original-CD controls audit

Production audit at 390x800, November 30 2026. 794 rendered pages across all eight A1/A2 books. These 110 pages had a CD control hidden by the obsolete TTS stylesheet:

- ab-a12-l13-16: 9, 14, 15, 18, 19, 21, 32, 33
- ab-a12-l17-20: 39, 45, 57, 63
- ab-a12-l21-24: 68, 69, 85, 87, 91, 93
- ab-a21-m1: 9, 14, 15, 19, 21
- ab-a21-m2: 33, 39, 42, 44, 45
- ab-a21-m3: 57, 63, 69
- ab-a21-m4: 80, 81, 87, 92, 93
- ab-a22-m1: 9, 14, 15, 21
- ab-a22-m2: 33, 39, 45
- ab-a22-m3: 56, 57, 63, 68, 69
- ab-a22-m4: 81, 87, 92, 93
- ab-l10-12: 80, 81, 87, 90, 93
- ab-l7-9: 57, 62, 63, 69
- ab4-6: 45, 48
- kb-a21-m1: 9, 10, 11, 12, 13, 14, 17
- kb-a21-m2: 25, 26, 27, 29, 33, 35
- kb-a21-m3: 41, 42, 45, 49
- kb-a21-m4: 57, 58, 59, 61, 65, 67
- kb-a22-m1: 9, 10, 12, 13, 14, 17, 19
- kb-a22-m2: 25, 26, 27, 29, 33, 34
- kb-a22-m3: 41, 42, 44, 45, 49, 50
- kb-a22-m4: 57, 58, 61, 63, 65

AB A1.1 p31 and p33 had small native controls missing from the shared large-marker selector. P31 also presented tracks16-19 through a single track16 handler; each now has a choice. KB A1.2 p22/p38 contain Film Clip buttons, intentionally excluded from original-CD markers. KB A1.1 and KB A1.2 have zero CD controls hidden by this rule.

All inspected data-audio-src CD paths have a static CDN mapping. A page without a CD control is not automatically missing one: pages without CD content are normal. This audit inventories rendered controls, not an independent line-by-line scan of every printed icon.

Additional data-to-render comparison found AB A1.2 p81 tracks34/35 drawn as decorative divs, not buttons. Restored real buttons. AB A1.1 p81 printed 44-46 chooser now opens with tracks44/45/46 and track44 plays after removing stale hiding rule.

## Mobile overlap review fix
390x800, all110 previously hidden-control pages: before63 pages with140 visible-face intersections against printed word/form bounds, after0 pages and0 intersections. All110 pages captured and inspected in six contact sheets; p45 and p81 also inspected at full390px. Hybrid obstacle bounds now use full word boxes, not invisible1px glyphs. Phone collisions search ink-free margins. Desktop anchors unchanged. Track chooser sublabels normalized to CD N / Track N. Starting a lesson track pauses other lesson audio. Local touch regression: p45 swipe -> p46; pinch zoom1.23015; cross-page audio count1. AB A1.2 p9 repeats track02 intentionally for Übung1 first listen and Übung2 replay. Final preview regression follows the push.
