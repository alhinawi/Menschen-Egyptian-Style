import {useContext, useState, useSyncExternalStore} from 'react';
import {ReaderContext} from './ReaderControls';
import {MODULES} from '../library-data';
import {pages, titles, videos} from './ClipMarkers';
import type {FilmMediaData} from './FilmMedia';

// Kursbuch A2.1 / A2.2 Film-Stationen: one clip per page (clips 1-4 in A2.1,
// 5-8 in A2.2). Titles are the printed task headings. Video ids are the
// 'Sprache lehren Deutsch' uploads of the Menschen A2 clips, matched by module
// title, running time and a still compared with the printed page; the dialogue
// was NOT compared with the Hueber transcript the way the A1 clips were.
const A2: Record<string, {n: number; title: string; id: string}> = {
 'kb-a21:22': {n: 1, title: 'Der Umzug', id: 'tjtF2BG_NPQ'},
 'kb-a21:38': {n: 2, title: 'In München / Auf dem Markt', id: 'ulSQrqQfSgU'},
 'kb-a21:54': {n: 3, title: 'Auf dem Fußballplatz / Am Telefon', id: 'D09XfUG8QnA'},
 'kb-a21:70': {n: 4, title: 'Im Restaurant / Hoffentlich geht das nicht auch noch schief', id: 'V1tN3e0Tjmo'},
 'kb-a22:22': {n: 5, title: 'In der Küche / Kulturelle Unterschiede beim Essen', id: 'r4s1SMO63Us'},
 'kb-a22:38': {n: 6, title: 'In der Boutique / Eine Wochenendreise', id: 'RUv7G7hdVOk'},
 'kb-a22:54': {n: 7, title: 'In der Werkstatt / Christians Tipp', id: '18Y64QLCImk'},
 'kb-a22:70': {n: 8, title: 'Vor der Bank / Überraschung', id: '6yIEj-zVTtk'},
};
const BOOK_KEY: Record<string, string> = {'A1.1': 'kb-a11', 'A1.2': 'kb-a12', 'A2.1': 'kb-a21', 'A2.2': 'kb-a22', 'B1.1': 'kb-b11', 'B1.2': 'kb-b12'};

// Film-Stationen clips shown under the page image: one card per clip with its
// thumbnail and title. Tapping a card plays the clip right there (YouTube
// nocookie embed), so the clips are visible without finding the small marker
// printed next to each task.
export function ClipShelf({slug, media}: {slug: string; media: FilmMediaData}) {
 const reader = useContext(ReaderContext)!;
 const snapshot = useSyncExternalStore(reader.subscribe, reader.getSnapshot, reader.getSnapshot);
 const [playing, setPlaying] = useState<number | null>(null);
 const mod = MODULES[slug];
 if (!mod || mod.book !== 'kb' || !snapshot.ready) return null;
 const book = BOOK_KEY[mod.level] ?? '';
 // snapshot.page is the position among the lesson's pages; the printed page number is on the page element.
 const token = document.querySelectorAll<HTMLElement>('.page')[Number(snapshot.page) || 0]?.dataset.page ?? '';
 const key = book + ':' + token;
 const d = pages[key];
 const a2 = A2[key];
 if ((!d && !a2) || media.clips[token]?.length) return null;
 const items = a2 ? [a2] : d.ys.map((_, i) => ({n: d.first + i, title: titles[d.first + i - 1], id: videos[d.first + i - 1]}));
 return <section data-clip-shelf={token} aria-label={`Film-Stationen · Seite ${token}`} className="mx-auto w-full max-w-[900px] px-4 pb-28 pt-6">
  <h2 className="font-serif text-xl text-(--accent)">Film-Stationen · Seite {token}</h2>
  {items.map(({n, title, id}) => {
   return <div key={n} className="my-5">
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
     <h3 className="m-0 font-serif text-base text-(--accent)">Clip {n} · {title}</h3>
     <a className="text-sm underline underline-offset-2 text-(--accent)" href={'https://www.youtube.com/watch?v=' + id} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
    </div>
    {playing === n
     ? <iframe className="block aspect-video w-full rounded border border-[#c9a45a] bg-black" src={'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1'} title={'Clip ' + n + ' · ' + title} allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen/>
     : <button type="button" data-clip-play={n} aria-label={'Clip ' + n + ' abspielen: ' + title} onClick={() => setPlaying(n)} className="relative block aspect-video w-full overflow-hidden rounded border border-[#c9a45a] bg-black p-0">
      <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" className="block h-full w-full object-cover"/>
      <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 text-3xl text-white">▶</span></span>
     </button>}
   </div>;
  })}
 </section>;
}
