// Book audio transcripts, keyed by the audio source path the reader already
// plays (e.g. "assets/kb-cd1-track03.mp3"). Loaded on demand so the reader's
// first paint stays small.
import type {AudioTranscript,TranscriptBook} from './types';
const books=import.meta.glob<TranscriptBook>('./*.json',{import:'default'});
const loaded=new Map<string,AudioTranscript>();
let indexing:Promise<void>|null=null;
function index():Promise<void>{
  indexing??=Promise.all(Object.values(books).map(load=>load().then(book=>{
    for(const[src,transcript]of Object.entries(book))loaded.set(src,transcript);
  }).catch(()=>undefined))).then(()=>undefined);
  return indexing;
}
export function transcriptFor(src:string):AudioTranscript|undefined{
  return loaded.get(src);
}
export async function loadTranscript(src:string):Promise<AudioTranscript|undefined>{
  if(loaded.has(src))return loaded.get(src);
  await index();
  return loaded.get(src);
}
export type {AudioTranscript,TranscriptLine} from './types';
