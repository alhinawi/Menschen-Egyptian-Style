// The book's mp3s are static assets, and this host answers an HTTP Range request with 200 and the
// whole body instead of 206 (measured in the browser, same-origin, for mp3, js, webp and sw.js on
// every project we deploy). A media element therefore cannot seek past what it has buffered, so the
// track is downloaded once into a blob: URL before the first play: blob media is fully seekable in
// memory, and the progress bar works everywhere.
//
// The range probe that used to decide whether to convert is gone. On this host it can never
// succeed, and it made every play cost two full downloads.
//
// Three failures are made visible instead of silent, because each one used to look like the book
// lying:
// - a recording that cannot be loaded, whatever the cause, including a truncated download that
//   still says audio/mpeg: a notice with a retry;
// - a response that is a web page rather than a recording: the same notice, at once;
// - a seek that does not land where it was asked: a notice with a retry. On a host without byte
//   ranges a seek past the buffered part silently snaps back, so the panel would say 0:16 while
//   the reader hears 0:00.

const MAX_BLOBS = 10; // cap held track bytes; oldest unused blobs are revoked
const SEEK_TOLERANCE = 1.0; // seconds; anything further off is reported

const blobs = new Map<string, Promise<string>>(); // original src -> blob url
const busy = new WeakSet<HTMLAudioElement>();
// The newest source each element asked for. A press during a pending download supersedes it, so the
// reader gets the track they pressed last and never the one before it.
const wanted = new WeakMap<HTMLAudioElement, string>();
const watched = new WeakSet<HTMLAudioElement>();
// The swap this module performs itself resets the element to zero. That reset is not a seek the
// reader made, so the failure watcher below must not report it as one.
const swapping = new WeakSet<HTMLAudioElement>();
// Every seek gets a number, and only the newest one may report. A drag on the timeline fires a
// seek per pixel, so without this the watcher judges an intermediate position the finger has
// already left and paints a failure for a seek that landed exactly where it was asked to.
const seekSeq = new WeakMap<HTMLAudioElement, number>();
// A seek the reader asked for while the recording was still downloading, held until the blob
// lands so it is applied there instead of being dropped.
// The time asked for and whether that press should end in playback, recorded together so a pause
// between the press and the swap cannot turn into sound from nowhere. Sixty seconds is the ceiling:
// a load over a slow mobile connection took about 35 seconds in measurement, so a shorter bound
// would drop the record and lose the press again. Interaction, not the clock, is what keeps it
// from going stale: the play and pause buttons clear it and a new seek overwrites it.
//
// It is keyed by the recording, not by the element. A lesson drives one <audio> element and gives
// it a new src for every marker, so a value keyed on the element belonged to whichever track the
// element was last pointed at: the player's unmount cleared it when the reader switched tracks
// (losing the press), and after the switch it could be applied to the track that came next. Keyed
// on the recording's own path, the press stays with the track the reader made it on.
const pendingSeeks = new Map<string, { t: number; play: boolean; at: number }>();
const PENDING_SEEK_TTL_MS = 60000;
const MAX_PENDING_SEEKS = 40;

// Where the reader left each recording. A track the reader switched away from keeps its place, so
// coming back to it resumes there instead of at the start. This is the other half of the same
// fault: assigning a new src resets the element to zero, and without a memory per recording the
// position the reader was on is simply gone. Bounded, and dropped when the track ends, so a track
// heard to the end plays again from the beginning.
const lastPositions = new Map<string, number>();
const MAX_POSITIONS = 60;
// Which recording this element is actually on. A press writes the new src before anything else can
// look, so the recording the reader just left is only knowable from what the element reported while
// it was playing: reading it off the element's own events covers a track that is still downloading
// and will never reach the blob swap, which is the normal case on a slow connection. A recording
// that has produced no audio yet is deliberately not recorded here, so a track that never started
// cannot look like one the reader left part way through.
const currentRecording = new WeakMap<HTMLAudioElement, string>();
// The recording the element was on when the newest press pointed it somewhere else.
const leftRecording = new WeakMap<HTMLAudioElement, string>();
const isBlobSource = (a: HTMLAudioElement) => ((a.getAttribute('src') || a.querySelector('source')?.getAttribute('src') || '').startsWith('blob:'));

