// Installability and offline: the service worker keeps the reader shell, the pages he opened and
// the audio he played, and offers a refresh as soon as a newer build is waiting.
//
// The download flow only ever reports a lesson as saved when the files really are in a cache:
// the worker answers CACHE_URLS with the URLs it stored, and saveLesson checks the page and the
// recordings against that answer. A lesson whose files are missing shows as not saved, never as a
// green check over nothing.
import {trackAudioUrl} from './tts-audio';
import {getUiLanguage, subscribeUiLanguage, uiText} from './ui-language';
import {MODULES} from './library-data';

const DOWNLOADS = 'menschen-offline-lessons';
const HTML = /^text\/html/i;
const AUDIO = /^audio\//i;

type DownloadRecord = {urls: string[]; at: number; incomplete?: boolean};

function readDownloads(): Record<string, DownloadRecord> {
  try { return JSON.parse(localStorage.getItem(DOWNLOADS) || '{}'); } catch { return {}; }
}

function writeDownloads(value: Record<string, DownloadRecord>) {
  try { localStorage.setItem(DOWNLOADS, JSON.stringify(value)); } catch {}
}

function lessonKeyOf(url: string) {
  return new URL(url, location.origin).pathname;
}

/* The wording of the worker's own offline page, in the reader's interface language. */
function offlineCopy() {
  const lang = getUiLanguage();
  return {
    lang: lang === 'ar' ? 'ar-EG' : lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    title: uiText('This page is not saved for offline', lang),
    body: uiText('To use it offline, download the lesson first.', lang),
    link: uiText('Back to the library', lang),
  };
}

function tellLanguage(worker?: ServiceWorker | null) {
  const target = worker || navigator.serviceWorker.controller;
  if (target) target.postMessage({type: 'LANG', copy: offlineCopy()});
}

/* The recorded tracks are not files on this host: /assets/*.mp3 answers the SPA fallback here and
   the recording itself lives on the audio host, so a lesson is saved from the real URL. */
function playableAudioUrl(src: string): string {
  const absolute = new URL(src, location.href);
  if (absolute.origin !== location.origin) return absolute.href;
  return new URL(trackAudioUrl(absolute.pathname.replace(/^\//, '')), location.href).href;
}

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
  let touched = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (navigator.serviceWorker.controller) tellLanguage(navigator.serviceWorker.controller);
    void reconcileDownloads();
    // First control: everything this page loaded before the worker existed is still in the
    // performance timeline, and those chunks are exactly what an offline boot needs.
    savePageResources();
    if (!hadController || reloading) return;
    reloading = true;
    // Nobody is asked to update. The new worker takes over by itself; the page takes the new build
    // now if there is nothing to interrupt, or the moment the reader leaves the app.
    if (!touched || document.visibilityState === 'hidden') { location.reload(); return; }
    document.addEventListener('visibilitychange', function go() {
      if (document.visibilityState !== 'hidden') return;
      document.removeEventListener('visibilitychange', go);
      location.reload();
    });
  });
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data && event.data.type === 'VERSION') tellLanguage(navigator.serviceWorker.controller);
  });
  subscribeUiLanguage(() => tellLanguage());
  window.addEventListener('load', () => {
    navigator.serviceWorker.ready.then(ready => {
      const page = ready.active;
      if (page) page.postMessage({type: 'CACHE_URL', url: location.href});
      tellLanguage(ready.active);
      void reconcileDownloads();
      savePageResources();
    }).catch(() => {});
    navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'}).then(registration => {
      /* A build that finished installing while the app was closed waits here. Opening the app is
         the reader's signal that they want the newest version, so take it without a tap: the
         worker activates, controllerchange reloads the page once, and the waiting bar stays only
         for an update that lands while someone is reading. */
      if (registration.waiting) registration.waiting.postMessage({type: 'SKIP_WAITING'});
      /* A build found during this very load is the same case: the reader has only just opened the
         app, so take it now rather than after a tap. Once they have touched the page (a tap, a
         key, a scroll) the bar takes over, so a reader is never reloaded out of their work. */
      let interacted = false;
      const markInteracted = () => { interacted = true; touched = true; };
      for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
        window.addEventListener(type, markInteracted, {once: true, passive: true});
      }
      /* The browser checks for a new worker on its own schedule; opening the app, or coming back
         to it, checks now instead. */
      const checkForUpdate = () => { registration.update().catch(() => {}); };
      checkForUpdate();
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
      window.setTimeout(savePageResources, 4000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') savePageResources(); });
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state !== 'installed' || !navigator.serviceWorker.controller) return;
          // A new build never waits for a tap: it activates at once, and the page reloads itself
          // when that can be done without interrupting the reader.
          installing.postMessage({type: 'SKIP_WAITING'});
        });
      });
    }).catch(() => {});
  });
}

