/* Menschen service worker: app shell plus on-demand caching of reader pages, transcripts and audio,
   so the books he teaches from open without internet. Audio is capped so the cache stays sensible. */
const VERSION = '2026-12-05.3';
const SHELL = 'menschen-shell-' + VERSION;
const PAGES = 'menschen-pages-' + VERSION;
const ASSETS = 'menschen-assets-' + VERSION;
const MEDIA = 'menschen-media-' + VERSION;
const MEDIA_MAX = 400;
const AUDIO_ORIGIN = 'https://menscheny-audio.pages.dev';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(['/', '/index.html'].map(url => cache.add(new Request(url, {cache: 'reload'})).catch(() => {})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, PAGES, ASSETS, MEDIA]);
    for (const key of await caches.keys()) {
      if (key.startsWith('menschen-') && !keep.has(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'VERSION' && event.source) event.source.postMessage({type: 'VERSION', version: VERSION});
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) event.waitUntil((async () => {
    const assets = await caches.open(ASSETS);
    const media = await caches.open(MEDIA);
    for (const url of data.urls.slice(0, 400)) {
      try {
        const target = /\.mp3$/i.test(new URL(url).pathname) ? media : assets;
        if (await target.match(url)) continue;
        const response = await fetch(url);
        if (response && response.ok) await target.put(url, response);
      } catch (error) { /* a missing side file must not fail the rest */ }
    }
    await trim(MEDIA, MEDIA_MAX);
    if (event.source) event.source.postMessage({type: 'CACHED'});
  })());
  if (data.type === 'DELETE_URLS' && Array.isArray(data.urls)) event.waitUntil((async () => {
    for (const name of [PAGES, ASSETS, MEDIA]) {
      const cache = await caches.open(name);
      for (const url of data.urls) await cache.delete(url, {ignoreVary: true}).catch(() => {});
    }
    if (event.source) event.source.postMessage({type: 'FREED'});
  })());
  if (data.type === 'CACHE_URL' && data.url) event.waitUntil(caches.open(PAGES).then(cache => cache.add(new Request(data.url, {cache: 'reload'}))).catch(() => {}));
});

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  for (const key of keys.slice(0, keys.length - max)) await cache.delete(key);
}

async function cacheFirst(request, name, max) {
  const cache = await caches.open(name);
  const hit = await cache.match(request, {ignoreVary: true});
  if (hit) return hit;
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    const copy = response.clone();
    cache.put(request, copy).then(() => trim(name, max)).catch(() => {});
  }
  return response;
}

/* Last-resort page so a lesson that was never saved offline never lands on the browser's
   own error screen: it says the page is not saved yet and links back to the library. */
const OFFLINE_HTML = '<!doctype html><html lang="de"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>'
  + '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
  + 'background:#fdfaf2;color:#2b2620;font-family:Georgia,serif;padding:28px;text-align:center}'
  + 'h1{font-size:19px;margin:0 0 10px}p{font-size:14px;line-height:1.5;margin:0 0 6px}'
  + 'p.ar{direction:rtl;font-size:14px;margin-top:10px}'
  + 'a{display:inline-block;margin-top:20px;padding:11px 20px;border-radius:999px;background:#713c46;'
  + 'color:#fff;text-decoration:none;font-size:14px}</style></head><body><div>'
  + '<h1>Diese Seite ist offline nicht gespeichert</h1>'
  + '<p>Für offline musst du die Lektion vorher herunterladen.</p>'
  + '<p class="ar">الصفحة دي مش محفوظة أوفلاين. نزّل الدرس الأول عشان تفتحه من غير نت.</p>'
  + '<a href="/">Zur Bibliothek</a></div></body></html>';

async function offlineShell() {
  const shell = await caches.open(SHELL);
  for (const key of ['/index.html', '/']) {
    const hit = await shell.match(key, {ignoreVary: true});
    if (hit) return hit;
  }
  return new Response(OFFLINE_HTML, {status: 200, headers: {'content-type': 'text/html; charset=utf-8'}});
}

/* Navigations: a cached page answers at once and is refreshed in the background. When nothing is
   cached we only go to the network if the device says it is online, because a navigation whose
   fetch() fails while offline is failed by the browser before a cached fallback can answer. */
async function navigation(request) {
  const cache = await caches.open(PAGES);
  const hit = await cache.match(request, {ignoreVary: true});
  if (hit) {
    fetch(request).then(response => { if (response && response.ok) cache.put(request, response.clone()).catch(() => {}); }).catch(() => {});
    return hit;
  }
  if (self.navigator && self.navigator.onLine === false) return offlineShell();
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    return offlineShell();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    event.respondWith(navigation(request));
    return;
  }
  if (url.origin === self.location.origin && /\.(?:js|css|woff2?|svg|png|jpe?g|webp|json|webmanifest)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request, ASSETS, MEDIA_MAX));
    return;
  }
  if (/\.mp3$/i.test(url.pathname) && (url.origin === self.location.origin || url.href.startsWith(AUDIO_ORIGIN))) {
    event.respondWith(cacheFirst(request, MEDIA, MEDIA_MAX));
  }
});
