// Play a track from a line's own start time.
//
// The one rule that matters: never reload the source when it is already loaded.
// Assigning src resets the element to 0:00, which is the defect this whole change
// exists to remove, so the element is only given a new source when it is holding a
// different one.
export interface PlayFromResult {
  /** True when playback was asked for and the element accepted it. */
  started: boolean;
  /** The source the element is playing, as it was passed in. */
  src: string;
  /** Seconds the element was moved to before play(). */
  start: number;
  /** Why nothing started, when started is false. */
  reason?: 'no-player' | 'no-src' | 'bad-start' | 'rejected';
}

function sameSource(element: HTMLAudioElement, src: string): boolean {
  const current = element.currentSrc || element.src || '';
  if (!current) return false;
  try {
    return new URL(current, location.href).href === new URL(src, location.href).href;
  } catch {
    return current === src;
  }
}

export async function playFromLine(
  element: HTMLAudioElement | null | undefined,
  src: string | null | undefined,
  start: number | null | undefined,
): Promise<PlayFromResult> {
  if (!element) return {started: false, src: src ?? '', start: 0, reason: 'no-player'};
  if (!src) return {started: false, src: '', start: 0, reason: 'no-src'};
  if (typeof start !== 'number' || !Number.isFinite(start) || start < 0) {
    return {started: false, src, start: 0, reason: 'bad-start'};
  }

  if (!sameSource(element, src)) element.src = src;
  // Seeking before the metadata is known throws in some browsers, so wait for it
  // only when the element has no duration yet.
  if (!element.duration) {
    await new Promise<void>((resolve) => {
      const done = () => {
        element.removeEventListener('loadedmetadata', done);
        element.removeEventListener('error', done);
        resolve();
      };
      element.addEventListener('loadedmetadata', done);
      element.addEventListener('error', done);
    });
  }
  // The reader's own audio layer swaps in a blob for offline playback, and that
  // swap can land after the metadata is known and put the element back at 0:00.
  // So the seek is applied again once the media is playable, and once more after
  // play() if it still drifted.
  const seek = (): boolean => {
    try {
      element.currentTime = start;
      return true;
    } catch {
      return false;
    }
  };
  if (!seek()) return {started: false, src, start, reason: 'rejected'};
  if (!element.readyState || element.readyState < 3) {
    await new Promise<void>((resolve) => {
      const done = () => {
        element.removeEventListener('canplay', done);
        element.removeEventListener('error', done);
        resolve();
      };
      element.addEventListener('canplay', done);
      element.addEventListener('error', done);
      window.setTimeout(done, 1500);
    });
  }
  if (Math.abs((element.currentTime || 0) - start) > 0.4) seek();
  try {
    await element.play();
  } catch {
    return {started: false, src, start, reason: 'rejected'};
  }
  // The blob swap can land after play() too, so the position is watched for a
  // moment and put back if it was thrown to the top. Bounded: three corrections,
  // two seconds, then whatever the element is doing is what the reader gets.
  let corrections = 0;
  for (let tick = 0; tick < 20; tick += 1) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
    const now = element.currentTime || 0;
    if (Math.abs(now - start) > 0.5) {
      if (corrections < 3) {
        corrections += 1;
        seek();
      }
      continue;
    }
    if (now >= start) break;
  }
  return {started: true, src, start};
}
