// Shared mount for the AB B1.1 audio-only modules (ab-b11-m1..m5). Same
// page-flip chrome as the other Arbeitsbuch readers; the only differences
// are: no scan page images (no #originalLink), and pista play buttons are
// handled by one delegated click listener on .abPistaPlay (data-src carries
// the transcript-keyed assets/ab-b11-pistaNN.mp3 URL; the bootstrap play
// hook swaps it to the audio CDN on CF builds).
import {serviceLifecycle} from './lifecycle';
export function makeMount(slug: string){
return function mount(){
const lifecycle=serviceLifecycle(),setTimeout=lifecycle.timeout;
const $=(s: string): any=>document.querySelector(s)!,stage=$('#pageStage'),spread=$('#spread'),viewport=$('#viewport');
let state: Record<string, any>={};try{state=JSON.parse(localStorage.getItem('menschen-book-'+slug)||'{}')}catch{};const save=()=>{try{localStorage.setItem('menschen-book-'+slug,JSON.stringify(state))}catch{}};
let audioContext: any,soundsOn=state.sounds!==false;function tone(correct: boolean){if(!soundsOn)return;try{audioContext||=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const t=audioContext.currentTime;(correct?[659.25,880]:[293.66,261.63]).forEach((frequency,i)=>{const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.value=frequency;g.gain.setValueAtTime(0,t+i*.12);g.gain.linearRampToValueAtTime(.075,t+i*.12+.025);g.gain.exponentialRampToValueAtTime(.001,t+i*.12+.24);o.connect(g);g.connect(audioContext.destination);o.start(t+i*.12);o.stop(t+i*.12+.26)})}catch{}}
const toast=document.createElement('div');toast.className='answerToast';toast.hidden=true;toast.setAttribute('role','status');document.body.append(toast);let toastTimeout: number|undefined;function announce(ok: boolean){toast.hidden=false;toast.className='answerToast '+(ok?'good':'retry');toast.textContent=ok?'✓ Richtig! · إجابة صح':'Noch einmal versuchen. · جرّب تاني';clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>toast.hidden=true,4000)}
window.addEventListener('menschen-hybrid-check',(e)=>announce((e as CustomEvent).detail.ok));
function mark(el: HTMLElement, ok: boolean){el.classList.toggle('answerCorrect',ok);el.classList.toggle('answerWrong',!ok)}function feedback(form: HTMLFormElement, ok: boolean){const p=form.querySelector<HTMLElement>('.feedback')!;p.className='feedback '+(ok?'good':'retry');p.textContent=ok?'✓ Richtig!':'Noch nicht ganz. Hören Sie noch einmal.';tone(ok);announce(ok);state['done-'+(form.dataset.key||form.id)]=ok;save();updateProgress();}

const normalizeAnswer=(s: string)=>s.normalize('NFC').toLocaleLowerCase('de').trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ');

function updateProgress(){$('#progress').textContent=Object.entries(state).filter(([k,v])=>k.startsWith('done-')&&v).length+' ✓'}updateProgress();

const soundButton=$('.soundToggle');function soundText(){soundButton.dataset.soundOn=String(soundsOn)}soundText();soundButton.onclick=()=>{soundsOn=!soundsOn;if(soundsOn)unlockBookAudio();state.sounds=soundsOn;save();soundText()};
function palette(n: string){document.body.dataset.palette=n;document.querySelectorAll<HTMLElement>('.paletteButton').forEach(b=>b.classList.toggle('selected',b.dataset.palette===n));state.palette=n;save()}palette('1');document.querySelectorAll<HTMLElement>('.paletteButton').forEach(b=>b.onclick=()=>palette(b.dataset.palette!));
const pages=[...document.querySelectorAll<HTMLElement>('.page')];pages.forEach(p=>{p.hidden=false;p.dataset.density='soft'});let pageIndex=0,scale=1;
const flip=new St.PageFlip(stage,{width:900,height:window.menschenBookHeight?.()??1515,size:'fixed',usePortrait:true,autoSize:false,drawShadow:true,maxShadowOpacity:.08,flippingTime:360,mobileScrollSupport:true,useMouseEvents:false,clickEventForward:true,disableFlipByClick:true,showPageCorners:false});
function updatePage(i: number){pageIndex=i;$('#pageJump').value=i;$('#prev').disabled=i===0;$('#next').disabled=i===pages.length-1;state.page=i;state.frontCoverVersion=1;save();$('#audio').pause();$('.audioDock').hidden=true;}
const hashIndex=pages.findIndex(p=>p.dataset.page===location.hash.slice(1));const savedIndex=state.page!==undefined?(state.frontCoverVersion?state.page:state.page+1):0;const initialPage=Math.max(0,Math.min(pages.length-1,hashIndex>=0?hashIndex:savedIndex));flip.on('flip',(e: any)=>updatePage(e.data));flip.on('init',()=>updatePage(initialPage));flip.loadFromHTML(pages);flip.turnToPage(initialPage);
function setZoom(n: number){const bw=window.menschenBookWidth?.()??900;scale=(n>1?Math.min(2,n):Math.min(n,Math.min(1,innerWidth/bw,Math.max(.3,(viewport.clientHeight-4)/(window.menschenBookHeight?.()??1515)))));spread.style.zoom=scale;spread.style.margin=bw*scale>innerWidth?'0':'auto';$('#zoomValue').dataset.zoom=Math.round(100*scale/Math.min(1,innerWidth/bw))+'%';document.body.dataset.bookZoomed=bw*scale>viewport.clientWidth+2?'true':'false';}function fit(){const bw=window.menschenBookWidth?.()??900;setZoom(Math.min(1,innerWidth/bw))}fit();let viewportWidth=innerWidth;window.addEventListener('resize',()=>{const previousWidth=viewportWidth;viewportWidth=innerWidth;if(Math.abs(viewportWidth-previousWidth)<2)return;const bw=window.menschenBookWidth?.()??900;const wasFit=Math.abs(scale-Math.min(1,previousWidth/bw))<.015;if(wasFit)fit();else setZoom(scale)});window.addEventListener('load',()=>{if(document.body.dataset.bookZoomed==='true')fit()});window.menschenZoomBy=(d: number)=>setZoom(scale+d);window.menschenFitZoom=fit;
function turn(direction: number, corner='top'){if(flip.getState()!=='read')return;if(direction>0&&pageIndex===pages.length-1||direction<0&&pageIndex===0)return;const settings=flip.getSettings();settings.disableFlipByClick=false;paperSound();if(direction>0)flip.flipNext(corner);else flip.flipPrev(corner);settings.disableFlipByClick=true;}$('#next').onclick=()=>window.menschenNav?window.menschenNav(1):turn(1);$('#prev').onclick=()=>window.menschenNav?window.menschenNav(-1):turn(-1);$('#pageJump').onchange=(e: any)=>{if(window.menschenGoTo){window.menschenGoTo(Number(e.target.value));return}flip.turnToPage(Number(e.target.value));scrollTo(0,0);viewport.scrollLeft=0};

// The page-flip host defaults to pan-y. CSS switches it to pan-x pan-y when zoomed.
const isControl=(t: any)=>t.closest('input,select,textarea,button,a,audio,label:has(input),[contenteditable],canvas');
let gesture: any=null,pinching=false,mouse: any=null;
const zoomed=()=>(window.menschenBookWidth?.()??900)*scale>viewport.clientWidth+2;
// Swipe-turn is only suspended when a horizontal swipe has real pan room
// (zoomed in). Near-fit zooms with a few px of overflow still turn pages.
const canPanX=()=>viewport.scrollWidth-viewport.clientWidth>60;
// Unlock while the initial touch/tap is still a trusted activation. No audible output.
function unlockBookAudio(){if(!soundsOn)return;try{audioContext||=new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state!=='running')audioContext.resume().catch(()=>{});const source=audioContext.createBufferSource();source.buffer=audioContext.createBuffer(1,1,audioContext.sampleRate);source.connect(audioContext.destination);source.start()}catch{}}
for(const event of ['touchstart','pointerdown','keydown'])document.addEventListener(event,unlockBookAudio,{capture:true,passive:true});
async function paperSound(){if(!soundsOn)return;try{audioContext||=new(window.AudioContext||window.webkitAudioContext)();await audioContext.resume();if(!soundsOn||audioContext.state!=='running')return;const duration=.3,t=audioContext.currentTime,b=audioContext.createBuffer(1,Math.ceil(audioContext.sampleRate*duration),audioContext.sampleRate),data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();src.buffer=b;filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=.48;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.16,t+.045);gain.gain.exponentialRampToValueAtTime(.001,t+duration);src.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);src.start(t);src.stop(t+duration)}catch{}}
function localPoint(t: {clientX: number; clientY: number}){const r=stage.getBoundingClientRect();return {x:(t.clientX-r.left)/scale,y:Math.max(2,Math.min((window.menschenBookHeight?.()??1515)-2,(t.clientY-r.top)/scale))}}
function cancelHeld(){if(!gesture?.held)return;flip.userStop({x:0,y:0},true);flip.getFlipController().stopMove(false);gesture.held=false;}
function startGesture(t: {clientX: number; clientY: number}){if(flip.getState()!=='read')return null;return {x:t.clientX,y:t.clientY,axis:null,held:false,dir:0,canPan:canPanX()};}
function moveGesture(t: {clientX: number; clientY: number}, e: any){if(!gesture||gesture.pinch)return;const g=gesture,dx=t.clientX-g.x,dy=t.clientY-g.y;
 if(!g.axis&&Math.max(Math.abs(dx),Math.abs(dy))>10)g.axis=Math.abs(dx)>Math.abs(dy)*1.4?'horizontal':'vertical';
 if(g.axis!=='horizontal'||g.canPan)return; // native scroll owns zoomed panning and vertical reading.
 if(e.cancelable)e.preventDefault();
 if(!g.held){g.dir=dx<0?1:-1;if(g.dir>0&&pageIndex===pages.length-1||g.dir<0&&pageIndex===0)return;const p=localPoint(t),seed={x:g.dir>0?(window.menschenBookWidth?.()??900)-1:1,y:p.y};if(!flip.getFlipController().start(seed))return;flip.startUserTouch({x:seed.x,y:seed.y});g.held=true;}
 flip.userMove(localPoint(t),true);const pos=flip.getFlipController().getCalculation()?.getPosition(),now=performance.now();if(pos){if(g.lastCalc){const dt=now-g.lastCalc.at;if(dt>0)g.velocity={x:(pos.x-g.lastCalc.x)/dt,y:(pos.y-g.lastCalc.y)/dt,at:now};}g.lastCalc={x:pos.x,y:pos.y,at:now};}
}
function endGesture(t: {clientX: number; clientY: number}, cancel=false){if(!gesture)return;const g=gesture;gesture=null;if(g.pinch){setTimeout(()=>pinching=false,250);return}if(!g.held)return;const dx=t.clientX-g.x,progress=g.dir>0?-dx:dx;const complete=!cancel&&progress>Math.max(55,viewport.clientWidth*.24);flip.userStop(localPoint(t),true);flip.getFlipController().stopMove(complete,g.velocity);suppressMeaningUntil=Date.now()+500;if(!cancel)paperSound();}
viewport.addEventListener('touchstart',(e: any)=>{if(e.touches.length===2){cancelHeld();const[a,b]=e.touches;gesture={pinch:true,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),scale};pinching=true;return}const f=e.target.closest('input,textarea');if(e.touches.length!==1||isControl(e.target)&&(!f||f===document.activeElement)){gesture=null;return}gesture=startGesture(e.touches[0]);},{passive:true,capture:true});
viewport.addEventListener('touchmove',(e: any)=>{if(!gesture)return;if(gesture.pinch&&e.touches.length===2){const[a,b]=e.touches;setZoom(gesture.scale*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/gesture.d);if(e.cancelable)e.preventDefault();return}if(e.touches.length!==1)return;moveGesture(e.touches[0],e);},{passive:false,capture:true});
viewport.addEventListener('touchend',(e: any)=>{if(e.changedTouches[0])endGesture(e.changedTouches[0]);},{passive:true,capture:true});let lastTapAt=0;viewport.addEventListener('touchend',(e: any)=>{if(e.touches.length||e.changedTouches.length!==1)return;if((e.target as any).closest?.('.tapWord,input,textarea,select,button,a,audio,label,[contenteditable],canvas,svg')){lastTapAt=0;return}const now=Date.now();if(now-lastTapAt<320){lastTapAt=0;const bw=window.menschenBookWidth?.()??900;const fs=Math.min(1,innerWidth/bw);if(scale>fs*1.08)fit();else setZoom(Math.min(2,fs*2.5));suppressMeaningUntil=Date.now()+500;if(e.cancelable)e.preventDefault()}else lastTapAt=now},{passive:false,capture:true});
viewport.addEventListener('touchcancel',(e: any)=>{endGesture(e.changedTouches[0]||{clientX:gesture?.x||0,clientY:gesture?.y||0},true);},{passive:true,capture:true});
viewport.addEventListener('mousedown',(e: any)=>{if(e.button||isControl(e.target)||e.target.closest('.tapWord'))return;if(canPanX()){mouse={pan:true,x:e.clientX,left:viewport.scrollLeft};e.preventDefault();return}gesture=startGesture(e);mouse={pan:false}});
window.addEventListener('mousemove',(e: any)=>{if(!mouse)return;if(mouse.pan){viewport.scrollLeft=mouse.left+mouse.x-e.clientX;return}moveGesture(e,e)});
window.addEventListener('mouseup',(e: any)=>{if(!mouse)return;if(!mouse.pan)endGesture(e);mouse=null;});
const onPistaClick=(e: any)=>{const b=(e.target as Element|null)?.closest?.('.abPistaPlay');if(!b)return;const a=$('#audio') as HTMLAudioElement;const want=(b as HTMLElement).dataset.src!;/* Pressing a marker whose track is already loaded must not reassign src: assigning src is what throws the position back to 0:00. The track is remembered on the element because the offline layer replaces currentSrc with a blob. */if(a.dataset.trackSrc!==want){a.dataset.trackSrc=want;a.src=want;}$('.audioDock').hidden=false;a.play().catch(()=>{});};document.addEventListener('click',onPistaClick);$('#audioClose').onclick=()=>{$('#audio').pause();$('.audioDock').hidden=true;};
$('.coverOpen').onclick=()=>turn(1);
window.menschenBook=flip;window.menschenPages=pages;window.bookZoom=setZoom;window.bookPage=(i: number)=>flip.turnToPage(i);window.bookTurn=turn;document.addEventListener('menschen:paper',()=>{void paperSound();});window.bookSoundState=()=>audioContext?.state;
window.initMeanings?.();
// A completed swipe must not also open a word-meaning dialog.
let suppressMeaningUntil=0;viewport.addEventListener('touchend',()=>{if(pinching)suppressMeaningUntil=Date.now()+400},{capture:true});stage.addEventListener('click',(e: any)=>{if(Date.now()<suppressMeaningUntil)e.stopImmediatePropagation()},{capture:true});

$('#lessonNav').onchange=(e: any)=>{const target=e.target.value;if(target==='index.html'){location.href=target;return}const n=Number(target.split('#')[1]);flip.turnToPage(pages.findIndex(p=>p.dataset.page===String(n)));scrollTo(0,0);viewport.scrollLeft=0;history.replaceState(null,'','#'+n)};

const paletteToggle=$('#palette');if(paletteToggle)paletteToggle.onclick=()=>{const n=String((Number(document.body.dataset.palette||'1')%3)+1);palette(n)};
$('.audioDock').hidden=true;
const audioToggle=$('#audioToggle');if(audioToggle)audioToggle.onclick=()=>{const a=$('#audio');if(a.paused)a.play().catch(()=>{});else a.pause()};

return {dispose(){lifecycle.dispose();document.removeEventListener('click',onPistaClick);clearTimeout(toastTimeout);audioContext?.close?.().catch(()=>{})},persistence:{getState:()=>state,update(values: Record<string, unknown>){Object.assign(state,values);save()}},exercise:{options:{radioTargets:true},commitResult(form: any, ok: boolean){tone(ok);announce(ok);state['done-'+(form.dataset.key||form.id)]=ok;save();updateProgress()}}};

}
}