/**
 * A new worker version deletes the previous version's caches, so the download records can point
 * at files that no longer exist. Check every record against the caches that survived and drop the
 * ones whose page or recordings are gone: the lesson shows as not saved instead of a check mark
 * over nothing.
 */
/* Every URL the device holds, in one pass. Checking a saved lesson file by file cost a cache
   lookup each; the asset cache trims oldest-first, so a lesson can lose its crops or its audio
   while its record still says saved, and a reader must never be told "saved" for something the
   device can no longer play. */
async function cachedUrlSet(): Promise<Set<string>> {
  const present = new Set<string>();
  if (typeof caches === 'undefined') return present;
  try {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        present.add(request.url);
        try { const url = new URL(request.url); present.add(url.origin + url.pathname); } catch {}
      }
    }
  } catch { /* treat an unreadable cache as empty */ }
  return present;
}

/* The worker reports what its activate() carried across from an older build. Records are judged
   only after that, so a migration still copying cannot look like a lesson whose files are gone. */
let migrationWait: Promise<{migrated: number; dropped: number}> | null = null;

function migrationFinished(timeout = 8000): Promise<{migrated: number; dropped: number}> {
  if (migrationWait) return migrationWait;
  migrationWait = new Promise(resolve => {
    const worker = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!worker) { resolve({migrated: 0, dropped: 0}); return; }
    let settled = false;
    const finish = (value: {migrated: number; dropped: number}) => {
      if (settled) return;
      settled = true;
      navigator.serviceWorker.removeEventListener('message', onMessage as EventListener);
      resolve(value);
    };
    const onMessage = (event: MessageEvent) => {
      const data = event.data || {};
      if (data.type === 'MIGRATED') finish({migrated: Number(data.migrated) || 0, dropped: Number(data.dropped) || 0});
    };
    navigator.serviceWorker.addEventListener('message', onMessage as EventListener);
    worker.postMessage({type: 'MIGRATION_STATE'});
    window.setTimeout(() => finish({migrated: -1, dropped: -1}), timeout);
  });
  return migrationWait;
}

export async function reconcileDownloads(): Promise<string[]> {
  if (typeof caches === 'undefined') return [];
  await migrationFinished();
  const all = readDownloads();
  const keys = Object.keys(all);
  if (!keys.length) return [];
  const present = await cachedUrlSet();
  const has = (url: string) => {
    try {
      const target = new URL(url, location.origin);
      return present.has(target.href) || present.has(target.origin + target.pathname);
    } catch { return false; }
  };
  const dropped: string[] = [];
  let changed = false;
  for (const key of keys) {
    const record = all[key];
    const urls = Array.isArray(record?.urls) ? record.urls : [];
    const pageUrl = urls.find(url => { try { return new URL(url).pathname === key; } catch { return false; } }) || location.origin + key;
    const bare = key.replace(/\.html$/, '');
    const pagePresent = has(pageUrl) || has(location.origin + bare) || has(location.origin + bare + '.html');
    // Only a lesson whose page is gone is really gone. Missing files inside it mark it for a
    // repair; they never erase what the reader saved.
    if (!pagePresent) { delete all[key]; dropped.push(key); changed = true; continue; }
    const present = urls.filter(url => has(url));
    const complete = present.length === urls.length;
    if (!complete) {
      // Keep what the reader did. Only the files that are really gone leave the list, and the
      // record stays so a re-save repairs it instead of starting from nothing.
      all[key] = {...record, urls: present, incomplete: true};
      changed = true;
      // A lesson that cannot run must not be served as if it could: with its page out of the
      // cache an offline open falls to the shell and the notice instead of hanging on a chunk
      // that is gone. Re-saving puts the page back.
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const candidate of new Set([key, bare, bare + '.html'])) {
          await cache.delete(candidate).catch(() => {});
          await cache.delete(location.origin + candidate).catch(() => {});
        }
      }
    }
    else if (complete && record.incomplete) { const {incomplete, ...rest} = record; all[key] = rest; changed = true; }
  }
  if (dropped.length || changed) {
    writeDownloads(all);
    notifyDownloads();
  }
  return dropped;
}

