// Smooth two-finger zoom. The book adapters apply pinch zoom by writing
// `spread.style.zoom` on every touchmove. CSS zoom re-lays-out and repaints the
// whole page (1000+ word boxes plus the scan image) per event, so a phone drops
// to a few frames per second. Here the pinch is previewed with a compositor
// transform (no layout), and the real zoom is applied once when the fingers
// lift, through the adapter's own zoom API so limits, the zoom marker and the
// laptop layouts behave exactly as before.
type Start = {d: number; mx: number; my: number; s0: number; left: number; top: number};

export function initSmoothPinch(): (() => void) | undefined {
  const spread = document.querySelector<HTMLElement>('#spread');
  const viewport = document.querySelector<HTMLElement>('#viewport');
  const zoomEl = document.querySelector<HTMLElement>('#zoomValue');
  const w = window as any;
  if (!spread || !viewport || !zoomEl || typeof w.menschenZoomBy !== 'function') return undefined;

  const bookWidth = () => w.menschenBookWidth?.() ?? 900;
  const fitScale = () => Math.min(1, innerWidth / bookWidth());
  const currentScale = () => {
    const pct = parseFloat(zoomEl.dataset.zoom || zoomEl.textContent || '100') || 100;
    return (pct / 100) * fitScale();
  };
  const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  let start: Start | null = null;
  let ratio = 1;
  let raf = 0;

  const paint = () => {
    raf = 0;
    if (start) spread.style.transform = `scale(${ratio})`;
  };
  const reset = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    spread.style.transform = '';
    spread.style.transformOrigin = '';
    spread.style.willChange = '';
  };

  const onStart = (e: TouchEvent) => {
    if (e.touches.length !== 2 || !viewport.contains(e.target as Node)) return;
    const r = spread.getBoundingClientRect();
    start = {
      d: dist(e.touches) || 1,
      mx: (e.touches[0].clientX + e.touches[1].clientX) / 2,
      my: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      s0: currentScale(),
      left: r.left,
      top: r.top,
    };
    ratio = 1;
    // The spread carries its own CSS zoom, which also scales transform-origin lengths.
    const z = parseFloat(spread.style.zoom) || 1;
    spread.style.transformOrigin = `${(start.mx - r.left) / z}px ${(start.my - r.top) / z}px`;
    spread.style.willChange = 'transform';
  };

  const onMove = (e: TouchEvent) => {
    if (!start) return;
    if (e.touches.length > 2) {
      // A third finger cancels the preview; the adapter's own handler takes over.
      start = null;
      reset();
      return;
    }
    if (e.touches.length !== 2) return;
    // Keep the adapter's per-event zoom (the slow path) from running.
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    ratio = Math.min(2 / start.s0, Math.max(0.3 / start.s0, dist(e.touches) / start.d));
    if (!raf) raf = requestAnimationFrame(paint);
  };

  const commit = () => {
    const s = start;
    start = null;
    const r = ratio;
    reset();
    if (!s || Math.abs(r - 1) < 0.005) return;
    w.menschenZoomBy(s.s0 * r - s.s0);
    // Keep the point between the fingers where it was.
    const s1 = currentScale();
    const k = s1 / s.s0;
    const lx = s.mx - s.left;
    const ly = s.my - s.top;
    const now = spread.getBoundingClientRect();
    const dx = now.left + lx * k - s.mx;
    const dy = now.top + ly * k - s.my;
    // Horizontal pan lives in the viewport. Vertical pan is the viewport only when it scrolls
    // vertically itself; otherwise (it grows with the page) the window scrolls.
    const cs = getComputedStyle(viewport);
    if (viewport.scrollWidth > viewport.clientWidth + 1) viewport.scrollLeft += dx;
    else window.scrollBy(dx, 0);
    if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && viewport.scrollHeight > viewport.clientHeight + 1) viewport.scrollTop += dy;
    else window.scrollBy(0, dy);
  };
  const onEnd = (e: TouchEvent) => {
    if (start && e.touches.length < 2) commit();
  };

  window.addEventListener('touchstart', onStart, {capture: true, passive: true});
  window.addEventListener('touchmove', onMove, {capture: true, passive: false});
  window.addEventListener('touchend', onEnd, {capture: true, passive: true});
  window.addEventListener('touchcancel', onEnd, {capture: true, passive: true});
  return () => {
    window.removeEventListener('touchstart', onStart, true);
    window.removeEventListener('touchmove', onMove, true);
    window.removeEventListener('touchend', onEnd, true);
    window.removeEventListener('touchcancel', onEnd, true);
    start = null;
    reset();
  };
}
