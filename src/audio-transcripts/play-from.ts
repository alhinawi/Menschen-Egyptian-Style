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
  try {
    element.currentTime = start;
  } catch {
    return {started: false, src, start, reason: 'rejected'};
  }
  try {
    await element.play();
    return {started: true, src, start};
  } catch {
    return {started: false, src, start, reason: 'rejected'};
  }
}
