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
  reason?: 'no-track' | 'no-record' | 'no-match' | 'no-player' | 'no-src' | 'bad-start' | 'stalled' | 'rejected';
}

/** The element the page's own marker plays through. A second element would give the
 *  reader two copies of the recording at once, so the press reuses this one and the
 *  play-from rule keeps the track it already holds. */
function pagePlayer(element: Element | null | undefined): HTMLAudioElement | null {
  const scope: ParentNode = element?.closest('.hybridScan') ?? document;
  const players = [...scope.querySelectorAll('audio')];
  const playing = players.find((audio) => !audio.paused && !!(audio.currentSrc || audio.src));
  return playing ?? players[0] ?? null;
}

/** Anything else making noise is stopped, so only the sentence plays. */
function silenceOthers(keep: HTMLAudioElement): void {
  for (const audio of document.querySelectorAll('audio')) {
    if (audio !== keep && !audio.paused) audio.pause();
  }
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
  const player = pagePlayer(element);
  if (!player) return {started: false, src: track.src, start: match.start, reason: 'no-player'};
  silenceOthers(player);
  const played = await playFromLine(player, track.src, match.start);
  return {
    started: played.started,
    src: played.src,
    start: played.start,
    reason: played.reason,
  };
}
