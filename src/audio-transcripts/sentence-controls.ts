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

async function markContainer(container: HTMLElement): Promise<void> {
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
  const pageEl = container.closest('.page,[data-page],#pageStage') as HTMLElement | null;
  const box = pageEl ? pageEl.getBoundingClientRect() : null;
  // A page that is not laid out yet (another page is showing, or the book has not
  // painted) cannot be measured. Leave it unclaimed so a later pass can mark it.
  if (box && !box.width) {
    container.removeAttribute(MARK);
    return;
  }
  if (!groups.length) {
    container.setAttribute(MARK, 'none');
    return;
  }
  const track = nearestTrack(spans[groups[0].from]);
  if (!track) {
    container.setAttribute(MARK, 'none');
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
    mark.style.left = `${Math.max(0, word.offsetLeft - 15)}px`;
    mark.style.top = `${word.offsetTop}px`;
    mark.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      void playSentence(mark, group.text);
    });
    parent.appendChild(mark);
    placed += 1;
  }
  container.setAttribute(MARK, placed ? String(placed) : 'none');
}

/** Mark every words container under `root` that has not been looked at yet. Safe to
 *  call repeatedly: a container is claimed before the first await, so a page flip or
 *  a re-render cannot produce a second set of marks. */
export async function installSentenceControls(root: ParentNode = document): Promise<void> {
  const containers = [...root.querySelectorAll<HTMLElement>(CONTAINER_SELECTOR)];
  const fresh = containers.filter((container) => !container.hasAttribute(MARK));
  for (const container of fresh) container.setAttribute(MARK, 'pending');
  await Promise.all(fresh.map((container) => markContainer(container).catch(() => {
    container.setAttribute(MARK, 'none');
  })));
}
