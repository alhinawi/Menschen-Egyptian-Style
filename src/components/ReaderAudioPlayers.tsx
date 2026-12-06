import {isFeedbackAudio,noteLessonAudio} from './audio-feedback-coordination';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './reader-audio-players.css';
import {loadTranscript,transcriptFor} from '../audio-transcripts';
import type {AudioTranscript} from '../audio-transcripts';
const time=(n:number)=>Number.isFinite(n)?`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`:'0:00';
function Player({audio}:{audio:HTMLAudioElement}){
 const [state,setState]=useState({time:audio.currentTime,duration:audio.duration,paused:audio.paused});
 useEffect(()=>{const sync=()=>setState({time:audio.currentTime,duration:audio.duration,paused:audio.paused});const events=['timeupdate','durationchange','loadedmetadata','play','pause','ended','seeked'];events.forEach(e=>audio.addEventListener(e,sync));audio.preload='metadata';sync();return()=>events.forEach(e=>audio.removeEventListener(e,sync))},[audio]);
 // After the no-range host fix swaps in a blob: URL, the track label still
 // comes from the original file path kept on the element. A marker tap sets a
 // new plain src on the same element before that blob swap catches up, so the
 // live attribute wins whenever it is not a blob: URL; reading originalSrc
 // first would keep the previous track's label and transcript on screen until
 // the new blob landed.
 const attrSrc=audio.getAttribute('src')||audio.querySelector('source')?.getAttribute('src')||'';
 const src=attrSrc&&!attrSrc.startsWith('blob:')?attrSrc:audio.dataset.originalSrc||attrSrc;
 const track=src.match(/cd(\d+)-track(\d+)/i);
 const bareTrack=track?null:src.match(/track(\d+)\.(?:mp3|wav|ogg)$/i);
 // AB B1.2 names its CD2 files pistaNN (peer-approved naming); AB B1.1 uses
 // the same naming for its CD1 files. The transcript record knows the printed
 // CD, so prefer it; the book in the file name pins the fallback.
 const pista=track||bareTrack?null:src.match(/pista(\d+)\.(?:mp3|wav|ogg)$/i);
 // The printed CD and track number come from the file name; the exercise
 // number from the page. Both are shown, so the reader can always tell which
 // CD track is playing, not only the exercise.
 const [transcript,setTranscript]=useState<AudioTranscript|null|undefined>(()=>transcriptFor(src));
 const pistaCd=transcript?.cd??(/ab-b11/.test(src)?1:2);
 const cdLabel=track?`CD${track[1]} · Track ${track[2]}`:bareTrack?`Track ${bareTrack[1]}`:pista?`CD${pistaCd} · Track ${pista[1]}`:null;
 // The panel stays closed until the red Transkript button opens it; it closes
 // again when the track changes (Netzwerky pattern).
 const [showTranscript,setShowTranscript]=useState(false);
 useEffect(()=>{let live=true;const known=transcriptFor(src);setTranscript(known);if(!known)void loadTranscript(src).then(t=>{if(live)setTranscript(t||null)});return()=>{live=false}},[src]);
 // Close the panel the moment a DIFFERENT track starts loading. Doing this in
 // the [src] effect waited for a media event to re-render the player, which on
 // a cold fetch swallowed Transkript clicks for 1-4s after a track switch. The
 // key matches the src derivation above, so the loader's blob swap of the SAME
 // track does not close the panel.
 const trackKeyRef=useRef(src);
 useEffect(()=>{const onLoad=()=>{const a=audio.getAttribute('src');const k=a&&!a.startsWith('blob:')?a:audio.dataset.originalSrc||a;if(k&&k!==trackKeyRef.current){trackKeyRef.current=k;setShowTranscript(false)}};audio.addEventListener('loadstart',onLoad);return()=>audio.removeEventListener('loadstart',onLoad)},[audio]);
 // The printed exercise id comes from the page marker; when a player is
 // started from the page's own audio element instead, the track's own spoken
 // exercise number (recorded with the transcript) still names it.
 const aufgabe=audio.getAttribute('data-aufgabe')||transcript?.aufgabe||null;
 const exWord=/(?:^|\/)ab-/.test(src)?'Übung':'Aufgabe';
 const label=aufgabe?(cdLabel?`${exWord} ${aufgabe} · ${cdLabel}`:`${exWord} ${aufgabe}`):cdLabel||audio.getAttribute('aria-label')||'Audio player';
 const duration=Number.isFinite(state.duration)?state.duration:0;
 // The line being spoken: the last line whose start has passed. Lines without
 // a start are never marked.
 const activeLine=(()=>{
  const lines=transcript?.lines;if(!lines||state.paused&&state.time===0)return -1;
  let idx=-1;
  for(let i=0;i<lines.length;i++){const st=lines[i].start;if(typeof st!=='number')continue;if(st<=state.time+0.05)idx=i;else break}
  // Keep the last line lit through the short gaps between sentences.
  return idx;
 })();
 const listRef=useRef<HTMLOListElement|null>(null);
 // Scroll inside the transcript box only (never the page), smoothly.
 useEffect(()=>{
  const list=listRef.current;if(!list||activeLine<0)return;
  const el=list.children[activeLine] as HTMLElement|undefined;if(!el)return;
  const top=el.offsetTop-(list.clientHeight-el.offsetHeight)/2;
  list.scrollTo({top:Math.max(0,top),left:0,behavior:'smooth'});
 },[activeLine,showTranscript]);
 const seekTo=(t:number)=>{audio.currentTime=t;void audio.play().catch(()=>{})};
 const hasTranscript=!!(transcript&&transcript.lines.length>0);
 return <section className="readerAudioPlayer" aria-label={label}>
  <div className="readerAudioHeading"><strong>{label}</strong>{hasTranscript&&<button type="button" className="readerAudioTranscriptToggle" aria-pressed={showTranscript} aria-label="Transkript anzeigen" onClick={()=>setShowTranscript(v=>!v)}>Transkript</button>}<output aria-label="Playback time">{time(state.time)} / {time(duration)}</output></div>
  <div className="readerAudioTransport"><button type="button" disabled={!src} aria-label={state.paused?'Play '+label:'Pause '+label} onClick={()=>{if(audio.paused){document.querySelectorAll('audio').forEach(a=>{if(a!==audio)a.pause()});void audio.play()}else audio.pause()}}>{state.paused?'▶':'Ⅱ'}</button><input type="range" aria-label={'Seek '+label} min={0} max={duration||1} step={0.1} value={Math.min(state.time,duration||1)} disabled={!duration} onChange={e=>{audio.currentTime=Number(e.target.value);setState(s=>({...s,time:Number(e.target.value)}))}}/></div>
  {hasTranscript&&showTranscript&&<div className="readerAudioTranscript">
   <p className="readerAudioTranscriptHead">Transkript <span className="readerAudioTranscriptHeadAr" lang="ar" dir="rtl">النص</span><button type="button" className="readerAudioTranscriptClose" aria-label="Transkript schließen" onClick={()=>setShowTranscript(false)}>×</button></p>
   <ol className="readerAudioTranscriptLines" ref={listRef}>{transcript.lines.map((line,i)=>{
    const timed=typeof line.start==='number'&&typeof line.end==='number';
    return <li key={i} className={(i===activeLine?'isSpoken':'')+(timed?' canSeek':'')||undefined} aria-current={i===activeLine?'true':undefined} onClick={timed?()=>seekTo(line.start as number):undefined}>
    {(line.sp||timed)&&<span className="readerAudioLineMeta">{line.sp&&<b className="readerAudioSpeaker">{line.sp}</b>}{timed&&<button type="button" dir="ltr" className="readerAudioLineTime" aria-label={'Ab '+time(line.start as number)+' hören'} onClick={e=>{e.stopPropagation();seekTo(line.start as number)}}>{time(line.start as number)} – {time(line.end as number)}</button>}</span>}
    <span className="readerAudioGerman" lang="de">{line.de}</span>
    <span className="readerAudioArabic" lang="ar" dir="rtl">{line.ar}</span>
   </li>})}</ol>
  </div>}
 </section>;
}
const listenSelector='.nkbListen,.mListen,.naAudio,.nkAudio,.nabListen,.npListen,.hybridAudio,.nativeAudioMarker,.p31Audio,.mP33Audio,.listen,.abPistaPlay';
// The printed exercise id next to a listen marker comes only from real page
// data: a data-task attribute on the marker, or the exercise-number element the
// native renderers paint (.mNumber, .naTitle>b, .nkTitle>b) plus a same-row
// part letter ("a  ..."). Anything else falls back to the CD/Track label.
function exerciseOf(btn:Element):string|null{
 const own=(btn as HTMLElement).dataset?.task;
 if(own&&/^\d{1,2}[a-e]?$/.test(own))return own;
 const root=btn.closest('.page')||btn.closest('[data-native-book]')||document;
 const br=(btn as HTMLElement).getBoundingClientRect();
 const by=br.top+br.height/2;
 // The printed exercise number wins: the nearest one above/on the marker row
 // (Arbeitsbuch headings), or, when the page has none above (Kursbuch lesson
 // openers), the nearest one just below.
 let above:string|null=null,aboveDy=Infinity,below:string|null=null,belowDy=Infinity;
 for(const n of root.querySelectorAll<HTMLElement>('.mNumber,.naTitle>b,.nkTitle>b')){
  const text=n.textContent?.trim()||'';
  if(!/^\d{1,2}[a-e]?$/.test(text))continue;
  const r=n.getBoundingClientRect();
  if(!r.width&&!r.height)continue;
  const dy=r.top+r.height/2-by;
  if(dy<=20&&-dy<aboveDy){above=text;aboveDy=-dy}
  else if(dy>20&&dy<belowDy){below=text;belowDy=dy}
 }
 const best=above!==null&&aboveDy<=260?above:below!==null&&belowDy<=160?below:null;
 if(!best)return null;
 if(/[a-e]$/.test(best))return best;
 let letter='',letterDy=Infinity;
 for(const t of root.querySelectorAll<HTMLElement>('.mTitle')){
  const m=t.textContent?.trim().match(/^([a-e])\s/);
  if(!m)continue;
  const tr=t.getBoundingClientRect();
  const dy=Math.abs(tr.top+tr.height/2-by);
  if(dy<40&&dy<letterDy){letter=m[1];letterDy=dy}
 }
 return best+letter;
}
let lastListen:{task:string|null;ts:number}|null=null;
export function ReaderAudioPlayers(){
 const [active,setActive]=useState<HTMLAudioElement|null>(null);
 const [idle]=useState(()=>new Audio());
 const hostApi=useRef<{ensure?:()=>void}>({});
 useEffect(()=>{
  // A play request must resurrect a wiped panel immediately, not one tick later.
  const reveal=(audio:HTMLAudioElement)=>{if(isFeedbackAudio(audio))return;noteLessonAudio(audio);hostApi.current.ensure?.();setActive(audio)};
  const show=(event:Event)=>{if(event.target instanceof HTMLAudioElement)reveal(event.target)};
  // Observe playback requests so the permanent player follows every source.
  const original=HTMLMediaElement.prototype.play;
  const note=(event:MouseEvent)=>{const btn=(event.target as Element|null)?.closest?.(listenSelector);if(btn)lastListen={task:exerciseOf(btn),ts:Date.now()}};
  const play=function(this:HTMLMediaElement){
   if(this instanceof HTMLAudioElement&&!isFeedbackAudio(this)){
    document.querySelectorAll('audio').forEach(a=>{if(a!==this&&!isFeedbackAudio(a))a.pause()});
    if(lastListen&&Date.now()-lastListen.ts<2000){if(lastListen.task)this.dataset.aufgabe=lastListen.task;else delete this.dataset.aufgabe;lastListen=null}
    reveal(this);
   }
   const result=original.call(this);
   // A new load interrupting a pending play() rejects with AbortError; that is
   // normal user behaviour, not a failure, so it must not surface unhandled.
   result?.catch?.((err:unknown)=>{if((err as DOMException|null)?.name!=='AbortError')console.warn(err)});
   return result;
  };
  HTMLMediaElement.prototype.play=play;document.addEventListener('play',show,true);document.addEventListener('click',note,true);
  return()=>{document.removeEventListener('play',show,true);document.removeEventListener('click',note,true);if(HTMLMediaElement.prototype.play===play)HTMLMediaElement.prototype.play=original};
 },[]);
 const [slot,setSlot]=useState<HTMLElement|null>(null),[audios,setAudios]=useState<HTMLAudioElement[]>([]);
 // Every track on the page, including the ones that only carry data-src until they are played:
 // the track row has to offer them all, otherwise hiding the page buttons loses the track.
 const [tracks,setTracks]=useState<HTMLAudioElement[]>([]);
 useEffect(()=>{
  let host:HTMLElement|null=null;let dockObserver:ResizeObserver|null=null;const marked=new Set<HTMLAudioElement>();
  const ensure=()=>{
   const viewport=document.querySelector('#viewport');
   // The book can replace #viewport (hydration, lesson data, SPA hops). A host
   // left behind in the removed subtree makes the player vanish while audio
   // keeps playing, so re-anchor whenever the host is detached or misplaced.
   if(viewport&&(!host||!host.isConnected||host.previousElementSibling!==viewport)){
    host?.remove();host=document.createElement('div');host.className='readerAudioPanel';viewport.insertAdjacentElement('afterend',host);setSlot(host);dockObserver?.disconnect();const dockHost=host;const setDock=()=>document.documentElement.style.setProperty('--reader-audio-dock',(dockHost.isConnected&&getComputedStyle(dockHost).display!=='none'?Math.ceil(dockHost.getBoundingClientRect().height):0)+'px');dockObserver=new ResizeObserver(setDock);dockObserver.observe(dockHost);setDock();
   }
  };
  hostApi.current.ensure=ensure;
  const update=()=>{
   setActive(old=>old&&!old.isConnected&&old.paused?null:old);
   document.querySelectorAll<HTMLElement>('button').forEach(el=>{el.toggleAttribute('data-reader-reset',/^Noch einmal$/i.test(el.textContent?.trim()||''))});
   ensure();
   const jump=document.querySelector<HTMLSelectElement>('#pageJump');const visible=[...document.querySelectorAll<HTMLElement>('.page')].find(el=>!el.hidden&&el.getAttribute('aria-hidden')!=='true')||null;const page=visible||(jump?document.querySelectorAll('.page')[Number(jump.value)]:null);
   const canvas=page?.querySelector<HTMLElement>('.nkbCanvas');
   document.body.classList.toggle('readerNativeFrame',!!canvas);if(canvas){const height=canvas.getBoundingClientRect().height;if(Number.isFinite(height)&&height>0)document.documentElement.style.setProperty('--reader-native-height',`${height}px`);}
   const next=page?[...page.querySelectorAll<HTMLAudioElement>('audio')].filter(a=>a.getAttribute('src')||a.querySelector('source[src]')):[];
   next.forEach(a=>{a.dataset.readerAudioSource='true';marked.add(a)});
   // The player is anchored under the page, so the per-exercise buttons inside the page would
   // float over the text while the page scrolls and zooms. While a page has audio, the page's
   // own buttons are hidden and every track is reachable from the player's track row.
   const all=page?[...page.querySelectorAll<HTMLAudioElement>('audio')].filter(a=>!isFeedbackAudio(a)&&(a.getAttribute('src')||a.querySelector('source[src]')||a.dataset.src)):[];
   document.body.dataset.audioTracks=String(all.length);
   setTracks(old=>old.length===all.length&&old.every((a,i)=>a===all[i])?old:all);
   document.body.classList.toggle('readerAudioDocked', all.length > 0);
   setAudios(old=>old.length===next.length&&old.every((a,i)=>a===next[i])?old:next);
  };update();const timer=setInterval(update,250);return()=>{clearInterval(timer);dockObserver?.disconnect();document.documentElement.style.removeProperty('--reader-audio-dock');hostApi.current.ensure=undefined;(host as HTMLElement|null)?.remove();marked.forEach(a=>delete a.dataset.readerAudioSource)};
 },[]);
 // Pages without any audio source get no player at all; the idle element only
 // keeps the hook order stable and is never rendered.
 const shown=active||audios[0]||null;
 const trackLabel=(a:HTMLAudioElement,i:number)=>{const task=a.getAttribute('data-aufgabe');if(task)return 'Übung '+task;const src=a.getAttribute('src')||'';const m=src.match(/(?:track|pista)(\d+)/i);return m?'Track '+m[1]:'Track '+(i+1)};
 return <>{slot&&shown&&createPortal(<>
  {tracks.length>1&&<div className="readerAudioTracks" role="group" aria-label="Tracks auf dieser Seite">{tracks.map((a,i)=><button key={i} type="button" className={'readerAudioTrack'+(a===shown?' isCurrent':'')} aria-pressed={a===shown} onClick={()=>{document.querySelectorAll('audio').forEach(x=>{if(x!==a)x.pause()});if(!a.getAttribute('src')&&a.dataset.src)a.src=a.dataset.src;setActive(a);void a.play().catch(()=>{})}}>{trackLabel(a,i)}</button>)}</div>}
  <Player audio={shown}/>
 </>,slot)}</>;
}