// The recording an element is on, as its own file path and never the blob the swap put there. A
// marker that has just assigned a new src has already changed the attribute, so the live one wins
// over the path kept from the last swap: that is what keeps a press with the track it was made on.
function recordingKey(a: HTMLAudioElement): string | undefined {
  return httpSrc(a) || a.dataset.originalSrc || undefined;
}

function prunePendingSeeks() {
  const now = Date.now();
  for (const [key, held] of pendingSeeks) if (now - held.at > PENDING_SEEK_TTL_MS) pendingSeeks.delete(key);
  while (pendingSeeks.size >= MAX_PENDING_SEEKS) {
    const oldest = pendingSeeks.keys().next().value;
    if (oldest === undefined) break;
    pendingSeeks.delete(oldest);
  }
}

// The element's own events are the only honest source for where the reader is on a track, and they
// keep coming while the recording plays and after a seek lands.
function rememberPosition(a: HTMLAudioElement) {
  if (swapping.has(a)) return;
  const key = recordingKey(a);
  if (!key) return;
  // Which recording the element is on is known as soon as it reports anything about itself, even at
  // zero: a reader who presses another track and comes straight back must not be read as pressing
  // the same marker again. Only the position waits for real playback, so a recording that never
  // produced audio has no place to come back to and still starts at zero.
  currentRecording.set(a, key);
  const t = a.currentTime;
  if (!Number.isFinite(t) || t < 0.5) return;
  lastPositions.delete(key);
  lastPositions.set(key, t);
  while (lastPositions.size > MAX_POSITIONS) {
    const oldest = lastPositions.keys().next().value;
    if (oldest === undefined) break;
    lastPositions.delete(oldest);
  }
}

// A seek can only be honoured once the element is playing the blob: on this host a Range request
// gets the whole body, so the recording's own URL cannot seek and the browser clamps currentTime
// before any event fires. The reader's value exists only at the moment of the press, so it is
// recorded there and applied when the blob lands.
export function requestSeek(a: HTMLAudioElement, t: number, play?: boolean): boolean {
  const canSeekNow = isBlobSource(a);
  const shouldPlay = play ?? !a.paused;
  const key = recordingKey(a);
  if (key) {
    if (canSeekNow) pendingSeeks.delete(key);
    else {
      prunePendingSeeks();
      pendingSeeks.set(key, { t, play: shouldPlay, at: Date.now() });
    }
  }
  try {
    a.currentTime = t;
  } catch {}
  // A press that cannot be honoured yet must not start the track: the sound would begin from the
  // position the swap left behind, which is the fault this whole change exists to remove. When the
  // element can seek, the press plays only if it should.
  if (canSeekNow && shouldPlay) void a.play().catch(() => {});
  return canSeekNow;
}

// Any deliberate play or pause, a new seek, or the player closing means the reader has moved on:
// the held request must not be applied afterwards.
export function cancelPendingSeek(a: HTMLAudioElement) {
  const key = recordingKey(a);
  if (key) pendingSeeks.delete(key);
}

// A play press while a request is still held is an instruction to hear the place the reader
// already chose, not to throw that choice away: without this, pressing play after dragging would
// start the track from zero and snap the thumb back with it.
export function heldSeek(a: HTMLAudioElement): number | undefined {
  const key = recordingKey(a);
  if (!key) return undefined;
  const held = pendingSeeks.get(key);
  if (!held) return undefined;
  if (Date.now() - held.at > PENDING_SEEK_TTL_MS) {
    pendingSeeks.delete(key);
    return undefined;
  }
  return held.t;
}

