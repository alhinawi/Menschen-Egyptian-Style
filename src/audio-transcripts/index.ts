// Book audio transcripts, keyed by the audio source path the reader already
// plays (e.g. "assets/kb-cd1-track03.mp3"). Loaded on demand so the reader's
// first paint stays small.
import type {AudioTranscript,TranscriptBook} from './types';
const books=import.meta.glob<TranscriptBook>('./*.json',{import:'default'});
const loaded=new Map<string,AudioTranscript>();
let indexing:Promise<void>|null=null;

// The reader hands us either a bare asset path (local build) or the full
// audio-CDN URL it swapped in for Cloudflare builds, sometimes with a query
// string. Everything is stored under the asset path, so normalise first:
// "https://menscheny-audio.pages.dev/assets/kb-cd1-track04.mp3?x=1"
//   -> "assets/kb-cd1-track04.mp3"
export function transcriptKey(src:string):string{
  const bare=src.split('?')[0].split('#')[0];
  const match=bare.match(/(?:^|\/)(assets\/.+)$/);
  return match?match[1]:bare;
}

function index():Promise<void>{
  indexing??=Promise.all(Object.values(books).map(load=>load().then(book=>{
    for(const[src,transcript]of Object.entries(book))loaded.set(transcriptKey(src),transcript);
  }).catch(()=>undefined))).then(()=>undefined);
  return indexing;
}

export function transcriptFor(src:string):AudioTranscript|undefined{
  if(!src)return undefined;
  return loaded.get(transcriptKey(src));
}

export async function loadTranscript(src:string):Promise<AudioTranscript|undefined>{
  if(!src)return undefined;
  const key=transcriptKey(src);
  if(loaded.has(key))return loaded.get(key);
  await index();
  return loaded.get(key);
}

export type {AudioTranscript,TranscriptLine} from './types';

// The book a recording belongs to, read from its own file name: the level is
// printed in the asset path ("assets/ab-a12-cd2-track02.mp3" -> ab-a12), and
// the bare A1.1 naming ("assets/kb-cd1-track02.mp3") carries no level.
export function transcriptBookOf(src:string):string|undefined{
  const key=transcriptKey(src);
  const named=key.match(/(?:^|\/)(kb|ab)-([a-z0-9]+)-(?:cd\d+-track|pista)\d+\.(?:mp3|wav|ogg)$/i);
  if(named)return `${named[1].toLowerCase()}-${named[2].toLowerCase()}`;
  const bare=key.match(/(?:^|\/)(kb|ab)-(?:cd\d+-track|pista)\d+\.(?:mp3|wav|ogg)$/i);
  if(bare)return `${bare[1].toLowerCase()}-a11`;
  return undefined;
}

// One book's records, without pulling the whole 1MB index: a sentence tap knows
// which recording the page plays, so it only needs that recording's book.
const booksLoaded=new Set<string>();
export async function loadTranscriptBook(book:string):Promise<boolean>{
  if(!book||booksLoaded.has(book))return true;
  const load=books[`./${book}.json`];
  if(!load)return false;
  booksLoaded.add(book);
  const data=await load().catch(()=>undefined);
  if(!data)return false;
  for(const[src,transcript]of Object.entries(data))loaded.set(transcriptKey(src),transcript);
  return true;
}
