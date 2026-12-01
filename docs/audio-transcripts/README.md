# Book audio transcripts

Each book audio track can show its text under the reader player: the German
line with its Egyptian Arabic meaning beneath it. Data lives in
`src/audio-transcripts/<book>.json`, keyed by the audio source path the page
already plays (for example `assets/kb-cd1-track03.mp3`), so no page data had
to change.

## Per-track record

```
"assets/kb-cd1-track03.mp3": {
  "cd": 1, "track": 3, "aufgabe": "2a",
  "source": "audio",
  "lines": [{"sp": "Paco", "de": "Winfried!", "ar": "وينفريد!"}]
}
```

`cd`, `track` and `aufgabe` are read from the file name and from the spoken
exercise number at the start of the recording; the player shows them in its
heading ("Aufgabe 2a · CD1 · Track 03").

## Where the German text comes from

`source` records it for every track, and is never shown in the reader:

- `printed` - the book's own transcript (Hueber's published Transkriptionen
  for that volume). Authoritative; use wherever it exists.
- `audio` - German taken from an ASR (Whisper) pass over the recording, for a
  track that has no printed text. Not checked by ear. Sound effects and sung lines
  are left out rather than guessed.

A track with no confirmed text gets no entry: the player then shows no
transcript block instead of an empty or invented one.

## Status

Counts below are taken from the JSON files on main (6db51e13, 2026-12-01).
They count entries (tracks with a transcript), not tracks on the CDs.

| Book | File | Tracks with a transcript | Lines | `source` | Entries with 0 lines |
| --- | --- | --- | --- | --- | --- |
| Kursbuch A1.1 | `kb-a11.json` | 55 | 521 | audio 3, printed 52 | 0 |
| Kursbuch A1.2 | `kb-a12.json` | 32 | 368 | printed 32 | 0 |
| Arbeitsbuch A1.1 | `ab-a11.json` | 54 | 302 | printed 54 | 0 |
| Arbeitsbuch A1.2 | `ab-a12.json` | 35 | 276 | printed 35 | 0 |
| Kursbuch A2.1 | `kb-a21.json` | 29 | 253 | printed 29 | 0 |
| Kursbuch A2.2 | `kb-a22.json` | 27 | 249 | printed 27 | 0 |
| Arbeitsbuch A2.1 | `ab-a21.json` | 40 | 210 | printed 40 | 2 |
| Arbeitsbuch A2.2 | `ab-a22.json` | 38 | 144 | printed 38 | 0 |
| Total | | 310 | 2323 | | |

Not verified here: the number of mp3 tracks per book (the audio host list is not
checked in this file) and every A2 track that has no entry. No exclusion list is
recorded for A2.

### `source` wording, as the data uses it

- `printed`: the German is printed text, either Hueber's published transcript or, for
  the Arbeitsbuch "Training Aussprache" drills (where the Hueber PDF only says "vgl.
  Arbeitsbuch S. N"), the text on that workbook page (PRs #1231, #1232). Line timings
  in all entries come from a local Whisper alignment and are not ear-checked.
- `audio` (3 entries, all in `kb-a11.json`: `kb-cd1-track15`, `kb-cd1-track24`,
  `kb-cd1-track25`) means ASR of the recording, with no printed text for that track (same definition as
  above). Track 24 is trimmed to its first
  18 lines; the shuffled rest is not included (#1230).

### Tracks with no entry (A1), and why

Reasons are those recorded in the batch PRs (#1230 to #1235) and in this README.
None of these exclusion decisions was checked by ear: every reason comes from the
printed text and ASR output, not from listening to the audio.

- Kursbuch A1.1: `kb-cd1-track09` (alphabet; Hueber says "vgl. Kursbuch", ASR letters
  unreliable); `kb-cd2-track09`, `kb-cd2-track17`, `kb-cd2-track18`, `kb-cd2-track19`
  (Hueber lists only sound or atmosphere cues); `kb-cd1-track05` (only "Eins. Zwei.
  Drei. Vier. Fünf."); `kb-cd1-track01` (48-byte stub, see below).
- Kursbuch A1.2: `kb-cd3-track04` (Aufgabe 9a, printed only on the book page);
  `kb-cd3-track13` (instrumental); `kb-cd3-track33`, `kb-cd3-track47`,
  `kb-a12-cd3-track21`, `kb-a12-cd3-track22` (songs, "vgl. Kursbuch", no printed
  lyrics); `kb-a12-cd3-track23` (picture-viewing intro). `kb-cd3-track38` to
  `kb-cd3-track45` (8 tracks, 15 to 54 s, ASR heard 1 to 4 words) were not in a batch
  and have no recorded decision beyond that.
- Arbeitsbuch A1.1: `ab-cd1-track01` (14 s, no ASR run; not proven blank; no page marker found in a search of `src`, the
  only hit is the audio host list `src/audio-cdn-manifest.json`).
- Arbeitsbuch A1.2: `ab-a12-cd2-track10`, `ab-cd2-track44` (sound pictures);
  `ab-a12-cd2-track12`, `ab-a12-cd2-track16`, `ab-cd2-track38` (items heard, not
  printed); `ab-a12-track22`, `ab-a12-track23` (the ? or ! is the exercise answer);
  `ab-cd2-track36` (see below); `ab-cd2-track45`, `ab-cd2-track46`, `ab-cd2-track47`
  (no ASR run, never transcribed; not proven blank).

## Known defects found while building this

- `assets/kb-cd1-track01.mp3` is a 48-byte stub, not a playable mp3.
- CD1 track 05 (2:27) contains only "Eins. Zwei. Drei. Vier. Fünf."
- `assets/kb-cd1-track01.mp3` as served by the audio host
  (`https://menscheny-audio.pages.dev/assets/kb-cd1-track01.mp3`, checked
  2026-12-01 with a plain GET): HTTP 200, 48 bytes, body
  `<!doctype html><title>menscheny-audio</title>ok`. That is the host's
  placeholder reply, not audio. The key is not in `src/audio-cdn-manifest.json`
  and the file is not in git. No transcript entry exists, and none is correct.

## Tracks with no transcript entry

- `assets/ab-cd2-track36.mp3` (AB A1.2, 75.7 s): no entry in
  `src/audio-transcripts/ab-a12.json`. It is listed in
  `src/audio-cdn-manifest.json`, plays from the audio host, and the file
  itself is in git at `assets/ab-cd2-track36.mp3`. Its absence was
  stated in #1223 ("Track 36 is absent (blank) and stays absent") without a
  reason, and no reason is recorded anywhere in the repo. Audio observation,
  not a statement of intent: a local Whisper pass (2026-12-01) heard the spoken
  announcement "Lektion 23. Basistraining. Übung 6", then a weather report, so
  the track holds speech, not silence. It was not checked against a printed
  text and not listened to by ear.
