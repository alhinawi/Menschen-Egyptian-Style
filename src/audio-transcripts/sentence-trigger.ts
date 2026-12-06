// The trigger: what happens when the reader presses the mark at the start of a
// printed sentence.
//
// This is kept deliberately small and separate from the matcher, the track lookup
// and the seek, so it can be swapped for a different gesture (pressing the printed
// word itself, a long press, a keyboard key) without touching any of them.
import {loadTranscript} from './index';
import {matchSentence} from './sentence-time';
import {nearestTrack} from './nearest-track';
import {playFromLine} from './play-from';

export interface SentenceTriggerResult {
  /** True when the track was moved to the sentence and started playing. */
  started: boolean;
  /** The track the sentence resolved to, when one was found. */
  src?: string;
  /** Seconds the track was moved to. */
  start?: number;
  /** Why nothing played, when started is false. */
  reason?: 'no-track' | 'no-record' | 'no-match' | 'no-player' | 'no-src' | 'bad-start' | 'rejected';
}

let player: HTMLAudioElement | null = null;

/** One audio element for sentence playback, kept in the document but out of sight,
 *  so a press on a second sentence moves the same element instead of stacking a new
 *  one, and so the reader's own tools can see what is playing. */
function sentencePlayer(): HTMLAudioElement {
  if (player) return player;
  player = new Audio();
  player.preload = 'auto';
  player.hidden = true;
  player.setAttribute('data-sentence-player', '');
  document.body.appendChild(player);
  return player;
}

export async function playSentence(
  element: Element | null | undefined,
  sentence: string,
): Promise<SentenceTriggerResult> {
  const track = nearestTrack(element);
  if (!track) return {started: false, reason: 'no-track'};
  const record = await loadTranscript(track.src);
  if (!record) return {started: false, src: track.src, reason: 'no-record'};
  const match = matchSentence(record, sentence);
  if (!match) return {started: false, src: track.src, reason: 'no-match'};
  const played = await playFromLine(sentencePlayer(), track.src, match.start);
  return {
    started: played.started,
    src: played.src,
    start: played.start,
    reason: played.reason,
  };
}
