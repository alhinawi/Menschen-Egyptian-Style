import {MODULE_ORDER} from './library-data';
import {openLessonDoor} from './readerTransitions';
import {ReaderPageReset} from './components/ReaderPageReset';
import {ReaderAudioPlayers} from './components/ReaderAudioPlayers';
import {AudioMarkerButtons} from './components/AudioMarkerButtons';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ScanDialogs} from './scan/ScanDialogs';
import {PersistenceContext, usePersistenceController} from './persistence/PersistentFields';
import {MeaningDialog} from './meanings/MeaningDialog';
import {QuizContext, createQuizStore} from './exercises/QuizState';
import {ReaderContext, createReaderStore} from './components/ReaderControls';
import {OriginalViewer} from './components/OriginalViewer';
import {BookMarkup} from './components/BookMarkup';
import {PresenceCursors} from './presence/PresenceCursors';
import {FilmMedia, prepareFilmMedia} from './components/FilmMedia';
import {ClipShelf} from './components/ClipShelf';
import {mountLesson} from './adapters/mountLesson';
import {ReaderThemes, CrossBookNavigation} from './components/ReaderThemes';
import {LibraryNav} from './components/LibraryNav';
import {LastPageMemory} from './components/LastPageMemory';
import {LessonHop} from './components/LessonHop';
import type {LoadedLesson} from './navigate';
import { applyRouteMeta, lessonUrl, loadLesson, navigateLesson, prepareDestination, registerNavigator, resolveHref, slugFromLocation, slugToFile, stampPageBook } from './navigate';

// Adapters have mounted the destination. Decode its visible artwork before
// revealing the new snapshot; do not wait on off-page images or audio.
async function waitForPageArtwork() {
  await new Promise<void>(resolve=>setTimeout(resolve,0));
  const images=[...document.querySelectorAll<HTMLImageElement>('#pageStage .page img[src]')].filter(image=>{const r=image.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;});
  await Promise.race([Promise.all(images.map(image=>image.decode().catch(()=>{}))),new Promise(resolve=>setTimeout(resolve,1500))]);
}