const transcriptLoaders = import.meta.glob('./audio-transcripts/*.json');

/** Load the book's transcript data through the worker so an offline lesson keeps its German lines and Arabic meanings. */
async function warmTranscripts(lessonPath: string) {
  const book = lessonPath.replace(/^\//, '').split('.')[0].split('-').slice(0, 2).join('-');
  const load = transcriptLoaders[`./audio-transcripts/${book}.json`];
  if (load) await load().catch(() => {});
}

const downloadListeners = new Set<() => void>();

function notifyDownloads() {
  for (const listener of downloadListeners) listener();
}

export function onDownloadsChange(listener: () => void) {
  downloadListeners.add(listener);
  return () => { downloadListeners.delete(listener); };
}

export function lessonSaved(url: string) {
  const record = readDownloads()[lessonKeyOf(url)];
  // A lesson that lost some of its files is offered for saving again, but its record is kept:
  // erasing it would tell a reader he never downloaded something he did.
  return !!record && !record.incomplete;
}

/* Saved from the download flow, in either spelling of the URL: /l4-6 and /l4-6.html. */
export function lessonSavedAnySpelling(url: string) {
  const key = lessonKeyOf(url);
  const record = readDownloads();
  const bare = key.replace(/\.html$/, '');
  return !!(record[key] || record[bare] || record[bare + '.html']);
}

/* Is the network actually answering? A HEAD to a URL no cache can hold answers that without
   trusting the browser's own guess. */
export async function offlineNow(): Promise<boolean> {
  try {
    await Promise.race([
      fetch('/__sw-probe__?t=' + Date.now(), {method: 'HEAD', cache: 'no-store'}),
      new Promise((resolve, reject) => setTimeout(() => reject(new Error('probe timeout')), 1500)),
    ]);
    return false;
  } catch (error) {
    return true;
  }
}

/* The worker's own notice, rendered by the app when a lesson was opened before but never saved:
   without this the reader lands on the library cover with no explanation. One language only. */
export function showOfflineNotice() {
  const copy = offlineCopy();
  const root = document.getElementById('react-book-root');
  if (!root) return;
  document.documentElement.lang = copy.lang;
  document.documentElement.dir = copy.dir;
  document.title = copy.title;
  root.innerHTML = '<div style="max-width:26rem;margin:0 auto;padding:28px;text-align:center;font-family:Georgia,serif">'
    + '<h1 style="font-size:19px;margin:0 0 10px">' + copy.title + '</h1>'
    + '<p style="font-size:14px;line-height:1.5;margin:0">' + copy.body + '</p>'
    + '<a href="/" style="display:inline-block;margin-top:20px;padding:11px 20px;border-radius:999px;background:#713c46;color:#fff;text-decoration:none;font-size:14px">' + copy.link + '</a>'
    + '</div>';
  tellLanguage();
}

type WorkerAnswer = {type: string; stored?: string[]; failed?: string[]};

/** Post to the worker and resolve with its answer; null when there is no worker or it stays silent. */
function send(message: unknown, timeout = 60000, onProgress?: (done: number, total: number) => void): Promise<WorkerAnswer | null> {
  return new Promise(resolve => {
    const worker = navigator.serviceWorker.controller;
    if (!worker) { resolve(null); return; }
    // Two saves can run at once (a lesson the reader tapped, and the page-resource save that
    // follows a worker taking control), so progress carries the id of the request it belongs to
    // and only that request's numbers reach this caller.
    const id = Math.random().toString(36).slice(2);
    const done = (event: MessageEvent) => {
      // The worker reports every file it stores, so the drawer can show how far a save has got
      // instead of an indeterminate ring (the other book shows the number in the circle).
      if (event.data && event.data.type === 'CACHE_PROGRESS' && onProgress && event.data.id === id) {
        onProgress(Number(event.data.done) || 0, Number(event.data.total) || 0);
        return;
      }
      if (event.data && (event.data.type === 'CACHED' || event.data.type === 'FREED')) {
        navigator.serviceWorker.removeEventListener('message', done);
        resolve(event.data as WorkerAnswer);
      }
    };
    navigator.serviceWorker.addEventListener('message', done);
    worker.postMessage(message && typeof message === 'object' ? {...(message as object), id} : message);
    window.setTimeout(() => { navigator.serviceWorker.removeEventListener('message', done); resolve(null); }, timeout);
  });
}

/** Wait for a controlling worker; a save without one would cache nothing. */
async function controlled(timeout = 8000): Promise<boolean> {
  if (navigator.serviceWorker.controller) return true;
  try { await navigator.serviceWorker.ready; } catch { return false; }
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (navigator.serviceWorker.controller) return true;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  return !!navigator.serviceWorker.controller;
}

/* A lesson's own chunk imports its siblings by relative hashed name, and those names are only
   knowable by reading the chunk. One level is enough: the lesson chunk names what it needs. */
async function expandChunks(urls: string[]): Promise<string[]> {
  const seen = new Set(urls);
  const chunks = urls.filter(url => /\/assets\/[^/]+\.js(\?|$)/i.test(url)).slice(0, 60);
  const candidates = new Set<string>();
  for (const chunk of chunks) {
    try {
      const text = await (await fetch(chunk, {cache: 'force-cache'})).text();
      for (const match of text.matchAll(/["']((?:\.{0,2}\/)?[\w./-]+\.js)["']/g)) {
        try { candidates.add(new URL(match[1], chunk).href); } catch {}
      }
    } catch { /* an unreadable chunk is simply not expanded */ }
  }
  // Only files that really exist are added: a string that merely looks like a module path must
  // not make a save fail or make reconcile believe a lesson is incomplete.
  for (const candidate of [...candidates].slice(0, 40)) {
    if (seen.has(candidate)) continue;
    try {
      const probe = await fetch(candidate, {cache: 'no-store'});
      // Pages answers a path that does not exist with the app shell, so the status proves nothing;
      // only a JavaScript response is a chunk.
      if (probe.ok && /javascript|ecmascript/i.test(probe.headers.get('content-type') || '')) seen.add(candidate);
    } catch { /* not a file on this host */ }
  }
  return [...seen];
}

function collect(frame: HTMLIFrameElement, key: string) {
  const urls = new Set<string>([location.origin + key]);
  const audio = (src: string) => {
    if (!src || src.startsWith('blob:') || src.includes('/api/')) return;
    urls.add(playableAudioUrl(src));
  };
  try {
    const doc = frame.contentDocument;
    if (!doc) return [...urls];
    doc.querySelectorAll<HTMLImageElement>('img[src]').forEach(img => {
      if (img.src.startsWith(location.origin)) urls.add(img.src);
    });
    doc.querySelectorAll('[data-audio-src]').forEach(marker => {
      const src = marker.getAttribute('data-audio-src');
      if (src) audio(src);
    });
    // The Arbeitsbuch B1.1 rebuild keeps its track on the marker's data-src and starts it through a
    // delegated click listener, so the attribute has to be read here too or the save stores no audio.
    doc.querySelectorAll('.abPistaPlay[data-src]').forEach(marker => {
      const src = marker.getAttribute('data-src');
      if (src) audio(src);
    });
    doc.querySelectorAll<HTMLAudioElement>('audio').forEach(element => {
      const src = element.getAttribute('src') || element.querySelector('source')?.getAttribute('src') || '';
      if (src) audio(src);
    });
    frame.contentWindow?.performance.getEntriesByType('resource').forEach(entry => {
      if (!entry.name.startsWith(location.origin) || entry.name.includes('/api/')) return;
      if (/\.mp3(\?|$)/i.test(entry.name)) audio(entry.name);
      else urls.add(entry.name.split('#')[0]);
    });
  } catch {}
  return [...urls];
}

export class SaveFailed extends Error {
  missing: string[];
  constructor(missing: string[]) {
    super('offline save incomplete');
    this.name = 'SaveFailed';
    this.missing = missing;
  }
}


/* Every lesson that lives in the same page file, by the page number each one opens on. Five lessons
   can share one file, and the reader sees a check mark per lesson, so a save has to cover all of
   them: their audio is per lesson, and a mark on a row that stored no recording would be a lie. */
function lessonStartsIn(key: string): number[] {
  const slug = key.replace(/^\//, '').replace(/\.html$/, '');
  const mod = MODULES[slug];
  if (!mod) return [];
  return mod.lessons.map(lesson => lesson.pages[0]).filter(page => Number.isFinite(page));
}

/* The Originalbuch view shows the whole printed page from assets/<book>-p<page>.png
   (a few books ship the same page as .webp). The lesson page never requests those
   files, so a save that only collects what the lesson rendered leaves the
   Originalbuch view blank once the network is gone. Add the scans of the pages
   this lesson covers, and only those. */
const SCAN_BOOK: Record<string, string> = {
  'kb:A1.1': 'kb-a11', 'kb:A1.2': 'kb-a12', 'kb:A2.1': 'kb-a21', 'kb:A2.2': 'kb-a22', 'kb:B1.1': 'kb-b11', 'kb:B1.2': 'kb-b12',
  'ab:A1.1': 'ab-a11', 'ab:A1.2': 'ab-a12', 'ab:A2.1': 'ab-a21', 'ab:A2.2': 'ab-a22', 'ab:B1.1': 'ab-b11', 'ab:B1.2': 'ab-b12',
};

function scansForLesson(key: string, page: string): string[] {
  const slug = key.replace(/^\//, '').replace(/\.html$/, '');
  const mod = MODULES[slug];
  if (!mod) return [];
  const book = SCAN_BOOK[`${mod.book}:${mod.level}`];
  if (!book) return [];
  const number = Number(page);
  const lesson = mod.lessons.find(item => item.pages.includes(number)) || mod.lessons[0];
  if (!lesson) return [];
  return lesson.pages.map(p => new URL(`assets/${book}-p${p}.png`, location.origin).href);
}

/* The Originalbuch view is a page file of its own, so a saved lesson needs that file
   and its chunk too, or the view cannot even open offline. One route per book. */
const VIEWER_ROUTE: Record<string, string> = {
  'kb-a11': 'original-viewer.html',
  'kb-a12': 'kb-a12-original-viewer.html',
  'ab-a11': 'ab-original-viewer.html',
  'ab-a12': 'ab-a12-original-viewer.html',
};

function viewerForLesson(key: string): string | null {
  const slug = key.replace(/^\//, '').replace(/\.html$/, '');
  const mod = MODULES[slug];
  const book = mod && SCAN_BOOK[`${mod.book}:${mod.level}`];
  return book ? VIEWER_ROUTE[book] || null : null;
}

/** Save one lesson for offline use: its page, every scan and audio file, transcripts and the assets it loads. */
export async function saveLesson(url: string, onProgress?: (pct: number) => void) {
  const key = lessonKeyOf(url);
  if (!(await controlled())) throw new SaveFailed(['service worker']);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:412px;height:915px;border:0;visibility:hidden';
  frame.src = url;
  document.body.appendChild(frame);
  const started = Date.now();
  while (Date.now() - started < 45000) {
    if (frame.contentDocument?.documentElement?.dataset?.bookReady === 'true') break;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  await new Promise(resolve => setTimeout(resolve, 2500));
  // A lesson can pull more chunks while it paints, so read the timeline again a few seconds
  // later: a chunk that is not named here is a chunk reconcile can never check for.
  // The seekable-audio helper is loaded on the first play, after this save has already read the
  // page's resources, so it would never be stored and an offline track would lose its progress bar.
  await import('./seekable-audio').catch(() => {});
  const urls = collect(frame, key);
  const later = await new Promise<string[]>(resolve => setTimeout(() => resolve(collect(frame, key)), 8000));
  for (const url of later) if (!urls.includes(url)) urls.push(url);
  // Collect the audio of every lesson in the same file: the iframe renders one lesson at a time,
  // so each sibling has to be opened to see which tracks it plays.
  const current = new URL(url, location.origin).hash.replace('#', '');
  for (const scan of scansForLesson(key, current)) if (!urls.includes(scan)) urls.push(scan);
  // The Originalbuch view opens its own page file and asks for the full-page scan, so
  // saving the lesson alone leaves it broken offline. Open it once, on a page of this
  // lesson, and collect what it loads: the file, its chunk and the scan it shows.
  const viewer = viewerForLesson(key);
  if (viewer) {
    // The viewer addresses a page by ?page=, so each page of the lesson is its own
    // URL: cache them all, or offline only the page that was open when saving works.
    for (const scan of scansForLesson(key, current)) {
      const page = scan.match(/-p(\d+)\.png$/)?.[1];
      if (!page) continue;
      frame.src = `${viewer}?page=${page}`;
      const openedViewer = Date.now();
      while (Date.now() - openedViewer < 15000) {
        if (frame.contentDocument?.querySelector('#paper')) break;
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      await new Promise(resolve => setTimeout(resolve, 900));
      for (const found of collect(frame, viewer)) if (!urls.includes(found)) urls.push(found);
    }
  }
  for (const page of lessonStartsIn(key)) {
    if (String(page) === current) continue;
    frame.src = key + '#' + page;
    const opened = Date.now();
    while (Date.now() - opened < 20000) {
      if (frame.contentDocument?.documentElement?.dataset?.bookReady === 'true') break;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    await new Promise(resolve => setTimeout(resolve, 1200));
    for (const found of collect(frame, key)) if (!urls.includes(found)) urls.push(found);
  }
  // The sentence popup translates with a live call and only remembers what it has already shown,
  // so a lesson saved without this opens its popup offline and finds nothing. Every sentence the
  // page offers is translated once, now, while the network is there.
  const prefetch = (frame.contentWindow as unknown as {__menschenPrefetchTranslations?: (limit?: number) => Promise<number>})?.__menschenPrefetchTranslations;
  if (typeof prefetch === 'function') await prefetch(150).catch(() => {});
  const withChunks = await expandChunks(urls);
  frame.remove();
  const answer = await send({type: 'CACHE_URLS', urls: withChunks}, 60000, (done, total) => onProgress?.(total ? Math.round((done / total) * 100) : 0));
  if (!answer || !Array.isArray(answer.stored)) throw new SaveFailed(['service worker']);
  const stored = new Set(answer.stored);
  const pageUrl = location.origin + key;
  const required = [pageUrl, ...withChunks.filter(u => /\.mp3(\?|$)/i.test(u) || /\/assets\/[^/]+\.js(\?|$)/i.test(u))];
  const missing = required.filter(u => !stored.has(u));
  if (missing.length) console.warn('menschen: could not store ' + missing.length + ' files, first: ' + missing.slice(0, 5).join(' '));
  await warmTranscripts(key);
  // The record is written whatever happened: it names what really stored, and a lesson with a
  // missing file is marked incomplete so it offers a re-save instead of a false check mark.
  const all = readDownloads();
  all[key] = missing.length ? {urls: answer.stored, at: Date.now(), incomplete: true} : {urls: answer.stored, at: Date.now()};
  writeDownloads(all);
  notifyDownloads();
}

/** Free the space a saved lesson takes. */
export async function freeLesson(url: string) {
  const key = lessonKeyOf(url);
  const all = readDownloads();
  const record = all[key];
  if (!record) return;
  await send({type: 'DELETE_URLS', urls: record.urls});
  delete all[key];
  writeDownloads(all);
  notifyDownloads();
}
