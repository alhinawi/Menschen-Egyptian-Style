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
- `audio` - transcribed from the recording and cross-checked against the text
  printed on the page that plays it. Sound effects and sung lines are left out
  rather than guessed.

A track with no confirmed text gets no entry: the player then shows no
transcript block instead of an empty or invented one.

## Known defects found while building this

- `assets/kb-cd1-track01.mp3` is a 48-byte stub, not a playable mp3.
- CD1 track 05 (2:27) contains only "Eins. Zwei. Drei. Vier. Fünf."
