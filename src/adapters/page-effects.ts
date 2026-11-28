// Page-turn effects for the reader. The default ('curl') is the vendored
// PageFlip paper animation the site has always used; the other nine are
// lightweight two-phase CSS/WAAPI transitions on #spread around an instant
// PageFlip jump, so navigation stays fast and no page content is rasterized.
// The choice is persisted per device in localStorage and applied centrally
// from mountLesson through the window globals every adapter publishes,
// mirroring initReaderLayout. Attaches the chooser (a button after #fit plus
// a dialog) to the reader chrome; no-ops on standalone viewers.

type EffectName =
  | 'curl' | 'slide-push' | 'crossfade' | 'fade-white' | '3d-flip'
  | 'cube' | 'cover' | 'uncover' | 'zoom' | 'rotate';

const STORAGE_KEY = 'menschen-page-effect';
const D_OUT = 130, D_IN = 180;

// Zoom chrome (− / % / + / Fit) in the reader header. Removed at Hinawi's
// request on 2026-11-28 (pinch/double-tap only, like Netzwerky). Flip this
// to true to bring the controls back; nothing else needs to change.
export const SHOW_ZOOM_CHROME = false;

// Clone the spread as an absolutely-positioned overlay of the old page, in
// the same offsetParent so its box (including the inline zoom) matches the
// spread exactly.
const snapshotOldPage = (spread: HTMLElement, zIndex: number): HTMLElement => {
  const c = spread.cloneNode(true) as HTMLElement;
  c.removeAttribute('id');
  c.querySelectorAll('[id]').forEach(n => (n as HTMLElement).removeAttribute('id'));
  c.dataset.pageEffectClone = '1';
  Object.assign(c.style, {
    position: 'absolute',
    left: `${spread.offsetLeft}px`,
    top: `${spread.offsetTop}px`,
    width: `${spread.offsetWidth}px`,
    height: `${spread.offsetHeight}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: String(zIndex),
  });
  (spread.parentElement || document.body).appendChild(c);
  return c;
};

const EFFECTS: Array<{name: EffectName; label: string}> = [
  {name: 'curl', label: 'قلبة ورقة قطري بظل (الورق الحقيقي)'},
  {name: 'slide-push', label: 'سحب للشمال'},
  {name: 'crossfade', label: 'تلاشي'},
  {name: 'fade-white', label: 'تلاشي على أبيض'},
  {name: '3d-flip', label: 'قلبة ثلاثية الأبعاد'},
  {name: 'cube', label: 'مكعب'},
  {name: 'cover', label: 'تغطية'},
  {name: 'uncover', label: 'كشف'},
  {name: 'zoom', label: 'زووم'},
  {name: 'rotate', label: 'دوران خفيف'},
];

export function getPageEffect(): EffectName {
  const v = localStorage.getItem(STORAGE_KEY);
  return (EFFECTS.some(e => e.name === v) ? v : 'curl') as EffectName;
}

export function initPageEffects(): (() => void) | undefined {
  const flip = (window as any).menschenBook;
  const spread = document.querySelector<HTMLElement>('#spread');
  const viewport = document.querySelector<HTMLElement>('#viewport');
  const anchor = document.querySelector<HTMLElement>('#originalLink') ?? document.querySelector<HTMLElement>('header .actionLink');
  if (!flip || !spread || !viewport || !anchor) return undefined;

  const settings = flip.getSettings();
  const origNext = flip.flipNext.bind(flip);
  const origPrev = flip.flipPrev.bind(flip);
  const baseTime: number = settings.flippingTime ?? 600;
  const baseMouseEvents: boolean = settings.useMouseEvents !== false;
  let animating = false;

  const keyframes = (name: EffectName, d: number, phase: 'out' | 'in'): Keyframe[] | null => {
    const r = (deg: number) => `perspective(1400px) rotateY(${deg}deg)`;
    const table: Record<string, {out: Keyframe[] | null; inn: Keyframe[] | null}> = {
      'slide-push': {
        out: [{transform: 'translateX(0)'}, {transform: `translateX(${-100 * d}%)`}],
        inn: [{transform: `translateX(${100 * d}%)`}, {transform: 'translateX(0)'}],
      },
      crossfade: {out: [{opacity: '1'}, {opacity: '0'}], inn: [{opacity: '0'}, {opacity: '1'}]},
      'fade-white': {out: null, inn: null}, // handled with a white overlay
      '3d-flip': {
        out: [{transform: r(0)}, {transform: r(-90 * d)}],
        inn: [{transform: r(90 * d)}, {transform: r(0)}],
      },
      cube: {
        out: [{transform: r(0)}, {transform: `${r(-60 * d)} translateZ(-180px)`, opacity: '0.85'}],
        inn: [{transform: `${r(60 * d)} translateZ(-180px)`, opacity: '0.85'}, {transform: `${r(0)} translateZ(0)`, opacity: '1'}],
      },
      cover: {
        out: null,
        inn: [{transform: `translateX(${100 * d}%)`, boxShadow: '0 0 24px rgba(0,0,0,.35)'}, {transform: 'translateX(0)', boxShadow: '0 0 0 rgba(0,0,0,0)'}],
      },
      uncover: {
        out: [{transform: 'translateX(0)', boxShadow: '0 0 24px rgba(0,0,0,.35)'}, {transform: `translateX(${-100 * d}%)`, boxShadow: '0 0 24px rgba(0,0,0,.35)'}],
        inn: null,
      },
      zoom: {
        out: [{transform: 'scale(1)', opacity: '1'}, {transform: 'scale(1.12)', opacity: '0'}],
        inn: [{transform: 'scale(.94)', opacity: '0'}, {transform: 'scale(1)', opacity: '1'}],
      },
      rotate: {
        out: [{transform: 'rotate(0)', opacity: '1'}, {transform: `rotate(${4 * d}deg)`, opacity: '0'}],
        inn: [{transform: `rotate(${-3 * d}deg)`, opacity: '0'}, {transform: 'rotate(0)', opacity: '1'}],
      },
    };
    const row = table[name];
    return row ? (phase === 'out' ? row.out : row.inn) : null;
  };

  const jump = (dir: number) => {
    settings.flippingTime = 0;
    try {
      if (dir > 0) origNext('top'); else origPrev('top');
    } finally {
      settings.flippingTime = baseTime;
    }
  };

  const effectTurn = async (dir: number) => {
    const effect = getPageEffect();
    if (effect === 'curl' || animating) {
      if (dir > 0) origNext('top'); else origPrev('top');
      return;
    }
    animating = true;
    let clone: HTMLElement | undefined;
    const prevPos = spread.style.position, prevZ = spread.style.zIndex;
    try {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { jump(dir); return; }
      const d = dir > 0 ? 1 : -1;
      if (effect === 'fade-white') {
        const veil = document.createElement('div');
        veil.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;z-index:60;pointer-events:none';
        viewport.appendChild(veil);
        try {
          await veil.animate([{opacity: '0'}, {opacity: '1'}], {duration: D_OUT, easing: 'ease-in', fill: 'forwards'}).finished;
          const t = flip.getCurrentPageIndex() + d;
          jump(dir);
          await waitForPage(t);
          await veil.animate([{opacity: '1'}, {opacity: '0'}], {duration: D_IN, easing: 'ease-out', fill: 'forwards'}).finished;
        } finally { veil.remove(); }
        return;
      }
      const out = keyframes(effect, d, 'out');
      const inn = keyframes(effect, d, 'in');
      // Snapshot the old page and keep it covering the book while the instant
      // jump rebuilds the DOM underneath, so no half-built page can flash.
      // 'cover' wants the old page *under* the sliding new one instead.
      clone = snapshotOldPage(spread, effect === 'cover' ? 0 : 2);
      if (effect === 'cover') { spread.style.position = 'relative'; spread.style.zIndex = '1'; }
      const target = flip.getCurrentPageIndex() + d;
      jump(dir);
      spread.style.visibility = 'hidden';
      await waitForPage(target);
      // 3D effects fold the old page away first, then rotate the new one in;
      // everything else runs exit and entrance together.
      const sequential = effect === '3d-flip' || effect === 'cube';
      const outAnim = out && clone ? clone.animate(out, {duration: D_OUT, easing: 'ease-in', fill: 'forwards'}) : null;
      if (sequential && outAnim) await outAnim.finished;
      spread.style.visibility = '';
      const inAnim = inn ? spread.animate(inn, {duration: D_IN, easing: 'ease-out', fill: 'forwards'}) : null;
      if (!sequential && outAnim) await outAnim.finished;
      if (inAnim) await inAnim.finished;
    } catch {
      /* a cancelled animation (fast repeated turns) is fine */
    } finally {
      animating = false;
      clone?.remove();
      spread.style.visibility = '';
      spread.style.position = prevPos;
      spread.style.zIndex = prevZ;
      spread.getAnimations().forEach(a => a.cancel());
    }
  };

  // PageFlip's instant jump rebuilds the current page's DOM over the next
  // frame or two; wait until the target page index is live and a laid-out
  // page image is back before uncovering the spread. Capped at ~400ms so a
  // slow render can never stall navigation.
  const waitForPage = async (target: number) => {
    for (let i = 0; i < 24; i++) {
      if (flip.getCurrentPageIndex() === target) {
        const img = [...spread.querySelectorAll<HTMLImageElement>('img')]
          .find(im => im.getBoundingClientRect().height > 40);
        if (img) return;
      }
      await new Promise(r => requestAnimationFrame(r));
    }
  };

  const applyMode = () => {
    const effect = getPageEffect();
    if (effect === 'curl') {
      flip.flipNext = origNext;
      flip.flipPrev = origPrev;
      settings.useMouseEvents = baseMouseEvents;
    } else {
      settings.useMouseEvents = false; // no PageFlip drag-curl under CSS effects
      flip.flipNext = () => { void effectTurn(1); };
      flip.flipPrev = () => { void effectTurn(-1); };
    }
    document.querySelectorAll<HTMLInputElement>('input[name="pageEffect"]').forEach(r => {
      r.checked = r.value === effect;
    });
  };

  // Chooser: a small button in the header (after Fit) opening a dialog.
  const style = document.createElement('style');
  style.textContent = `
#pageEffectBtn{margin-inline-start:4px}
#pageEffectDialog{border:1px solid #d8cfc0;border-radius:12px;padding:16px 18px;max-width:min(92vw,360px);background:#fffdf9;color:#2b2b2b;font-family:inherit}
#pageEffectDialog::backdrop{background:rgba(0,0,0,.35)}
#pageEffectDialog h2{font-size:1rem;margin:0 0 10px;font-weight:600}
#pageEffectDialog label{display:flex;align-items:center;gap:8px;padding:6px 2px;font-size:.95rem;cursor:pointer;border-radius:8px}
#pageEffectDialog label:hover{background:#f4eee2}
#pageEffectDialog .done{margin-top:12px;width:100%;padding:8px 0;border:1px solid #d8cfc0;border-radius:8px;background:#f7f2e8;cursor:pointer;font-size:.95rem}
`;
  const btn = document.createElement('button');
  btn.id = 'pageEffectBtn';
  btn.type = 'button';
  btn.title = 'تأثير قلب الصفحة';
  btn.setAttribute('aria-label', 'تأثير قلب الصفحة');
  btn.textContent = '↦';
  const dialog = document.createElement('dialog');
  dialog.id = 'pageEffectDialog';
  dialog.dir = 'rtl';
  const list = EFFECTS.map(e =>
    `<label><input type="radio" name="pageEffect" value="${e.name}"> <span>${e.label}</span></label>`).join('');
  dialog.innerHTML = `<h2>تأثير قلب الصفحة</h2><form method="dialog">${list}<button class="done" value="done">تم</button></form>`;
  // Zoom chrome restore path (see SHOW_ZOOM_CHROME at the top): re-show the
  // kept-but-hidden #zoomValue span and re-add − / + / Fit around it, wired
  // to the zoom API every book adapter publishes.
  if (SHOW_ZOOM_CHROME) {
    const w = window as any;
    const zv = document.querySelector<HTMLElement>('#zoomValue');
    const mkBtn = (id: string, label: string, text: string, onClick: () => void) => {
      const b = document.createElement('button');
      b.id = id;
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.textContent = text;
      b.addEventListener('click', onClick);
      return b;
    };
    const minus = mkBtn('minus', 'Verkleinern', '−', () => w.menschenZoomBy?.(-0.2));
    const plus = mkBtn('plus', 'Vergrößern', '+', () => w.menschenZoomBy?.(0.2));
    const fitBtn = mkBtn('fit', 'Fit width', 'Fit', () => w.menschenFitZoom?.());
    if (zv) {
      zv.hidden = false;
      zv.style.display = '';
      zv.insertAdjacentElement('beforebegin', minus);
      zv.insertAdjacentElement('afterend', fitBtn);
      zv.insertAdjacentElement('afterend', plus);
    } else {
      [minus, plus, fitBtn].forEach(b => anchor.insertAdjacentElement('beforebegin', b));
    }
  }
  anchor.insertAdjacentElement('beforebegin', btn);
  document.body.appendChild(style);
  document.body.appendChild(dialog);

  const onOpen = () => { applyMode(); dialog.showModal(); };
  const onChange = (e: Event) => {
    const t = e.target as HTMLInputElement;
    if (t?.name === 'pageEffect') {
      localStorage.setItem(STORAGE_KEY, t.value);
      applyMode();
    }
  };
  btn.addEventListener('click', onOpen);
  dialog.addEventListener('change', onChange);

  applyMode();

  return () => {
    flip.flipNext = origNext;
    flip.flipPrev = origPrev;
    settings.useMouseEvents = baseMouseEvents;
    settings.flippingTime = baseTime;
    btn.removeEventListener('click', onOpen);
    dialog.removeEventListener('change', onChange);
    btn.remove();
    dialog.remove();
    style.remove();
    spread.getAnimations().forEach(a => a.cancel());
  };
}
