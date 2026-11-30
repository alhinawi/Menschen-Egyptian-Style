import {useContext, useState, useSyncExternalStore} from 'react';
import {ReaderContext} from './ReaderControls';
import {MODULES} from '../library-data';
import {pages, titles, videos} from './ClipMarkers';
import type {FilmMediaData} from './FilmMedia';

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
 const book = mod.level === 'A1.1' ? 'kb-a11' : mod.level === 'A1.2' ? 'kb-a12' : '';
 // snapshot.page is the position among the lesson's pages; the printed page number is on the page element.
 const token = document.querySelectorAll<HTMLElement>('.page')[Number(snapshot.page) || 0]?.dataset.page ?? '';
 const d = pages[book + ':' + token];
 if (!d || media.clips[token]?.length) return null;
 const nums = d.ys.map((_, i) => d.first + i);
 return <section data-clip-shelf={token} aria-label={`Film-Stationen · Seite ${token}`} className="mx-auto w-full max-w-[900px] px-4 pb-28 pt-6">
  <h2 className="font-serif text-xl text-(--accent)">Film-Stationen · Seite {token}</h2>
  {nums.map(n => {
   const id = videos[n - 1];
   return <div key={n} className="my-5">
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
     <h3 className="m-0 font-serif text-base text-(--accent)">Clip {n} · {titles[n - 1]}</h3>
     <a className="text-sm underline underline-offset-2 text-(--accent)" href={'https://www.youtube.com/watch?v=' + id} target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>
    </div>
    {playing === n
     ? <iframe className="block aspect-video w-full rounded border border-[#c9a45a] bg-black" src={'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1'} title={'Clip ' + n + ' · ' + titles[n - 1]} allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen/>
     : <button type="button" data-clip-play={n} aria-label={'Clip ' + n + ' abspielen: ' + titles[n - 1]} onClick={() => setPlaying(n)} className="relative block aspect-video w-full overflow-hidden rounded border border-[#c9a45a] bg-black p-0">
      <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" className="block h-full w-full object-cover"/>
      <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 text-3xl text-white">▶</span></span>
     </button>}
   </div>;
  })}
 </section>;
}
