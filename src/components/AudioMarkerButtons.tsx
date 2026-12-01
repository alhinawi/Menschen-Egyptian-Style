import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './audio-marker-buttons.css';

type Track={el:HTMLElement;label:string;track:string;cd:string;y:number;cx:number;page:string};
type Marker={x:number;y:number;tracks:Track[]};
export const audioMarkerSelector='.hybridAudio,.nativeAudioMarker,.p31Audio,.mP33Audio,.naAudio,.nkbListen,.nkAudio,.npListen,.nabListen,.mListen,.listen';
const Play=()=> <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3 17 10 6 17Z" fill="currentColor"/></svg>;

type Obstacle={left:number;right:number;top:number;bottom:number};
export function audioTextObstacles(page:HTMLElement):Obstacle[]{
 const out:Obstacle[]=[];
 const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode,el=node.parentElement;
  if(!node.textContent?.trim()||!el||el.closest(audioMarkerSelector+',audio,script,style,.nkbGhost'))continue;
  const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')continue;
  const range=document.createRange();range.selectNodeContents(node);
  for(const r of range.getClientRects())if(r.width&&r.height)out.push({left:r.left-2,right:r.right+2,top:r.top-2,bottom:r.bottom+2});
 }
 for(const el of page.querySelectorAll('.hybridWord,.mNumber,.naNum81,input,textarea,select,button')){
  if(el.matches(audioMarkerSelector))continue;const r=el.getBoundingClientRect();if(r.width&&r.height)out.push({left:r.left-2,right:r.right+2,top:r.top-2,bottom:r.bottom+2});
 }
 return out;
}
const intersects=(x:number,y:number,r:Obstacle)=>x<r.right&&x+44>r.left&&y<r.bottom&&y+44>r.top;
/** Screen-space targets stay 44px when the book canvas is fit to a phone, and
    grow with the reader zoom so they keep pace with the enlarged printed art. */
