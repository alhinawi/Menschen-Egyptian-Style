// Resolve a sentence the reader taps on a book page to the start time of the
// matching transcript line of the track that page plays.
//
// The rule is deliberately conservative: a wrong jump in front of a class is
// worse than no jump, so anything ambiguous returns undefined and the caller
// keeps its current behaviour (play the track from the top).
import type {AudioTranscript} from './types';

export interface SentenceMatch {
  /** Seconds into the track where the matching line starts. */
  start: number;
  /** The record's German line that matched, for the caller to show or log. */
  line: string;
  /** Which rule produced the match. 'exact' is a whole line, 'prefix' is the
   *  beginning of a line, 'contained' is a fragment inside exactly one line. */
  rule: 'exact' | 'prefix' | 'contained';
}

const PUNCTUATION = /[.,;:!?"'„“”‚‘’«»()\[\]{}–—…·•*_/\\|<>]/g;

/** Lowercase, drop punctuation, collapse whitespace. Both sides of a comparison
 *  go through this, so the page's typography cannot decide a match. */
export function normalizeSentence(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A fragment shorter than this cannot be placed with confidence: "ja" or
 *  "gut" appears in too many lines to mean anything. Whole-line matches are
 *  held to a lower floor, because an exact line is unambiguous by definition. */
const MIN_FRAGMENT = 24;
const MIN_EXACT = 8;
/** A prefix has to cover most of the line it matches, or "Ich glaube" would
 *  claim a line that only begins that way by accident. */
const MIN_PREFIX_SHARE = 0.6;

export function matchSentence(
  transcript: AudioTranscript | undefined,
  sentence: string,
): SentenceMatch | undefined {
  if (!transcript || !transcript.lines?.length) return undefined;
  const target = normalizeSentence(sentence);
  if (target.length < MIN_EXACT) return undefined;
  const timed = transcript.lines.filter((line) => typeof line.start === 'number');
  if (!timed.length) return undefined;

  for (const line of timed) {
    if (normalizeSentence(line.de) === target) {
      return {start: line.start as number, line: line.de, rule: 'exact'};
    }
  }

  if (target.length < MIN_FRAGMENT) return undefined;

  const prefixed = timed.filter((line) => {
    const text = normalizeSentence(line.de);
    return text.startsWith(target) && target.length >= MIN_PREFIX_SHARE * text.length;
  });
  if (prefixed.length === 1) {
    return {start: prefixed[0].start as number, line: prefixed[0].de, rule: 'prefix'};
  }

  const contained = timed.filter((line) => normalizeSentence(line.de).includes(target));
  if (contained.length === 1) {
    return {start: contained[0].start as number, line: contained[0].de, rule: 'contained'};
  }

  return undefined;
}

/** Convenience for callers that hold the whole book: the record is keyed by the
 *  marker's own src, exactly as the transcript panel looks it up. */
export function lineStartForSentence(
  book: Record<string, AudioTranscript> | undefined,
  trackSrc: string | null | undefined,
  sentence: string,
): SentenceMatch | undefined {
  if (!book || !trackSrc) return undefined;
  const file = trackSrc.split('?')[0].split('/').pop();
  if (!file) return undefined;
  return matchSentence(book['assets/' + file], sentence);
}
