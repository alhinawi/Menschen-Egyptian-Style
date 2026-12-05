// Install prompt: a small banner offering to install the app, the same shape the
// owner asked for on Netzwerky.
//
// Rules this file keeps:
// - Chrome and Android fire `beforeinstallprompt`. It is held, never used to block
//   the page, and the banner's install button replays it.
// - iOS Safari has no such event, so it gets one plain line (Share, then Add to
//   Home Screen) and no button that cannot work.
// - Nothing is shown inside an installed app, and nothing is shown again once the
//   reader closes the banner: the dismissal is kept in localStorage for good.
// - The banner is created after the page has loaded and painted, and it sits above
//   the reader's bottom bar so it never covers the toolbar or the page text.
import {getUiLanguage, subscribeUiLanguage, type UiLanguage} from './ui-language';

const DISMISSED = 'menschen-install-dismissed';

type InstallCopy = {line: string; install: string; close: string; hint: string};

const COPY: Record<UiLanguage, InstallCopy> = {
  ar: {
    line: 'سطّبه على الشاشة الرئيسية ويفتح من غير نت',
    install: 'سطّب',
    close: 'اقفل',
    hint: 'من زر المشاركة، اختار «إضافة إلى الشاشة الرئيسية»',
  },
  en: {
    line: 'Install it on your home screen and it opens without internet',
    install: 'Install',
    close: 'Close',
    hint: 'From Share, choose “Add to Home Screen”',
  },
  de: {
    line: 'Auf dem Startbildschirm installieren, dann öffnet es ohne Internet',
    install: 'Installieren',
    close: 'Schließen',
    hint: 'Über „Teilen“ und dann „Zum Home-Bildschirm“',
  },
};

type InstallEvent = Event & {
  prompt?: () => Promise<void>;
  userChoice?: Promise<{outcome: 'accepted' | 'dismissed'}>;
};

function copy(): InstallCopy {
  return COPY[getUiLanguage()] || COPY.en;
}

function isStandalone(): boolean {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
  } catch { /* no matchMedia: fall through */ }
  return (navigator as unknown as {standalone?: boolean}).standalone === true;
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  return ios && !otherBrowser;
}

function isDismissed(): boolean {
  try { return localStorage.getItem(DISMISSED) === '1'; } catch { return false; }
}

function rememberDismissed(): void {
  try { localStorage.setItem(DISMISSED, '1'); } catch { /* private mode: banner returns next visit */ }
}

const STYLE = `
.menschen-install{position:fixed;left:50%;transform:translateX(-50%);z-index:60;
  bottom:calc(86px + env(safe-area-inset-bottom,0px));width:calc(100% - 24px);max-width:430px;
  display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;border-radius:12px;box-sizing:border-box;
  background:#fffefa;border:1px solid #d8c8a6;box-shadow:0 6px 20px #45372326;
  font:13px/1.3 Arial,sans-serif;color:#354738}
.menschen-install span{flex:1 1 auto;min-width:0}
.menschen-install button{appearance:none;cursor:pointer;touch-action:manipulation;
  display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:6px 11px;
  border-radius:9px;border:1px solid #713c46;background:#713c46;color:#fffefa;
  font:600 13px/1 Arial,sans-serif;flex:0 0 auto}
.menschen-install button.x{min-width:34px;padding:6px 9px;background:#fffefa;color:#746a58;border-color:#d8c8a6;font-size:16px}
.menschen-install button:focus-visible{outline:2px solid #713c46;outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.menschen-install{animation:menschen-install-in .18s ease-out}}
@keyframes menschen-install-in{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}
`;

export function installInstallPrompt(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (isStandalone() || isDismissed()) return;

  let deferred: InstallEvent | null = null;
  let element: HTMLDivElement | null = null;

  const style = document.createElement('style');
  style.textContent = STYLE;

  function hide(): void {
    if (element && element.parentNode) element.parentNode.removeChild(element);
    element = null;
  }

  function show(withHint: boolean): void {
    if (element || isStandalone() || isDismissed()) return;
    if (!withHint && !deferred) return;
    const text = copy();
    element = document.createElement('div');
    element.className = 'menschen-install';
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-label', withHint ? text.hint : text.line);
    const line = document.createElement('span');
    line.textContent = withHint ? text.hint : text.line;
    element.appendChild(line);
    if (!withHint) {
      const install = document.createElement('button');
      install.type = 'button';
      install.textContent = text.install;
      install.addEventListener('click', async () => {
        const event = deferred;
        if (!event || typeof event.prompt !== 'function') { hide(); return; }
        try {
          await event.prompt();
          const choice = event.userChoice ? await event.userChoice : null;
          if (choice && choice.outcome === 'accepted') rememberDismissed();
        } catch { /* the browser declined to prompt */ }
        hide();
      });
      element.appendChild(install);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'x';
    close.setAttribute('aria-label', text.close);
    close.textContent = '×';
    close.addEventListener('click', () => { rememberDismissed(); hide(); });
    element.appendChild(close);
    if (!style.parentNode) document.head.appendChild(style);
    document.body.appendChild(element);
  }

  const afterPaint = (fn: () => void): void => {
    const run = (): void => {
      const idle = (window as unknown as {requestIdleCallback?: (cb: () => void, opts?: {timeout: number}) => void}).requestIdleCallback;
      if (idle) idle(fn, {timeout: 2500});
      else window.setTimeout(fn, 900);
    };
    if (document.readyState === 'complete') run();
    else window.addEventListener('load', run, {once: true});
  };

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferred = event as InstallEvent;
    afterPaint(() => show(false));
  });

  window.addEventListener('appinstalled', () => { rememberDismissed(); hide(); });

  // iOS Safari never fires the event: one line, no button, once.
  if (isIosSafari()) afterPaint(() => show(true));

  // The banner text follows the interface language if the reader switches it.
  subscribeUiLanguage(() => {
    if (!element) return;
    const text = copy();
    const line = element.querySelector('span');
    const install = element.querySelector('button:not(.x)');
    if (line) line.textContent = element.getAttribute('aria-label') === text.hint ? text.hint : text.line;
    if (install) install.textContent = text.install;
    const close = element.querySelector('button.x');
    if (close) close.setAttribute('aria-label', text.close);
  });
}
