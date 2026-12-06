// Put a small play mark at the start of every printed sentence that the page's
// own audio can actually play from.
//
// Book pages are scanned images with invisible word spans laid over them, so there
// is no sentence element to hang a control on. The marks are placed by geometry, at
// the first word of each sentence, and only where the sentence resolves to a line of
// the page's transcript. A page with no word spans, no marker, or no record gets
// nothing at all.
import {groupSentences} from './sentence-groups';
import {matchSentence} from './sentence-time';
import {nearestTrack} from './nearest-track';
import {loadTranscript} from './index';
import {playSentence} from './sentence-trigger';

/** Set on the words container once it has been looked at, so a page that has been
 *  through this never renders a second set of marks. */
const MARK = 'data-sentence-marks';
const WORD_SELECTOR = '.hybridWord';
const CONTAINER_SELECTOR = '.hybridWords';

function wordText(span: HTMLElement): string {
  return (span.dataset.word || span.textContent || '').replace(/\s+/g, ' ').trim();
}

async function markContainer(container: HTMLElement, attempt: number): Promise<void> {
  const spans = [...container.querySelectorAll<HTMLElement>(WORD_SELECTOR)];
  if (!spans.length) {
    container.setAttribute(MARK, 'none');
    return;
  }
  // The printed line is the block: a sentence never runs across a line break. The
  // tops of two words on one line differ by a pixel or two because their boxes are
  // fitted to different glyphs, so the line is the top rounded to a band.
  const LINE_BAND = 8;
  const words = spans.map((span) => ({
    text: wordText(span),
    // The middle of the word, not its top: a short word sits a few pixels lower
    // than its neighbours on the same line, and the top would split the sentence.
    block: Math.round((span.offsetTop + span.offsetHeight / 2) / LINE_BAND),
  }));
  const groups = groupSentences(words);
  // Every page of the book is laid out at once, so every page can be marked now,
  // including the ones the reader has not flipped to yet. Only a book that has not
  // laid out at all (no offsets anywhere) is left unclaimed for a later pass.
  if (!isMeasurable(spans)) {
    defer(container, attempt);
    return;
  }
  if (!groups.length) {
    container.setAttribute(MARK, 'none');
    return;
  }
  const track = nearestTrack(spans[groups[0].from]);
  if (!track) {
    defer(container, attempt);
    return;
  }
  const record = await loadTranscript(track.src);
  if (!record) {
    container.setAttribute(MARK, 'none');
    return;
  }

  let placed = 0;
  for (const group of groups) {
    const match = matchSentence(record, group.text);
    if (!match) continue;
    const word = spans[group.from];
    const parent = word.offsetParent as HTMLElement | null;
    if (!parent) continue;
    const mark = document.createElement('button');
    mark.type = 'button';
    mark.className = 'sentenceMark';
    mark.tabIndex = -1;
    mark.title = 'Ab hier abspielen';
    mark.setAttribute('aria-label', `Ab hier abspielen: ${group.text.slice(0, 60)}`);
    mark.dataset.sentence = group.text;
    mark.dataset.track = track.src;
    mark.dataset.start = String(match.start);
    // Clear of the glyph before the sentence: a mark on top of a word would take
    // that word's meaning popup away from the reader.
    mark.style.left = `${Math.max(0, word.offsetLeft - 21)}px`;
    mark.style.top = `${word.offsetTop}px`;
    // On a phone the page is scaled down to fit, so a fixed hit area shrinks with it.
    // The pressable area is measured in page pixels: 44 real pixels divided by the
    // scale the page is drawn at.
    const canvas = word.offsetParent as HTMLElement | null;
    if (canvas && canvas.offsetWidth) {
      const scale = canvas.getBoundingClientRect().width / canvas.offsetWidth;
      if (scale > 0) mark.style.setProperty('--hit', `${Math.min(160, Math.round(44 / scale))}px`);
    }
    mark.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      // The seek lands a moment after the press (the audio layer has to make the
      // track playable first), so the mark shows that it was heard.
      mark.dataset.state = 'waiting';
      const settle = () => {
        delete mark.dataset.state;
      };
      const safety = window.setTimeout(settle, 4000);
      void playSentence(mark, group.text).then((result) => {
        window.clearTimeout(safety);
        if (result.started) {
          settle();
          return;
        }
        // Nothing is going to play: say so on the mark instead of leaving it waiting.
        mark.dataset.state = 'failed';
        window.setTimeout(settle, 1600);
      });
    });
    parent.appendChild(mark);
    placed += 1;
  }
  container.setAttribute(MARK, placed ? String(placed) : 'none');
}

/** Mark every words container under `root` that has not been looked at yet. Safe to
 *  call repeatedly: a container is claimed before the first await, so a page flip or
 *  a re-render cannot produce a second set of marks. */
const MAX_ATTEMPTS = 6;
let retryTimer = 0;
/** Whether each container could be measured on the previous pass. A page that gains a
 *  box (the book lays pages out as they are flipped to) gets a fresh budget: otherwise
 *  the attempts are spent before the page exists and the marks never appear. */
const measurable = new WeakMap<HTMLElement, boolean>();

function isMeasurable(spans: HTMLElement[]): boolean {
  return spans.some((span) => span.offsetParent && (span.offsetLeft || span.offsetTop));
}

/** A container that could not be measured yet (its page was mid-flip, so the
 *  marker had no box) is tried again on the next pass, a few times, instead of
 *  being written off. */
function claimable(container: HTMLElement): boolean {
  const state = container.getAttribute(MARK);
  if (state === null) return true;
  const retry = /^retry(\d+)$/.exec(state);
  return !!retry && Number(retry[1]) < MAX_ATTEMPTS;
}

function defer(container: HTMLElement, attempt: number): void {
  container.setAttribute(MARK, `retry${attempt + 1}`);
}

function attemptsSoFar(container: HTMLElement): number {
  const retry = /^retry(\d+)$/.exec(container.getAttribute(MARK) ?? '');
  return retry ? Number(retry[1]) : 0;
}

export async function installSentenceControls(root: ParentNode = document): Promise<void> {
  const containers = [...root.querySelectorAll<HTMLElement>(CONTAINER_SELECTOR)];
  // A page that just became measurable starts over, however many attempts it burned
  // while it was still unlaid-out.
  for (const container of containers) {
    const now = isMeasurable([...container.querySelectorAll<HTMLElement>(WORD_SELECTOR)]);
    if (now && measurable.get(container) === false) container.removeAttribute(MARK);
    measurable.set(container, now);
  }
  const fresh = containers.filter(claimable);
  // The attempt count is read before the container is claimed, otherwise the claim
  // itself hides how many tries it has already had.
  const attempts = new Map(fresh.map((container) => [container, attemptsSoFar(container)]));
  for (const container of fresh) container.setAttribute(MARK, 'pending');
  await Promise.all(fresh.map((container) => markContainer(container, attempts.get(container) ?? 0).catch(() => {
    defer(container, attempts.get(container) ?? 0);
  })));
  // A page that was mid-flip when it was looked at cannot be measured, and the DOM
  // may not change again, so the deferred pages get their own retry.
  const waiting = containers.some((container) => /^retry\d+$/.test(container.getAttribute(MARK) ?? ''));
  if (waiting && !retryTimer) {
    retryTimer = window.setTimeout(() => {
      retryTimer = 0;
      void installSentenceControls(root);
    }, 700);
  }
}
