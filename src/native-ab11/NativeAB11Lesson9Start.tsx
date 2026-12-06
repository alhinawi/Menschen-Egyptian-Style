import {okf} from '../components/ok-fields';
import {ChoiceInput} from '../exercises/ChoiceInput';
import {CheckButton} from '../components/CheckButton';
import {PageImage} from '../components/PageImage';
import {usePageReset} from '../exercises/usePageReset';
import {useLayoutEffect,useRef,useState} from 'react';
import {scanData} from '../scan-data/registry';
import './native-ab11.css';
import './native-ab11-lessons45.css';
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('de').trim().replace(/[.,!?;:’']/g,'').replace(/\s+/g,' ');
function Words({s}:{s:string}){return <>{s.split(/(\s+)/).map((w,i)=>/\S/.test(w)?<span key={i} className="tapWord" role="button" tabIndex={0} data-phrase={s} data-word={w.replace(/^[.,!?„"()]+|[.,!?“"()]+$/g,'')}>{w}</span>:w)}</>}
export function NativeAB11Lesson9Start({page}:{page:string}){
 const host=useRef<HTMLDivElement>(null),audio=useRef<HTMLAudioElement>(null),[scale,SS]=useState(1),[,T]=useState(''),[v,S]=useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem('native-ab11-'+page)||'{}')}catch{return {}}}),[graded,G]=useState<Record<string,boolean>>({});
 useLayoutEffect(()=>{const el=host.current;if(!el)return;const measure=()=>SS(Math.min(el.clientWidth/901,el.clientHeight/1275));measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect()},[]);
 usePageReset(page,'native-ab11-'+page,()=>{S({});G({})});
 const set=(id:string,value:string)=>{const next={...v,[id]:value};S(next);localStorage.setItem('native-ab11-'+page,JSON.stringify(next));G({})};
 const sy=page==='65'?.76:page==='66'?.65:.69;const Y=(y:number)=>130+(y-130)*sy;
 const txt=(x:number,y:number,w:number,s:string,cls='')=><div className={'mText '+cls} style={{left:x,top:cls==='mFooter'?y:Y(y),width:w}}><Words s={s}/></div>;
 const hints:Record<string,string>={'l9-1-b':'_ u _ _ _ n','l9-1-c':'_ a _ _ _ f _ _ _','l9-1-d':'_ _ e','l9-1-e':'_ r _ _ _ e','l9-1-f':'_ _ t _ _ r','l9-1-g':'A _ _ _ l','l9-1-h':'_ _ l _ t','l9-1-i':'_ o _ _ _ e','l9-1-j':'_ _ l _ h','l9-1-k':'_ _ h _ _ o _ _ _ _','l9-1-l':'_ r _ _'};
 const f=(id:string,x:number,y:number,w:number,label=id)=>{const ctx=document.createElement('canvas').getContext('2d');if(ctx)ctx.font="18px 'Times New Roman'";const size=Math.max(10,Math.min(18,18*(w-5)/(ctx?.measureText(v[id]||'').width||1)));return <ChoiceInput placeholder={hints[id]} className="mField" data-native-field={id} aria-label={label} style={{left:x,top:Y(y),width:w,height:22*sy,fontSize:size}} value={v[id]||''} onChange={e=>set(id,e.target.value)}/>};
 const open=(id:string,x:number,y:number,w:number,h:number,label=id)=><textarea className="mField mOpen" data-native-field={id} aria-label={label} style={{left:x,top:Y(y),width:w,height:h*sy,'--mopen-height':h*sy+'px'} as React.CSSProperties} value={v[id]||''} onChange={e=>set(id,e.target.value)}/>;
 const art=(name:string,x:number,y:number,w:number,h:number)=><PageImage className="mArt" alt={'Originalabbildung '+name} src={`assets/native-ab11/p${page}-${name}.png`} style={{left:x,top:Y(y),width:w,height:h*sy}}/>;
 const title=(n:string,y:number,s:string,kb='',x=132,w=700)=><>{kb&&txt(96,y+5,34,kb,'mKB')}<div className={'mNumber '+''} style={{left:x,top:Y(y)}}>{n}</div>{txt(x+35,y,w-35,s,'mTitle')}</>;
 const head=(s:string)=><>{txt(132,135,740,s,'mHeader')}<div className="mRule"/></>;
 const data=scanData['ab-a11:'+page];
 const answers=(group:string)=>Object.fromEntries(data.fields.filter(f=>f.group===group&&f.kind!=='radio'&&f.kind!=='checkbox'&&f.answer!==undefined).map(f=>[f.id,f.answer!]));
 const check=(id:string,x:number,y:number,expected=answers(id))=><div className="mCheck" data-native-task={id} data-ok-fields={okf(id in graded,expected,v,norm)} style={{left:x,top:Y(y)}}><CheckButton onClick={()=>G({...graded,[id]:Object.entries(expected).every(([k,a])=>a.split('|').some(s=>norm(s)===norm(v[k]||'')))})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const rule=(id:string,x:number,y:number,test:()=>boolean)=><div className="mCheck" data-native-task={id} style={{left:x,top:Y(y)}}><CheckButton onClick={()=>G({...graded,[id]:test()})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const listen=(n:string,x:number,y:number)=><button data-audio-src={'assets/ab-cd1-track'+n+'.mp3'} className="mListen" aria-label={'Originalaudio 1 '+n} style={{left:x,top:Y(y)}} onClick={()=>{T(n);if(audio.current){audio.current.src='assets/ab-cd1-track'+n+'.mp3';audio.current.play().catch(()=>{})}}}>▶ 1 {n}</button>;
 const radio=(id:string,val:string,x:number,y:number,label:string)=><ChoiceInput className="mRadio" type="radio" data-value={val} name={'native-ab11-'+page+'-'+id} aria-label={label} style={{left:x,top:Y(y)}} checked={v[id]===val} onChange={()=>set(id,val)}/>;
 const score=(y:number,rows:string[][])=><div className="mScore" style={{left:440,top:Y(y)}}><b>Wörter</b><b>Strukturen</b><b>Kommunikation</b>{rows.map((row,r)=>row.map((s,c)=><div key={r+'-'+c}><i style={{background:['#d71910','#edcf00','#3b9e24'][r]}}/>{s} Punkte</div>))}</div>;
 const vocab=(words:string[],x:number,y:number,step:number)=>words.map((word,i)=><span key={word}>{txt(x,y+i*step,163,word.replace(/\s+/g,' '),'mVocabText')}{f('vocab-'+x+'-'+y+'-'+i,x+(x===510?153:170),y+i*step-2,x===510?115:146,'Übersetzung '+word)}</span>);
 
 return <div className="nativeAB11 nativeAB11Module1 nativeAB11Lessons45 nativeAB11Next45 nativeAB11Lesson9Start" ref={host} data-native-ab11-page={page}><div className="nabCanvas mCanvas" style={{transform:`translate(-50%,-50%) scale(${scale})`}}>
 {page==='65'&&<>
 {head('LERNWORTSCHATZ')}<div className="nabModule">8</div>{art('strip',790,178,111,1010)}{title('1',211,'Wie heißen die Wörter in Ihrer Sprache? Übersetzen Sie.','',132,650)}
 {txt(168,255,312,'In der Stadt','mTitle')}{vocab(['Ausstellung\n  die, -en','Bar die, -s','Café das, -s','Disco die, -s','Kneipe die, -n'],168,287,33)}
 {txt(168,464,315,'CH: Beiz die, -en; Wirtschaft die, -en\nA: Lokal das, -e; Beisel das, -','mSmall')}
 {vocab(['Konzert das, -e','Museum das,\n  Museen','Restaurant\n  das, -s','Schwimmbad\n  das, ¨er','Theater das, -'],168,520,43)}
 {txt(168,740,312,'Uhrzeiten','mTitle')}{vocab(['Uhr die, -en','um … (vier/\n  halb sechs)','Es ist 5/10 vor/\n  nach …','halb …','Viertel vor/nach …','Bis vier! / Bis dann!'],168,772,34)}
 {txt(168,998,312,'Tageszeiten','mTitle')}{vocab(['Morgen der, -','Vormittag der, -e','Mittag der, -e','Nachmittag der, -e','Abend der, -e','Nacht die, ¨e'],168,1030,26)}
 {txt(168,1203,312,'E-Mail/Brief','mTitle')}{vocab(['Liebe … / Lieber …','Liebe Grüße /','Herzliche Grüße'],168,1235,27)}
 {txt(510,255,278,'Die Woche','mTitle')}{vocab(['Tag der, -e','Woche die, -n','Montag der, -e','Dienstag der, -e','Mittwoch der, -e','Donnerstag\n  der, -e','Freitag der, -e','Samstag der, -e','Sonntag der, -e'],510,287,31)}
 {txt(510,592,278,'Weitere wichtige Wörter','mTitle')}{vocab(['Essen das, -','Fernsehen das','Kaffee der','Radio das, -s','sehen','wissen','bald','besonders','höflich ↔\n  unhöflich','morgen','noch','noch nicht','spät','vielleicht','Warum (nicht)?','Keine Lust.','Lust auf …?','Gute Idee!','Idee die, -n'],510,625,28)}
 {txt(510,1174,278,'Lernen Sie Wörter - wenn\nmöglich - als Reihe.','mSmall mTip')}{open('eigene-reihe',510,1242,278,65,'Wortreihen')}
 {title('2',1355,'Welche Wörter möchten Sie noch lernen? Notieren Sie.','',132,650)}{open('eigene-woerter',168,1404,620,59,'Eigene Wörter')}
 </>}
 {page==='66'&&<>
 {art('hero',28,77,232,73)}<div className="mLessonBanner" style={{left:283,top:77,width:560,height:73}}/>{txt(311,102,520,'Ich möchte was essen, Onkel Harry.','mLessonName')}
 {title('1',211,'Essen und Trinken. Wie heißen die Wörter auf Deutsch und in Ihrer oder in\neiner anderen Sprache? Ergänzen und vergleichen Sie.','KB 3')}
 {['fish','cake','potato','tea','orange','butter','apple','lettuce','tomato','milk','chocolate','bread'].map((word,i)=>{const k=String.fromCharCode(97+i),x=168+i%4*170,y=286+Math.floor(i/4)*157;return <span key={word}>{txt(x,y,20,k,'mTiny')}{art('food-'+k,x+8,y+13,114,60)}{i===0?txt(x,y+80,145,'Fisch','mExample'):f('l9-1-'+k,x,y+78,145)}{txt(x,y+107,145,'(engl.: '+word+')','mSmall')}{f('eigene-sprache-'+k,x,y+135,145,'Eigene Übersetzung '+word)}</span>})}{check('l9-1',168,758)}
 {title('2',814,'Lebensmittel','KB 3')}{txt(143,854,620,'a  Zeichnen Sie drei Lebensmittel auf Kärtchen.','mTitle')}{txt(143,888,620,'b  Tauschen Sie mit Ihrer Partnerin / Ihrem Partner.\n    Sie/Er schreibt das deutsche Wort.','mTitle')}{art('banana',699,848,90,41)}{txt(730,903,105,'die Banane','mExample')}
 <svg className="mDrawing" viewBox="0 0 430 60" aria-label="2 Lebensmittel zeichnen" style={{left:168,top:Y(955),width:430,height:60*sy}} onMouseDown={e=>e.stopPropagation()} onTouchStart={e=>e.stopPropagation()} onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();set('eigene-zeichnung',(v['eigene-zeichnung']||'')+' M '+((e.clientX-r.left)/r.width*430).toFixed(1)+' '+((e.clientY-r.top)/r.height*60).toFixed(1))}} onPointerMove={e=>{e.stopPropagation();if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();set('eigene-zeichnung',(v['eigene-zeichnung']||'')+' L '+((e.clientX-r.left)/r.width*430).toFixed(1)+' '+((e.clientY-r.top)/r.height*60).toFixed(1))}} onPointerUp={e=>{e.currentTarget.releasePointerCapture(e.pointerId)}}><path d={v['eigene-zeichnung']||''} fill="none" stroke="#315e9f" strokeWidth="3"/></svg><button className="mEraseDrawing" style={{left:610,top:Y(955)}} onClick={()=>set('eigene-zeichnung','')}>Löschen</button>{open('eigene-lebensmittel',650,970,188,48,'2 eigene Wörter')}
 {title('3',1055,'Ergänzen Sie.','KB 3')}
 {[0,1].map(col=>{const x=168+col*350;return <span key={col}>{txt(x+87,1096,108,'mögen','mTitle mTableHead')}{txt(x+204,1096,108,'essen','mTitle mTableHead')}{(col?['wir','ihr','sie/Sie']:['ich','du','er/sie']).map((p,i)=>{const key=(col?['wir','ihr','sie']:['ich','du','er'])[i],y=1131+i*32;return <span key={p}>{txt(x,y,80,p)}{!col&&!i?txt(x+87,y,108,'mag','mExample'):f('l9-3-'+key+'-moegen',x+87,y-2,108)}{col&&!i?txt(x+204,y,108,'essen','mExample'):f('l9-3-'+key+'-essen',x+204,y-2,108)}</span>})}</span>})}{check('l9-3',168,1231)}
 {title('4',1287,'Was mag Jan?','KB 3')}{txt(168,1328,670,'Was isst und trinkst du gern zum Frühstück?','mTitle')}{txt(168,1360,650,'Name: Jan Weißmüller','mExample')}
 {['Brötchen','Eier','Käse','Wurst','Schinken','Tee','Kaffee','Müsli','Milch','Tomaten','Kuchen','Obst','Salat'].map((s,i)=>{const col=Math.floor(i/4),r=i%4,x=168+col*169,y=1397+r*29,yes=![1,3,4,8,12].includes(i);return <span key={s}>{txt(x,y,95,s,'mSmall')}<div className="mSurvey" style={{left:x+97,top:Y(y)}}><span className={yes?'chosen':''}>☺</span><span className={!yes?'chosen':''}>☹</span></div></span>})}
 {txt(168,1540,660,'Jan mag keine Eier,','mExample')}{open('l9-4-1',168,1572,670,43,'4 Jan mag nicht')}{txt(168,1625,660,'Jan mag Brötchen,','mExample')}{open('l9-4-2',168,1657,670,43,'4 Jan mag')}
 </>}
 {page==='67'&&<>
 {head('BASISTRAINING')}<div className="nabModule">9</div>{title('5',211,'Ordnen Sie zu.','KB 3')}{txt(168,253,670,'mag ich auch gern | Isst du auch gern | isst du gern | esse ich sehr gern | mögt ihr','mBank')}
 {txt(168,299,450,'▪  Und was mögt ihr zum Frühstück?','mExample')}{txt(168,333,450,'▴  Hm … ich weiß nicht.','mSmall')}{txt(168,367,140,'▪  Julia, was','mSmall')}{f('l9-5-2',311,365,224)}{txt(542,367,300,'zum Frühstück?','mSmall')}
 {txt(168,401,185,'●  Also, Brötchen mit Käse','mSmall')}{f('l9-5-3',360,399,229)}{txt(596,401,25,'!','mSmall')}{txt(192,435,150,'Und Müsli mit Obst','mSmall')}{f('l9-5-4',348,433,247)}{txt(602,435,150,'zum','mSmall')}{txt(192,468,250,'Frühstück.','mSmall')}
 {txt(168,502,20,'▪')}{f('l9-5-5',192,500,247)}{txt(448,502,230,'Wurst oder Schinken?','mSmall')}{txt(168,536,540,'●  Ja, aber nicht zum Frühstück.\n▪  Gut, dann brauchen wir noch Obst und Käse.','mSmall')}{art('shop',633,294,205,174)}{check('l9-5',168,609)}
 {title('6',655,'Ergänzen Sie schon oder erst.','KB 3')}{txt(168,697,670,'a  ▪ Was … es ist schon fünf vor vier?\n   ▴ Warum? Was ist los?\n   ▪ Ich treffe Claudia um vier am Marktplatz.','mSmall')}
 {txt(168,793,670,'b  ▪ So, ich gehe jetzt. Heute kommen meine Schwester und ihr Mann zum Essen.\n   ▴ Wann kommen sie denn?\n   ▪ Um sieben Uhr.','mSmall')}{txt(192,882,150,'▴ Aber es ist doch','mSmall')}{f('l9-6-b',348,880,84)}{txt(440,882,395,'fünf. Da hast du doch noch viel Zeit!','mSmall')}
 {txt(168,924,142,'c  ▪ Was, du gehst','mSmall')}{f('l9-6-c1',317,922,87)}{txt(411,924,255,'nach Hause? Es ist doch','mSmall')}{f('l9-6-c2',673,922,82)}{txt(762,924,78,'elf Uhr.','mSmall')}
 {txt(192,958,646,'▴ Ja, aber ich fahre morgen um sechs Uhr nach Hamburg.\n▪ Okay, dann gute Nacht und vielen Dank für deinen Besuch.','mSmall')}{check('l9-6',168,1036)}
 {title('7',1082,'Ergänzen Sie möchte- in der richtigen Form.','KB 4')}{txt(168,1124,470,'▪  Was möchtet (a) ihr?','mExample')}{txt(168,1158,62,'▴ Wir','mSmall')}{f('l9-7-b',235,1156,121)}{txt(363,1158,300,'(b) bitte zwei Brötchen.','mSmall')}{txt(168,1192,470,'▪  Mit Schinken oder Käse?','mSmall')}{txt(168,1226,62,'▴ Ich','mSmall')}{f('l9-7-c',235,1224,121)}{txt(363,1226,300,'(c) bitte ein Käsebrötchen.','mSmall')}
 {txt(192,1260,163,'Und du Jonas, was','mSmall')}{f('l9-7-d',361,1258,121)}{txt(489,1260,145,'(d) du?','mSmall')}{txt(168,1294,470,'●  Ein Schinkenbrötchen bitte.','mSmall')}{art('snack',638,1110,200,146)}{check('l9-7',168,1338)}
 {title('8',1384,'Welche Antwort passt? Kreuzen Sie an.','KB 5')}
 {[['a','Guten Appetit!','Nein, danke.','Danke, gleichfalls.'],['b','Mögen Sie Fisch?','Bitte nein.','Nein, nicht so gern.'],['c','Möchten Sie noch etwas Kuchen?','Ja, ebenfalls.','Ja, gern.'],['d','Wie schmeckt die Suppe?','Sehr gut, danke.','Gut. Bitte sehr.']].map((r,i)=>{const x=168+Math.floor(i/2)*350,y=1427+i%2*130;return <span key={r[0]}>{txt(x,y,330,r[0]+'  '+r[1],'mSmall')}{[r[2],r[3]].map((s,j)=><span key={s}>{radio('l9-8-'+r[0],s,x,y+34+j*34,r[0]+' '+s)}{txt(x+25,y+34+j*34,300,s,'mSmall')}</span>)}</span>})}
 {rule('l9-8',168,1675,()=>[['a','Danke, gleichfalls.'],['b','Nein, nicht so gern.'],['c','Ja, gern.'],['d','Sehr gut, danke.']].every(([k,s])=>v['l9-8-'+k]===s))}
 </>}
 {txt(Number(page)%2?704:48,1254,Number(page)%2?190:400,(Number(page)%2?'':'Modul 3   ')+page+' | '+({'65':'fünfundsechzig','66':'sechsundsechzig','67':'siebenundsechzig'} as Record<string,string>)[page]+(Number(page)%2?'  Modul 3':''),'mFooter')}
 </div><audio className="nabPlayer" ref={audio} controls hidden aria-label="Originalaudio Arbeitsbuch"/></div>;
}