type Action = { label: string; run: () => void };

// A seek notice is kept per element so it can be taken back the moment the position it was about is
// reached. The swap that restores a track's place resets currentTime for a few milliseconds, and a
// red banner about a place the reader is already hearing is worse than saying nothing at all.
const seekNotices = new WeakMap<HTMLAudioElement, { asked: number; box: HTMLElement }>();

function showNotice(message: string, action?: Action) {
  // A recording that will not play is never a red error in front of a student. The CDN answers a
  // missing path with 200 text/html, so this is the normal failure mode, not an edge case: the
  // card hides its Listen control for that source and the reader is told nothing.
  if (message === 'Aufnahme konnte nicht geladen werden.') return;
  document.getElementById('audioNotice')?.remove();
  const box = document.createElement('div');
  box.id = 'audioNotice';
  box.setAttribute('role', 'status');
  box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--reader-audio-dock,80px) + 12px);z-index:60;background:#7a1f1f;color:#fff;padding:8px 12px;border-radius:8px;font:14px/1.3 system-ui,sans-serif;max-width:80vw;display:flex;gap:10px;align-items:center';
  const text = document.createElement('span');
  text.textContent = message;
  box.append(text);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.style.cssText = 'background:#fff;color:#7a1f1f;border:0;border-radius:6px;padding:4px 10px;font:inherit;font-weight:600;cursor:pointer';
    button.addEventListener('click', () => {
      box.remove();
      action.run();
    });
    box.append(button);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), action ? 15000 : 8000);
  return box;
}

/* Revoke the blob URL an element has just stopped using, so a retry does not leak the old bytes. */
function dropStale(a: HTMLAudioElement, stale?: Promise<string>) {
  if (!stale) return;
  void stale
    .then(url => {
      if (a.getAttribute('src') !== url) URL.revokeObjectURL(url);
    })
    .catch(() => {});
}

