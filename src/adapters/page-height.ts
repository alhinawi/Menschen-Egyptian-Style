// The flip book was built for a 900x1515 page, but the scans differ per book: the Kursbuch is
// 1241x1753 (ratio 0.708) and the Arbeitsbuch 1100x1466 (ratio 0.750), so a fixed height draws
// every page 16% or 21% too tall and the phone crops the bottom of the printed page. The height is
// taken from the scan's own aspect instead, and --scan-page-h feeds every rule that used to
// hardcode 1515px, so a new book with a different scan needs no code change.
const PAGE_W = 900;

function apply(): boolean {
  const root = document.documentElement;
  if (!root.hasAttribute('data-bookcss')) return false;
  // The biggest image on the page is the scan; small ones are decorative strips and icons.
  let img: HTMLImageElement | null = null, best = 0;
  for (const el of Array.from(document.querySelectorAll<HTMLImageElement>('.page img, .stf__item img, #pageStage img'))) {
    const area = (el.naturalWidth || 0) * (el.naturalHeight || 0);
    if (area > best) { best = area; img = el; }
  }
  if (!img) return false;
  const w = img.naturalWidth || Number(img.getAttribute('width')) || 0;
  const h = img.naturalHeight || Number(img.getAttribute('height')) || 0;
  // A page without a scan (text-only, or not painted yet) keeps the current height rather than
  // taking its shape from a decorative strip.
  if (!(w >= 500 && h >= 500)) return false;
  const ratio = h / w;
  if (ratio < 0.8 || ratio > 2.2) return false; // a page scan is portrait
  const px = (PAGE_W * h / w).toFixed(1) + 'px';
  measured = Math.round(PAGE_W * h / w);
  window.menschenBookHeight = () => measured || 1515;
  root.style.setProperty('--scan-page-h', px);
  // The hybrid-scan component owns the same variable and removes it when a page is not its own, so
  // the size that comes from the scan is also written as a rule of its own and cannot be undone.
  let rule = document.getElementById('scanPageSize') as HTMLStyleElement | null;
  if (!rule) { rule = document.createElement('style'); rule.id = 'scanPageSize'; document.head.append(rule); }
  // The flip library centres a page of its own height (1515) inside the box, so with a shorter page
  // it offsets the page upward by half the difference and the wrapper clips the top of the scan.
  // Pinning the page to the top of the box and giving the box the same height removes the offset.
  const css = `html[data-bookcss] .page,html[data-bookcss] .stf__item{height:${px}!important;min-height:${px}!important;top:0!important}`
    + `html[data-bookcss] .stf__parent{height:${px}!important;min-height:${px}!important}`;
  if (rule.textContent !== css) {
    rule.textContent = css;
    // The adapters fit the page to the viewport once at init; the height they fitted to has just
    // changed, so ask them to fit again.
    window.dispatchEvent(new Event('resize'));
    setTimeout(() => window.dispatchEvent(new Event('resize')), 260);
  }
  // The flip library writes an inline height on every page it lays out, so the stylesheet rule that
  // reads this variable has to beat it; the value itself comes from the scan, not from a constant.
  return true;
}

declare global {interface Window {menschenBookHeight?: () => number}}
let measured = 0;

export function installPageHeight() {
  apply();
  // The first scan decodes after the first paint, and a book change swaps every page: measure
  // again whenever an image finishes loading rather than trusting the first empty frame.
  document.addEventListener('load', e => {
    if (e.target instanceof HTMLImageElement) apply();
  }, true);
  window.addEventListener('resize', () => { apply(); }, {passive: true});
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; apply(); });
  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-bookcss']});
}
