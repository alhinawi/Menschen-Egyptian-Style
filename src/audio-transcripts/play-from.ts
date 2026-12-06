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
  reason?: 'no-player' | 'no-src' | 'bad-start' | 'stalled' | 'rejected';
}

function sameSource(element: HTMLAudioElement, src: string): boolean {
  // The track we last asked for is remembered on the element, because the offline
  // layer replaces currentSrc with a blob and the file name is gone by then.
  if (element.dataset.trackSrc === src) return true;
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

  if (!sameSource(element, src)) {
    element.dataset.trackSrc = src;
    element.src = src;
  }
  // Seeking before the metadata is known throws in some browsers, so wait for it
  // only when the element has no duration yet.
  if (!element.duration) {
    // Bounded: a load that never answers must not leave the press hanging with the
    // mark showing "waiting" and nothing playing.
    const ready = await new Promise<boolean>((resolve) => {
      const finish = (ok: boolean) => {
        element.removeEventListener('loadedmetadata', onReady);
        element.removeEventListener('error', onError);
        window.clearTimeout(timer);
        resolve(ok);
      };
      const onReady = () => finish(true);
      const onError = () => finish(false);
      const timer = window.setTimeout(() => finish(false), 2500);
      element.addEventListener('loadedmetadata', onReady, {once: true});
      element.addEventListener('error', onError, {once: true});
    });
    if (!ready && !element.duration) return {started: false, src, start, reason: 'stalled'};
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
  let settledFor = 0;
  let lastSource = element.currentSrc || element.src || '';
  for (let tick = 0; tick < 30; tick += 1) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
    const source = element.currentSrc || element.src || '';
    if (source === lastSource) settledFor += 1;
    else {
      // The offline layer swaps in a blob a moment after play(); until that lands the
      // position can still be thrown back to the top, so the watch starts over.
      settledFor = 0;
      lastSource = source;
    }
    const now = element.currentTime || 0;
    // Only a position that fell behind is put back: a position ahead of the start is
    // playback moving on, and seeking back to it would be audible.
    if (now < start - 0.5 && corrections < 3) {
      corrections += 1;
      seek();
      settledFor = 0;
      continue;
    }
    if (settledFor >= 3 && now >= start - 0.4) break;
  }
  return {started: true, src, start};
}
