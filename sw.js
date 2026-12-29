/* Menschen service worker: app shell plus on-demand caching of reader pages, transcripts and audio,
   so the books he teaches from open without internet. Audio is capped so the cache stays sensible.

   Two rules this worker never breaks, learned from a run that saved HTML under .mp3 keys:
   - a response is only stored (and only served from cache) when its content-type matches the
     cache it goes into: audio/* for the media cache, image/* for images, never HTML for a script;
   - the recorded tracks are not files on this host. /assets/*.mp3 here is the SPA fallback, and
     the real recording lives on the audio host under the same path, so media always resolves
     through the audio host before anything is stored. */
/* Stamped by vite.config.js closeBundle on every build: a hash of the built files.
   The worker's own bytes have to change on every deploy, or the browser never installs a
   new one and an installed app stays on the build it first received. */
const VERSION = '__MENSCHEN_BUILD__';
// Cache names carry no build id. A build id in the name meant every upgrade deleted the caches,
// and a reader's saved lessons live in them, so each release silently threw them away. Names are
// now stable and activate() carries an older build's entries across instead of deleting them.
const SHELL = 'menschen-shell';
const PAGES = 'menschen-pages';
const ASSETS = 'menschen-assets';
const MEDIA = 'menschen-media';
const MEDIA_MAX = 400;
/* What the last activate() carried across from an older build, reported to the page so it can
   wait for the migration before it judges whether a saved lesson is still there. */
const migrationState = {done: false, migrated: 0, dropped: 0};
const ASSETS_MAX = 3000;
const AUDIO_ORIGIN = 'https://menscheny-audio.pages.dev';
const OFFLINE_COPY = '/__menschen-offline-copy';

const AUDIO = /^audio\//i;
const IMAGE = /^image\//i;
const HTML = /^text\/html/i;
const NOT_HTML = /^(?!text\/html)/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(['/', '/index.html'].map(url => cache.add(new Request(url, {cache: 'reload'})).catch(() => {})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // A cache from an older build (menschen-pages-2026-12-05.12 and friends) is moved into the
    // stable cache of its kind, entry by entry, before it is dropped. Nothing a reader saved is
    // lost on upgrade, and no future build can lose it by renaming a cache.
    const keep = new Set([SHELL, PAGES, ASSETS, MEDIA]);
    migrationState.migrated = 0;
    migrationState.dropped = 0;
    const target = key =>
      key.startsWith('menschen-media') ? MEDIA
      : key.startsWith('menschen-pages') ? PAGES
      : key.startsWith('menschen-assets') ? ASSETS
      : SHELL;
    for (const key of await caches.keys()) {
      if (!key.startsWith('menschen-') || keep.has(key)) continue;
      let lost = 0;
      try {
        const from = await caches.open(key);
        const to = await caches.open(target(key));
        for (const request of await from.keys()) {
          if (await to.match(request, {ignoreVary: true})) continue;
          const response = await from.match(request, {ignoreVary: true});
          if (!response) continue;
          // A redirected response cannot be stored again, so every entry is rewrapped first, the
          // same way stored pages already are. A failure is counted, never silently dropped.
          try { await to.put(request, withoutRedirect(response)); migrationState.migrated += 1; } catch (error) { lost += 1; }
        }
      } catch (error) { /* a cache we cannot read is dropped below */ }
      if (lost) {
        // Never drop the source while it still holds something we could not carry across.
        migrationState.dropped += lost;
        console.warn('menschen: could not carry ' + lost + ' entries out of ' + key);
      } else {
        await caches.delete(key);
      }
    }
    migrationState.done = true;
    for (const client of await self.clients.matchAll()) client.postMessage({type: 'MIGRATED', migrated: migrationState.migrated, dropped: migrationState.dropped});
    await offlineText();
    const shell = await cachedShell();
    if (shell) await keepShellAssets(shell);
    await self.clients.claim();
  })());
});

/* Which content type a URL must answer with before it may sit in a cache. */
function expectedType(pathname) {
  if (/\.mp3$/i.test(pathname)) return AUDIO;
  if (/\.(?:png|jpe?g|webp|gif|svg|ico|avif)$/i.test(pathname)) return IMAGE;
  if (/\.(?:js|mjs|css|json|webmanifest|woff2?|ttf|otf|map)$/i.test(pathname)) return NOT_HTML;
  if (/\.html?$/i.test(pathname) || pathname === '/') return HTML;
  return null;
}

