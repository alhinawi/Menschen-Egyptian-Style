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
