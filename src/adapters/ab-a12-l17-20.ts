import {serviceLifecycle} from './lifecycle';
import {flushSync} from 'react-dom';
import {scanStore} from '../scan/scanStore';
export default function mount(){
'use strict';
const lifecycle=serviceLifecycle(),setTimeout=lifecycle.timeout;
const $=(s: string): any=>document.querySelector(s)!,data=window.AB1720_PAGES,stage=$('#pageStage'),spread=$('#spread'),viewport=$('#viewport'),storage='menschen-ab-a12-l17-20-v1';
let state: Record<string, any>={};try{state=JSON.parse(localStorage.getItem(storage)||'{}')}catch{};const save=()=>{try{localStorage.setItem(storage,JSON.stringify(state))}catch{}};
const esc=(s: unknown)=>String(s).replace(/[&<>"']/g,(c: string)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c]);
const norm=(s: unknown)=>{const t=String(s).normalize('NFC').toLocaleLowerCase('de').trim();if(/^[.!?]+$/.test(t))return t;return t.replace(/[.!?]+$/,'').replace(/[„“"']/g,'').replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ')};
const soundButton=$('.soundToggle');soundButton.dataset.soundOn=String(state.sounds!==false);soundButton.onclick=()=>{state.sounds=state.sounds===false;save();soundButton.dataset.soundOn=String(state.sounds)};
let pageIndex=0,scale=1,timer: ReturnType<typeof setTimeout>;
function notify(s: string){const n=$('#notice');n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3500)}

const pages=[...stage.children];
const flip=new St.PageFlip(stage,{width:900,height:1220,size:'fixed',usePortrait:true,autoSize:false,drawShadow:true,maxShadowOpacity:.08,flippingTime:360,mobileScrollSupport:true,useMouseEvents:false,clickEventForward:true,disableFlipByClick:true,showPageCorners:false});
function progress(){$('#progress').textContent=Object.entries(state).filter(([k,v])=>k.startsWith('done-')&&v).length+' ✓'}
function updatePage(i: number){pageIndex=i;const p=data[i];$('#pageJump').value=i;$('#prev').disabled=i===0;$('#next').disabled=i===pages.length-1;$('#practiceCount').textContent=p.exercises.length;$('#lessonNav').value=p.page<42?36:p.page<48?42:p.page<54?48:p.page<60?54:60;state.page=i;save();history.replaceState(null,'','#'+p.page);$('#audio').pause();$('.audioDock').hidden=true;progress()}
let initialPage=Math.max(0,Math.min(29,state.page||0));const hashPage=Number(location.hash.slice(1));if(hashPage>=36&&hashPage<=65)initialPage=hashPage-36;
flip.on('flip',(e: any)=>updatePage(e.data));flip.on('init',()=>updatePage(initialPage));flip.loadFromHTML(pages);flip.turnToPage(initialPage);updatePage(initialPage);
function setZoom(n: number){const bw=window.menschenBookWidth?.()??900;scale=Math.max(Math.min(1,innerWidth/bw,Math.max(.3,(innerHeight-($('header:not(.page header)')?.getBoundingClientRect().bottom||0)-($('.controls')?.getBoundingClientRect().height||0))/1220)),Math.min(2,n));spread.style.zoom=scale;spread.style.margin=bw*scale>innerWidth?'0':'auto';$('#zoomValue').dataset.zoom=Math.round(100*scale/Math.min(1,innerWidth/bw))+'%';document.body.dataset.bookZoomed=bw*scale>viewport.clientWidth+2?'true':'false'}
function fit(){const bw=window.menschenBookWidth?.()??900;setZoom(Math.min(1,innerWidth/bw))}fit();$('#fit').onclick=fit;$('#plus').onclick=()=>setZoom(scale+.2);$('#minus').onclick=()=>setZoom(scale-.2);let viewportWidth=innerWidth;window.addEventListener('resize',()=>{const previousWidth=viewportWidth;viewportWidth=innerWidth;if(Math.abs(viewportWidth-previousWidth)<2)return;const bw=window.menschenBookWidth?.()??900;const wasFit=Math.abs(scale-Math.min(1,previousWidth/bw))<.015;if(wasFit)fit();else setZoom(scale)});window.addEventListener('load',()=>{if(document.body.dataset.bookZoomed==='true')fit()});
function turn(d: number,corner='top'){if(flip.getState()!=='read')return;if(d>0&&pageIndex===29||d<0&&pageIndex===0)return;const settings=flip.getSettings();settings.disableFlipByClick=false;if(d>0)flip.flipNext(corner);else flip.flipPrev(corner);settings.disableFlipByClick=true}
function jump(p: string|number){flip.turnToPage(Number(p)-36);scrollTo(0,0);viewport.scrollLeft=0}
$('#next').onclick=()=>window.menschenNav?window.menschenNav(1):turn(1);$('#prev').onclick=()=>window.menschenNav?window.menschenNav(-1):turn(-1);$('#pageJump').onchange=(e: any)=>{if(window.menschenGoTo){window.menschenGoTo(Number(e.target.value));return}jump(Number(e.target.value)+36)};$('#lessonNav').onchange=(e: any)=>jump(e.target.value);
window.addEventListener('keydown',(e: any)=>{if(document.querySelector<HTMLElement>('dialog[open]')||e.target.closest('input,select,textarea'))return;if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)});
// Same held-page touch behavior as the approved book, scaled to this workbook's scan ratio.
let gesture: any=null,pinching=false,mouse: any=null;const zoomed=()=>(window.menschenBookWidth?.()??900)*scale>viewport.clientWidth+2;
// Swipe-turn is only suspended when a horizontal swipe has real pan room
// (zoomed in). Near-fit zooms with a few px of overflow still turn pages.
const canPanX=()=>viewport.scrollWidth-viewport.clientWidth>60;
function localPoint(t: {clientX: number; clientY: number}){const r=stage.getBoundingClientRect();return{x:(t.clientX-r.left)/scale,y:Math.max(2,Math.min(1218,(t.clientY-r.top)/scale))}}
function cancelHeld(){if(!gesture?.held)return;flip.userStop({x:0,y:0},true);flip.getFlipController().stopMove(false);gesture.held=false}
function startGesture(t: {clientX: number; clientY: number}){if(flip.getState()!=='read')return null;return{x:t.clientX,y:t.clientY,axis:null,held:false,dir:0,canPan:canPanX()}}
function moveGesture(t: {clientX: number; clientY: number}, e: any){if(!gesture||gesture.pinch)return;const g=gesture,dx=t.clientX-g.x,dy=t.clientY-g.y;if(!g.axis&&Math.max(Math.abs(dx),Math.abs(dy))>10)g.axis=Math.abs(dx)>Math.abs(dy)*1.4?'horizontal':'vertical';if(g.axis!=='horizontal'||g.canPan)return;if(e.cancelable)e.preventDefault();if(!g.held){g.dir=dx<0?1:-1;if(g.dir>0&&pageIndex===29||g.dir<0&&pageIndex===0)return;const p=localPoint(t),seed={x:g.dir>0?(window.menschenBookWidth?.()??900)-1:1,y:p.y};if(!flip.getFlipController().start(seed))return;flip.startUserTouch(seed);g.held=true}flip.userMove(localPoint(t),true);const pos=flip.getFlipController().getCalculation()?.getPosition(),now=performance.now();if(pos){if(g.lastCalc){const dt=now-g.lastCalc.at;if(dt>0)g.velocity={x:(pos.x-g.lastCalc.x)/dt,y:(pos.y-g.lastCalc.y)/dt,at:now}}g.lastCalc={x:pos.x,y:pos.y,at:now}}}
function endGesture(t: {clientX: number; clientY: number}, cancel=false){if(!gesture)return;const g=gesture;gesture=null;if(g.pinch){setTimeout(()=>pinching=false,250);return}if(!g.held)return;const dx=t.clientX-g.x,progress=g.dir>0?-dx:dx,complete=!cancel&&progress>Math.max(55,viewport.clientWidth*.24);flip.userStop(localPoint(t),true);flip.getFlipController().stopMove(complete,g.velocity)}
viewport.addEventListener('touchstart',(e: any)=>{if(e.touches.length===2){cancelHeld();const[a,b]=e.touches;gesture={pinch:true,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),scale};pinching=true;return}if(e.touches.length!==1){gesture=null;return}gesture=startGesture(e.touches[0])},{passive:true,capture:true});
viewport.addEventListener('touchmove',(e: any)=>{if(!gesture)return;if(gesture.pinch&&e.touches.length===2){const[a,b]=e.touches;setZoom(gesture.scale*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/gesture.d);if(e.cancelable)e.preventDefault();return}if(e.touches.length===1)moveGesture(e.touches[0],e)},{passive:false,capture:true});
viewport.addEventListener('touchend',(e: any)=>{if(e.changedTouches[0])endGesture(e.changedTouches[0])},{passive:true,capture:true});viewport.addEventListener('touchcancel',(e: any)=>endGesture(e.changedTouches[0]||{clientX:gesture?.x||0,clientY:gesture?.y||0},true),{passive:true,capture:true});
viewport.addEventListener('mousedown',(e: any)=>{if(e.button)return;if(canPanX()){mouse={pan:true,x:e.clientX,left:viewport.scrollLeft};e.preventDefault();return}gesture=startGesture(e);mouse={pan:false}});window.addEventListener('mousemove',(e: any)=>{if(!mouse)return;if(mouse.pan){viewport.scrollLeft=mouse.left+mouse.x-e.clientX;return}moveGesture(e,e)});window.addEventListener('mouseup',(e: any)=>{if(!mouse)return;if(!mouse.pan)endGesture(e);mouse=null});
function renderPractice(){flushSync(()=>scanStore.refresh(data[pageIndex]))}
scanStore.connect({getState:()=>state,update(values,clearKey){Object.assign(state,values);if(clearKey)delete state['done-'+clearKey];save();progress()}});
window.initMeanings?.();
window.menschenBook=flip;window.menschenPages=pages;window.bookZoom=setZoom;window.bookPage=(i: number)=>flip.turnToPage(i);window.bookTurn=turn;window.ab1720={data,renderPractice,storage};
return()=>{lifecycle.dispose();clearTimeout(timer);scanStore.connect(null)};
}