function typeOk(response, expected) {
  if (!response) return false;
  if (response.status === 206 || response.type === 'opaque' || response.type === 'opaqueredirect') return false;
  if (!expected) return response.ok;
  return expected.test(response.headers.get('content-type') || '');
}

function storeable(response, expected) {
  return !!response && response.status === 200 && typeOk(response, expected);
}

/* A navigation may not be answered with a redirected Response (the fetch spec forbids it, and the
   browser turns it into net::ERR_FAILED), and Pages answers /lesson.html with a 308 to /lesson, so
   every page fetched through a redirect is stored and served as a clean copy. Only ok responses are
   wrapped: a redirected 404 stays a 404 and is never stored as if it were a lesson. */
function withoutRedirect(response) {
  if (!response || !response.redirected || !response.ok) return response;
  return new Response(response.body, {status: response.status, statusText: response.statusText, headers: response.headers});
}

/* The same recording answers at /assets/x.mp3 on the audio host and, as the SPA fallback, on this
   host. Both keys are checked so a lesson saved before the split still plays. */
function twinUrls(href) {
  const url = new URL(href, self.location.href);
  const list = [url.href];
  if (/\.mp3$/i.test(url.pathname)) {
    if (url.origin === self.location.origin) list.unshift(AUDIO_ORIGIN + url.pathname + url.search);
    else if (url.origin === AUDIO_ORIGIN) list.push(self.location.origin + url.pathname + url.search);
  }
  return [...new Set(list)];
}

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  for (const key of keys.slice(0, keys.length - max)) await cache.delete(key);
}

/* Fetch one URL for the download flow. Returns true only when the bytes really landed in a cache
   with the content type that cache is for. */
async function storeOne(href) {
  let target;
  try { target = new URL(href, self.location.href); } catch { return false; }
  const expected = expectedType(target.pathname);
  if (!expected || target.pathname.startsWith('/api/')) return false;
  const name = expected === AUDIO ? MEDIA : expected === HTML ? PAGES : ASSETS;
  const cache = await caches.open(name);
  const existing = await cache.match(target.href, {ignoreVary: true});
  if (existing && typeOk(existing, expected)) return true;
  if (existing) await cache.delete(target.href, {ignoreVary: true}).catch(() => {});
  for (const candidate of twinUrls(target.href)) {
    let response;
    try {
      response = await fetch(candidate, {cache: 'reload', credentials: 'omit', mode: 'cors'});
    } catch (error) { continue; }
    if (!storeable(response, expected)) continue;
    const clean = expected === HTML ? withoutRedirect(response) : response;
    await cache.put(target.href, clean.clone()).catch(() => {});
    const stored = await cache.match(target.href, {ignoreVary: true});
    if (stored && typeOk(stored, expected)) {
      // A page must never be stored as a redirected response: the browser cannot be handed one.
      if (expected === HTML && stored.redirected) {
        await cache.delete(target.href, {ignoreVary: true}).catch(() => {});
        return false;
      }
      // A page answers at /lesson and /lesson.html; keep both keys so a reload finds it either way.
      if (expected === HTML) {
        for (const key of pageCandidates(target.href)) {
          if (key === target.href) continue;
          await cache.put(key, clean.clone()).catch(() => {});
        }
      }
      return true;
    }
  }
  return false;
}

