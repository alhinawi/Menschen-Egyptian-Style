import {ChoiceInput} from '../exercises/ChoiceInput';
import {KB11P42Answers} from './KB11P42Answers';
import {NativeWritingPanel} from './NativeWritingPanel';
import {CheckButton} from './CheckButton';
import {PageImage} from './PageImage';
import {usePageReset} from '../exercises/usePageReset';
import {LineMatching} from '../exercises/LineMatching';
import {KB11P20MapPaint} from './KB11P20MapPaint';
import {KB11P31GlassesPaint} from './KB11P31GlassesPaint';
import {KB11P29Marking} from './KB11P29Marking';
import {ClipMarkers} from './ClipMarkers';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {CSSProperties} from 'react';
import './native-kb11.css';
import {kb11Pages} from '../native-kb11/registry';
import type {NativePage} from '../native-kb11/registry';
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('de').trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
// Sideways room for a word's hit area: half the gap to the nearest word sharing its text
// band, capped at HIT_REACH page units. Nothing moves on the page; this only decides how
// far the invisible hit box may grow into the empty space beside a word.
const HIT_REACH=30;
function ghostHitPads(ws:{x:number;y:number;w:number;h:number}[],W:number){
 const out:{l:string;r:string}[]=[];
 for(let i=0;i<ws.length;i++){
  const a=ws[i],ay=a.y+a.h/2;let l=HIT_REACH,r=HIT_REACH;
  for(let j=0;j<ws.length;j++){
   if(j===i)continue;const b=ws[j];
   if(Math.abs(b.y+b.h/2-ay)>(a.h+b.h)/2+HIT_REACH)continue;
   if(b.x+b.w<=a.x)l=Math.min(l,a.x-(b.x+b.w));
   else if(b.x>=a.x+a.w)r=Math.min(r,b.x-(a.x+a.w));
  }
  const pad=(v:number)=>Math.max(0,Math.min(HIT_REACH,v/2-1));
  out.push({l:pad(l)/W*100+'cqw',r:pad(r)/W*100+'cqw'});
 }
 return out;
}
// Answer inputs stay on one scan line. Fit text by font size, never scale or wrap.
const answerMeasure=document.createElement('canvas').getContext('2d');
function fitAnswer(value:string,width:number,height:number,cap:number){
 const max=Math.min(height*0.8,cap);
 if(!answerMeasure||!value)return max;
 answerMeasure.font=`${max}px KbDroid,serif`;
 return Math.max(9,Math.min(max,max*Math.max(1,width-12)/Math.max(1,answerMeasure.measureText(value).width)));
}
export function NativeKb11({page}:{page:string}){
 const data=kb11Pages[page] as NativePage|undefined;
 if(!data)return null;
 return <Inner key={page} data={data}/>;
}
function Inner({data}:{data:NativePage}){
 const key='native-kb11-'+data.page;
 const [open36,setOpen36]=useState(false);
   const [v,setV]=useState<Record<string,string>>(()=>{try{const saved=localStorage.getItem(key);if(saved)return JSON.parse(saved);if(String(data.page)==='42'){const old=JSON.parse(localStorage.getItem('native-pilot-kb11-42')||'{}');const next={...old};['gitarre','tanzen','tennis'].forEach((name,i)=>{if(old['kompliment'+(i+1)])next['t4a-'+name]=old['kompliment'+(i+1)]});for(let i=0;i<5;i++)if(old['skala'+i])next['t6a-'+(i+1)]=old['skala'+i];return next}return {}}catch{return {}}});
 const [res,setRes]=useState<Record<string,boolean>>({});
 const players=useRef<Record<string,HTMLAudioElement|null>>({});
 // Set while a tap is being re-sent to the nearest word, so the re-sent click is not re-routed.
 const redirecting=useRef(false);
 const W=data.w,H=data.h;
// The printed page number is artwork, not prose. Every page file knows its own number, so the
// number is identified by comparing a block's text against it, as digits and as the spelled word,
// wherever on the page it sits. A number inside a sentence never matches a single-word block.
 const deNum=(n:number):string=>{const u=['','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];const z=['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
  if(n===1)return 'eins';if(n<20)return u[n]||'';if(n<100){const t=Math.floor(n/10),r=n%10;return r?(r===1?'ein':u[r])+'und'+z[t]:z[t]}if(n===100)return 'hundert';return ''};
 const pageNo=new Set<string>([String(Number(data.page))]);{const sp=deNum(Number(data.page));if(sp)pageNo.add(sp)}
 const isPageNoWord=(t:string)=>pageNo.has(String(t||'').replace(/[^A-Za-zÄÖÜäöüß0-9]/g,'').toLowerCase());
 const pageNoBlock=(bl:any)=>{const ws=bl.ws||[];return ws.length===1&&isPageNoWord(String(ws[0].t||''))};
 const pos=(x:number,y:number,w:number,h:number):CSSProperties=>({left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'});
 usePageReset(data.page,key,()=>{setV({});setRes({})});
 const set=(id:string,val:string)=>{const n={...v,[id]:val};setV(n);try{localStorage.setItem(key,JSON.stringify(n))}catch{}
  // Keep the numbers exercise's feedback in sync after its first check.
  // Do not grade untouched exercises or discard the other fields' results.
  const field=String(data.page)==='15'?data.fields.find(f=>f.id===id&&f.group==='task4a'):undefined;
  if(field?.answer!==undefined)setRes(r=>r[id]===undefined?r:{...r,[id]:field.answer!.split('|').some(a=>norm(a)===norm(val))});
 };
 const groups=[...new Set(data.fields.filter(f=>f.answer!==undefined).map(f=>f.group))];
 // Sub-answers the last check graded correct, for exercise-completion (one point each).
 // Text and select fields count when answered and right; a radio row or tick box counts
 // once, only when the key is the picked/ticked option, so unpicked rows never earn credit.
 const okIds=(g:string)=>{const out:string[]=[];for(const f of data.fields.filter(f=>f.group===g&&f.answer!==undefined)){if(!res[f.id])continue;if(f.kind==='radio'){if(f.answer==='true'&&v[f.name||f.id]===f.value)out.push(f.name||f.id)}else if(f.kind==='checkbox'){if(f.answer==='true'&&v[f.id]==='true')out.push(f.id)}else if(f.answer!==''&&(v[f.id]||'').trim())out.push(f.id)}return [...new Set(out)].join(',')};
 const oks=(pairs:[string,boolean][])=>pairs.filter(x=>x[1]).map(x=>x[0]).join(',');
 const grade=(g:string)=>{const n:Record<string,boolean>={};for(const f of data.fields.filter(f=>f.group===g&&f.answer!==undefined)){const cur=f.kind==='radio'?String(v[f.name||f.id]===f.value):f.kind==='checkbox'?String(v[f.id]==='true'):norm(v[f.id]??(f as any).pre??'');n[f.id]=f.answer!.split('|').some(a=>norm(a)===cur)||(f.kind==='text'&&!!(f as any).kw&&(cur.length>0)&&((f as any).kw as string[]).every(k=>k.split('|').some(x=>cur.includes(norm(x)))))}setRes(r=>({...r,...n}))};
 const play=(id:string)=>{const a=players.current[id];if(a){Object.values(players.current).forEach(o=>{if(o&&o!==a)o.pause()});a.currentTime=0;void a.play()}};
 const lines=data.words;
 const hitPads=useMemo(()=>ghostHitPads(lines,W),[lines,W]);
 const root=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const fit=()=>{const el0=root.current;if(!el0)return;const cw=el0.clientWidth||1;el0.querySelectorAll<HTMLElement>('.nkbLine').forEach(el=>{el.style.transform='';const t=parseFloat(el.dataset.tw||'0');const act=el.offsetWidth;if(el.dataset.nf){el.style.transformOrigin='0 50%';const rt=parseFloat(el.dataset.rot||'0');el.style.transform=rt?`rotate(${rt}deg)`:''}else if(t>0&&act>0){const k=t/W*cw/act;el.style.transformOrigin='0 50%';const rt=parseFloat(el.dataset.rot||'0');el.style.transform=(rt?`rotate(${rt}deg) `:'')+(Math.abs(k-1)>0.015?`scaleX(${k})`:'')}else if(el.dataset.rot){el.style.transformOrigin='0 50%';el.style.transform=`rotate(${el.dataset.rot}deg)`}})};fit();document.fonts?.ready.then(fit);const ro=new ResizeObserver(fit);ro.observe(root.current!);
 const el=root.current!;
 const pressed={x:0,y:0};
 const onDown=(ev:PointerEvent)=>{pressed.x=ev.clientX;pressed.y=ev.clientY;if(ev.target instanceof HTMLElement&&sloppyHit(ev))ev.stopPropagation()};
 const onCap=(ev:MouseEvent)=>{if(!(ev.target instanceof HTMLElement)||redirecting.current)return;if(ev.detail===0)return;if(ev.detail>0&&Math.hypot(ev.clientX-pressed.x,ev.clientY-pressed.y)>8){ev.preventDefault();ev.stopPropagation();return}const b=sloppyHit(ev);if(b){ev.preventDefault();ev.stopPropagation();const cur=live.current;if(b.kind==='radio')cur.set(b.name||b.id,b.value!);else cur.set(b.id,cur.v[b.id]==='true'?'false':'true');return}const tgt=ev.target;if(tgt.closest('[aria-hidden="true"]'))return;if(tgt.closest('.nkbField,.nkbCheck,.nkbListen,button,a,input,select,textarea,audio'))return;const tapped=tgt.closest('.tapWord') as HTMLElement|null;if(tapped&&!el.contains(tapped))return;if(!tapped&&!el.contains(tgt))return;const near=resolveTapWord(ev.clientX,ev.clientY);if(near===tapped)return;if(!near){if(tapped){ev.preventDefault();ev.stopPropagation()}return}ev.preventDefault();ev.stopPropagation();redirecting.current=true;try{near.click()}finally{redirecting.current=false}};
 el.addEventListener('pointerdown',onDown,true);
 el.addEventListener('click',onCap,true);
 return ()=>{ro.disconnect();el.removeEventListener('pointerdown',onDown,true);el.removeEventListener('click',onCap,true)}},[data]);
 const checkPos=(g:string)=>{const c=data.checks?.[g];if(c)return {left:c[0]/W*100+'%',top:c[1]/H*100+'%'};const fs=data.fields.filter(f=>f.group===g);const y=Math.max(...fs.map(f=>f.y+f.h));const x=Math.min(...fs.map(f=>f.x));return {left:Math.min(x,W-330)/W*100+'%',top:(y+10)/H*100+'%'}};
 // Small printed rings are hard to tap on phones: a tap near a circle (radius ~1.5x its size past the ring) selects the nearest one. Nearest center wins, so dense rows stay unambiguous. Native capture listeners, because tap-word handlers stop propagation before React sees them; pointerdown suppression keeps the word popup from opening when the tap belongs to a circle. A tap on a word always opens the dictionary (word boxes are excluded from the halo).
 const live=useRef({v,set});live.current={v,set};
 // Word hit areas are 24 px tall while printed rows sit as little as 7 px apart, so the
 // boxes overlap. A tap inside a box belongs to the word whose centre is nearest the finger,
 // not to whichever box happens to paint last.
 const nearestTapWord=(cx:number,cy:number)=>{const el0=root.current;if(!el0)return null;let best:HTMLElement|null=null,bd=Infinity;for(const n of el0.querySelectorAll<HTMLElement>('.tapWord')){const q=n.getBoundingClientRect();if(!q.width)continue;const d=Math.hypot(cx-(q.left+q.width/2),cy-(q.top+q.height/2));if(d<bd){bd=d;best=n}}return best};
 // The tap rule: a word's hit area is its own box grown toward each side by half the gap to its
 // nearest neighbour on that side, never further (and never past the 24 px band / HIT_REACH it has
 // always had). The tap belongs to the word whose grown area holds it; if several do, the one whose
 // centre is nearest the finger wins. A tap held by no area opens nothing, so a far word is never
 // picked for a tap that landed in empty space.
 const resolveTapWord=(cx:number,cy:number)=>{const el0=root.current;if(!el0)return null;const cr=el0.getBoundingClientRect();if(!cr.width)return null;const reachX=HIT_REACH/W*cr.width;
  const ws:{n:HTMLElement;l:number;t:number;r:number;b:number}[]=[];
  for(const n of el0.querySelectorAll<HTMLElement>('.tapWord')){const q=n.getBoundingClientRect();if(q.width>0&&q.height>0)ws.push({n,l:q.left,t:q.top,r:q.right,b:q.bottom})}
  let best:HTMLElement|null=null,bd=Infinity;
  for(const a of ws){let gl=Infinity,gr=Infinity,gt=Infinity,gb=Infinity;
   for(const o of ws){if(o===a)continue;
    const vOver=o.t<a.b&&o.b>a.t,hOver=o.l<a.r&&o.r>a.l;
    if(vOver){if(o.r<=a.l)gl=Math.min(gl,a.l-o.r);else if(o.l>=a.r)gr=Math.min(gr,o.l-a.r)}
    if(hOver){if(o.b<=a.t)gt=Math.min(gt,a.t-o.b);else if(o.t>=a.b)gb=Math.min(gb,o.t-a.b)}}
   const capY=Math.max(0,(24-(a.b-a.t))/2),g=(v:number,cap:number)=>Math.max(0,Math.min(cap,v===Infinity?cap:v/2));
   const L=a.l-g(gl,reachX),R=a.r+g(gr,reachX),T=a.t-g(gt,capY),B=a.b+g(gb,capY);
   if(cx<L||cx>R||cy<T||cy>B)continue;
   const d=Math.hypot(cx-(a.l+a.r)/2,cy-(a.t+a.b)/2);if(d<bd){bd=d;best=a.n}}
  return best};
 const nearRing=(cx:number,cy:number)=>{const el0=root.current;if(!el0)return null;const r=el0.getBoundingClientRect();if(!r.width)return null;const px=(cx-r.left)/r.width*W,py=(cy-r.top)/r.height*H;let best:(typeof data.fields)[number]|null=null,bd=1e9;for(const f of data.fields){if(f.kind!=='radio'&&f.kind!=='checkbox')continue;const d=Math.hypot(px-(f.x+f.w/2),py-(f.y+f.h/2));if(d<bd){bd=d;best=f}}if(best&&bd<=Math.max(27,Math.max(best.w,best.h)*0.8))return best;return null};
 // A tap on the printed word itself always belongs to the word. A tap in a word's enlarged
 // hit area still yields to a printed ring nearby, exactly as it did before the areas grew.
 const onWordCore=(t:HTMLElement,ev:Event)=>{const w=t.closest('.tapWord') as HTMLElement|null;if(!w)return false;const e=ev as MouseEvent,r=w.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
 const sloppyHit=(ev:Event)=>{const t=ev.target as HTMLElement;if(!onWordCore(t,ev)&&t.closest('.nkbField,.nkbCheck,.nkbListen,.nkbWord,.tapWord,button,a,input,select,textarea,audio'))return null;const e=ev as MouseEvent;return nearRing(e.clientX,e.clientY)};
 return <div className="nkb" data-native-page={data.page} data-native-book="kb-a11" style={{'--paper':data.paper||'#fdfcf8','--ratio':W/H,'--nkb-tool':data.audio.length?'46px':'0px'} as CSSProperties}>
  {String(data.page)==='42'&&<KB11P42Answers values={v} onChange={set}/>}
  {data.panel&&<NativeWritingPanel page={String(data.page)} storageKey={key} sections={data.panel} values={v} onChange={set}/>}
  <div className="nkbCanvas" ref={root} style={{aspectRatio:`${W}/${H}`}}>
   {String(data.page)==='20'&&<KB11P20MapPaint value={v.mapPaint||''} onChange={set} pos={pos}/>}
   {String(data.page)==='31'&&<KB11P31GlassesPaint value={v.glassesPaint||''} onChange={set} pos={pos}/>}
   {String(data.page)==='29'&&<KB11P29Marking values={v} onChange={set} pos={pos}/>}
   {data.art.map((a,i)=><PageImage key={i} className="nkbArt" src={a.src} alt="" draggable={false} style={pos(a.x,a.y,a.w,a.h)}/>)}
   {(data.blocks||[]).map((bl,i)=>{const pn=pageNoBlock(bl);return <div key={'b'+i} aria-hidden={pn?'true':undefined} className={'nkbLine'+(bl.sb?' nkbSB':bl.b?' nkbB':'')+(bl.sa?' nkbSans':'')+((bl as any).hand?' nkbHand':'')} data-tw={bl.w} data-rot={(bl as any).rot||undefined} data-nf={(bl as any).nf?'1':undefined} style={{left:bl.x/W*100+'%',top:(bl.cy-bl.f*0.62)/H*100+'%',fontSize:bl.f/W*100+'cqw',lineHeight:1.24}}>{bl.ws.map((w,j)=>{const tap=!pn&&/[A-Za-zÄÖÜäöüß]/.test(w.t);return <span key={j}>{j>0?' ':''}<span {...(tap?{className:'tapWord',role:'button',tabIndex:0,'data-word':w.t.replace(/^[.,!?„"()]+|[.,!?“"()\u2009]+$/g,''),'data-phrase':w.ph||w.t}:(w.t==='–'?{className:'nkbDash'}:{}))} style={{color:w.c,background:(w as any).hi?'linear-gradient(transparent 10%,#fff538 10% 90%,transparent 90%)':undefined,fontStyle:(w as any).i?'italic':undefined}}>{(w as any).parts?((w as any).parts as {t:string;c?:string;b?:number}[]).map((q,k)=><span key={k} style={{color:q.c,fontWeight:q.b?700:undefined}}>{q.t}</span>):w.t}</span></span>})}</div>})}
   {lines.map((w,i)=>{const pn=isPageNoWord(w.t);const tap=!pn&&/[A-Za-zÄÖÜäöüß]/.test(w.t);return <span key={i} aria-hidden={pn?'true':undefined} className={'nkbWord nkbGhost'+(tap?' tapWord':'')} {...(tap?{role:'button',tabIndex:0,'data-word':w.t.replace(/^[.,!?„"()]+|[.,!?“"()]+$/g,''),'data-phrase':w.ph||w.t}:{})} style={{...pos(w.x,w.y,w.w,w.h),'--nkbHitL':hitPads[i]?.l,'--nkbHitR':hitPads[i]?.r} as CSSProperties}>{w.t}</span>})}
   {data.fields.map(f=>{const rowSel=f.kind==='radio'?v[f.name||f.id]:undefined;const rowEmpty=f.kind==='radio'&&f.answer!==undefined&&!rowSel;const hid=f.kind==='radio'&&!rowEmpty&&rowSel!==f.value;const cls='nkbField'+(f.circle?' nkbCircleOption':'')+((f as any).ul?' nkbUl':'')+(res[f.id]===undefined?'':rowEmpty?' bad':hid?'':res[f.id]?' ok':' bad');const common={key:f.id,className:cls,style:pos(f.x,f.y,f.w,f.h),'aria-label':f.label,'data-native-field':f.id,'data-compact-choice':f.w<=40&&f.h<=42?'true':undefined};
    if(f.kind==='radio')return <ChoiceInput {...common} type="radio" name={key+'-'+(f.name||f.id)} checked={v[f.name||f.id]===f.value} onChange={()=>set(f.name||f.id,f.value!)}/>;
    if(f.kind==='checkbox')return <ChoiceInput {...common} type="checkbox" checked={v[f.id]==='true'} onChange={e=>set(f.id,String(e.target.checked))}/>;
    if(f.kind==='select')return <select {...common} style={{...pos(f.x,f.y,f.w,f.h),fontSize:Math.min(f.h*0.72,22)/W*100+'cqw'}} value={v[f.id]||''} onChange={e=>set(f.id,e.target.value)}><option value=""/>{f.options?.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
    return <ChoiceInput {...common} type="text" autoComplete="off" maxLength={f.maxlen||undefined} inputMode={f.maxlen===1?"numeric":undefined} value={v[f.id]??(f as any).pre??''} onChange={e=>set(f.id,e.target.value)} style={{...pos(f.x,f.y,f.w,f.h),fontSize:fitAnswer(v[f.id]||'',f.w,f.h,[75,77,88,91,95].includes(Number(data.page))?12.5:Number(data.page)===96?14:22)/W*100+'cqw',whiteSpace:'nowrap',overflowX:'auto',overflowY:'hidden'}}/>})}
   {String(data.page)==='14'&&<><div className="nkbMatchingMask" style={{...pos(180,321,325,91),background:'#fff',position:'absolute',zIndex:8}}/><LineMatching id="task2a" left={['Ich bin','Ich arbeite als','Ich arbeite bei']} right={['Journalistin.','X-Media.','Historikerin.']} values={v} onMatch={set} leftX={154} rightX={325} leftWidth={125} rightWidth={180} ys={[330,356,382]} width={W} height={H} fontSize={21} example={[0,2]}/><div data-exercise-id="task2a" data-ok-fields={res.task2a===undefined?undefined:oks([['task2a-1',v['task2a-1']==='0'],['task2a-2',v['task2a-2']==='1']])} className="nkbCheck nkbCheckLm" style={{left:'53%',top:'25.5%'}}><CheckButton onClick={()=>setRes(r=>({...r,task2a:v['task2a-1']==='0'&&v['task2a-2']==='1'}))}></CheckButton><output>{res.task2a===undefined?'':res.task2a?'✓ Richtig!':'Noch einmal'}</output></div></>}
   {String(data.page)==='10'&&(()=>{const set0=(k:string)=>(v[k]||'').split(',').filter(Boolean).sort().join(',');const oa=set0('task3a-0').split(',').filter(x=>x!=='1').join(',')==='2,3',ob=set0('task3a-1')==='0,4';const ok=oa&&ob;return <><div className="nkbMatchingMask" style={{...pos(222,383,56,32),background:'#fff',position:'absolute',zIndex:8}}/><div className="lmHideAll"><LineMatching id="task3a" left={['Paco','Nicole']} right={['Woher kommst du? Aus Spanien?','Nein, ich komme aus Mexiko.','Du kommst aus Deutschland, hm?','Aus der Schweiz?','Ich komme aus Österreich.']} values={v} onMatch={set} leftX={75} rightX={236} leftWidth={171} rightWidth={338} ys={[385,410]} rightYs={[343,369,393,419,445]} leftDotXs={[244,244]} rightDotXs={[263,263,263,263,263]} width={W} height={H} fontSize={14} example={[0,1]} dotR={3.9} multiple/></div><div data-exercise-id="task3a" data-ok-fields={res.task3a===undefined?undefined:oks([['task3a-0',oa],['task3a-1',ob]])} className="nkbCheck nkbCheckLm" style={{...pos(575,433,40,40),position:'absolute',zIndex:9}}><CheckButton onClick={()=>setRes(r=>({...r,task3a:ok}))}></CheckButton><output>{res.task3a===undefined?'':res.task3a?'✓ Richtig!':'Noch einmal'}</output></div></>})()}
   {String(data.page)==='22'&&(()=>{const key3=[0, 0, 2, 2, 1, 2, 0, 2, 0, 0, 1, 2];const ok3=key3.every((a,i)=>v['task3-'+i]===String(a));return <><div className="lmHideAll"><LineMatching id="task3" left={["Das ist Aileen.", "Er ist schon 62.", "Sie heißt Tanja.", "Sie sind verheiratet und haben ein Kind.", "Sie ist 57.", "Das ist Otto.", "Mein Vater lebt jetzt in New York.", "Das ist meine Schwester.", "Sie ist Amerikanerin.", "Sie wohnt auch in New York.", "Meine Mutter lebt hier in Wien.", "Sie leben jetzt in Graz."]} right={['Foto 1','Foto 2','Foto 3']} values={v} onMatch={set} leftX={140} rightX={346} leftWidth={120} rightWidth={150} leftXs={[373, 560, 741, 907, 198, 948, 147, 940, 182, 357, 571, 757]} ys={[1138, 1143, 1136, 1131, 1212, 1212, 1269, 1316, 1339, 1376, 1367, 1366]} leftWidths={[108, 116, 119, 158, 67, 90, 139, 102, 124, 119, 140, 109]} itemHeights={[24, 24, 24, 44, 24, 24, 44, 44, 44, 44, 44, 44]} rightXs={[346,546,760]} rightWidths={[150,155,135]} rightYs={[1215,1195,1190]} rightHeights={[105,120,160]} leftDotXs={[427, 618, 800, 897, 273, 940, 305, 932, 314, 417, 640, 812]} leftDotYs={[1163, 1168, 1161, 1142, 1226, 1225, 1282, 1330, 1352, 1359, 1349, 1349]} rightDotXs={[422,623,827]} rightDotYs={[1272,1256,1268]} width={W} height={H} fontSize={14} dotR={4.5}/></div><div data-exercise-id="task3" data-ok-fields={res.task3===undefined?undefined:oks(key3.map((a,i)=>['task3-'+i,v['task3-'+i]===String(a)] as [string,boolean]))} className="nkbCheck nkbCheckLm" style={{...pos(965,1388,44,40),position:'absolute',zIndex:9}}><CheckButton onClick={()=>setRes(r=>({...r,task3:ok3}))}></CheckButton><output>{res.task3===undefined?'':res.task3?'✓ Richtig!':'Noch einmal'}</output></div></>})()}
   {String(data.page)==='54'&&(()=>{const set0=(k:string)=>(v[k]||'').split(',').filter(x=>x&&x!=='1').sort().join(',');const o0=set0('task2-0')==='2,3,5',o1=set0('task2-1')==='4',o2=set0('task2-2')==='0';const ok=o0&&o1&&o2;return <><div className="nkbMatchingMask" style={{...pos(308,628,94,26),background:'#fff',position:'absolute',zIndex:8}}/><div className="lmHideAll"><LineMatching id="task2" left={['Das Paar:','Der Mann:','Die Frau:']} right={['vielleicht in eine Disco gehen','Freunde besuchen','essen','Musik hören','zu einem Fußballspiel gehen','vielleicht ins Kino gehen']} values={v} onMatch={set} leftX={238} rightX={356} leftWidth={84} rightWidth={280} ys={[633.5,658.5,684]} rightYs={[604,629,658,680.5,706.8,730.8]} leftDotXs={[329,329,329]} rightDotXs={[390,390,390,390,390,390]} width={W} height={H} fontSize={14} example={[0,1]} dotR={3.9} multiple/></div><div data-exercise-id="task2" data-ok-fields={res.task2===undefined?undefined:oks([['task2-0',o0],['task2-1',o1],['task2-2',o2]])} className="nkbCheck nkbCheckLm" style={{...pos(215,716,40,40),position:'absolute',zIndex:9}}><CheckButton onClick={()=>setRes(r=>({...r,task2:ok}))}></CheckButton><output>{res.task2===undefined?'':res.task2?'✓ Richtig!':'Noch einmal'}</output></div></>})()}
   {String(data.page)==='11'&&<><div style={{...pos(456.5,460,40,30),background:'#fff',position:'absolute',zIndex:8}}/><div className="nkbMatchingMask" style={{...pos(278,1098,114,102),background:'#fff',position:'absolute',zIndex:8}}/><div className="lmHideAll"><LineMatching id="task7" answers={['0,5','1,4']} left={['Nicole','Frau Wachter']} right={["Wie geht's?",'Wie geht es Ihnen?','Wie geht es dir?','Sehr gut, danke!','Gut, danke.','Auch gut.','Es geht.','Nicht so gut.']} values={v} onMatch={set} leftX={221} rightX={354} leftWidth={113} rightWidth={300} ys={[1184,1208]} rightYs={[1103,1127,1152,1190,1217,1242,1267,1291]} leftDotXs={[338,338]} width={W} height={H} fontSize={14} example={[0,0]} dotR={3.9} multiple/></div><div data-exercise-id="task7" data-ok-fields={res.task7===undefined?undefined:oks([['task7-0',(v['task7-0']||'').split(',').filter(x=>x&&x!=='0').sort().join(',')==='5'],['task7-1',(v['task7-1']||'').split(',').filter(Boolean).sort().join(',')==='1,4']])} className="nkbCheck nkbCheckLm" style={{...pos(600,1304,44,40),position:'absolute',zIndex:9}}><CheckButton onClick={()=>setRes(r=>({...r,task7:(v['task7-0']||'').split(',').filter(x=>x&&x!=='0').sort().join(',')==='5'&&(v['task7-1']||'').split(',').filter(Boolean).sort().join(',')==='1,4'}))}></CheckButton><output>{res.task7===undefined?'':res.task7?'✓ Richtig!':'Noch einmal'}</output></div></>}
   {String(data.page)==='36'&&(()=>{
    const optA=['Brenner IT-Consulting.','Schmidt.','Christian Schmidt.'];
    const optB=['Guten Tag, hier ist Marlene Neumann.','Hallo, hier ist Marlene.'];
    const optV=['Tschüs.','Auf Wiederhören.'];
    const cell=(id:string,opts:string[])=><select key={id} className="nkb36Cell" aria-label={id} value={v[id]||''} onChange={e=>set(id,e.target.value)}><option value="">…</option>{opts.map(o=><option key={o} value={o}>{o}</option>)}</select>;
    const ok=['t9a-a1','t9a-a2','t9a-a3'].every((k,ix)=>v[k]===optA[ix])&&['t9a-b1','t9a-b2'].every((k,ix)=>v[k]===optB[ix])&&['t9a-v1','t9a-v2'].every((k,ix)=>v[k]===optV[ix]);
    const grp=(label:string,ids:string[],opts:string[])=><div className="nkb36Group" key={label}><div className="nkb36GroupLabel">{label}</div>{ids.map(id=>cell(id,opts))}</div>;
    return <>
     <button type="button" className="nkb36Open" onClick={()=>setOpen36(true)}>Eintragen ✎</button>
     {open36&&createPortal(<><div className="nkb36BackdropF" onClick={()=>setOpen36(false)}/>
      <div className="nkb36PanelF" role="dialog" aria-label="9a Eintragen" data-completion-page={data.page} data-exercise-id="task9a" data-ok-fields={res.task9a===undefined?undefined:oks([...['t9a-a1','t9a-a2','t9a-a3'].map((k,ix)=>[k,v[k]===optA[ix]]),...['t9a-b1','t9a-b2'].map((k,ix)=>[k,v[k]===optB[ix]]),...['t9a-v1','t9a-v2'].map((k,ix)=>[k,v[k]===optV[ix]])] as [string,boolean][])}>
       <button type="button" className="nkb36Close" aria-label="Schließen" onClick={()=>setOpen36(false)}>×</button>
       {grp('sich melden (Person A)',['t9a-a1','t9a-a2','t9a-a3'],optA)}
       {grp('sich melden (Person B)',['t9a-b1','t9a-b2'],optB)}
       {grp('sich verabschieden',['t9a-v1','t9a-v2'],optV)}
       <div className="nkbCheck nkbCheckLm nkb36Check"><CheckButton onClick={()=>setRes(r=>({...r,task9a:ok}))}></CheckButton><output>{res.task9a===undefined?'':res.task9a?'✓ Richtig!':'Noch einmal'}</output></div>
      </div></>,document.body)}
    </>;
   })()}
   {String(data.page)==='25'&&(()=>{const set0=(k:string)=>(v[k]||'').split(',').filter(Boolean).sort().join(',');const q=[['t2a-0',set0('t2a-0')==='0'],['t2a-1',set0('t2a-1')==='0,1'],['t2b-0',set0('t2b-0')==='0,1,2,4'],['t2b-1',set0('t2b-1')==='3']] as [string,boolean][];const ok=q.every(x=>x[1]);return <><div style={{...pos(150,972,350,112),background:'#fdfcf8',position:'absolute',zIndex:8}}/><LineMatching id="t2a" left={['Sibylle sagt,','Artur sagt,']} right={['der Tisch ist','das Bett ist']} values={v} onMatch={set} leftX={166} rightX={245} leftWidth={80} rightWidth={125} ys={[975,995]} rightDotXs={[278,278]} width={W} height={H} fontSize={15} example={[0,0]} multiple/><div className="lmHideLeft"><LineMatching id="t2b" left={['der Tisch ist','das Bett ist']} right={['zu groß.','schön.','modern.','nicht schlecht.','praktisch.']} values={v} onMatch={set} leftX={285} rightX={370} leftWidth={84} rightWidth={150} ys={[975,995]} rightYs={[975,995,1015,1035,1055]} leftDotXs={[377,377]} rightDotXs={[403,403,403,403,403]} width={W} height={H} fontSize={14} example={[0,1]} multiple/></div><div data-exercise-id="t2" data-ok-fields={res.t2===undefined?undefined:oks(q)} className="nkbCheck nkbCheckLm" style={{left:'19.5%',top:'90.3%'}}><CheckButton onClick={()=>setRes(r=>({...r,t2:ok}))}></CheckButton><output>{res.t2===undefined?'':res.t2?'✓ Richtig!':'Noch einmal'}</output></div></>})()}
   {String(data.page)==='47'&&(()=>{const key6b=['0','1','3','2','1','3','0'];const ok6b=key6b.every((a,i)=>v['t6b-'+i]===a);return <><div className="lmHideAll"><LineMatching id="t6b" answers={key6b} left={['Gehen wir ins Kino?','Gute Idee!','Tut mir leid, ich habe keine Lust.','Das wei\u00df ich noch nicht.','Okay.','Heute Abend habe ich leider keine Zeit.','Lust auf \u2026?']} right={['etwas vorschlagen','zustimmend','unsicher','ablehnend']} values={v} onMatch={set} leftX={367} rightX={806} leftWidth={30} rightWidth={40} ys={[673,672,706,767,767,767,767]} leftXs={[374,536,524,289,347,743,828]} leftWidths={[30,30,30,30,30,30,30]} rightXs={[300,806,806,806]} rightYs={[875,800,865,829]} rightWidths={[40,32,32,32]} leftDotXs={[389,551,539,304,362,758,843]} leftDotYs={[685,684,718,779,779,779,779]} rightDotXs={[320,822,822,822]} rightDotYs={[886,812,877,841]} width={W} height={H} fontSize={14} dotR={3}/></div><div style={{...pos(858,824,150,34),position:'absolute',zIndex:9,pointerEvents:'none'}}><div data-exercise-id="t6b" data-ok-fields={res.t6b===undefined?undefined:oks(key6b.map((a,i)=>['t6b-'+i,v['t6b-'+i]===a] as [string,boolean]))} className="nkbCheck" style={{position:'relative',pointerEvents:'auto'}}><CheckButton onClick={()=>setRes(r=>({...r,t6b:ok6b}))}></CheckButton><output>{res.t6b===undefined?'':res.t6b?'\u2713 Richtig!':'Noch einmal'}</output></div></div></>})()}
   {String(data.page)==='91'&&(()=>{let g={die:0,cell:0,score:0};try{g={...g,...JSON.parse(v.spiel||'{}')}}catch{}const verbs=['fernsehen','umsteigen','anrufen','einkaufen','ankommen','abfahren','aussteigen','einsteigen','mitbringen','abholen'];const save=(n:typeof g)=>set('spiel',JSON.stringify(n));return <div className="nkbDice" data-dice-game="91" style={pos(405,1105,380,87)}><div><button type="button" onClick={()=>{const die=1+Math.floor(Math.random()*6);save({...g,die,cell:(g.cell+die)%10})}}>Würfeln</button><output aria-live="polite">{g.die||'-'} · {verbs[g.cell]}</output></div><div><button type="button" onClick={()=>save({...g,score:g.score+1})}>Richtig +1</button><output aria-live="polite">Punkte: {g.score}</output></div></div>})()}
   {String(data.page)==='35'&&<><div aria-hidden="true" style={{...pos(597,785,22,20),position:'absolute',zIndex:9,pointerEvents:'none',fontFamily:"'Caveat',cursive",fontWeight:700,color:'#1f3f94',fontSize:17/W*100+'cqw',lineHeight:1}}>✗</div><div aria-hidden="true" style={{...pos(623,783,42,22),position:'absolute',zIndex:9,pointerEvents:'none',fontFamily:"'Caveat',cursive",fontWeight:700,color:'#1f3f94',fontSize:16/W*100+'cqw',lineHeight:1}}>zwei</div></>}
   {String(data.page)==='31'&&<><div className="nkb31Pairing lmHideAll"><LineMatching id="t6b-colors" left={['1 ist','2 ist','3 ist','4 ist','5 ist']} right={['blau.','rot.','gelb.','grün.','braun.']} values={v} onMatch={set} leftX={588} rightX={574} leftWidth={18} rightWidth={94} ys={[645,665,685,705,725]} width={W} height={H} fontSize={14} example={[0,4]} dotR={1.5} leftDotXs={[594,594,594,594,594]} rightDotXs={[612,612,612,612,612]}/></div><div data-exercise-id="t6b-colors" data-ok-fields={res['t6b-colors']===undefined?undefined:oks([1,2,3,4].map(i=>['t6b-colors-'+i,v['t6b-colors-'+i]===String(4-i)] as [string,boolean]))} className="nkbCheck nkbCheckLm nkb31ColorCheck" style={{...pos(620,750,110,24),position:'absolute',zIndex:9}}><CheckButton onClick={()=>setRes(r=>({...r,'t6b-colors':['4','3','2','1','0'].every((a,i)=>i===0||v['t6b-colors-'+i]===a)}))}/><output>{res['t6b-colors']===undefined?'':res['t6b-colors']?'✓ Richtig!':'Noch einmal'}</output></div></>}
   {String(data.page)==='27'&&((data as any).neutral||[]).map((n:[string,number,number])=><div key={'n'+n[0]} className="nkbCheck nkbCheckLm" style={{left:n[1]/W*100+'%',top:n[2]/H*100+'%'}}><CheckButton onClick={()=>set(n[0],'1')}></CheckButton><output>{v[n[0]]==='1'?'Gespeichert':''}</output></div>)}
   <ClipMarkers book="kb-a11" page={data.page}/>
   {data.audio.map(a=><button key={a.id} data-audio-src={a.src} {...(a.task?{'data-task':a.task}:{})} className="nkbListen" style={pos(a.x,a.y,a.w,a.h)} aria-label={a.label||('Originalaudio '+a.id)} onClick={()=>play(a.id)}/>)}
   {(data.marks||[]).map(m=><div key={'m'+m.id} style={{display:'contents'}}>
    {m.spots.map(s=>{const on=v[m.id+'-'+s.id]==='1';const graded=res[m.id]!==undefined;const isVerb=m.correct.includes(s.id);return <button key={s.id} type="button" className={'nkbMark'+(on?' on':'')+(graded?(isVerb?(on?' good':' miss'):(on?' bad':'')):'')} style={pos(s.x,s.y,s.w,s.h)} aria-pressed={on} onClick={()=>set(m.id+'-'+s.id,on?'':'1')}/>})}
    <div data-exercise-id={m.id} data-ok-fields={res[m.id]===undefined?undefined:(m.spots.some(s=>!m.correct.includes(s.id)&&v[m.id+'-'+s.id]==='1')?'':oks(m.correct.map(id=>[m.id+'-'+id,v[m.id+'-'+id]==='1'] as [string,boolean])))} className="nkbCheck nkbCheckLm" style={{left:m.check[0]/W*100+'%',top:m.check[1]/H*100+'%'}}><CheckButton onClick={()=>setRes(r=>({...r,[m.id]:m.correct.every(id=>v[m.id+'-'+id]==='1')&&m.spots.every(s=>(v[m.id+'-'+s.id]==='1')===m.correct.includes(s.id))}))}></CheckButton><output>{res[m.id]===undefined?'':res[m.id]?'✓ Richtig!':'Noch einmal'}</output></div>
   </div>)}
   {String(data.page)==='48'&&<div style={{...pos(296,223,150,34),position:'absolute',zIndex:9,pointerEvents:'none'}}><div data-exercise-id="task8a" data-ok-fields={res[data.fields.find(f=>f.group==='task8a'&&f.answer!==undefined)?.id||'']===undefined?undefined:okIds('task8a')} className="nkbCheck" style={{position:'relative',pointerEvents:'auto'}}><CheckButton onClick={()=>grade('task8a')}></CheckButton><output>{data.fields.filter(f=>f.group==='task8a'&&f.answer!==undefined).every(f=>res[f.id]!==undefined)?(data.fields.filter(f=>f.group==='task8a'&&f.answer!==undefined).every(f=>res[f.id])?'\u2713 Richtig!':'Noch einmal'):''}</output></div></div>}
   {groups.filter(g=>!(String(data.page)==='48'&&g==='task8a')).map(g=>{const fields=data.fields.filter(f=>f.group===g&&f.answer!==undefined);const checked=fields.every(f=>res[f.id]!==undefined);const passed=fields.filter(f=>res[f.id]).length;const numbers=String(data.page)==='15'&&g==='task4a';return <div key={g} data-exercise-id={g} data-ok-fields={checked?okIds(g):undefined} className={"nkbCheck"+(data.compact?.includes(g)?" nkbCompact":"")+(numbers?" nkbNumberCheck":"")} style={checkPos(g)}><CheckButton onClick={()=>grade(g)}></CheckButton><output aria-live={numbers?'polite':undefined}>{checked?(numbers?(passed===fields.length?'✓ 7 / 7 richtig':passed+' / '+fields.length+' richtig · Noch einmal'):(passed===fields.length?'✓ Richtig!':'Noch einmal')):''}</output></div>})}
  </div>
  {data.audio.length>0&&<div className="nkbAudio">{data.audio.map(a=><label key={a.id}><span>{a.label||a.id}</span><audio ref={el=>{players.current[a.id]=el}} controls preload="none" src={a.src}/></label>)}</div>}
 </div>;
}