export function AudioMarkerButtons(){
 const [markers,setMarkers]=useState<Marker[]>([]);
 const [scale,setScale]=useState(1);
 const [choices,setChoices]=useState<Track[]>([]);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  let frame=0,previous='';
  const proxied=new Map<HTMLElement,string|null>();
  const update=()=>{
   frame=0;
   const jump=document.querySelector('#pageJump') as HTMLSelectElement|null;
   const currentPage=jump?document.querySelectorAll<HTMLElement>('.page')[Number(jump.value)]:null;
   const tracks:Track[]=[];
   // Document coordinates: markers are absolutely positioned in the page flow,
   // so scrolling moves them with the printed art with no per-frame JS updates.
   const sx=window.scrollX,sy=window.scrollY;
   for(const el of document.querySelectorAll<HTMLElement>(audioMarkerSelector)){
    if(el.textContent?.includes('Clip')||el.closest('dialog'))continue;
    const page=el.closest<HTMLElement>('.page');
    if(!page)continue;
    if(!proxied.has(el)){proxied.set(el,el.getAttribute('tabindex'));el.dataset.audioProxied='true';el.tabIndex=-1}
    if(currentPage&&page!==currentPage)continue;
    const r=el.getBoundingClientRect(),p=page.getBoundingClientRect();
    if(!r.width||!r.height||!p.width||!p.height||getComputedStyle(el).visibility==='hidden')continue;
    const label=el.getAttribute('aria-label')||el.title||el.textContent?.trim()||'Originalaudio';
    const source=el.dataset.audioSrc||el.dataset.src||'';
    const track=source.match(/(?:track|pista)(\d+)/)?.[1]||label.match(/(?:Originalaudio|Audio)\s*(?:\d\s+)?(\d{1,3})/i)?.[1]||el.textContent?.match(/\d+/g)?.pop()||'';
    const cd=source.match(/cd(\d+)/)?.[1]||label.match(/(?:Originalaudio|Audio|CD)\D*(\d+)/i)?.[1]||'1';
    tracks.push({el,label,track,cd,y:r.top+sy+r.height/2-22,cx:r.left+sx+r.width/2-22,page:page.dataset.page||''});
   }
   tracks.sort((a,b)=>a.y-b.y);
   const out:Marker[]=[];
   for(const t of tracks){
    const last=out[out.length-1];
    // Combine stacked tracks in the same column, never tracks across columns.
    if(last&&t.y-last.tracks[last.tracks.length-1].y<46&&Math.abs(t.cx-last.tracks[last.tracks.length-1].cx)<80&&Math.abs(t.cx-last.tracks[0].cx)<50){last.tracks.push(t);continue}
    // Pin the circle to its printed play marker (source button centre), so it
    // keeps the same anchor at every zoom level instead of the page margin.
    out.push({x:t.cx,y:t.y,tracks:[t]});
   }
   // Pinned means pinned: the circle stays on its printed marker at every
   // zoom level; nothing displaces it onto neighbouring art or text. The one
   // exception is the viewport edge: when the printed marker sits in the
   // cut-off page margin, the circle moves to the nearest spot with no printed
   // ink under it (never onto text); if there is no such spot nearby, the page
   // is panned sideways just enough that the revealed empty margin holds the
   // circle on its own row.
   const obstacles=(currentPage?audioTextObstacles(currentPage):[]).map(o=>({left:o.left+sx,right:o.right+sx,top:o.top+sy,bottom:o.bottom+sy}));
   const spread=currentPage?.closest<HTMLElement>('[style*="zoom"]')||currentPage?.parentElement||null;
   const zoomFactor=spread?parseFloat(spread.style.zoom)||1:1;
   // Above 100% the printed art grows, so the circle grows with it and never
   // shrinks relative to the page; at or below 100% it stays a 44px target.
   const markerScale=Math.max(1,zoomFactor);
   const pan0=spread&&spread.style.marginLeft.endsWith('px')?parseFloat(spread.style.marginLeft)||0:0;
   const blocked=(x:number,y:number,extra:Obstacle[])=>[...obstacles,...extra].some(r=>intersects(x,y,r));
   const placed:Obstacle[]=[];
   let panNeed=0;
   for(const m of out){
    // Edge-clamped markers keep the 24px face flush to the screen edge (the
    // 44px wrapper may hang offscreen), so tight-margin printed tags keep their gap.
    // A scaled circle extends 22*(scale-1)px past its box on every side
    // (transform-origin is the centre), so narrow the band to keep it inside.
    const grow=22*(markerScale-1);
    const minX=sx-10+grow,maxX=sx+window.innerWidth-46-grow;
    // An anchor is an edge case when it could not be centred on screen without
    // the pan currently applied (pan0 keeps earlier edge decisions stable).
    const unpanned=m.x-pan0;
    if(window.innerWidth<=600){
     // At phone fit the 44px target is much larger than the printed icon.
     // Search the page margins first whenever its anchor would cover ink.
     // Hybrid word boxes supply the printed scan's true bounds, not its 1px
     // invisible text glyphs. Never leave an unresolved overlap at the anchor.
     const x0=Math.min(Math.max(m.x,minX),Math.max(minX,maxX));
     const candidates=[{x:x0,y:m.y}];
     // A printed marker sitting in the middle of the page (a right-hand column)
     // keeps its circle beside its own printed exercise: try the small ink-free
     // gap around the anchor before sliding to a page margin, so it cannot take
     // the left-margin slot that belongs to a left-hand marker on the same row.
     if(/\/ab4-6(?:\.html)?$/.test(location.pathname)&&m.tracks.every(t=>t.page==='45')&&x0-minX>60&&maxX-x0>60){
      const near:{x:number;y:number;d:number}[]=[];
      for(let dx=-28;dx<=28;dx+=4)for(let dy=-28;dy<=28;dy+=4)if(dx||dy)near.push({x:x0+dx,y:m.y+dy,d:Math.hypot(dx,dy)});
      near.sort((a,b)=>a.d-b.d);candidates.push(...near);
     }
     for(const x of [minX,maxX])for(let d=0;d<=220;d+=4)for(const dy of d?[d,-d]:[0])candidates.push({x,y:m.y+dy});
     const ownP45=/\/ab4-6(?:\.html)?$/.test(location.pathname)&&m.tracks.every(t=>t.page==='45'&&['29','30','31','32'].includes(t.track));
     // On this tight two-column pair the visible faces may be close while
     // the invisible 44px wrappers overlap. Keep both printed cues inside
     // their own wrapper, with clear faces and neither cue in the other.
     const faceClear=(x:number,y:number)=>[...obstacles,...placed.map(r=>({left:r.left+12,right:r.right-12,top:r.top+12,bottom:r.bottom-12}))].every(r=>x+10>=r.right||x+34<=r.left||y+10>=r.bottom||y+34<=r.top);
     const safe=candidates.find(p=>p.y>=sy+58&&(ownP45?faceClear(p.x,p.y):!blocked(p.x,p.y,placed)));
     if(safe){m.x=safe.x;m.y=safe.y;placed.push({left:m.x-2,right:m.x+46,top:m.y-2,bottom:m.y+46});continue}
    }
    if(window.innerWidth>600&&unpanned>=minX&&unpanned<=maxX){
     placed.push({left:m.x-2,right:m.x+46,top:m.y-2,bottom:m.y+46});continue;
    }
    const dir=unpanned<minX?1:-1;
    const edgeX=dir===1?minX:maxX;
    m.x=edgeX;
    // Decide in the stable un-panned frame (pan0 stripped): the circle stays
    // at edgeX and the base frame is the pan=0 layout, so the same decision
    // is reached whether or not the pan is currently applied.
    // Markers do not move with the pan (only the spread does), so placed
    // circles stay in viewport coords; only the printed ink shifts. The pan
    // is a margin inside the zoomed spread, so the on-screen shift is
    // marginLeft x zoom.
    const zf=spread?parseFloat(spread.style.zoom)||1:1;
    const shift=pan0*zf;
    const docObs=obstacles.map(r=>({left:r.left-shift,right:r.right-shift,top:r.top,bottom:r.bottom}));
    const docPlaced=placed;
    const blockedDoc=(x:number,y:number)=>[...docObs,...docPlaced].some(r=>intersects(x,y,r));
    if(!blockedDoc(edgeX,m.y)){placed.push({left:m.x-2,right:m.x+46,top:m.y-2,bottom:m.y+46});continue}
    // Slide along the margin to the nearest ink-free spot, smallest move
    // first; never onto text or another marker.
    let found=false;
    for(let d=3;d<=56&&!found;d+=3)for(const dy of[-d,d]){
     if(!blockedDoc(edgeX,m.y+dy)){m.y=m.y+dy;found=true;break}
    }
    if(!found){
     // Last resort: pan the page just enough that the revealed empty margin
     // holds the circle; a pan that drags other ink back under the circle is
     // skipped.
     const band=docObs.filter(r=>m.y<r.bottom&&m.y+44>r.top);
     const cands=band.map(r=>dir===1?(edgeX+44-r.left)/zf:(edgeX-r.right)/zf).filter(c=>dir===1?c>0:c<0).sort((a,b)=>Math.abs(a)-Math.abs(b));
     for(const c of cands){
      if(Math.abs(c*zf)>140)break;
      if(band.every(r=>r.right+c*zf<=edgeX||r.left+c*zf>=edgeX+44)){panNeed=dir===1?Math.max(panNeed,c):Math.min(panNeed,c);break}
     }
    }
    placed.push({left:m.x-2,right:m.x+46,top:m.y-2,bottom:m.y+46});
   }
   if(spread){
    // panNeed is recomputed every tick on the un-panned basis, so it is
    // stable while needed and clears itself once no marker needs it.
    if(panNeed!==0)spread.style.marginLeft=panNeed+'px';
    else spread.style.marginLeft='';
   }
   const sig=markerScale.toFixed(3)+'|'+out.map(m=>[m.x.toFixed(1),m.y.toFixed(1),...m.tracks.map(t=>t.page+t.label+t.track)]).join('|');
   if(sig!==previous){previous=sig;setMarkers(out);setScale(markerScale)}
  };
  const queue=()=>{if(!frame)frame=requestAnimationFrame(update)};
  const observer=new MutationObserver(queue);
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class','open']});
  window.addEventListener('resize',queue);
  const timer=setInterval(queue,300);queue();
  return()=>{observer.disconnect();window.removeEventListener('resize',queue);clearInterval(timer);cancelAnimationFrame(frame);for(const[el,tab]of proxied){delete el.dataset.audioProxied;if(tab===null)el.removeAttribute('tabindex');else el.setAttribute('tabindex',tab)}};
 },[]);
 const play=(t:Track)=>{if(t.el.isConnected)t.el.click()};
 const choose=(m:Marker)=>{if(m.tracks.length===1){play(m.tracks[0]);return}setChoices(m.tracks);dialog.current?.showModal()};
 return createPortal(<>
  <div className="audioMarkerLayer">{markers.map((m,i)=><button key={i} type="button" className="largeAudioMarker" data-large-audio aria-label={m.tracks.length===1?m.tracks[0].label:`${m.tracks.length} Audios auswählen`} title={m.tracks.map(t=>t.label).join(' · ')} style={{left:m.x,top:m.y,transform:scale>1?`scale(${scale})`:undefined}} onClick={()=>choose(m)}><span className="largeAudioFace"><Play/></span></button>)}</div>
  <dialog className="audioTrackChooser" ref={dialog} onClose={()=>setChoices([])} aria-label="Originalaudio auswählen">
   <div className="audioTrackChooserHead"><strong>Originalaudio</strong><button type="button" aria-label="Schließen" onClick={()=>dialog.current?.close()}>✕</button></div>
   <p>Audio auswählen</p>
   {choices.map((t,i)=><button type="button" className="audioTrackChoice" key={i} onClick={()=>{dialog.current?.close();play(t)}}><Play/><span>{t.track?`Track ${t.track}`:`Audio ${i+1}`}<small>{`CD ${t.cd} · Track ${t.track}`}</small></span></button>)}
  </dialog>
 </>,document.body);
}