async function saveOfflineCopy(copy) {
  try {
    const key = langKey(copy && copy.lang);
    if (!key) return;
    const settled = {lang: key, dir: copy.dir || (key === 'ar' ? 'rtl' : 'ltr'), title: copy.title, body: copy.body, link: copy.link};
    copies[key] = settled;
    lastCopyLang = key;
    const cache = await caches.open(SHELL);
    await cache.put(OFFLINE_COPY, new Response(JSON.stringify(settled), {headers: {'content-type': 'application/json'}}));
  } catch (error) { /* the page will send it again */ }
}

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'VERSION' && event.source) event.source.postMessage({type: 'VERSION', version: VERSION});
  if (data.type === 'LANG' && data.copy) event.waitUntil(saveOfflineCopy(data.copy));
  if (data.type === 'MIGRATION_STATE' && event.source) {
    event.source.postMessage({type: 'MIGRATED', done: migrationState.done, migrated: migrationState.migrated, dropped: migrationState.dropped});
  }
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) event.waitUntil((async () => {
    const stored = [];
    const failed = [];
    const list = data.urls.slice(0, 400);
    let done = 0;
    for (const url of list) {
      let ok = false;
      try { ok = await storeOne(url); } catch (error) { ok = false; }
      (ok ? stored : failed).push(url);
      done++;
      // Tell the page which file just finished with, and whether it really landed in a cache, so
      // the drawer can count saved pages instead of guessing from a share of the files.
      if (event.source) event.source.postMessage({type: 'CACHE_PROGRESS', id: data.id, done, total: list.length, url, ok});
    }
    await trim(MEDIA, MEDIA_MAX);
    await trim(ASSETS, ASSETS_MAX);
    if (event.source) event.source.postMessage({type: 'CACHED', stored, failed});
  })());
  if (data.type === 'DELETE_URLS' && Array.isArray(data.urls)) event.waitUntil((async () => {
    const names = (await caches.keys()).filter(key => key.startsWith('menschen-'));
    for (const name of names) {
      const cache = await caches.open(name);
      for (const url of data.urls) {
        for (const key of twinUrls(url)) await cache.delete(key, {ignoreVary: true}).catch(() => {});
      }
    }
    if (event.source) event.source.postMessage({type: 'FREED'});
  })());
  if (data.type === 'CACHE_URL' && data.url) event.waitUntil((async () => {
    const cache = await caches.open(PAGES);
    const response = await fetch(new Request(data.url, {cache: 'reload'})).catch(() => null);
    if (storeable(response, HTML)) await cache.put(new Request(data.url), response.clone()).catch(() => {});
  })());
});

async function cacheFirst(request, name, max, expected) {
  const cache = await caches.open(name);
  const hit = await cache.match(request, {ignoreVary: true});
  if (hit) {
    if (typeOk(hit, expected)) return hit;
    // a poisoned entry from an older build: drop it and go to the network
    await cache.delete(request, {ignoreVary: true}).catch(() => {});
  }
  // The shell's own script and stylesheet live in the shell cache, which is never trimmed, so a
  // full asset cache cannot take the app's bundle away from an offline reader.
  if (name === ASSETS) {
    const kept = await caches.match(request, {ignoreVary: true}).catch(() => null);
    if (kept && typeOk(kept, expected)) return kept;
  }
  const response = await fetch(request);
  if (storeable(response, expected) && !/__rangeprobe/.test(request.url)) {
    cache.put(request, response.clone()).then(() => trim(name, max)).catch(() => {});
  }
  return response;
}

/* Recorded audio: the real file is on the audio host, whatever URL the page asked for. */
async function mediaFirst(request, url) {
  const cache = await caches.open(MEDIA);
  const keys = twinUrls(url.href);
  for (const key of keys) {
    const hit = await cache.match(key, {ignoreVary: true});
    if (hit && typeOk(hit, AUDIO)) {
      if (key !== url.href) cache.put(request, hit.clone()).catch(() => {});
      return hit;
    }
    if (hit) await cache.delete(key, {ignoreVary: true}).catch(() => {});
  }
  // A recording saved under another build's cache name is still a recording this device holds.
  for (const key of keys) {
    const kept = await caches.match(key, {ignoreVary: true}).catch(() => null);
    if (kept && typeOk(kept, AUDIO)) return kept;
  }
  for (const key of keys) {
    let response;
    try { response = await fetch(key); } catch (error) { continue; }
    if (storeable(response, AUDIO)) {
      cache.put(request, response.clone()).then(() => trim(MEDIA, MEDIA_MAX)).catch(() => {});
      return response;
    }
    // A player must never receive the HTML fallback as if it were a recording.
  }
  return Response.error();
}

/* Last-resort page so a lesson that was never saved offline never lands on the browser's
   own error screen: it says the page is not saved yet and links back to the library.
   The wording comes from the page (ui-language.ts) through the LANG message, so an Arabic
   reader gets Arabic here too. */
