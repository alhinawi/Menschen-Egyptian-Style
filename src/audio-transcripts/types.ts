// One spoken line of a book audio track: the printed German text and the
// Egyptian Arabic meaning shown beneath it. `sp` is the speaker label printed
// in the book, kept only where the recording makes the speaker certain.
export interface TranscriptLine {sp?:string;de:string;ar:string;
  /** Seconds into the track when the line starts/ends. A line without start is never highlighted. */
  start?:number;end?:number}
export interface AudioTranscript {
  cd?:number;
  track?:number;
  /** Printed exercise number read at the start of the track, when the book has one. */
  aufgabe?:string;
  /** 'printed' = the book's own transcript; 'audio' = transcribed from the recording. */
  source:'printed'|'audio';
  /** Source-side oddity worth knowing before anyone edits this record. Not shown in the reader. */
  note?:string;
  lines:TranscriptLine[];
}
export type TranscriptBook = Record<string,AudioTranscript>;
