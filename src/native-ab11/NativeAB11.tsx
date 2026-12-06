import {okf} from '../components/ok-fields';
import {ChoiceInput} from '../exercises/ChoiceInput';
import {CheckButton} from '../components/CheckButton';
import {PageImage} from '../components/PageImage';
import {usePageReset} from '../exercises/usePageReset';
import {LineMatching} from '../exercises/LineMatching';
import {useLayoutEffect,useRef,useState} from 'react';
import './native-ab11.css';
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('de').trim().replace(/[.,!?;:’']/g,'').replace(/\s+/g,' ');
function Words({text}:{text:string}){return <>{text.split(/(\s+)/).map((w,i)=>/\S/.test(w)?<span key={i} className="tapWord" role="button" tabIndex={0} data-phrase={text} data-word={w.replace(/^[.,!?„"()]+|[.,!?“"()]+$/g,'')}>{w}</span>:w)}</>}
export function NativeAB11({page}:{page:string}){
 const key='native-ab11-'+page, host=useRef<HTMLDivElement>(null);
 const audio=useRef<HTMLAudioElement>(null);const [,T]=useState('');
 const [scale,SS]=useState(1),[v,S]=useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}),[graded,G]=useState<Record<string,boolean>>({}),[active,A]=useState('');
 useLayoutEffect(()=>{const el=host.current;if(!el)return;const measure=()=>SS(Math.min(el.clientWidth/1075,el.clientHeight/1521));measure();document.fonts.ready.then(()=>T('fonts-ready'));const ro=new ResizeObserver(measure);ro.observe(el);return ()=>ro.disconnect()},[]);
 usePageReset(page,'native-ab11-'+page,()=>{S({});G({});A('')});
 const set=(id:string,value:string)=>{const n={...v,[id]:value};S(n);localStorage.setItem(key,JSON.stringify(n));const group=page==='7'&&id.startsWith('6-')?'6a':page==='9'&&id.startsWith('1-')?(id.startsWith('1-q')?'1a':'1b'):page==='11'&&(id.startsWith('wort-')||id.startsWith('bild-'))?'1':page==='11'&&id==='eigene-woerter'?'2':id.startsWith('mark-10-')?'10':id.split('-')[0];G(prev=>{const next={...prev};delete next[group];return next})};
 const text=(x:number,y:number,w:number,s:string,cls='')=><div className={'nabText '+cls} style={{left:x,top:y,width:w}}><Words text={s}/></div>;
 const scanText=(x:number,y:number,w:number,s:string)=>{const ctx=document.createElement('canvas').getContext('2d');if(ctx)ctx.font=`${page==='8'||page==='9'?18:19}px KbDroid`;const actual=ctx?.measureText(s).width||w;return <div className="nabText" style={{left:x,top:y,width:actual+10,transform:`scaleX(${w/actual})`,transformOrigin:'left top'}}><Words text={s}/></div>};
 const img=(name:string,x:number,y:number,w:number,h:number)=><PageImage className="nabArt" src={`assets/native-ab11/p${page}-${name}.png`} alt={'Originalabbildung '+name} style={{left:x,top:y,width:w,height:h}}/>;
 const field=(id:string,x:number,y:number,w:number,label:string,cls='')=>{const options=page==='10'&&id.startsWith('1-g')?['Guten Morgen','Guten Abend','Gute Nacht','Auf Wiedersehen']:page==='10'&&/^5-[2-5]a$/.test(id)?['Hallo, ich heiße Oborowski.','Ich komme aus Italien, und du?','Sind Sie Frau Rode?','Wie geht’s?']:page==='10'&&/^5-[2-5]b$/.test(id)?['Wie bitte? Obolanski?','Aus der Türkei.','Nein, mein Name ist Koch.','Sehr gut. Und dir?']:null;if(options)return <select className="nabInput nabSelect" style={{left:x,top:y,width:w}} aria-label={label} data-native-field={id} value={v[id]||''} onChange={e=>set(id,e.target.value)}><option value=""></option>{options.map(o=><option key={o} value={o}>{o}</option>)}</select>;const measure=document.createElement('canvas').getContext('2d');if(measure)measure.font="22px 'Times New Roman'";const measured=measure?.measureText(v[id]||'').width||0;const fontSize=measured>w-6?Math.max(12,22*(w-6)/measured):22;const mark=(v['mark-'+id]||'').split(':').map(Number);let gradient='none';if(id.startsWith('10-')&&mark.length===2){const ctx=document.createElement('canvas').getContext('2d');if(ctx){ctx.font="22px 'Times New Roman'";const start=3+ctx.measureText((v[id]||'').slice(0,mark[0])).width,end=3+ctx.measureText((v[id]||'').slice(0,mark[1])).width;gradient=`linear-gradient(to right, transparent ${start}px, #ffea54 ${start}px, #ffea54 ${end}px, transparent ${end}px)`}}return <ChoiceInput className={'nabInput '+cls+(id.startsWith('10-')?' nabEnding':'')} style={{left:x,top:y,width:w,'--ending-mark':gradient,'--native-input-size':fontSize+'px'} as React.CSSProperties} aria-label={label} title={id.startsWith('10-')?'Endung markieren: Buchstaben im Eingabefeld auswählen':undefined} data-native-field={id} value={v[id]||''} onChange={e=>set(id,e.target.value)} onSelect={e=>{if(id.startsWith('10-')){const t=e.currentTarget;if(t.selectionStart!==t.selectionEnd)set('mark-'+id,t.selectionStart+':'+t.selectionEnd)}}}/>};
 const open=(id:string,x:number,y:number,w:number,h:number,label:string)=><textarea className="nabInput nabOpen" style={{left:x,top:y,width:w,height:h,'--native-open-height':h+'px'} as React.CSSProperties} aria-label={label} data-native-field={id} value={v[id]||''} onChange={e=>set(id,e.target.value)}/>;
 const choice=(id:string,value:string,x:number,y:number,label:string)=><ChoiceInput type="radio" className="nabRadio" data-value={value} style={{left:x,top:y}} name={key+'-'+id} aria-label={label} checked={v[id]===value} onChange={()=>set(id,value)}/>;
 const arrow=(id:string,x:number,y:number,label:string)=><button className="nabArrow" style={{left:x,top:y}} aria-label={'Satzmelodie '+label} data-native-arrow={id} onClick={()=>set(id,v[id]==='down'?'up':'down')}>{v[id]==='down'?'↘':v[id]==='up'?'↗':'_'}</button>;
 const option=(id:string,value:string,x:number,y:number,label:string)=><label className="nabOption" style={{left:x,top:y}}><ChoiceInput type="radio" name={key+'-'+id} aria-label={id+' '+label} checked={v[id]===value} onChange={()=>set(id,value)}/><span>{label}</span></label>;
 const listen=(n:string,x:number,y:number,t?:string)=><button data-audio-src={'assets/ab-cd1-track'+n.padStart(2,'0')+'.mp3'} className="nabListen" data-task={t} style={{left:x,top:y}} aria-label={'Originalaudio 1 '+n} onClick={()=>{T(n);if(audio.current){audio.current.src='assets/ab-cd1-track'+n.padStart(2,'0')+'.mp3';audio.current.play().catch(()=>{})}}}>▶ 1 {n}</button>;
 const checkRule=(id:string,x:number,y:number,validate:()=>boolean,answers?:Record<string,string>)=><div className="nabCheck" style={{left:x,top:y}} data-native-task={id} data-ok-fields={okf(id in graded,answers,v,norm)}><CheckButton answers={answers} onClick={()=>G({...graded,[id]:validate()})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const save=(id:string,x:number,y:number)=>null;
 const check=(id:string,x:number,y:number,answers:Record<string,string>)=><div className="nabCheck" style={{left:x,top:y}} data-native-task={id} data-ok-fields={okf(id in graded,answers,v,norm)}><CheckButton answers={answers} onClick={()=>G({...graded,[id]:Object.entries(answers).every(([k,a])=>a.split('|').some(s=>norm(s)===norm(v[k]||'')))})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const ink=(x:number,y:number,w:number,s:string)=><div className="nabText nabInk" style={{left:x,top:y,width:w}}><Words text={s}/></div>;
 const title=(n:string,y:number,s:string,kb:string,side='Strukturen')=><>{text(page==='7'?115:page==='8'||page==='9'?110:130,y+7,40,kb,'nabKB')}<div className="nabNumber" style={{left:page==='7'?158:page==='8'||page==='9'?154:page==='10'?148:page==='11'?162:170,top:y}}>{n}</div>{text(page==='7'?202:page==='8'||page==='9'?198:page==='10'?188:page==='11'?205:212,y,810,s,'nabTitle')}<div className="nabSide" style={{left:141,top:y+45}}>{side}</div></>;
 const head=(s:string)=><>{text(160,142,750,s,'nabHeader')}<div className="nabHeaderLine"/></>;
 return <div className="nativeAB11" ref={host} data-native-ab11-page={page}><div className="nabCanvas" style={{transform:`translate(-50%,-50%) scale(${scale})`}}>
 {page==='6'&&<>
 {img('cover',70,115,330,78)}<div className="nabBanner" style={{left:400,top:115,width:613,height:78}}/>{text(488,135,520,'Hallo! Ich bin Nicole ...','nabCoverTitle')}
 {title('1',250,'Ordnen Sie zu.','KB 2')}{text(218,291,357,'heiße | du | Hallo | heißt | ich | ich | wer | wie','nabBank')}
 {text(213,331,28,'■')}{text(238,331,62,'Hallo!')}{img('hand1',291,327,36,28)}{text(328,331,200,'bin Wiebke. Und')}{field('1-wer',486,332,64,'1a Und wer')}{text(238,357,55,'bist')}{field('1-du',275,358,110,'1a bist du')}{text(386,357,25,'?')}
 {text(213,383,28,'▲','nabGreen')}{field('1-hallo',240,383,95,'1a Hallo')}{text(336,383,15,',')}{field('1-ich',348,383,75,'1a ich')}{text(423,383,200,'bin Stefan.')}
 {text(600,332,235,'■  Ich heiße René. Und')}{field('1-wie',806,333,80,'1b wie')}{field('1-heisst',624,357,112,'1b heißt')}{text(740,357,70,'du?')}{text(600,383,66,'▲  Ich')}{field('1-heisse',660,383,128,'1b heiße')}{text(793,383,110,'Alfred.')}
 {check('1',215,416,{'1-wer':'wer','1-du':'du','1-hallo':'Hallo','1-ich':'ich','1-wie':'wie','1-heisst':'heißt','1-heisse':'heiße'})}
 {title('2',447,'Sortieren Sie.','KB 3','Kommunikation')}{img('dialogue',689,442,331,222)}
 {['Ja, ich komme aus Deutschland.\nUnd woher kommst du, Roberto? Aus Portugal?','Aus Brasilien? Wow!','Ich heiße Melanie.','Nein, ich komme aus Brasilien.','Hallo! Ich heiße Roberto, und wer bist du?','Und woher kommst du? Aus Deutschland?'].map((s,i)=>{const y=[485,537,562,587,613,639][i];return <div key={i}>{field('2-'+i,214,y-3,28,'2 Satz '+(i+1),'nabCircle')}{text(247,y,450,s)}</div>})}
 {img('hand2',214,612,19,23)}{check('2',215,671,{'2-0':'4','2-1':'6','2-2':'2','2-3':'5','2-4':'1','2-5':'3'})}
 {title('3',692,'Ordnen Sie zu.','KB 3')}
 <LineMatching id="3" left={['a  Wie','b  Ich heiße','c  Woher','d  Ich komme','e  Wer','f  Ich']} right={['bin Pedro.','kommst du?','aus der Schweiz.','heißt du?','bist du?','Sandra.']} values={v} onMatch={set} leftX={214} rightX={409} leftWidth={158} rightWidth={250} leftDotXs={[277,335,310,350,292,279]} rightDotXs={[443,443,443,443,443,443]} ys={Array.from({length:6},(_,i)=>721+i*26)} example={[0,3]}/>
 {check('3',215,884,{'3-1':'5','3-2':'1','3-3':'2','3-4':'4','3-5':'0'})}
 {title('4',919,'Ergänzen Sie.','KB 3')}
 {text(214,963,25,'a')}{text(239,963,25,'■')}{text(258,963,62,'Hallo!')}{img('hand4',308,957,35,26)}{text(345,963,180,'bin Simon.')}{field('4-wie',442,963,128,'4a Wie')}{text(258,989,160,'heißt du?')}
 {text(235,1015,65,'▲  Ich')}{field('4-heisse',295,1015,126,'4a heiße')}{text(431,1015,75,'Steffi.')}
 {text(235,1041,65,'■  Und')}{field('4-woher',300,1041,137,'4a woher')}{text(442,1041,95,'kommst')}{field('4-du',258,1067,132,'4a du')}{text(394,1067,176,'? Aus Österreich?')}
 {text(235,1093,100,'▲  Nein, ich')}{field('4-komme',357,1093,110,'4a komme')}{text(475,1093,70,'aus')}{text(259,1119,250,'Deutschland.')}
 {text(607,963,260,'b  ■  Hallo! Ich bin Sofia,')}{field('4-und',838,963,125,'4b und')}{text(661,989,40,'wer')}{field('4-bist',700,989,121,'4b bist')}{text(831,989,55,'du?')}
 {text(635,1015,24,'▲','nabGreen')}{field('4-ich',661,1015,128,'4b Ich')}{text(793,1015,170,'heiße Philipp.')}
 {text(635,1041,121,'■  Und woher')}{field('4-kommst',760,1041,125,'4b kommst')}{text(889,1041,55,'du?')}
 {text(635,1067,120,'▲  Ich komme')}{field('4-aus',760,1067,125,'4b aus')}{text(889,1067,150,'der Schweiz.')}
 {check('4',215,1131,{'4-wie':'Wie','4-heisse':'heiße','4-woher':'woher','4-du':'du','4-komme':'komme','4-und':'und','4-bist':'bist','4-ich':'Ich','4-kommst':'kommst','4-aus':'aus'})}
 {title('5',1178,'Länder','KB 4','Wörter')}{text(211,1216,310,'a  Welches Land passt? Ordnen Sie zu.','nabSmallTitle')}{text(530,1216,490,'Deutschland | Frankreich | Österreich | die Schweiz | die Türkei','nabBank nabLanderBank')}
 {img('landmarks',215,1250,811,111)}
 {['Brandenburger Tor','Eiffelturm','Stephansdom','Matterhorn','Hagia Sophia'].map((s,i)=><div key={s}>{text([230,415,534,705,908][i],1369,[155,100,145,150,150][i],s,'nabCaption')}{i===2?img('hand5',540,1390,123,26):field('5-'+i,[224,397,545,685,888][i],1394,[125,105,110,140,140][i],'5 '+s)}</div>)}
 {check('5',215,1433,{'5-0':'Deutschland','5-1':'Frankreich','5-3':'die Schweiz|Schweiz','5-4':'die Türkei|Türkei'})}
 </>}
 {page==='7'&&<>
 {head('BASISTRAINING')}{img('partner',100,197,50,38)}{img('globe',110,513,40,44)}<div className="nabModule">1</div>{img('usa',749,140,221,190)}{text(170,209,30,'b','nabTitle')}{text(203,209,610,'Suchen Sie typische Fotos und schreiben Sie die Länder-\nnamen auf Kärtchen. Ihre Partnerin / Ihr Partner ordnet zu.','nabSmallTitle')}
 {title('6',296,'du oder Sie?','KB 6a','Kommunikation')}{text(170,341,450,'a  Ordnen Sie zu.','nabTitle')}
 {img('du-sie',194,362,787,97)}{text(202,480,45,'du:')}{img('one',234,475,21,25)}{field('6-du',246,480,156,'6a du')}{text(599,480,80,'Sie:')}{field('6-sie',640,480,173,'6a Sie')}{check('6a',860,476,{'6-du':'3','6-sie':'2, 4|2,4|2 und 4'})}{save('5b',203,262)}
 {text(170,525,810,'b  du oder Sie? Ergänzen und vergleichen Sie.','nabTitle')}
 <div className="nabTable" style={{left:202,top:558,width:796,height:92}}><div>Deutsch</div><div>Englisch</div><div>Meine Sprache oder andere Sprachen</div><div>du</div><div>you</div><div><ChoiceInput aria-label="6b du in meiner Sprache" value={v['6b-du']||''} onChange={e=>set('6b-du',e.target.value)}/></div><div>Sie</div><div>you</div><div><ChoiceInput aria-label="6b Sie in meiner Sprache" value={v['6b-sie']||''} onChange={e=>set('6b-sie',e.target.value)}/></div></div>{save('6b',202,656)}
 {title('7',687,'du oder Sie? Kreuzen Sie an.','KB 6a','Kommunikation')}
 {text(202,735,175,'a  Woher kommen')}<ChoiceInput className="nabRadio" type="radio" style={{left:385,top:735}} disabled aria-label="7a Beispiel du"/>{text(415,735,48,'du')}<ChoiceInput className="nabRadio" type="radio" style={{left:455,top:735}} disabled checked readOnly aria-label="7a Beispiel Sie"/>{text(478,735,90,'Sie,')}{img('x',450,725,25,26)}{text(227,761,300,'Herr Svendson?')}
 {text(202,786,300,'b  Hallo, ich bin Tine. Und wer bist')}{choice('7-b','du',227,812,'7b du')}{text(260,812,45,'du')}{choice('7-b','Sie',296,812,'7b Sie')}{text(329,812,100,'Sie?')}
 {text(590,735,240,'c  Kolja, woher kommst')}{choice('7-c','du',823,735,'7c du')}{text(856,735,45,'du')}{choice('7-c','Sie',894,735,'7c Sie')}{text(923,735,70,'Sie?')}
 {text(590,761,285,'d  Frau Klein, woher kommen')}{choice('7-d','du',864,761,'7d du')}{text(894,761,43,'du')}{choice('7-d','Sie',935,761,'7d Sie')}{text(965,761,62,'Sie?')}
 {text(590,787,192,'e  Woher kommst')}{choice('7-e','du',776,787,'7e du')}{text(805,787,45,'du,')}{choice('7-e','Sie',848,787,'7e Sie')}{text(880,787,130,'Sie, Shema?')}
 {check('7',202,843,{'7-b':'du','7-c':'du','7-d':'Sie','7-e':'du'})}
 {title('8',867,'Ergänzen Sie.','KB 6a')}
 {text(202,905,30,'a')}{text(225,905,25,'■')}{scanText(248,905,55,'Woher')}{scanText(309,905,52,'komm')}{img('st',355,901,24,28)}{scanText(382,905,29,'du?')}
 {text(225,930,25,'▲')}{scanText(248,930,86,'Ich komm')}{field('8-a1',334,930,38,'8a Endung komme 1')}{scanText(378,930,186,'aus Spanien. Und du?')}
 {text(225,955,25,'■')}{scanText(248,955,86,'Ich komm')}{field('8-a2',334,955,38,'8a Endung komme 2')}{scanText(378,955,117,'aus dem Iran.')}
 {text(202,980,30,'b')}{text(225,980,25,'■')}{scanText(248,980,128,'Hallo. Ich heiß')}{field('8-b1',376,980,38,'8b Endung heiße 1')}{scanText(420,980,177,'Maria. Und wie heiß')}{field('8-b2',597,980,38,'8b Endung heißt')}{scanText(641,980,29,'du?')}
 {text(225,1005,25,'▲')}{scanText(248,1005,71,'Ich heiß')}{field('8-b3',319,1005,38,'8b Endung heiße 2')}{scanText(364,1005,65,'Michael.')}
 {text(202,1031,30,'c')}{text(225,1031,25,'■')}{scanText(248,1031,328,'Guten Tag, Frau Matard. Woher komm')}{field('8-c1',576,1031,40,'8c Endung kommen')}{scanText(622,1031,179,'Sie? Aus Frankreich?')}
 {text(225,1056,25,'▲')}{scanText(248,1056,136,'Nein, ich komm')}{field('8-c2',384,1056,38,'8c Endung komme')}{scanText(429,1056,136,'aus der Schweiz.')}
 {check('8',202,1098,{'8-a1':'e','8-a2':'e','8-b1':'e','8-b2':'t','8-b3':'e','8-c1':'en','8-c2':'e'})}
 {title('9',1119,'Schreiben Sie Sätze zu den Fotos.','KB 6c')}
 {img('person-a',202,1156,133,184)}{img('person-b',495,1156,133,184)}{img('person-c',645,1156,120,184)}{img('person-d',797,1156,133,184)}{img('example',325,1180,155,110)}
 {text(215,1348,180,'Philipp Lahm,\nDeutschland','nabCaption')}{text(500,1348,160,'Wolfgang Amadeus\nMozart, Österreich','nabCaption')}{text(650,1348,140,'Prinz Felipe,\nSpanien','nabCaption')}{text(801,1348,140,'Martina Hingis,\nSchweiz','nabCaption')}
 {open('9',202,1390,785,44,'9 Sätze zu den Fotos')}
 {save('9',202,1483)}
 </>}
 {page==='8'&&<>
 {head('BASISTRAINING')}
 {title('10',250,'Ergänzen Sie und markieren Sie die Endungen.','KB 6c','Strukturen\nentdecken')}
 <div className="nabGrid" style={{left:202,top:286,width:795,height:155}}/>{[317,348,379,410,441].map(y=><div key={y} className="nabP8Rule nabP8GridRule" style={{left:202,top:y,width:795}}/>)}
 {text(403,290,150,'heißen','nabBold')}{text(603,290,150,'kommen','nabBold')}{text(803,290,150,'sein','nabBold')}
 {['ich','du','Sie','er/sie'].map((s,i)=>text(207,321+i*31,140,s))}
 <span className="nabYellow" style={{left:437,top:322,width:8,height:18}}/>{img('ink-heisse',400,316,50,28)}{img('ink-bin',800,312,28,25)}{img('ink-sind',800,373,38,28)}
 {field('10-ich-kommen',603,318,95,'10 ich kommen')}
 {field('10-du-heissen',403,349,95,'10 du heißen')}{field('10-du-kommen',603,349,95,'10 du kommen')}{field('10-du-sein',803,349,95,'10 du sein')}
 {field('10-sie-heissen',403,380,95,'10 Sie heißen')}{field('10-sie-kommen',603,380,95,'10 Sie kommen')}
 {field('10-er-heissen',403,411,95,'10 er/sie heißen')}{field('10-er-kommen',603,411,95,'10 er/sie kommen')}{field('10-er-sein',803,411,95,'10 er/sie sein')}
 {check('10',202,452,{'10-ich-kommen':'komme','10-du-heissen':'heißt','10-du-kommen':'kommst','10-du-sein':'bist','10-sie-heissen':'heißen','10-sie-kommen':'kommen','10-er-heissen':'heißt','10-er-kommen':'kommt','10-er-sein':'ist'})}
 {title('11',476,'Was ist richtig? Markieren Sie.','KB 6d')}
 {text(202,513,30,'a')}{scanText(225,513,33,'Wer')}{text(275,513,48,'bist /')}<span className="nabYellow" style={{left:323,top:518,width:25,height:17}}/>{text(323,513,30,'ist')}{text(354,513,65,'/ sind')}{text(420,513,60,'das?')}{text(202,535,60,'b  Das')}{option('11-b','bin',270,535,'bin')}{text(303,535,20,'/')}{option('11-b','sind',313,535,'sind')}{text(348,535,20,'/')}{option('11-b','ist',358,535,'ist')}{text(413,535,165,'Frau Wachter.')}
 {text(202,565,100,'c  Woher')}{option('11-c','komme',298,565,'komme')}{text(366,565,20,'/')}{option('11-c','kommst',380,565,'kommst')}{text(454,565,20,'/')}{option('11-c','kommen',468,565,'kommen')}{text(225,589,130,'Sie?')}
 {text(625,508,95,'d  Peter')}{option('11-d','komme',710,508,'komme')}{text(778,508,20,'/')}{option('11-d','kommst',792,508,'kommst')}{text(866,508,20,'/')}{option('11-d','kommt',880,508,'kommt')}{text(647,535,340,'aus Spanien.')}
 {text(625,559,97,'e  Woher')}{option('11-e','kommst',722,559,'kommst')}{text(796,559,20,'/')}{option('11-e','kommt',811,559,'kommt')}{text(877,559,20,'/')}{option('11-e','kommen',891,559,'kommen')}{text(647,589,360,'Frau Wallander?')}
 {check('11',202,620,{'11-b':'ist','11-c':'kommen','11-d':'kommt','11-e':'kommt'})}
 {title('12',653,"Wie geht's? Ordnen Sie zu.",'KB 7','Kommunikation')}
 {text(207,697,805,'Nicht so gut. | Sehr gut, danke. | Auch gut. | Es geht. | Gut, danke.','nabBank')}
 {text(202,740,30,'a')}{img('verygood',225,732,60,27)}{field('12-a',279,730,252,'12a Befinden')}
 {text(202,766,30,'b')}{img('good',225,760,28,27)}{img('ink-auch',276,758,102,33)}<span className="nabP8Rule" style={{left:358,top:776,width:173}}/>
 {text(583,740,30,'c')}{img('okay',610,732,28,27)}{field('12-c',645,727,247,'12c Befinden')}
 {text(583,766,30,'d')}{img('bad',610,760,28,27)}{field('12-d',645,754,247,'12d Befinden')}
 {check('12',202,807,{'12-a':'Sehr gut, danke|Gut, danke','12-c':'Es geht','12-d':'Nicht so gut'})}
 {title('13',819,'Ergänzen Sie.','KB 7','Kommunikation')}
 {text(207,852,540,'Und wie geht es dir? | Und Ihnen? | Wie geht es Ihnen? | Wie geht’s?','nabBank nabP8Bank13')}
 {text(207,895,25,'a')}{text(230,895,25,'▲')}{scanText(255,895,184,'Guten Tag Herr Stein!')}{img('ink-frage',442,889,144,33)}
 {text(230,921,25,'■')}{scanText(255,921,97,'Gut, danke.')}{field('13-a',357,921,215,'13a Gegenfrage')}{text(230,947,25,'▲')}{scanText(255,947,81,'Auch gut.')}
 {text(633,891,25,'b')}{text(654,891,25,'●')}{scanText(678,891,110,'Hallo Svenja!')}{field('13-b1',795,891,197,'13b Frage')}
 {text(654,917,25,'■')}{scanText(678,917,76,'Sehr gut!')}{field('13-b2',760,917,232,'13b Gegenfrage')}
 {text(654,943,25,'●')}{scanText(678,943,149,'Ach, nicht so gut.')}
 {check('13',202,979,{'13-a':'Und Ihnen','13-b1':"Wie geht's|Wie geht’s|Wie geht es dir",'13-b2':"Und wie geht's dir|Und wie geht’s dir|Und wie geht es dir"})}
 {title('14',1008,'Welche Namen hören Sie? Notieren Sie.','KB 9','Hören')}{listen('02',112,1040,'14')}
 {text(207,1048,30,'a')}{field('14-a',234,1044,350,'14a Name')}{text(207,1075,30,'b')}{field('14-b',234,1071,350,'14b Name')}{text(633,1048,30,'c')}{field('14-c',660,1044,340,'14c Name')}{text(633,1075,30,'d')}{field('14-d',660,1071,340,'14d Name')}
 {check('14',202,1102,{'14-a':'Lothar Müller','14-b':'Lena Egger','14-c':'Yvonne Schuster','14-d':'Sebastian Wimmer'})}
 {title('15',1135,'Begrüßung und Abschied - Markieren Sie und ordnen Sie zu.','KB 10','Kommunikation')}
 <div className="nabRibbon" style={{position:'absolute',left:190,top:1175,width:840}}>{['ich','hallo','ausnein','gutentag','woher','aufwiedersehen','ich','gutenacht','esgehtfraudu','tschüs','wie','gutenabend','heißt'].map((w,i)=>['hallo','gutentag','aufwiedersehen','gutenacht','tschüs','gutenabend'].includes(w)?<button key={i} style={{transform:`translateY(${[5,5,4,-2,-8,-15,-10,-4,-2,3,9,9,6][i]}px)`}} className={(v['15-mark-'+w]==='true'||['hallo','gutentag'].includes(w)&&v['15-mark-'+w]!=='false')?'marked':''} aria-label={'15 markieren '+w} onClick={()=>set('15-mark-'+w,(v['15-mark-'+w]==='true'||['hallo','gutentag'].includes(w)&&v['15-mark-'+w]!=='false')?'false':'true')}>{w}</button>:<span key={i} style={{display:'inline-block',transform:`translateY(${[5,5,4,-2,-8,-15,-10,-4,-2,3,9,9,6][i]}px)`}}>{w}</span>)}</div>
 {[['a',230,1239,'Gute Nacht'],['c',511,1239,'Tschüs'],['e',792,1231,'Hallo'],['b',230,1340,'Guten Tag'],['d',511,1337,'Auf Wiedersehen'],['f',792,1331,'Guten Abend']].map(([id,x,y,label])=><div key={id}>{text(Number(x)-21,Number(y),25,String(id))}{img('greeting-'+id,Number(x),Number(y),116,72)}{id==='e'||id==='b'?img(id==='e'?'ink-hallo':'ink-tag',id==='e'?917:354,id==='e'?1227:1336,id==='e'?46:114,id==='e'?29:33):field('15-'+id,Number(x)+124,Number(y)-3,82,'15'+id+' Gruß')}</div>)}
 {check('15',202,1434,{'15-a':'Gute Nacht','15-c':'Tschüs|Tschüss','15-d':'Auf Wiedersehen','15-f':'Guten Abend','15-mark-aufwiedersehen':'true','15-mark-gutenacht':'true','15-mark-tschüs':'true','15-mark-gutenabend':'true'})}
 </>}
 {page==='9'&&<>
 {head('TRAINING: HÖREN')}<div className="nabModule">1</div>
 {title('1',220,'Wie heißt du?','','')}
 {text(166,257,800,'a  Ergänzen Sie in den Fragen: wie, woher oder wer?','nabTitle')}
 {text(198,298,45,'1  ■')}{img('ink-wie',240,296,37,27)}{text(277,298,180,'heißt du?')}{text(220,326,25,'▲','nabGreen')}{img('ink-name',240,322,224,27)}<span className="nabP9Rule" style={{left:240,top:339,width:330}}/>{text(571,325,30,'/')}{text(593,325,25,'▲','nabGreen')}{field('1-answer-1',617,320,328,'1b Antwort 1')}
 {text(198,360,51,'2  ■')}{field('1-q2',250,359,105,'1a Frage 2')}{text(363,360,230,'kommst du?')}{text(220,388,25,'▲','nabGreen')}{field('1-answer-2a',244,383,329,'1b Antwort 2 kurz')}{text(571,388,30,'/')}{text(593,388,25,'▲','nabGreen')}{field('1-answer-2b',617,383,328,'1b Antwort 2 lang')}
 {text(198,422,100,'3  ■  Und')}{field('1-q3',285,422,114,'1a Frage 3')}{text(404,422,205,'ist das?')}{text(220,451,25,'▲','nabGreen')}{field('1-answer-3a',244,446,329,'1b Antwort 3 Name')}{text(571,451,30,'/')}{text(593,451,25,'▲','nabGreen')}{field('1-answer-3b',617,446,328,'1b Antwort 3 voller Name')}
 {text(198,485,225,'4  ■  Hallo, Frau Burgos.')}{field('1-q4',415,485,116,'1a Frage 4')}{text(535,485,190,'geht es Ihnen?')}{text(220,514,25,'▲','nabGreen')}{field('1-answer-4a',244,510,329,'1b Antwort 4 lang')}{text(571,514,30,'/')}{text(593,514,25,'▲','nabGreen')}{field('1-answer-4b',617,510,328,'1b Antwort 4 kurz')}
 {check('1a',1008,548,{'1-q2':'Woher','1-q3':'wer','1-q4':'Wie'})}
 {text(166,561,820,'b  Ordnen Sie die passenden Antworten in a zu.','nabTitle')}
 {text(202,597,740,'Das ist Frau Burgos. | Gut, danke. Und Ihnen? | Aus Spanien. | Das ist Anna Burgos. | Ich heiße','nabBank nabP9BankFirst')}{text(202,622,630,'Miguel. | Ich komme aus Spanien. | Mein Name ist Miguel Munoz. | Danke, gut.','nabBank nabP9BankSecond')}
 {check('1b',1008,651,{'1-answer-1':'Ich heiße Miguel','1-answer-2a':'Aus Spanien','1-answer-2b':'Ich komme aus Spanien','1-answer-3a':'Das ist Frau Burgos','1-answer-3b':'Das ist Anna Burgos','1-answer-4a':'Gut, danke. Und Ihnen','1-answer-4b':'Danke, gut'})}
 {title('2',682,'Hören Sie und kreuzen Sie an.','','')}{listen('03',88,679,'2')}{listen('04',88,701,'2')}{listen('05',88,723,'2')}
 {text(198,724,650,'a  Woher kommt Frau Talipa?')}
 {choice('2-a','oesterreich',222,761,'2a Österreich')}{img('austria',257,756,48,32)}{text(312,761,200,'aus Österreich')}{choice('2-a','spanien',446,761,'2a Spanien')}{img('spain',480,756,48,32)}{text(535,761,180,'aus Spanien')}{choice('2-a','russland',663,761,'2a Russland')}{img('russia',697,756,48,32)}{text(751,761,190,'aus Russland')}
 {text(198,800,650,'b  Wie geht es Laura?')}{choice('2-b','sehrgut',222,840,'2b Sehr gut')}{img('verygood',251,831,60,27)}{text(312,838,170,'Sehr gut.')}{choice('2-b','gut',446,840,'2b Gut')}{img('good',475,831,28,27)}{text(507,838,100,'Gut.')}{choice('2-b','esgeht',663,840,'2b Es geht')}{img('okay',686,831,28,27)}{text(720,838,140,'Es geht.')}
 {text(198,879,650,'c  Welcher Name passt?')}{choice('2-c','alioscha',222,918,'2c Alioscha')}{text(250,918,180,'Alioscha')}{choice('2-c','aliosha',446,918,'2c Aliosha')}{text(475,918,180,'Aliosha')}{choice('2-c','aljoscha',663,918,'2c Aljoscha')}{text(687,918,180,'Aljoscha')}
 {text(806,825,189,'Zuerst lesen -\ndann hören','nabTipTitle')}{text(806,868,189,'1. Lesen Sie zuerst\n   die Fragen.\n2. Hören Sie dann.','nabTip')}
 {check('2',1008,947,{'2-a':'oesterreich','2-b':'esgeht','2-c':'aljoscha'})}
 <span className="nabP9HeaderRule" style={{left:645,top:1027,width:350}}/>{text(160,1008,800,'TRAINING: AUSSPRACHE','nabHeader')}{text(544,1013,400,'Satzmelodie','nabExample')}
 {title('1',1068,'Hören Sie und sprechen Sie nach.','','')}{listen('06',95,1072,'1')}
 {text(202,1111,435,'■  Wie heißt du? ↘\n▲  Ich heiße Paco. ↘  Und wer bist du? ↗\n■  Ich bin Nicole. ↘')}{save('au1',202,1173)}
 {title('2',1228,'Ergänzen Sie die Regel: ↗ oder ↘.','','')}
 <div className="nabRegelBox" style={{left:200,top:1262,width:355,height:105}}><div className="nabRegelLabel">REGEL</div></div>
 {text(230,1276,330,'Wie ist die Satzmelodie ...?','nabBold')}{scanText(230,1302,272,'bei Aussagen (Ich heiße Paco.):')}{arrow('au2-a',508,1302,'2 Aussagen')}{scanText(230,1327,262,'bei W-Fragen (Wie heißt du?):')}{arrow('au2-w',498,1327,'2 W-Fragen')}{scanText(230,1352,304,'bei Rückfragen (Und wer bist du?):')}{arrow('au2-r',540,1352,'2 Rückfragen')}
 {check('au2',1008,1390,{'au2-a':'down','au2-w':'down','au2-r':'up'})}
 <div className="nabNumber" style={{left:610,top:1068}}>3</div>{text(652,1068,390,'Hören Sie und ergänzen Sie ↘ oder ↗.\nSprechen Sie dann mit Ihrer Partnerin /\nIhrem Partner.','nabTitle')}{listen('07',565,1072,'1')}
 {text(648,1167,25,'■')}{scanText(672,1167,51,'Hallo.')}{arrow('au3-hallo',728,1165,'3 Hallo')}
 {text(648,1193,25,'▲')}{scanText(672,1193,100,'Hallo, Paco.')}{arrow('au3-paco',778,1191,'3 Hallo Paco')}{scanText(820,1193,137,'Wie geht es dir?')}{arrow('au3-dir',962,1191,'3 Wie geht es dir')}
 {text(648,1219,25,'■')}{scanText(672,1219,60,'Danke,')}{arrow('au3-danke',737,1217,'3 Danke')}{scanText(775,1219,35,'gut.')}{arrow('au3-gut',816,1217,'3 gut')}{scanText(855,1219,77,'Und dir?')}{arrow('au3-unddir',938,1217,'3 Und dir')}
 {check('au3',1008,1260,{'au3-hallo':'down','au3-paco':'down','au3-dir':'down','au3-danke':'down','au3-gut':'down','au3-unddir':'up'})}
 </>}
 {page==='10'&&<>
 {head('TEST')}
 {title('1',232,'Was passt zusammen? Ordnen Sie zu.','','Wörter')}
 {text(190,273,640,'Abend | Morgen | Auf | Guten | Nacht | Gute | Guten | Wiedersehen | Tag | Guten','nabBank')}
 {img('ink-tag',182,311,84,30)}<span className="nabP10Rule" style={{left:190,top:331,width:202}}/>{field('1-g1',413,313,208,'1 Gruß 1')}{field('1-g2',638,313,196,'1 Gruß 2')}{field('1-g3',190,340,202,'1 Gruß 3')}{field('1-g4',413,340,208,'1 Gruß 4')}
 {checkRule('1',202,355,()=>{const a=[1,2,3,4].map(n=>norm(v['1-g'+n]||''));return new Set(a).size===4&&['Guten Morgen','Guten Abend','Gute Nacht','Auf Wiedersehen'].every(s=>a.includes(norm(s)))},{'1-g1':'Guten Morgen|Guten Abend|Gute Nacht|Auf Wiedersehen','1-g2':'Guten Morgen|Guten Abend|Gute Nacht|Auf Wiedersehen','1-g3':'Guten Morgen|Guten Abend|Gute Nacht|Auf Wiedersehen','1-g4':'Guten Morgen|Guten Abend|Gute Nacht|Auf Wiedersehen'})}
 {text(910,345,140,'/ 4 Punkte','nabPoints')}{title('2',385,'Was ist richtig? Kreuzen Sie an.','','Wörter')}
 {text(190,422,25,'■')}{scanText(214,422,105,'Hallo, wer')}
 {img('ink-x',328,422,18,26)}<ChoiceInput className="nabRadio" type="radio" style={{left:330,top:427}} checked disabled readOnly aria-label="2 Beispiel bist"/>{text(352,422,65,'bist')}
 <ChoiceInput className="nabRadio" type="radio" style={{left:408,top:427}} disabled aria-label="2 Beispiel kommst"/>{scanText(432,422,123,'kommst    du?')}
 {text(190,448,25,'▲')}{text(214,448,45,'Ich')}{choice('2-1a','bin',266,448,'2 Ich bin')}{text(292,448,45,'bin')}{choice('2-1a','komme',343,448,'2 Ich komme')}{text(369,448,200,'komme    Max.')}
 {text(190,474,25,'■')}{text(214,474,96,'Und der')}{choice('2-1b','Familienname',308,474,'2 Familienname')}{text(334,474,200,'Familienname')}{choice('2-1b','Vorname',215,500,'2 Vorname')}{text(241,500,200,'Vorname?')}{text(190,528,280,'▲  Wachter.')}
 {choice('2-2a','Woher',602,419,'2 Woher')}{text(636,421,85,'Woher')}{choice('2-2a','Wie',727,419,'2 Wie')}{text(761,421,55,'Wie')}{text(825,421,180,'kommst du?')}
 {choice('2-2b','Aus',602,445,'2 Aus')}{text(636,448,50,'Aus')}{choice('2-2b','Aus dem',689,445,'2 Aus dem')}{text(723,448,114,'Aus dem')}{text(840,448,180,'Österreich.')}
 {text(575,474,82,'■  Und')}{choice('2-2c','was',663,471,'2 was')}{text(697,474,47,'was')}{choice('2-2c','wie',750,471,'2 wie')}{text(785,474,235,'wie  geht es dir?')}
 {choice('2-2d','Nein',602,497,'2 Nein')}{text(636,500,72,'Nein.')}{choice('2-2d','Sehr gut',710,497,'2 Sehr gut')}{text(744,500,200,'Sehr gut!')}
 {check('2',202,557,{'2-1a':'bin','2-1b':'Familienname','2-2a':'Woher','2-2b':'Aus','2-2c':'wie','2-2d':'Sehr gut'})}
 {text(910,543,140,'/ 6 Punkte','nabPoints')}{title('3',576,'Ergänzen Sie die Verben in der richtigen Form.','','Strukturen')}
 {text(194,615,25,'a')}{text(216,615,25,'■')}{text(239,615,39,'Wie')}{img('ink-heisst',272,613,46,28)}{text(320,615,200,'du? (heißen)')}
 {text(226,630,55,'▲  Ich')}{field('3-a1',285,627,110,'3a Ich Marie')}{text(401,630,180,'Marie. (heißen)')}
 {text(226,654,135,'■  Und woher')}{field('3-a2',368,651,100,'3a kommst du')}{text(474,654,100,'du?')}{text(250,678,180,'(kommen)')}{text(226,702,265,'▲  Aus der Schweiz.')}
 {text(202,736,130,'b  ■  Und wie')}{field('3-b',340,733,100,'3b heißen Sie')}{text(446,736,190,'Sie? (heißen)')}{text(226,760,300,'▲  Juana Weinrich.')}
 {text(635,606,100,'▲  Woher')}{field('3-c1',740,603,96,'3 Woher kommen Sie')}{text(843,606,210,'Sie? (kommen)')}
 {text(635,630,55,'■  Ich')}{field('3-c2',697,627,101,'3 Ich komme')}{text(805,630,240,'aus Deutschland.')}{text(660,654,190,'(kommen)')}
 {text(607,686,102,'c  ▲  Wer')}{field('3-d1',715,683,115,'3c bist du')}{text(837,686,190,'du? (sein)')}
 {text(635,710,55,'■  Ich')}{field('3-d2',697,707,107,'3c bin Paco')}{text(811,710,200,'Paco. (sein)')}
 {text(607,742,105,'d  ▲  Wer')}{field('3-e1',718,739,110,'3d ist das')}{text(834,742,190,'das? (sein)')}
 {text(635,766,191,'■  Frau Delgado. Sie')}{field('3-e2',835,763,115,'3d kommt aus Spanien')}{text(660,792,330,'aus Spanien. (kommen)')}
 {check('3',202,825,{'3-a1':'heiße','3-a2':'kommst','3-b':'heißen','3-c1':'kommen','3-c2':'komme','3-d1':'bist','3-d2':'bin','3-e1':'ist','3-e2':'kommt'})}
 {text(910,806,140,'/ 9 Punkte','nabPoints')}{title('4',842,'Ergänzen Sie.','','Kommunikation')}
 {text(198,883,25,'a')}{text(220,883,25,'■')}{img('ink-susan',229,879,229,31)}
 {text(220,909,25,'▲')}{field('4-response1',244,907,211,'4a Antwort 1')}{text(455,908,15,'.')}{img('good',463,902,28,27)}
 {text(244,935,43,'Und')}{field('4-dir',287,933,132,'4a dir')}{text(419,935,100,'? (du)')}
 {text(220,961,25,'■')}{field('4-response2',244,959,227,'4a Antwort 2')}{text(471,960,15,'.')}{img('good',481,952,28,27)}
 {text(607,878,25,'b')}{text(636,878,25,'■')}{text(660,878,310,'Guten Morgen Herr Bux,')}{field('4-question',660,904,267,'4b Frage')}{text(927,904,25,'?')}
 {text(636,930,25,'▲')}{field('4-response3',660,930,267,'4b Antwort 1')}{text(928,930,15,'.')}{img('bad',939,924,28,27)}
 {text(660,956,44,'Und')}{field('4-Ihnen',704,956,135,'4b Ihnen')}{text(839,956,100,'? (Sie)')}
 {text(636,982,25,'■')}{field('4-response4',660,982,172,'4b Antwort 2')}{text(833,982,15,'.')}{img('verygood',842,974,60,27)}
 {check('4',202,1034,{'4-dir':'dir','4-Ihnen':'Ihnen'})}
 {text(910,980,140,'/ 7 Punkte','nabPoints')}{title('5',1018,'Ordnen Sie und schreiben Sie Gespräche.','','Kommunikation')}
 {text(202,1059,665,'Hallo, ich heiße Oborowski. | Ich komme aus Italien, und du? | Ich heiße Johanna. |\nSind Sie Frau Rode? | Aus der Türkei. | Wie bitte? Obolanski? | Wie geht’s? | Nein,\nmein Name ist Koch. | Sehr gut. Und dir? | Ich bin Elisa, und du?','nabBank')}
 {text(201,1149,25,'■')}{img('ink-elisa',217,1143,163,28)}{text(201,1175,25,'▲')}{img('ink-johanna',218,1173,137,26)}
 {[2,3,4,5].map((n,i)=>{const x=i%2?750:445,y=i<2?1140:1207;return <div key={n}>{text(x-25,y,25,'■')}{field('5-'+n+'a',x,y-3,255,'5 Gespräch '+n+' erste Zeile')}{text(x-25,y+29,25,'▲','nabGreen')}{field('5-'+n+'b',x,y+26,255,'5 Gespräch '+n+' zweite Zeile')}</div>})}
 {checkRule('5',202,1271,()=>{const pairs=[['Hallo, ich heiße Oborowski.','Wie bitte? Obolanski?'],['Ich komme aus Italien, und du?','Aus der Türkei.'],['Sind Sie Frau Rode?','Nein, mein Name ist Koch.'],['Wie geht’s?','Sehr gut. Und dir?']].map(p=>p.map(norm).join('~'));const actual=[2,3,4,5].map(n=>[v['5-'+n+'a']||'',v['5-'+n+'b']||''].map(norm).join('~'));return new Set(actual).size===4&&actual.every(p=>pairs.includes(p))},{'5-2a':'Hallo, ich heiße Oborowski.|Ich komme aus Italien, und du?|Sind Sie Frau Rode?|Wie geht’s?','5-3a':'Hallo, ich heiße Oborowski.|Ich komme aus Italien, und du?|Sind Sie Frau Rode?|Wie geht’s?','5-4a':'Hallo, ich heiße Oborowski.|Ich komme aus Italien, und du?|Sind Sie Frau Rode?|Wie geht’s?','5-5a':'Hallo, ich heiße Oborowski.|Ich komme aus Italien, und du?|Sind Sie Frau Rode?|Wie geht’s?','5-2b':'Wie bitte? Obolanski?|Aus der Türkei.|Nein, mein Name ist Koch.|Sehr gut. Und dir?','5-3b':'Wie bitte? Obolanski?|Aus der Türkei.|Nein, mein Name ist Koch.|Sehr gut. Und dir?','5-4b':'Wie bitte? Obolanski?|Aus der Türkei.|Nein, mein Name ist Koch.|Sehr gut. Und dir?','5-5b':'Wie bitte? Obolanski?|Aus der Türkei.|Nein, mein Name ist Koch.|Sehr gut. Und dir?'})}
 {text(910,1271,140,'/ 8 Punkte','nabPoints')}<div className="nabScore" style={{left:202,top:1285}}><b>Wörter</b><b>Strukturen</b><b>Kommunikation</b>{[['0-5 Punkte','0-4 Punkte','0-7 Punkte'],['6-7 Punkte','5-7 Punkte','8-12 Punkte'],['8-10 Punkte','8-9 Punkte','13-15 Punkte']].map((row,r)=>row.map((label,c)=><div key={r+'-'+c}><i style={{background:['#d71a13','#edce09','#2c9d27'][r]}}/>{label}</div>))}</div>{text(480,1419,420,'www.hueber.de/menschen/lernen','nabSmall')}
 </>}
 {page==='11'&&<>
 {head('LERNWORTSCHATZ')}<div className="nabModule">1</div>
 {title('1',234,'Wie heißen die Wörter in Ihrer Sprache? Übersetzen Sie.','','')}
 {text(205,274,360,'Begrüßung und Abschied','nabBold')}
 {[
 ['Hallo',301],['Guten Morgen',377],['Guten Tag',403],['Guten Abend',453],['Gute Nacht',478],['Auf Wiedersehen',503],['Tschüs',553],['Ich heiße /',679],['Ich bin ...',705],['Mein Name ist ...',731],['Das ist ...',757],['Wer ...?',798],['Wie ...?',824],['Frau die, -en',896],['Herr der, -en',921],['Name der, -n',947],['Vorname der, -n',972],['Familienname',997]
 ].map(([s,y],i)=><div key={String(s)}>{text(i===8?217:205,Number(y),250,String(s))}{i!==8&&field('wort-l'+i,373,Number(y)+2,178,'1 Übersetzung '+s)}</div>)}
 {text(216,329,350,'A: auch: Servus / Grüß dich','nabSmall')}{text(216,354,350,'CH: auch: Hoi / Sali / Salü','nabSmall')}{text(216,429,350,'A: Grüß Gott / CH: Grüezi','nabSmall')}{text(216,531,350,'CH: Adieu','nabSmall')}{text(216,582,350,'A: Servus / Baba','nabSmall')}{text(216,607,350,'CH: Adieu / Ade / Adie','nabSmall')}
 {text(205,655,300,'Name','nabBold')}{text(205,869,300,'Personalien','nabBold')}{text(217,1022,250,'der, -n')}
 {text(582,274,300,'Herkunft','nabBold')}{text(582,426,300,'Länder','nabBold')}{text(582,578,300,'Befinden','nabBold')}{text(582,769,350,'Weitere wichtige Wörter','nabBold')}
 {[
 ['Woher ...?',301],['kommen aus ...',339],['aus ...',377],['Land das, ¨-er',452],['Deutschland',477],['Österreich',502],['Schweiz die',528],['Wie geht’s?',603],['sehr gut',642],['gut',668],['es geht',694],['nicht so gut',719],['Alphabet das, -e',794],['buchstabieren',832],['auch',870],['danke',896],['ja',921],['nein',947],['sehr',972],['und',997]
 ].map(([s,y],i)=><div key={String(s)}>{text(582,Number(y),230,String(s))}{field('wort-r'+i,725,Number(y)+2,193,'1 Übersetzung '+s)}</div>)}
 {[['hello',232,105],['greet',397,118],['how',589,104],['evening',750,115],['night',921,129],['bye',1104,115],['shake',1278,109]].map(([name,y,h],i)=><div key={String(name)}>{img('cartoon-'+name,941,Number(y),134,Number(h))}{field('bild-'+i,963,[344,519,693,867,1052,1225,1395][i],108,'1 Bildwort '+(i+1))}</div>)}
 <div className="nabP11Tip"><span>TIPP</span></div>{text(432,1048,180,'Lernen Sie Fragen\nund Antworten\nzusammen.','nabTip')}{img('ink-tip',590,1071,245,53)}{save('1',202,1100)}
 {title('2',1158,'Welche Wörter möchten Sie noch lernen? Notieren Sie.','','')}
 {Array.from({length:8},(_,i)=><div key={i} className="nabP11WritingRule" style={{left:205,top:1218+i*25,width:713}}/>)}{open('eigene-woerter',205,1194,713,200,'2 Weitere Wörter und Notizen')}{save('2',202,1410)}
 </>}
 {page==='11'?<>{text(958,1441,100,'elf  |  11','nabFooter')}{text(1040,1441,70,'Modul 1','nabFooter nabP11Module')}</>:page==='10'?<>{text(56,1442,70,'Modul 1','nabFooter nabP10Module')}{text(137,1442,170,'10  |  zehn','nabFooter')}</>:page==='9'?<>{text(936,1424,100,'neun  |  9','nabFooter')}{text(1034,1424,70,'Modul 1','nabFooter nabP9Module')}</>:page==='7'?<>{text(929,1440,130,'sieben  |  7','nabFooter')}{text(1030,1440,80,'Modul 1','nabFooter nabP7Module')}</>:<>{text(Number(page)%2?991:page==='6'||page==='8'?64:50,page==='6'?1443:page==='8'?1455:1485,80,'Modul 1','nabFooter')}{text(Number(page)%2?920:page==='6'?143:page==='8'?147:130,page==='6'?1443:page==='8'?1455:1485,500,page+'  |  '+({'6':'sechs','7':'sieben','8':'acht','9':'neun','10':'zehn','11':'elf'} as Record<string,string>)[page],'nabFooter')}</>}
 </div><audio ref={audio} className="nabPlayer" controls hidden aria-label="Originalaudio Arbeitsbuch"/></div>
}