/* One language per notice. Mixing Arabic and German on one line breaks the sentence in
   both directions, so the copy is kept per language and only one is ever rendered. The
   German string is the fallback, since this is a German-learning site. */
const FALLBACK_COPY = {
  de: {
    lang: 'de',
    dir: 'ltr',
    title: 'Diese Seite ist offline nicht gespeichert',
    body: 'Für offline musst du die Lektion vorher herunterladen.',
    link: 'Zur Bibliothek',
  },
};
const copies = Object.create(null);
// The reader's own language, as the page last told us through the LANG message. The shell's static
// html lang is a build artifact and never decides what a reader sees.
let lastCopyLang = '';

function langKey(lang) {
  const value = String(lang || '').toLowerCase();
  if (value.startsWith('ar')) return 'ar';
  if (value.startsWith('en')) return 'en';
  if (value.startsWith('de')) return 'de';
  return '';
}

function noticeCopy() {
  return copies[lastCopyLang] || copies.de || copies.en || copies.ar || FALLBACK_COPY.de;
}

function offlinePage(text) {
  const lang = text.lang || 'de';
  const dir = text.dir || (lang === 'ar' ? 'rtl' : 'ltr');
  return '<!doctype html><html lang="' + lang + '" dir="' + dir + '"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + text.title + '</title>'
    + '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
    + 'background:#fdfaf2;color:#2b2620;font-family:Georgia,serif;padding:28px;text-align:center}'
    + 'h1{font-size:19px;margin:0 0 10px}p{font-size:14px;line-height:1.5;margin:0 0 6px}'
    + 'a{display:inline-block;margin-top:20px;padding:11px 20px;border-radius:999px;background:#713c46;'
    + 'color:#fff;text-decoration:none;font-size:14px}</style></head><body><div>'
    + '<h1>' + text.title + '</h1>'
    + '<p>' + text.body + '</p>'
    + '<a href="/">' + text.link + '</a></div></body></html>';
}

/* Pick up the stored wording, and read the reader's language off the cached shell so the
   notice is written in the language the app itself is in. */
async function offlineText() {
  try {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(OFFLINE_COPY);
    if (hit) {
      const stored = await hit.json();
      const key = langKey(stored && stored.lang);
      // The stored copy is the last one the page sent, so its language is the reader's own.
      if (key) { copies[key] = stored; lastCopyLang = key; }
    }
  } catch (error) { /* fall back to German */ }
  return noticeCopy();
}

/* The shell's own script and stylesheet are kept in the shell cache, which trim() never touches:
   without this a reader who has cached a few hundred assets can lose the app's bundle and the
   shell boots to a blank page offline. */
async function keepShellAssets(response) {
  try {
    const text = await response.clone().text();
    const urls = [...new Set([...text.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]))];
    if (!urls.length) return;
    const shell = await caches.open(SHELL);
    for (const url of urls) {
      const have = await shell.match(url, {ignoreVary: true});
      if (have) continue;
      try {
        const fresh = await fetch(url, {cache: 'no-store'});
        if (fresh.ok && storeable(fresh, expectedType(url))) await shell.put(url, withoutRedirect(fresh));
      } catch (error) { /* offline: the next online visit keeps them */ }
    }
  } catch (error) { /* a shell we cannot read is not fatal */ }
}

/* The app shell, rewritten as a plain response: a redirected entry may not answer a navigation. */
async function cachedShell() {
  try {
    const shell = await caches.open(SHELL);
    for (const key of ['/index.html', '/']) {
      const hit = await shell.match(key, {ignoreVary: true});
      if (hit) return withoutRedirect(hit);
    }
  } catch (error) { /* fall through to any other cache we own */ }
  // A device can carry a shell stored under another build's cache name; the app must still boot.
  for (const key of ['/index.html', '/']) {
    const hit = await caches.match(key, {ignoreVary: true}).catch(() => null);
    if (hit) return withoutRedirect(hit);
  }
  return null;
}

/** The notice page, built synchronously from the wording already in hand. Never fails, so an
    offline navigation always ends on a page the reader can read. */
async function noticeResponse() {
  // A worker that has just started has no copy in memory yet: read the one the page stored, so the
  // notice is in the reader's own language even before any page has loaded in this session.
  if (!lastCopyLang) await offlineText();
  return new Response(offlinePage(noticeCopy()), {status: 200, headers: {'content-type': 'text/html; charset=utf-8'}});
}