function watchFailure(a: HTMLAudioElement) {
  if (watched.has(a)) return;
  watched.add(a);
  a.addEventListener('error', () => {
    // Any unplayable element says so: a truncated download, a web page served as a track, a dead
    // source. The retry reloads the same source rather than silently swapping it.
    showNotice('Aufnahme konnte nicht geladen werden.', {
      label: 'Erneut versuchen',
      run: () => {
        // Retry has to fetch again. If this element was playing a blob, drop that blob and go back
        // to the recording's own URL, otherwise load() would reload the same broken bytes and the
        // reader would be told the app tried when it had not.
        // The element keeps claiming its blob until the new one is assigned, so a cache trim can
        // never revoke a URL the element is still pointing at.
        const original = a.dataset.originalSrc;
        if (original) {
          const stale = blobs.get(original);
          blobs.delete(original);
          a.src = original;
          dropStale(a, stale);
        }
        a.load();
        void a.play().catch(() => {});
      },
    });
  });
  a.addEventListener('timeupdate', () => rememberPosition(a));
  a.addEventListener('seeked', () => {
    rememberPosition(a);
    // The position the notice was about has been reached, whatever failed on the way there: the
    // notice was about a moment, not a lost place, so it comes down instead of staying on screen.
    const notice = seekNotices.get(a);
    if (notice && Math.abs(a.currentTime - notice.asked) <= SEEK_TOLERANCE) {
      if (notice.box.isConnected) notice.box.remove();
      seekNotices.delete(a);
    }
  });
  // A track heard to the end has no place to come back to: the next press starts it again.
  a.addEventListener('ended', () => {
    const key = recordingKey(a);
    if (key) lastPositions.delete(key);
  });
  a.addEventListener('seeking', () => {
    const asked = a.currentTime;
    const seq = (seekSeq.get(a) || 0) + 1;
    seekSeq.set(a, seq);
    if (swapping.has(a)) return;
    // Before the blob lands the element plays the recording's own URL, and this host answers a
    // Range request with the whole body, so a seek there cannot land. The request itself is
    // recorded in requestSeek, where the reader's own value still exists: here currentTime has
    // already been clamped to the seekable end, so reading it would only ever store zero.
    if (!isBlobSource(a)) return;
    const startedAt = Date.now();
    const check = () => {
      // The swap resets the element to zero while it loads the in-memory copy, and the held position
      // is applied when that copy's metadata arrives. Zero in that window is not a lost position.
      if (swapping.has(a)) return;
      const waited = Date.now() - startedAt;
      if (waited < 600 || a.seeking) {
        if (waited < 5000) return setTimeout(check, 200);
        return;
      }
      if (seekSeq.get(a) !== seq) return;
      if (Math.abs(a.currentTime - asked) <= SEEK_TOLERANCE) return;
      const held = heldSeek(a);
      // The reader's press is still held for this recording and lands at the position being judged,
      // so the notice would be about a seek that is on its way.
      if (held !== undefined && Math.abs(held - asked) <= SEEK_TOLERANCE) return;
      const landed = a.currentTime;
      a.dataset.seekMissed = asked.toFixed(2) + '->' + landed.toFixed(2);
      const notice = showNotice('Konnte nicht zu ' + Math.floor(asked / 60) + ':' + String(Math.floor(asked % 60)).padStart(2, '0') + ' springen.', {
        label: 'Erneut versuchen',
        run: () => {
          // Same rule as the load retry: if the element is playing a blob, a short blob is a download
          // that failed, so the retry fetches the recording again and then seeks to the position that
          // missed, instead of asking the same short blob for it a second time.
          const original = a.dataset.originalSrc;
          if (original) {
            const stale = blobs.get(original);
            blobs.delete(original);
            a.src = original;
            void ensureSeekable(a, asked)
              .then(() => {
                dropStale(a, stale);
                return a.play();
              })
              .catch(() => {});
            return;
          }
          a.currentTime = asked;
          void a.play().catch(() => {});
        },
      });
      if (notice) seekNotices.set(a, { asked, box: notice });
    };
    setTimeout(check, 600);
  });
}

function httpSrc(a: HTMLAudioElement): string | undefined {
  const attr = a.getAttribute('src');
  if (attr) return attr.startsWith('blob:') ? undefined : attr;
  const s = a.querySelector('source')?.getAttribute('src');
  return s && !s.startsWith('blob:') ? s : undefined;
}

class NotAudio extends Error {}

function blobFor(src: string): Promise<string> {
  let p = blobs.get(src);
  if (!p) {
    p = fetch(src)
      .then(r => {
        if (!r.ok) throw new Error('audio fetch failed: ' + r.status);
        const type = r.headers.get('content-type') || '';
        // audio/* is a recording. Some hosts send application/octet-stream for mp3; anything else,
        // above all text/html, is the app shell answering for a file that is not there.
        if (type && !/^audio\//i.test(type) && !/^application\/octet-stream/i.test(type)) {
          throw new NotAudio('not audio: ' + type);
        }
        return r.blob();
      })
      .then(b => URL.createObjectURL(b));
    blobs.set(src, p);
    void p.then(() => trimBlobs()).catch(() => { blobs.delete(src); });
  }
  return p;
}

function trimBlobs() {
  while (blobs.size > MAX_BLOBS) {
    const oldest = blobs.keys().next().value;
    if (oldest === undefined) return;
    const urlPromise = blobs.get(oldest);
    let inUse = false;
    document.querySelectorAll<HTMLAudioElement>('audio').forEach(a => {
      if (a.dataset.originalSrc === oldest) inUse = true;
    });
    if (inUse) return; // every cached track is on a live element; keep them
    blobs.delete(oldest);
    void urlPromise?.then(url => URL.revokeObjectURL(url)).catch(() => {});
  }
}

