/* Menschen service worker: app shell plus on-demand caching of reader pages, transcripts and audio,
   so the books he teaches from open without internet. Audio is capped so the cache stays sensible. */
const VERSION = '2026-12-05.1';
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

async function networkFirst(request, name) {
  const cache = await caches.open(name);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const hit = await cache.match(request, {ignoreVary: true});
    if (hit) return hit;
    const shell = await caches.open(SHELL);
    const index = await shell.match('/index.html');
    if (index) return index;
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, PAGES));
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
