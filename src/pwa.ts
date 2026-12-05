// Installability and offline: the service worker keeps the reader shell, the pages he opened and
// the audio he played, and offers a refresh as soon as a newer build is waiting.
function savePageResources() {
  const controller = navigator.serviceWorker.controller;
  if (!controller) return;
  const urls = performance.getEntriesByType('resource')
    .map(entry => entry.name)
    .filter(url => url.startsWith(location.origin) && !url.includes('/api/'))
    .slice(0, 400);
  if (urls.length) controller.postMessage({type: 'CACHE_URLS', urls});
}

export function registerPwa() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.ready.then(ready => {
      const page = ready.active;
      if (page) page.postMessage({type: 'CACHE_URL', url: location.href});
    }).catch(() => {});
    navigator.serviceWorker.register('/sw.js', {scope: '/'}).then(registration => {
      const offer = (worker: ServiceWorker) => {
        if (document.querySelector('.pwaUpdate')) return;
        const bar = document.createElement('div');
        bar.className = 'pwaUpdate';
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(var(--reader-controls-height,56px) + 12px);z-index:80;display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 12px;border-radius:10px;background:#315a4a;color:#fffefa;font:600 14px system-ui,sans-serif;box-shadow:0 6px 18px #0003';
        const label = document.createElement('span');
        label.textContent = 'Neue Version verfügbar';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Aktualisieren';
        button.style.cssText = 'flex:none;padding:8px 12px;border:0;border-radius:8px;background:#fffefa;color:#315a4a;font:700 14px system-ui,sans-serif;cursor:pointer';
        button.addEventListener('click', () => {
          button.disabled = true;
          button.textContent = 'Lädt …';
          worker.postMessage({type: 'SKIP_WAITING'});
        });
        bar.append(label, button);
        document.body.appendChild(bar);
      };
      if (registration.waiting) offer(registration.waiting);
      window.setTimeout(savePageResources, 4000);
      window.setTimeout(startLessonDownload, 4500);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePageResources(); });
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) offer(installing);
        });
      });
    }).catch(() => {});
  });
}


type DownloadRecord = {urls: string[]; at: number};
const DOWNLOADS = 'menschen-offline-lessons';

function readDownloads(): Record<string, DownloadRecord> {
  try { return JSON.parse(localStorage.getItem(DOWNLOADS) || '{}'); } catch { return {}; }
}

function writeDownloads(value: Record<string, DownloadRecord>) {
  try { localStorage.setItem(DOWNLOADS, JSON.stringify(value)); } catch {}
}

function lessonResources(): string[] {
  const urls = new Set<string>();
  urls.add(location.origin + location.pathname);
  document.querySelectorAll<HTMLImageElement>('img[src]').forEach(img => {
    if (img.src.startsWith(location.origin)) urls.add(img.src);
  });
  document.querySelectorAll<HTMLAudioElement>('audio').forEach(audio => {
    const src = audio.getAttribute('src') || audio.querySelector('source')?.getAttribute('src') || '';
    if (src) urls.add(new URL(src, location.href).href);
  });
  performance.getEntriesByType('resource').forEach(entry => {
    if (entry.name.startsWith(location.origin) && !entry.name.includes('/api/')) urls.add(entry.name);
  });
  return [...urls];
}

function send(message: unknown): Promise<void> {
  return new Promise(resolve => {
    const worker = navigator.serviceWorker.controller;
    if (!worker) { resolve(); return; }
    const done = (event: MessageEvent) => {
      if (event.data && (event.data.type === 'CACHED' || event.data.type === 'FREED')) {
        navigator.serviceWorker.removeEventListener('message', done);
        resolve();
      }
    };
    navigator.serviceWorker.addEventListener('message', done);
    worker.postMessage(message);
    window.setTimeout(() => { navigator.serviceWorker.removeEventListener('message', done); resolve(); }, 60000);
  });
}

function mountDownloadButton() {
  const key = location.pathname;
  if (!document.querySelector('#viewport') || document.querySelector('.pwaDownload')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pwaDownload';
  button.style.cssText = 'position:fixed;right:10px;top:calc(var(--reader-header-height,60px) + 6px);z-index:70;padding:8px 12px;border:1px solid #b6c8ba;border-radius:999px;background:#fffefa;color:#315a4a;font:700 13px system-ui,sans-serif;box-shadow:0 2px 8px #0002;cursor:pointer';
  const paint = () => {
    const record = readDownloads()[key];
    button.textContent = record ? '✓ Offline gespeichert · freigeben' : 'Offline speichern';
    button.title = record ? 'Gespeicherte Seiten und Audios freigeben' : 'Diese Lektion mit Seiten, Audio und Transkript offline speichern';
  };
  button.addEventListener('click', async () => {
    const record = readDownloads()[key];
    button.disabled = true;
    if (record) {
      await send({type: 'DELETE_URLS', urls: record.urls});
      const all = readDownloads();
      delete all[key];
      writeDownloads(all);
    } else {
      const urls = lessonResources();
      button.textContent = 'Speichert …';
      await send({type: 'CACHE_URLS', urls});
      const all = readDownloads();
      all[key] = {urls, at: Date.now()};
      writeDownloads(all);
    }
    button.disabled = false;
    paint();
  });
  paint();
  document.body.appendChild(button);
}

export function startLessonDownload() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return;
  mountDownloadButton();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mountDownloadButton(); });
}
