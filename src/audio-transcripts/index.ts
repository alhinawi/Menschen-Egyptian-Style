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
