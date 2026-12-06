// Find the track that owns a printed element on a book page.
//
// Pages are flat: a word span sits in a container with hundreds of siblings and
// there is no sentence element to hang anything on. So the owning track is found
// by geometry: the marker whose box is closest to the element the reader touched,
// inside the same page.
//
// A page or section with no marker returns undefined, and the caller then keeps
// its current behaviour. No marker means no track to seek.
export interface NearestTrack {
  /** The marker's own source, exactly as its data-audio-src carries it. */
  src: string;
  /** Straight-line distance in CSS pixels from the touched box to the marker. */
  distance: number;
}

const MARKER_SELECTOR = '[data-audio-src],[data-src]';
const PAGE_SELECTOR = '.page,[data-page],#pageStage';

function boxOf(element: Element): DOMRect | undefined {
  const rect = element.getBoundingClientRect();
  if (!rect.width && !rect.height) return undefined;
  return rect;
}

/** Markers that a reader can actually see and press. The hidden spans that name
 *  extra tracks for the offline saver must never be chosen as a page's marker. */
function visibleMarkers(page: Element): Element[] {
  return [...page.querySelectorAll(MARKER_SELECTOR)].filter((marker) => {
    if (marker.getAttribute('aria-hidden') === 'true') return false;
    if (marker.hasAttribute('hidden')) return false;
    return !!boxOf(marker);
  });
}

export function nearestTrack(element: Element | null | undefined): NearestTrack | undefined {
  if (!element) return undefined;
  const page = element.closest(PAGE_SELECTOR);
  if (!page) return undefined;
  const from = boxOf(element);
  if (!from) return undefined;
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;

  let best: NearestTrack | undefined;
  for (const marker of visibleMarkers(page)) {
    const src = marker.getAttribute('data-audio-src') || marker.getAttribute('data-src');
    if (!src) continue;
    const box = boxOf(marker) as DOMRect;
    const dx = box.left + box.width / 2 - cx;
    const dy = box.top + box.height / 2 - cy;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (!best || distance < best.distance) best = {src, distance};
  }
  return best;
}