export default function App({initial}: {initial: LoadedLesson}) {
  const [lesson, setLesson] = useState(initial);
  const lessonRef = useRef(lesson);
  lessonRef.current = lesson;
  const mountedResolvers = useRef<Array<() => void>>([]);
  const cleanupRef = useRef<(() => void) | null>(null);
  const persistence = usePersistenceController();
  const quizzes = useMemo(() => createQuizStore(), []);
  const reader = useMemo(() => createReaderStore(), []);
  const {nodes, initializers, config} = lesson;
  // Identity travels with the lesson config; every page carries it for tests and for the reader.
  useLayoutEffect(() => {stampPageBook(config.book);}, [config.book, config.slug]);
  const film = useMemo(()=>prepareFilmMedia(nodes),[nodes]);

  // In-app lesson switching: fetch the target lesson, push its URL, swap the
  // mounted lesson. Resolves once the new lesson's adapters are live.
  useEffect(() => {
    let navigationId = 0;
    registerNavigator(async (slug, token, opts) => {
      const requestId = ++navigationId;
      const current=lessonRef.current.config.slug;
      const direction:1|-1=slug===current
        ? Number(token)<Number(location.hash.slice(1))?-1:1
        : MODULE_ORDER.indexOf(slug)<MODULE_ORDER.indexOf(current)?-1:1;
      if (slug === lessonRef.current.config.slug) {
        if (token) {
          const idx = (window as any).menschenPages?.findIndex?.((p: HTMLElement) => p?.dataset?.page === token) ?? -1;
          if (idx >= 0) await openLessonDoor(() => {
            (window as any).menschenBook?.turnToPage?.(idx);
            history.pushState({}, '', lessonUrl(slug, token));
          },direction);
        }
        return;
      }
      try {
        await prepareDestination(slug,token);
        if(requestId!==navigationId)return;
        await openLessonDoor(async () => {
        const next = await loadLesson(slug);
        if (requestId !== navigationId) return;
        applyRouteMeta(slugToFile[next.config.slug] ?? 'index.html');

        // Tear the old lesson down before the DOM swap: adapters restore the
        // page elements they moved, so React can cleanly unmount the old tree.
        cleanupRef.current?.();
        const url = opts.rawUrl ?? lessonUrl(next.config.slug, token);
        if (opts.replace) history.replaceState({}, '', url);
        else history.pushState({}, '', url);
        await new Promise<void>(resolve => {
          mountedResolvers.current.push(resolve);
          setLesson(next);
        });
        // The lesson markup swapped under the same window: land at the top of
        // the new lesson instead of keeping the old lesson's scroll offset.
        scrollTo(0, 0);
        await waitForPageArtwork();
        stampPageBook(next.config.book);
        },direction);
      } catch (err) {
        // A failed lazy load (offline, deploy mid-switch) must not look like a
        // dead tap: fall back to a full document load with browser progress.
        location.assign(opts.rawUrl ?? lessonUrl(slug, token));
      }
    });
    const onPop = () => {
      // Preserve the exact URL (viewer pages carry their page in ?page=N).
      const rawUrl = (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash;
      navigateLesson(slugFromLocation(), location.hash.slice(1) || undefined, {replace: true, rawUrl});
    };
    window.addEventListener('popstate', onPop);
    return () => {
      registerNavigator(null);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // Catch every same-app anchor (Original viewer links, home links, any
  // markup link to another lesson) and swap in-app instead of reloading.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target) return;
      const href = anchor.getAttribute('href') || '';
      if (!href || href.startsWith('#')) return;
      const resolved = resolveHref(href);
      if (!resolved) return;
      e.preventDefault();
      void navigateLesson(resolved.slug, resolved.token, {rawUrl: resolved.rawUrl});
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useLayoutEffect(() => {
    const dispose = mountLesson(initializers);
    const disconnect = reader.connect();
    const disconnectQuiz = quizzes.connect(dispose.exercise, dispose.persistence);
    const disconnectPersistence = persistence.connect(dispose.persistence);
    document.documentElement.dataset.bookReady = 'true';
    const resolvers = mountedResolvers.current;
    mountedResolvers.current = [];
    resolvers.forEach(fn => fn());
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      delete document.documentElement.dataset.bookReady;
      disconnectPersistence();
      disconnectQuiz();
      disconnect();
      dispose();
    };
    cleanupRef.current = cleanup;
    return cleanup;
  }, [initializers]);
  return <ReaderContext.Provider value={reader}><PresenceCursors key={'presence-' + config.slug}/><AudioMarkerButtons/><ReaderAudioPlayers/>{config.reader&&<ReaderPageReset key={config.slug} onReset={page=>{persistence.resetPage(page);quizzes.resetPage(page)}}/>}{config.slug === 'ab-a12-l17-20' && <ScanDialogs/>}{config.initializers.includes('meanings') && <MeaningDialog key={'m' + config.slug}/>}<PersistenceContext.Provider value={persistence}><QuizContext.Provider value={quizzes}><div key={config.slug} style={{display: 'contents'}} onInputCapture={e => persistence.input(e.target as HTMLInputElement)}>{!config.reader ? <OriginalViewer><BookMarkup nodes={film.nodes} quizEnabled={config.reactExercises}/></OriginalViewer> : <BookMarkup nodes={film.nodes} quizEnabled={config.reactExercises}/>}</div></QuizContext.Provider></PersistenceContext.Provider><FilmMedia key={config.slug} media={film.media}/><ClipShelf key={'cs'+config.slug} slug={config.slug} media={film.media}/>{config.themes && <><ReaderThemes key={'t' + config.slug}/><CrossBookNavigation key={'c' + config.slug}/></>}{config.reader && <><LibraryNav slug={config.slug}/><LessonHop slug={config.slug}/><LastPageMemory slug={config.slug}/></>}</ReaderContext.Provider>;
}