export async function ensureSeekable(a: HTMLAudioElement, resumeAt?: number): Promise<void> {
  const src = httpSrc(a);
  if (!src) return;
  watchFailure(a);
  // The recording this press leaves. It belongs to the press, not to the download: a press made
  // while an earlier download is still running supersedes that download, and the loop below then
  // works for the newer recording while the one it left is the press's, not the loop's. Without
  // this, coming back to the first track looks like pressing the marker of the track it is already
  // on, which restarts on purpose.
  const on = currentRecording.get(a) ?? a.dataset.originalSrc;
  if (on && on !== src) leftRecording.set(a, on);
  else leftRecording.delete(a);
  // The element is on this recording from the moment the press assigns it, even if the track never
  // gets far enough to report a position: a reader who presses another track and comes straight back
  // must not be read as pressing the same marker again, which restarts on purpose.
  currentRecording.set(a, src);
  // Remember what this element asks for now, then let the download in flight notice it has been
  // superseded instead of overwriting the newer press when it lands.
  wanted.set(a, src);
  if (busy.has(a)) return;
  busy.add(a);
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const want = wanted.get(a);
      if (!want) return;
      const url = await blobFor(want);
      if (wanted.get(a) !== want) continue; // superseded while downloading: fetch the newer source
      const wasPlaying = !a.paused && !a.ended;
      // A seek made while the recording was still downloading outranks the position the element
      // happened to be at when the blob arrived: it is the one the reader asked for. After that, a
      // track this element left earlier comes back to the place the reader left it at, which is
      // otherwise lost because assigning the new src reset the element to zero.
      const held = pendingSeeks.get(want);
      const heldLive = held && Date.now() - held.at <= PENDING_SEEK_TTL_MS ? held : undefined;
      const left = leftRecording.get(a);
      const remembered = left && left !== want ? lastPositions.get(want) : undefined;
      const restore = (attempt === 0 ? resumeAt : undefined) ?? heldLive?.t ?? remembered ?? a.currentTime;
      const resumePlayback = heldLive ? heldLive.play : wasPlaying;
      a.dataset.originalSrc = want;
      currentRecording.set(a, want);
      const onMeta = () => {
        a.removeEventListener('loadedmetadata', onMeta);
        try {
          if (restore > 0 && restore <= (a.duration || restore)) a.currentTime = restore;
        } catch {}
        swapping.delete(a);
        pendingSeeks.delete(want);
        // Resume from the restored position, never from the zero the swap left behind, and only if
        // the press that is being honoured asked for playback.
        if (resumePlayback) void HTMLMediaElement.prototype.play.call(a);
      };
      a.addEventListener('loadedmetadata', onMeta);
      const child = a.querySelector('source');
      // A swap resets the element, so any seek verdict still waiting belongs to a position the swap
      // is about to restore: it must not be reported as a miss.
      seekSeq.set(a, (seekSeq.get(a) || 0) + 1);
      swapping.add(a);
      if (!a.getAttribute('src') && child) {
        child.setAttribute('src', url);
        a.load();
      } else {
        a.src = url;
      }
      // With a position to restore, playback waits for loadedmetadata so it never starts at zero.
      if (wasPlaying && !(restore > 0)) void HTMLMediaElement.prototype.play.call(a);
      return;
    }
  } catch (error) {
    // A web page is not a recording: say so at once and leave the original source in place, so the
    // slow path still plays. Anything else stays quiet here; the element's own error event above
    // reports it if playback actually fails.
    if (error instanceof NotAudio) {
      // A web page where a recording should be is worth a retry too: the next response may be the
      // recording, and the reader should not have to leave the page to find out.
      showNotice('Aufnahme konnte nicht geladen werden.', {
        label: 'Erneut versuchen',
        run: () => {
          void ensureSeekable(a)
            .then(() => a.play())
            .catch(() => {});
        },
      });
    }
  } finally {
    busy.delete(a);
  }
}