/* The same document answers at /l4-6 and /l4-6.html, and a stored key keeps whatever fragment the
   page had, so every spelling of a navigation URL is tried. */
function pageCandidates(href) {
  let url;
  try { url = new URL(href, self.location.href); } catch { return []; }
  const list = [];
  const add = pathname => list.push(url.origin + pathname + url.search);
  add(url.pathname);
  if (/\.html$/.test(url.pathname)) add(url.pathname.replace(/\.html$/, ''));
  else if (/\/$/.test(url.pathname)) add(url.pathname + 'index.html');
  else add(url.pathname + '.html');
  return [...new Set(list)];
}

async function cachedPage(request) {
  for (const key of pageCandidates(request.url)) {
    const hit = await caches.match(key, {ignoreVary: true}).catch(() => null);
    if (hit && hit.ok && typeOk(hit, HTML)) return hit;
  }
  return null;
}

/* A reader on a train moves between saved lessons for minutes at a time; a probe that has just
   failed is remembered for half a minute so each of those navigations does not pay the timeout
   again. A successful probe clears the verdict immediately. */
let offlineUntil = 0;

/* A reader on a train moves between saved lessons for minutes at a time. After a failed probe the
   following probes get a short budget instead of the full one, so a connection that comes back is
   used again on the very next navigation and an offline reader does not pay the full timeout on
   every tap. The verdict never blocks the network by itself: only a probe that fails does. */
async function reachable() {
  const recentFailure = Date.now() < offlineUntil;
  try {
    await Promise.race([
      fetch('/__sw-probe__?t=' + Date.now(), {method: 'HEAD', cache: 'no-store'}),
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('probe timeout')), recentFailure ? 400 : 1500)),
    ]);
    offlineUntil = 0;
    return true;
  } catch (error) {
    offlineUntil = Date.now() + 30000;
    return false;
  }
}

async function navigation(request) {
  const cache = await caches.open(PAGES);
  // Offline, never ask the network: Chrome's own HTTP cache can answer a navigation with a stale
  // copy of the shell, which would hide the saved page and keep the notice from ever appearing.
  // The probe URL is unique per navigation, so a cache hit cannot fake reachability.
  if (!(await reachable())) {
    const saved = await cachedPage(request);
    if (saved) return withoutRedirect(saved);
    // No saved page: hand the reader the shell and let the app say whether this page is on the
    // device. A connection that is merely slow must not be reported as a page that was never
    // saved, and only the app can tell the two apart, because only it tries to load the lesson.
    const shell = await cachedShell();
    if (shell) return shell;
    return noticeResponse();
  }
  try {
    // Bypass the browser's own HTTP cache: offline it can still answer a navigation with a stale
    // shell, which hides the page that was saved and keeps the notice page from ever appearing.
    const response = await Promise.race([
      fetch(request, {cache: 'no-store'}),
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('navigation timeout')), 6000)),
    ]);
    offlineUntil = 0;
    if (storeable(response, HTML)) {
      const clean = withoutRedirect(response);
      cache.put(request, clean.clone()).catch(() => {});
      keepShellAssets(clean).catch(() => {});
      return clean;
    }
    return response;
  } catch (error) { /* offline or unreachable: answer from the device */ }
  // The page may have been saved by the download flow rather than by a visit, so look in every cache.
  const hit = await cachedPage(request);
  if (hit) return withoutRedirect(hit);
  const shell = await cachedShell();
  if (shell) return shell;
  return noticeResponse();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    // Whatever happens inside, the browser gets a page: a failure here is never an error screen.
    event.respondWith(navigation(request).catch(() => noticeResponse()));
    return;
  }
  const expected = expectedType(url.pathname);
  if (!expected) return;
  if (expected === AUDIO && (url.origin === self.location.origin || url.href.startsWith(AUDIO_ORIGIN))) {
    event.respondWith(mediaFirst(request, url).catch(() => Response.error()));
    return;
  }
  if (url.origin === self.location.origin && expected !== HTML) {
    event.respondWith(cacheFirst(request, ASSETS, ASSETS_MAX, expected).catch(() => Response.error()));
  }
});
