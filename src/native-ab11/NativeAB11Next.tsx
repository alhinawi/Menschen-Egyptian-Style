import {okf} from '../components/ok-fields';
import {ChoiceInput} from '../exercises/ChoiceInput';
import {CheckButton} from '../components/CheckButton';
import {PageImage} from '../components/PageImage';
import {usePageReset} from '../exercises/usePageReset';
import {LineMatching} from '../exercises/LineMatching';
import {scanData} from '../scan-data/registry';
import {useLayoutEffect,useRef,useState} from 'react';
import './native-ab11.css';
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('de').trim().replace(/[.,!?;:’']/g,'').replace(/\s+/g,' ');
function Words({text}:{text:string}){return <>{text.split(/(\s+)/).map((w,i)=>/\S/.test(w)?<span key={i} className="tapWord" role="button" tabIndex={0} data-phrase={text} data-word={w.replace(/^[.,!?„"()]+|[.,!?“"()]+$/g,'')}>{w}</span>:w)}</>}
export function NativeAB11Next({page}:{page:string}){
 const key='native-ab11-'+page, host=useRef<HTMLDivElement>(null);
 const audio=useRef<HTMLAudioElement>(null);const [,T]=useState('');
 const [scale,SS]=useState(1),[v,S]=useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}),[graded,G]=useState<Record<string,boolean>>({}),[active,A]=useState('');
 useLayoutEffect(()=>{const el=host.current;if(!el)return;const measure=()=>SS(Math.min(el.clientWidth/1075,el.clientHeight/1521));measure();document.fonts.ready.then(()=>T('fonts-ready'));const ro=new ResizeObserver(measure);ro.observe(el);return ()=>ro.disconnect()},[]);
 usePageReset(page,'native-ab11-'+page,()=>{S({});G({});A('')});
 const set=(id:string,value:string)=>{const n={...v,[id]:value};S(n);localStorage.setItem(key,JSON.stringify(n));const group=id.startsWith('stress-')?'ua1':id.startsWith('ua2')?'ua2':page==='7'&&id.startsWith('6-')?'6a':page==='9'&&id.startsWith('1-')?(id.startsWith('1-q')?'1a':'1b'):id.startsWith('mark-')?id.split('-')[1]:id.split('-')[0];G(prev=>{const next={...prev};delete next[group];return next})};
 const py=(y:number)=>page==='16'?(()=>{const a=[[0,0],[234,234],[418,400],[458,436],[630,575],[790,703],[1135,996],[1412,1260],[1521,1369]];let i=1;while(i<a.length-1&&y>a[i][0])i++;const [x0,y0]=a[i-1],[x1,y1]=a[i];return y0+(y-x0)*(y1-y0)/(x1-x0)})():page==='17'?y*.94+5:page==='18'?y:page==='12'?y*.93:page==='13'?y*.94:page==='15'?y*.94:page==='19'?y*.94:y;
 const text=(x:number,y:number,w:number,s:string,cls='')=><div className={'nabText '+cls} style={{left:x,top:cls==='nabFooter'?y:py(y),width:w}}><Words text={s}/></div>;
 const img=(name:string,x:number,y:number,w:number,h:number)=><PageImage className={'nabArt '+(page==='13'&&name==='pronouns'?'nabPronouns':'')} src={`assets/native-ab11/p${page}-${name}.png`} alt={'Originalabbildung '+name} style={{left:x,top:py(y),width:w,height:h}}/>;
 const field=(id:string,x:number,y:number,w:number,label:string,cls='')=>{const measure=document.createElement('canvas').getContext('2d');if(measure)measure.font="22px 'Times New Roman'";const measured=measure?.measureText(v[id]||'').width||0;const fontSize=measured>w-6?Math.max(12,22*(w-6)/measured):22;const mark=(v['mark-'+id]||'').split(':').map(Number);let gradient='none';if(mark.length===2){const ctx=document.createElement('canvas').getContext('2d');if(ctx){ctx.font="22px 'Times New Roman'";const start=3+ctx.measureText((v[id]||'').slice(0,mark[0])).width,end=3+ctx.measureText((v[id]||'').slice(0,mark[1])).width;gradient=`linear-gradient(to right, transparent ${start}px, #ffea54 ${start}px, #ffea54 ${end}px, transparent ${end}px)`}}return <ChoiceInput className={'nabInput '+cls+(' nabEnding')} style={{left:x,top:py(y),width:w,'--ending-mark':gradient,'--native-input-size':fontSize+'px'} as React.CSSProperties} aria-label={label} title={id.startsWith('10-')?'Endung markieren: Buchstaben im Eingabefeld auswählen':undefined} data-native-field={id} value={v[id]||''} onChange={e=>set(id,e.target.value)} onSelect={e=>{{const t=e.currentTarget;if(t.selectionStart!==t.selectionEnd)set('mark-'+id,t.selectionStart+':'+t.selectionEnd)}}}/>};
 const open=(id:string,x:number,y:number,w:number,h:number,label:string)=><textarea className="nabInput nabOpen" style={{left:x,top:py(y),width:w,height:h,'--native-open-height':h+'px'} as React.CSSProperties} aria-label={label} data-native-field={id} value={v[id]||''} onChange={e=>set(id,e.target.value)}/>;
 const choice=(id:string,value:string,x:number,y:number,label:string)=><ChoiceInput type="radio" data-value={value} data-native-radio={page==='15'&&id==='ua2'?(value==='fixed'?'ua2-r1':'ua2-r2'):undefined} className="nabRadio" style={{left:x,top:py(y)}} name={key+'-'+id} aria-label={label} checked={id.startsWith('example')?value==='yes':v[id]===value} disabled={id.startsWith('example')} onChange={()=>set(id,value)}/>;
 const listen=(n:string,x:number,y:number,t?:string)=><button data-audio-src={'assets/ab-cd1-track'+n.padStart(2,'0')+'.mp3'} className="nabListen" data-task={t} style={{left:x,top:py(y)}} aria-label={'Originalaudio 1 '+n} onClick={()=>{T(n);if(audio.current){audio.current.src='assets/ab-cd1-track'+n.padStart(2,'0')+'.mp3';audio.current.play().catch(()=>{})}}}>▶ 1 {n}</button>;
 const checkRule=(id:string,x:number,y:number,validate:()=>boolean,oks?:()=>string)=><div className="nabCheck" style={{left:x,top:py(y)}} data-native-task={id} data-ok-fields={id in graded&&oks?oks():undefined}><CheckButton onClick={()=>G({...graded,[id]:validate()})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const check=(id:string,x:number,y:number,answers:Record<string,string>)=><div className="nabCheck" style={{left:x,top:py(y)}} data-native-task={id} data-ok-fields={okf(id in graded,answers,v,norm)}><CheckButton answers={answers} onClick={()=>G({...graded,[id]:Object.entries(answers).every(([k,a])=>a.split('|').some(s=>norm(s)===norm(v[k]||'')))})}></CheckButton><output aria-live="polite">{id in graded?(graded[id]?'✓ Richtig!':'Noch einmal'):''}</output></div>;
 const title=(n:string,y:number,s:string,kb:string,side='Strukturen')=><>{text(130,y+7,40,kb,'nabKB')}<div className="nabNumber" style={{left:170,top:py(y)}}>{n}</div>{text(212,y,810,s,'nabTitle')}<div className="nabSide" style={{left:141,top:py(y+45)}}>{side}</div></>;
 const head=(s:string)=><>{text(160,142,750,s,'nabHeader')}<div className="nabHeaderLine"/></>;
 const data=scanData['ab-a11:'+page];
 const endingStyle=(id:string)=>{const m=(v['mark-'+id]||'').split(':').map(Number),ctx=document.createElement('canvas').getContext('2d');if(m.length!==2||!ctx)return {};ctx.font="20px 'Times New Roman'";const a=4+ctx.measureText((v[id]||'').slice(0,m[0])).width,b=4+ctx.measureText((v[id]||'').slice(0,m[1])).width;return {backgroundImage:`linear-gradient(to right,transparent ${a}px,#fff066 ${a}px,#fff066 ${b}px,transparent ${b}px)`}};
 const keyAnswers=(group:string)=>Object.fromEntries(data.fields.filter(f=>f.group===group&&f.answer!==undefined&&f.kind!=='radio').map(f=>[f.id,f.answer!]));
 const checkGroup=(group:string,x:number,y:number)=>check(group,x,y,keyAnswers(group));
 const match=(id:string,left:string[],right:string[],x:number,y:number,rx:number,gap:number,example?:[number,number])=><LineMatching id={id} left={left} right={right} values={v} onMatch={set} leftX={x} rightX={page==='12'&&id==='u2'?550:rx} leftWidth={page==='12'&&id==='u2'?255:id==='lesen1'?260:230} rightWidth={440} {...(page==='15'&&id==='lesen1'?{fontSize:19,leftDotXs:[373,393,359,438,368,381],rightDotXs:[530,530,530,530,530,530]}:page==='12'&&id==='u2'?{fontSize:19,leftDotXs:[365,443,390,386,412],rightDotXs:[585,585,585,585,585]}:{})} ys={left.map((_,i)=>py(y+i*gap))} rightYs={right.map((_,i)=>py(y+i*gap))} example={example}/>;
 const multi=(id:string,x:number,y:number,w:number,h:number,label:string)=>open(id,x,y,w,h,label);
 return <div className="nativeAB11 nativeAB11Next" ref={host} data-native-ab11-page={page}><div className="nabCanvas" style={{transform:`translate(-50%,-50%) scale(${scale})`}}>
 {page==='12'&&<>
 {img('banner',55,107,330,79)}<div className="nabBanner" style={{left:385,top:107,width:613,height:79}}/>{text(473,128,520,'Ich bin Journalistin.','nabCoverTitle')}
 {title('1',264,'Berufe','KB 2b','Wörter')}{text(171,304,600,'a  Ordnen Sie zu.','nabTitle')}{text(209,344,504,'Architektin | Ärztin | Lehrer | Schauspieler | Sekretärin | Verkäufer','nabBank')}
 {[['architect',202,94],['teacher',342,94],['actor',482,94],['seller',622,94],['secretary',762,87],['doctor',902,94]].map(([name,x,w],i)=><div key={String(name)}>{img(String(name),Number(x),387,Number(w),80)}{i===0?img('ink-architect',202,475,97,23):field('u1a-'+(i+1),Number(x),476,105,'1a Foto '+(i+1))}</div>)}
 {checkGroup('u1a',1045,476)}
 {img('globe',121,525,33,34)}{text(171,521,850,'b  Wie heißen die Berufe auf Deutsch und in Ihrer Sprache? Ergänzen und vergleichen Sie.','nabTitle')}
 <div className="nabForeignTable" style={{left:208,top:py(562),width:795}}><b>Deutsch</b><b>Englisch</b><b>Meine Sprache oder andere Sprachen</b>{['IT specialist','journalist','architect','student','secretary'].map((label,i)=><div className="nabForeignRow" key={i}>{i===0?<span><PageImage className="nabP12IT" src="assets/native-ab11/p12-ink-it.png" alt="IT-Spezialist"/></span>:<ChoiceInput aria-label={'1b Deutsch '+(label||'eigener Beruf')} data-native-field={i<5?'u1b-'+label:'u1b-own'} value={v[i<5?'u1b-'+label:'u1b-own']||''} onChange={e=>set(i<5?'u1b-'+label:'u1b-own',e.target.value)}/>}<span>{label}</span><ChoiceInput aria-label={'1b meine Sprache '+i} value={v['own-language-'+i]||''} onChange={e=>set('own-language-'+i,e.target.value)}/></div>)}</div>
 {checkGroup('u1b',1045,750)}
 {title('2',817,'Ordnen Sie zu.','KB 2c')}
 {match('u2',['a  Ich arbeite als','b  Frau Stern arbeitet bei','c  Katharina hat','d  Peter macht','e  Herr Wagner ist'],['Siemens.','eine Ausbildung als Mechatroniker bei Airbus.','einen Job als Kellnerin.','Ingenieur von Beruf.','Friseurin.'],209,864,590,27.5,[0,4])}
 {check('u2',1045,980,{'u2-1':'0','u2-2':'2','u2-3':'1','u2-4':'3'})}
 {title('3',1034,'Ordnen Sie zu.','KB 2c','Wörter')}{text(209,1074,326,'arbeite | habe | mache | mache | bin | bin','nabBank')}{text(209,1122,450,'Was machst du beruflich?')}
 {text(209,1152,75,'a  Ich')}{img('ink-mache',265,1159,49,21)}{text(316,1152,260,'eine Ausbildung als')}{text(232,1178,300,'Krankenschwester.')}
 {text(209,1207,56,'b  Ich')}{field('u3-b',270,1204,104,'3b bin')}{text(380,1207,170,'Schülerin.')}
 {text(209,1237,56,'c  Ich')}{field('u3-c',270,1234,104,'3c bin')}{text(380,1237,230,'Historikerin von Beruf.')}
 {text(607,1152,56,'d  Ich')}{field('u3-d',669,1149,104,'3d mache')}{text(779,1152,260,'ein Praktikum bei Vestas.')}
 {text(607,1182,56,'e  Ich')}{field('u3-e',669,1179,104,'3e arbeite')}{text(779,1182,230,'als Journalistin.')}
 {text(607,1212,56,'f  Ich')}{field('u3-f',669,1209,104,'3f habe')}{text(779,1212,260,'einen Job als Verkäufer.')}
 {checkGroup('u3',1045,1210)}
 {title('4',1300,'Ordnen Sie zu.','KB 3a','Wörter')}{text(209,1337,616,'geschieden | leben | Single | verheiratet | nicht verheiratet | zwei Kinder','nabBank')}
 {img('status',644,1355,455,96)}
 {text(209,1376,220,'a  Stefan und Tanja sind')}{img('ink-status',429,1381,88,22)}{text(209,1405,123,'b  Sie haben')}{field('u4-b',327,1402,266,'4b Kinder')}
 {text(209,1435,230,'c  Maike und Martin sind')}{field('u4-c',442,1432,192,'4c Familienstand')}
 {text(209,1465,133,'d  Maria ist')}{field('u4-d',323,1462,112,'4d Familienstand')}
 {text(209,1494,226,'e  Tom und Klara sind')}{field('u4-e1',434,1490,230,'4e Familienstand')}{text(670,1494,90,', aber sie')}{field('u4-e2',746,1490,150,'4e leben')}{text(909,1494,155,'zusammen.')}
 {checkGroup('u4',1045,1490)}
 </>}
 {page==='13'&&<>
 {head('BASISTRAINING')}<div className="nabModule">2</div>
 {title('5',239,'Alles falsch. Was ist richtig?','KB 3b')}{img('couple',202,285,128,184)}
 {text(344,291,120,'Sandra und\nStefan,\nDeutschland,\nSingles, leben\nzusammen,\nSabine:\nKellnerin,\nMichael: bei\nSany','nabSmall')}
 {text(478,298,520,'Das sind Sabine und Michael. Sie kommen aus Österreich. Sie sind verheiratet. Sie leben allein. Sabine arbeitet als Verkäuferin und Michael arbeitet bei Telespeak.','nabWrap nabP13Reading')}
 {text(478,388,250,'Falsch','nabBold')}{text(748,388,250,'Richtig','nabBold')}{img('ink-falsch',476,415,250,48)}{img('ink-richtig',746,415,209,23)}
 <div className="nabP13WritingRule" style={{left:748,top:436,width:249}}/>{multi('u5-r2',748,428,249,34,'5 Weitere Korrektur')}{checkGroup('u5',1008,462)}
 {title('6',520,'Ordnen Sie zu.','KB 3b','Wörter')}{text(264,555,170,'ich | er | sie | wir | sie','nabBank')}
 {img('pronoun1',202,563,90,135)}{img('pronoun2',342,614,116,128)}{img('pronoun3',486,521,121,118)}{img('pronoun4',626,583,121,143)}{img('pronoun5',798,595,184,157)}
 {field('u6-1',235,613,46,'6 Bild 1')}{img('ink-er',382,614,32,25)}{field('u6-3',522,553,44,'6 Bild 3')}{field('u6-4',663,634,51,'6 Bild 4')}{field('u6-5',847,618,50,'6 Bild 5')}
 {checkGroup('u6',1008,720)}
 {title('7',764,'Was ist richtig? Kreuzen Sie an.','KB 3b')}
 {text(209,804,355,'a  Svenja und Torben sind verheiratet.','nabP13ExampleA')}<ChoiceInput className="nabRadio" type="radio" disabled checked readOnly aria-label="7a Beispiel Sie" style={{left:564,top:py(805)}}/>{text(589,804,45,'Sie')}<ChoiceInput className="nabRadio" type="radio" disabled aria-label="7a Beispiel Ich" style={{left:638,top:py(805)}}/>{text(663,804,45,'Ich')}{text(714,804,300,'haben keine Kinder.')}
 {text(209,834,240,'b  Herr Peters lebt allein.')}{choice('u7-b','Er',451,830,'7b Er')}{text(477,834,40,'Er')}{choice('u7-b','Sie',519,830,'7b Sie')}{text(546,834,280,'Sie   ist geschieden.')}
 {text(209,864,210,'c  Melanie ist Single.')}{choice('u7-c','Sie',414,860,'7c Sie')}{text(442,864,42,'Sie')}{choice('u7-c','Ich',488,860,'7c Ich')}{text(516,864,270,'Ich   lebt allein.')}
 {text(209,894,235,'d  Ich habe zwei Kinder.')}{choice('u7-d','Sie',441,890,'7d Sie')}{text(468,894,42,'Sie')}{choice('u7-d','Er',516,890,'7d Er')}{text(543,894,330,'Er   heißen Finn und Mika.')}
 {check('u7',202,928,{'u7-b':'Er','u7-c':'Sie','u7-d':'Sie'})}
 {title('8',952,'Ergänzen Sie und markieren Sie die Endungen.','KB 3d','Strukturen entdecken')}
 <div className="nabConjugation" style={{left:209,top:py(992)}}><b/><>{['machen','leben','wohnen','arbeiten','haben','sein'].map(s=><b key={s}>{s}</b>)}</>{['ich','du','er/sie','wir','ihr','sie/Sie'].map((s,r)=><div className="nabConjRow" key={s}><span>{s}</span>{['machen','leben','wohnen','arbeiten','haben','sein'].map((verb,c)=>{const given=({ '0-0':'mache','1-3':'arbeitest','1-4':'hast','2-0':'macht','2-3':'arbeitet','2-4':'hat','2-5':'ist','3-1':'leben','4-2':'wohnt','5-2':'wohnen','5-5':'sind'} as Record<string,string>)[r+'-'+c],id='u8-'+['ich','du','ersie','wir','ihr','sieSie'][r]+'-'+verb;return given?<span key={verb}>{page==='13'&& !['ist','sind'].includes(given)?<>{given.slice(0,-(given==='arbeitest'?3:given==='arbeitet'||given.endsWith('en')||given.endsWith('st')?2:1))}<mark>{given.slice(-(given==='arbeitest'?3:given==='arbeitet'||given.endsWith('en')||given.endsWith('st')?2:1))}</mark></>:given}</span>:<ChoiceInput key={verb} data-native-field={id} aria-label={'8 '+s+' '+verb} value={v[id]||''} onChange={e=>set(id,e.target.value)} onSelect={e=>{const t=e.currentTarget;if(t.selectionStart!==t.selectionEnd)set('mark-'+id,t.selectionStart+':'+t.selectionEnd)}} style={endingStyle(id)} className={v['mark-'+id]?'hasEnding':''}/>})}</div>)}</div>
 {checkGroup('u8',1008,1160)}
 {title('9',1260,'Ergänzen Sie die Verben in der richtigen Form.','KB 3d')}
 {text(209,1303,65,'a  Was')}{img('ink-machst',271,1305,52,22)}{text(325,1303,400,'(machen) du beruflich?')}
 {text(209,1331,53,'b  Ich')}{field('u9-b1',268,1328,110,'9b sein')}{text(384,1331,200,'(sein) Studentin und')}{field('u9-b2',592,1328,110,'9b haben')}{text(709,1331,350,'(haben) einen Job als Verkäuferin.')}
 {text(209,1359,51,'c  Wo')}{field('u9-c',268,1356,110,'9c wohnen')}{text(384,1359,410,'(wohnen) ihr?')}
 {text(209,1387,56,'d  Wir')}{field('u9-d',268,1384,110,'9d wohnen')}{text(384,1387,500,'(wohnen) in Dortmund.')}
 {text(209,1415,56,'e  Wir')}{field('u9-e1',268,1412,110,'9e leben')}{text(384,1415,236,'(leben) zusammen und')}{field('u9-e2',628,1412,110,'9e haben')}{text(744,1415,290,'(haben) ein Kind.')}
 {text(209,1443,56,'f  Wer')}{field('u9-f1',278,1440,110,'9f sein 1')}{text(394,1443,215,'(sein) das? - Das')}{field('u9-f2',611,1440,110,'9f sein 2')}{text(728,1443,330,'(sein) Joachim und Philipp.')}
 {text(209,1471,169,'g  Niklas und Felix')}{field('u9-g',385,1468,110,'9g arbeiten')}{text(502,1471,390,'(arbeiten) bei Hansebek.')}
 {checkGroup('u9',1008,1395)}
 </>}
 {page==='14'&&<>
 {head('BASISTRAINING')}
 {title('10',230,'Markieren Sie und notieren Sie die Zahlen.','KB 4','Wörter')}
 <div className="nabNumberSnake" style={{left:202,top:273,width:780}}>{['neunzehn','fünfundachtzig','zwanzig','sechsunddreißig','acht','drei','siebenundsiebzig','sechzehn','neun','dreiundzwanzig'].map((s,i)=><span key={s}><button className={i===0||v['number-'+i]?'marked':''} onClick={()=>set('number-'+i,v['number-'+i]?'':'true')} aria-label={'10 Zahl markieren '+s}>{s}</button>{i===5?<br/>:null}</span>)}</div>
 {img('ink-19',201,327,31,20)}{field('u10-zahlen',232,321,483,'10 Zahlen notieren')}{checkGroup('u10',1008,320)}
 {title('11',410,'Wie ist die Telefonnummer? Hören Sie und kreuzen Sie an.','KB 4','Wörter')}{listen('08',112,449,'11')}
 {['030 / 52 79 91 36','0171 / 85 67 03 25','06391 / 32 44 67','08233 / 25 38 57'].map((s,i)=><div key={s}>{text(202,449+i*25,24,String.fromCharCode(97+i))}{choice('u11-'+i,'l',227,448+i*25,'11'+String.fromCharCode(97+i)+' links')}{text(252,449+i*25,210,s)}{choice('u11-'+i,'r',424,448+i*25,'11'+String.fromCharCode(97+i)+' rechts')}{text(448,449+i*25,250,['030 / 52 79 91 63','0171 / 58 67 02 25','06391 / 32 44 57','08233 / 52 36 59'][i])}</div>)}
 {check('u11',1008,525,{'u11-0':'r','u11-1':'l','u11-2':'r','u11-3':'r'})}
 {title('12',612,'Rechenaufgaben','KB 5','Wörter')}{text(171,650,790,'a  Lesen Sie laut und ergänzen Sie.','nabTitle')}{text(705,599,211,'Fünfzehn und\nsiebenunddreißig\nist ...','nabSpeech')}
 {['fünfzehn + siebenunddreißig','sechsundfünfzig + acht','dreiunddreißig + neun','fünfundzwanzig + siebenundsechzig'].map((s,i)=><div key={s}>{text(202,689+i*25,420,String.fromCharCode(97+i)+'  '+s+' =')}{field('u12-'+String.fromCharCode(97+i),[503,444,447,565][i],689+i*25,[270,329,326,208][i],'12'+String.fromCharCode(97+i)+' Ergebnis')}</div>)}
 {checkGroup('u12',1008,764)}
 {text(171,813,835,'b  Schreiben Sie eigene Aufgaben wie in a und tauschen Sie mit Ihrer Partnerin /\nIhrem Partner.','nabTitle')}{img('partner',109,813,42,31)}{multi('eigene-aufgaben',202,872,715,36,'12b eigene Rechenaufgaben')}
 {title('13',927,'Lesen Sie das Porträt und beantworten Sie die Fragen.','KB 7','Lesen')}
 {text(210,970,584,'Ich heiße Marie Durant und komme aus Luxemburg. Momentan lebe ich\nin Heidelberg. Ich arbeite hier als Journalistin. Ich bin nicht verheiratet,\naber ich lebe mit meinem Partner zusammen. Er heißt Steven und ist\nzurzeit arbeitslos. Wir haben ein Kind. Julie ist jetzt schon 3 Jahre alt.','nabWrap nabReading')}{img('marie',810,947,176,156)}
 {['Was ist Marie Durant von Beruf?','Was macht Steven beruflich?','Sind Marie und Steven verheiratet?','Marie und Steven haben zwei Kinder.','Wo wohnen Marie und Steven?','Wie alt ist Julie?'].map((s,i)=>{const x=[522,501,548,563,514,389][i],y=1120+i*25;return <div key={s}>{text(209,y,420,String.fromCharCode(97+i)+'  '+s,'nabP14Question')}{i===2||i===3?img('ink-nein'+(i===2?'1':'2'),x,y+4,36,21):null}{field('u13-'+String.fromCharCode(97+i),x+(i===2||i===3?43:0),y-3,939-x-(i===2||i===3?43:0),'13'+String.fromCharCode(97+i)+' Antwort')}</div>})}
 {checkGroup('u13',1008,1242)}
 </>}
 {page==='15'&&<>
 {head('TRAINING: LESEN')}<div className="nabModule">2</div>
 {title('1',246,'Angaben zur Person. Was passt zusammen? Verbinden Sie.','','')}
 {match('lesen1',['Was studieren Sie?','Sind Sie verheiratet?','Wie alt sind Sie?','Was machen Sie beruflich?','Wie heißen Sie?','Woher kommen Sie?'],['Alter','Herkunft','Ausbildung','Familienstand','Name','Beruf'],192,289,496,27,[0,2])}
 {check('lesen1',1008,408,{'lesen1-1':'3','lesen1-2':'0','lesen1-3':'5','lesen1-4':'4','lesen1-5':'1'})}
 {title('2',488,'Lesen Sie die Texte und ergänzen Sie die Steckbriefe.','','')}
 {['j','f'].map((prefix,i)=>{const x=178+i*300;return <div key={prefix}><div className={'nabProfile '+(i?'yellow':'')} style={{left:x,top:py(529),width:263,height:240}}><div>STECKBRIEF</div></div>{['Name','Alter','Herkunft','Ausbildung','Beruf','Arbeitgeber','Familienstand','Kinder'].map((s,r)=>{const yy=568+r*25,given=prefix==='j'?({'Name':'Julia','Ausbildung':'studiert Medizin','Beruf':'Studentin'} as Record<string,string>)[s]:({'Ausbildung':'Studium','Kinder':'keine'} as Record<string,string>)[s],id='u2-'+prefix+'-'+({'Name':'name','Alter':'alter','Herkunft':'herkunft','Ausbildung':'ausbildung','Beruf':'beruf','Arbeitgeber':'arb','Familienstand':'fam','Kinder':'kind'} as Record<string,string>)[s];return <div key={s}>{text(x+20,yy,140,s+':','nabSmall')}{given?<><div className="nabProfileGivenRule" style={{left:x+(s==='Ausbildung'?113:s==='Beruf'?73:s==='Kinder'?77:72),top:py(yy+21),width:s==='Ausbildung'?122:s==='Beruf'?158:s==='Kinder'?70:160}}/>{img('ink-'+(prefix==='j'?(s==='Name'?'j-name':s==='Ausbildung'?'j-study':'j-job'):(s==='Ausbildung'?'f-study':'f-none')),x+(s==='Ausbildung'?118:72),yy+1,s==='Ausbildung'?121:s==='Beruf'?74:53,25)}</>:s==='Arbeitgeber'&&prefix==='j'?<>{field('u2-j-arb1',x+110,yy-3,67,'2 Julia Arbeitgeber 1')}{text(x+178,yy,10,'/')}{field('u2-j-arb2',x+191,yy-3,64,'2 Julia Arbeitgeber 2')}</>:field(id,x+({Name:72,Alter:66,Herkunft:97,Beruf:75,Familienstand:145,Kinder:79}[s]||110),yy-3,({Name:160,Alter:166,Herkunft:135,Beruf:157,Familienstand:100,Kinder:76}[s]||145),'2 '+prefix+' '+s)}</div>})}</div>})}
 {text(805,484,180,'Lesen Sie zuerst\ndie Aufgabe genau.\nMarkieren Sie\ndann die wichtigen\nStellen im Text.','nabTip')}
 {text(197,811,25,'1')}<div className="nabReading nabReadingJulia" style={{left:232,top:py(811),width:650}}><div>Das ist <mark>Julia</mark>. Sie ist 24 Jahre alt und <mark>studiert Medizin</mark> an der Universität in</div><div>München. Aber sie kommt aus <mark>England</mark>. Julia ist mit Frank verheiratet. Sie</div><div>haben keine Kinder.</div></div>{img('julia',895,748,96,125)}
 {text(197,914,25,'2')}<div className="nabReading nabReadingFrank" style={{left:232,top:py(914),width:690}}><div>Frank ist 28 Jahre alt und kommt aus Österreich. Er ist mit Julia verheiratet</div><div>und arbeitet als Ingenieur bei BMW. Jetzt lebt er schon zwei Jahre in München.</div></div>{img('frank',939,908,89,116)}
 {checkGroup('u2',1008,978)}
 {text(160,1035,520,'TRAINING: AUSSPRACHE','nabHeader')}{text(543,1045,280,'Wortakzent','nabExample')}
 {title('1',1109,'Welche Silbe ist betont? Hören Sie und markieren Sie den Wortakzent.','','')}{listen('09',112,1113,'1')}
 <div className="nabStress" style={{left:202,top:py(1152),width:730}}>{['Student','Journalist','Ingenieur','Schauspieler','Arzt','Lehrer','Verkäufer','Kellner','Friseur','Schüler','Krankenschwester'].map((word,i)=><span key={word}><button onClick={()=>A(active===word?'':word)} aria-label={'Wortakzent '+word} className={active===word?'isActive':''}>{word.split('').map((char,j)=><span key={j} className={v['stress-'+word]===''+j||(word==='Student'&&j===4)?'stressMark':''}>{char}</span>)}</button>{i===6?<> -<br/></>:i<10?' - ':''}</span>)}</div>
 {page==='15'&&['Student','Journalist','Ingenieur','Schauspieler','Arzt','Lehrer','Verkäufer','Kellner','Friseur','Schüler','Krankenschwester'].includes(active)&&<div className="nabStressChooser" style={{left:202,top:py(1055),width:800}}><b>Betonten Vokal wählen: {active}</b><button aria-label="Wortakzent schließen" onClick={()=>A('')}>×</button><div>{active.split('').map((c,j)=><button key={j} data-stress-letter={active+'-'+j} onClick={()=>{set('stress-'+active,''+j);A('')}}>{c}</button>)}</div></div>}
 {checkRule('ua1',1008,1180,()=>Object.entries({Student:[4],Journalist:[7],Ingenieur:[6,7],Schauspieler:[3,4],Arzt:[0],Lehrer:[1],Verkäufer:[4,5],Kellner:[1],Friseur:[4,5],Schüler:[3],Krankenschwester:[2]}).every(([word,letters])=>letters.includes(Number(v['stress-'+word]??-1))),()=>Object.entries({Student:[4],Journalist:[7],Ingenieur:[6,7],Schauspieler:[3,4],Arzt:[0],Lehrer:[1],Verkäufer:[4,5],Kellner:[1],Friseur:[4,5],Schüler:[3],Krankenschwester:[2]}).filter(([word,letters])=>v['stress-'+word]!==undefined&&v['stress-'+word]!==''&&letters.includes(Number(v['stress-'+word]))).map(([word])=>'stress-'+word).join(','))}
 {title('2',1244,'Ordnen Sie die Wörter aus 1 zu und kreuzen Sie dann an: Was ist richtig?','','')}
 <div className="nabStressTable" style={{left:202,top:py(1285),width:536,height:125}}>{['Silbe 1   ▰ ▱ ▱','Silbe 2   ▱ ▰ ▱','letzte Silbe   ▱ ▱ ▰'].map((s,i)=><div key={s}><b>{s}</b><span className="nabExample">{i<2?<PageImage src={'assets/native-ab11/p15-ink-'+(i===0?'arzt':'student')+'.png'} alt={i===0?'Arzt':'Student'} style={{width:i===0?47:64,height:26}}/>:null}</span><div className="nabStressSelected">{(v['ua2-s'+(i+1)]||'').split(',').filter(Boolean).map(w=><button key={w} aria-label={'Entfernen '+w} onClick={()=>set('ua2-s'+(i+1),(v['ua2-s'+(i+1)]||'').split(',').filter(t=>t!==w).join(','))}>{w}</button>)}</div><select data-native-field={'ua2-s'+(i+1)} aria-label={'Wort hinzufügen '+s} value="" onChange={e=>{if(e.target.value)set('ua2-s'+(i+1),[...(v['ua2-s'+(i+1)]||'').split(',').filter(Boolean),e.target.value].join(','))}}><option value="">+ Wort wählen</option>{['Schauspieler','Lehrer','Kellner','Schüler','Krankenschwester','Verkäufer','Friseur','Journalist','Ingenieur'].filter(w=>![1,2,3].some(n=>(v['ua2-s'+n]||'').split(',').includes(w))).map(w=><option key={w} value={w}>{w}</option>)}</select></div>)}</div>
 {text(801,1288,226,'Der Wortakzent ist','nabBold nabSmall')}{choice('ua2','fixed',806,1311,'Wortakzent immer auf Silbe 2')}{text(829,1314,210,'immer auf Silbe 2.','nabSmall')}{choice('ua2','flexibel',806,1337,'Wortakzent flexibel')}{text(829,1340,225,'flexibel. Den richtigen\nWortakzent findet man\nim Wörterbuch.','nabSmall')}
 {checkRule('ua2',1008,1375,()=>{const expected=[['Schauspieler','Lehrer','Kellner','Schüler','Krankenschwester'],['Verkäufer','Friseur'],['Journalist','Ingenieur']];return expected.every((list,i)=>{const actual=(v['ua2-s'+(i+1)]||'').split(/[,;\n]+/).map(norm).filter(Boolean);return actual.length===list.length&&list.every(w=>actual.includes(norm(w)))})&&v.ua2==='flexibel'})}
 {title('3',1447,'Hören Sie die Berufe aus 1 noch einmal und sprechen Sie nach.','','')}{text(212,1478,760,'Achten Sie auf den Wortakzent.','nabTitle')}{listen('10',112,1451,'3')}
 </>}
 {page==='16'&&<>
 {head('TEST')}{[[389,'6'],[541,'4'],[668,'4'],[944,'8'],[1227,'5']].map(([y,n])=><div className="nabTestPoints" style={{top:Number(y)}} key={n+'-'+y}>_ / {n} Punkte</div>)}
 {title('1',234,'Ordnen Sie zu.','','Wörter')}{text(190,274,555,'Alter | Wohnort | Beruf | Herkunft | Name | Arbeitgeber | Familienstand','nabBank')}
 {['Name','Wohnort','Herkunft','Alter'].map((s,i)=><div key={s}>{text(190,315+i*27,20,String.fromCharCode(97+i))}{i===0?img('ink-name',212,317,46,23):field('u1-'+String.fromCharCode(97+i),212,312+i*27,174,'1'+String.fromCharCode(97+i))}{text(411,315+i*27,220,['Maria Oberhuber','83026 Rosenheim','Deutschland','33 Jahre'][i])}</div>)}
 {['verheiratet','Lehrerin','„Sprachschule'].map((s,i)=><div key={s}>{text(613,315+i*27,20,String.fromCharCode(101+i))}{field('u1-'+String.fromCharCode(101+i),636,312+i*27,174,'1'+String.fromCharCode(101+i))}{text(834,315+i*27,185,s)}</div>)}{text(636,397,220,'Rosenheim“')}{checkGroup('u1',1005,397)}
 {title('2',458,'Ergänzen Sie die Zahlen.','','Wörter')}
 {['neunundneunzig','vierundfünfzig','fünfundvierzig','fünfzehn','fünfzig'].map((s,i)=>{const x=i<3?190:613,y=501+(i<3?i:i-3)*28;return <div key={s}>{text(x,y,228,String.fromCharCode(97+i)+'  '+s)}{i===0?img('ink-99',x+247,y+1,33,24):field('u2-'+String.fromCharCode(97+i),x+(i<3?247:168),y-3,65,'2'+String.fromCharCode(97+i))}</div>})}{checkGroup('u2',1005,560)}
 {title('3',630,'Wie heißen die Berufe?','','Wörter')}{text(190,670,775,'Kran | cha | Schau | tin | schwes | ter | Stu | rin | ni | spie | fe | ken | Me | käu | ker | ler | den | Ver | tro','nabBank')}
 {<>{text(190,714,20,'a')}{img('ink-seller',205,713,92,26)}</>}{['b','c','d','e'].map((s,i)=><div key={s}>{text(300+i*152,714,20,s)}{field('u3-'+s,321+i*152,711,125,'3'+s+' Beruf')}</div>)}
 {checkRule('u3',1005,730,()=>{const words=['b','c','d','e'].map(s=>norm(v['u3-'+s]||''));return words.length===new Set(words).size&&['Krankenschwester','Schauspieler','Studentin','Mechatroniker'].every(s=>words.includes(norm(s)))},()=>{const exp=['Krankenschwester','Schauspieler','Studentin','Mechatroniker'].map(norm);const seen=new Set<string>();return ['b','c','d','e'].filter(s=>{const w=norm(v['u3-'+s]||'');if(!w||!exp.includes(w)||seen.has(w))return false;seen.add(w);return true}).map(s=>'u3-'+s).join(',')})}
 {title('4',790,'Ergänzen Sie.','','Strukturen')}
 {text(190,830,55,'a')}{text(214,830,18,'▪','nabQuestionSquare')}{text(214,884,18,'▴','nabAnswerTriangle')}{text(235,830,40,'Wo')}{img('ink-studiert',267,830,65,22)}{text(332,830,230,'(studieren) er?')}{text(235,858,230,'In Hamburg?')}{img('ink-answer',235,884,260,28)}
 {text(190,922,260,'b     Alina und Rainer, wo')}{field('u4-b-v',424,919,128,'4b wohnen')}{text(226,951,385,'(wohnen) ihr? In München?')}{text(226,980,40,'Ja,')}{field('u4-b-a',267,977,330,'4b Antwort')}
 {text(190,1023,130,'c     Wie alt')}{field('u4-c-v',302,1020,105,'4c sein')}{text(383,1023,190,'(sein) Sie? 35?')}{text(226,1052,92,'Nein, ich')}{field('u4-c-a',322,1049,276,'4c Antwort')}
 {text(625,830,71,'d     Wo')}{field('u4-d-v',702,827,190,'4d arbeiten')}{text(898,830,143,'(arbeiten)')}{text(650,859,300,'du? Bei Siemens?')}{text(650,888,70,'Ja, ich')}{field('u4-d-a',729,885,295,'4d Antwort')}
 {text(625,937,102,'e     Woher')}{field('u4-e-v',730,934,112,'4e kommen')}{text(849,937,180,'(kommen) Simon')}{text(650,966,390,'und Selina? Aus der Schweiz?')}{text(650,995,90,'Nein, sie')}{multi('u4-e-a',745,992,278,50,'4e Antwort')}
 {[[214,922],[214,1023],[637,830],[637,937]].map(([x,y])=>text(x,y,18,'▪','nabQuestionSquare'))}{[[214,980],[214,1052],[637,888],[637,995]].map(([x,y])=>text(x,y,18,'▴','nabAnswerTriangle'))}{checkGroup('u4',1005,1080)}
 {title('5',1135,'Welche Antwort passt? Kreuzen Sie an.','','Kommunikation')}
 {['Wo arbeitest du?','Und woher kommen Sie?','Was machen Sie gerade?','Wie alt sind die Kinder?','Wo arbeiten Sie?'].map((s,i)=>{const x=i<2?190:i<4?475:785,y=1167+(i%2&&i<4?157:0);return <div key={s}>{text(x,y,i===4?215:310,String.fromCharCode(97+i)+'      '+s,'nabSmall')}{text(x+25,y,18,'▪','nabQuestionSquare')}{[0,1].map(j=><div key={j}>{text(x+50,y+30+j*(i===2?56:28),18,'▴','nabAnswerTriangle')}{choice('u5-'+i,''+j,x+29,y+28+j*(i===2?56:28),'5'+String.fromCharCode(97+i)+' Antwort '+(j+1))}{text(x+72,y+30+j*(i===2?56:28),i===4?150:260,[['Als IT-Spezialist.','Bei EASY COMPUTER.'],['Aus Frankreich.','In Frankreich.'],['Ich glaube, sie macht eine\nAusbildung als Friseurin.','Ich mache eine Ausbildung\nals Friseurin.'],['Zwei, drei und fünf.','Sie ist zehn.'],['In Frankfurt.','Aus Frankfurt.']][i][j],'nabSmall')}</div>)}</div>})}
 {check('u5',1005,1400,{'u5-0':'1','u5-1':'0','u5-2':'1','u5-3':'0','u5-4':'0'})}
 <div className="nabScore" style={{left:190,top:1260}}><b>Wörter</b><b>Strukturen</b><b>Kommunikation</b>{[['0-7 Punkte','0-4 Punkte','0-2 Punkte'],['8-11 Punkte','5-6 Punkte','3 Punkte'],['12-14 Punkte','7-8 Punkte','4-5 Punkte']].map((row,r)=>row.map((label,c)=><div key={r+'-'+c}><i style={{background:['#d71a13','#edce09','#2c9d27'][r]}}/>{label}</div>))}</div>
 </>}
 {page==='17'&&<>
 {head('LERNWORTSCHATZ')}<div className="nabModule">2</div>
 {title('1',235,'Wie heißen die Wörter in Ihrer Sprache? Übersetzen Sie.','','')}
 {text(202,278,350,'Arbeit und Ausbildung','nabBold')}
 {['Arbeitgeber der, -','Ausbildung die,\n-en','Beruf der, -e','Hochschule die,\n-n / Universität die, -en','Job der, -s','Praktikum das,\nPraktika','Schule die, -n','Stelle die, -n','arbeiten als/bei ...','studieren','arbeitslos','von Beruf','Was ...?'].map((s,i)=>{const y=[307,335,385,412,469,497,553,581,617,645,683,711,749][i];return <div key={s}>{text(202,y,220,s,'nabVocab')}{field('vocab-work-'+i,369,y+(i===3?0:i===1||i===5?25:0),190,s+' Übersetzung')}</div>})}
 {text(202,804,350,'Berufe','nabBold')}
 {['Architekt der, -en','Arzt der, ¨e','Friseur der, -e','Ingenieur der, -e','Journalist der, -en','Kellner der, -','Krankenschwester\ndie, -n','Lehrer der, -','Mechatroniker\nder, -','Student der, -en','Schauspieler der, -','Schüler der, -','Sekretär der, -e','Verkäufer der, -'].map((s,i)=>{const y=[832,861,886,940,966,993,1020,1073,1100,1154,1181,1208,1234,1261][i];return <div key={s}>{text(202,y,230,s,'nabVocab')}{field('vocab-jobs-'+i,369,y+(i===6||i===8?29:4),190,s+' Übersetzung')}</div>})}
 {text(210,914,345,'CH: Coiffeur der, -e / Coiffeuse die, -n','nabSmall')}
 {text(594,278,350,'Persönliches','nabBold')}
 {['Alter das','Familienstand\nder','Jahr das, -e','... Jahre alt sein','Kind das, -er','leben','allein leben','zusammenleben','wohnen in','geschieden','verheiratet','in','Wo ...?'].map((s,i)=>{const y=[307,335,412,440,469,511,539,567,595,638,666,708,736][i];return <div key={s}>{text(594,y,197,s,'nabVocab')}{field('vocab-person-'+i,i===3?752:i===7?750:720,y+(i===1?25:0),i===3?158:i===7?160:190,s+' Übersetzung')}</div>})}
 {text(602,385,270,'CH: Zivilstand der','nabSmall')}
 {text(594,781,350,'Weitere wichtige Wörter','nabBold')}
 {['glauben','haben','machen','richtig','falsch','super','aber','kein-','nicht'].map((s,i)=>{const y=810+i*29;return <div key={s}>{text(594,y,163,s,'nabVocab')}{field('vocab-more-'+i,720,y-3,190,s+' Übersetzung')}</div>})}
 {text(594,1085,239,'Schreiben Sie neue\nWörter und Beispielsätze\nauf Kärtchen.','nabTip')}{img('cards',610,1165,305,113)}
 {img('photos',960,212,115,1222)}
 {title('2',1325,'Welche Wörter möchten Sie noch lernen? Notieren Sie.','','')}{multi('newwords',202,1363,708,126,'Neue Wörter')}
 </>}
 {page==='18'&&<>
 {img('banner',55,107,330,79)}<div className="nabBanner" style={{left:385,top:107,width:613,height:79}}/>{text(473,128,458,'Das ist meine Mutter.','nabCoverTitle')}
 {title('1',247,'Was passt? Kreuzen Sie an.','KB 3')}{img('mother',675,220,188,246)}
 {text(209,280,420,'a  Ist das')}{choice('example1','yes',311,281,'1a Beispiel dein')}{text(334,280,70,'dein')}{choice('example1','no',398,281,'1a Beispiel deine')}{text(421,280,120,'deine    Vater?')}
 {['b','c','d1','d2','e','f'].map((s,i)=>{const y=308+i*23,x=[337,394,413,312,353,353][i],labels=i===1?['dein','deine']:['mein','meine'];return <div key={s}>{text(209,y,x-209,[s[0]+'  Ja, das ist',s+'  Und das? Ist das','d  Nein, das ist nicht','   Das ist','e  Das hier ist','f  Und das ist'][i])}{choice('u1-'+s,labels[0],x,y+3,'1'+s+' '+labels[0])}{text(x+31,y,62,labels[0])}{choice('u1-'+s,labels[1],x+91,y+3,'1'+s+' '+labels[1])}{text(x+122,y,70,labels[1])}{text(x+188,y,125,['Vater.','Oma?','Oma.','Mutter.','Oma.','Opa.'][i])}</div>})}
 {check('u1',1007,441,{'u1-b':'mein','u1-c':'deine','u1-d1':'meine','u1-d2':'meine','u1-e':'meine','u1-f':'mein'})}
 {title('2',492,'Ordnen Sie zu.','KB 4')}
 <div className="nabP18Bank" style={{left:209,top:538,width:516}}>{['Bist du verheiratet? | Wer ist das? | Ist das dein Mann? |','Das sind meine Eltern. | Wie heißt deine Schwester? |','Ist deine Schwester verheiratet? | Mein Opa lebt in Spanien. |','Meine Schwester hat zwei Kinder. | Was ist deine Mutter von','Beruf? | Hast du Kinder?'].map((t,i)=><div key={i}>{t}</div>)}</div>
 {text(766,536,255,'Ja/Nein-Fragen','nabBold nabSmall')}{img('ink-yesno',766,558,161,24)}{text(766,594,260,'W-Fragen/Aussagen','nabBold nabSmall')}{img('ink-statement',766,615,189,26)}
 {['janein','wfragen'].map((id,i)=><div className="nabP18Category" style={{left:766,top:i?641:581,width:221}} key={id}><select aria-label={i?'W-Fragen/Aussagen hinzufügen':'Ja/Nein-Frage hinzufügen'} value="" onChange={e=>{if(e.target.value)set('u2-'+id,[...(v['u2-'+id]||'').split('|').filter(Boolean),e.target.value].join('|'))}}><option value="">+ Satz wählen{v['u2-'+id]?' ('+v['u2-'+id].split('|').filter(Boolean).length+' gewählt)':''}</option>{['Ist das dein Mann?','Ist deine Schwester verheiratet?','Hast du Kinder?','Wer ist das?','Das sind meine Eltern.','Wie heißt deine Schwester?','Meine Schwester hat zwei Kinder.','Was ist deine Mutter von Beruf?'].filter(t=>!['janein','wfragen'].some(n=>(v['u2-'+n]||'').split('|').includes(t))).map(t=><option key={t}>{t}</option>)}</select><div>{(v['u2-'+id]||'').split('|').filter(Boolean).map(t=><button key={t} onClick={()=>set('u2-'+id,(v['u2-'+id]||'').split('|').filter(w=>w!==t).join('|'))}>{t} ×</button>)}</div></div>)}
 {checkRule('u2',1007,653,()=>[['janein',['Ist das dein Mann?','Ist deine Schwester verheiratet?','Hast du Kinder?']],['wfragen',['Wer ist das?','Das sind meine Eltern.','Wie heißt deine Schwester?','Meine Schwester hat zwei Kinder.','Was ist deine Mutter von Beruf?']]].every(([id,list])=>{const actual=(v['u2-'+id]||'').split('|').filter(Boolean);return actual.length===(list as string[]).length&&(list as string[]).every(t=>actual.includes(t))}),()=>[['janein',['Ist das dein Mann?','Ist deine Schwester verheiratet?','Hast du Kinder?']],['wfragen',['Wer ist das?','Das sind meine Eltern.','Wie heißt deine Schwester?','Meine Schwester hat zwei Kinder.','Was ist deine Mutter von Beruf?']]].flatMap(([id,list])=>(list as string[]).map((t,i)=>((v['u2-'+id]||'').split('|').includes(t)?'u2-'+id+'-'+i:''))).filter(Boolean).join(','))}
 {title('3',695,'Schreiben Sie Sätze.','KB 4')}
 {text(209,738,155,'a  wer / das / ist')}{img('ink-wer',363,737,100,25)}
 {['das / Frau / ist / deine','das / nein / Schwester / ist / meine','verheiratet / du / bist','geschieden / nicht / bin / ich'].map((s,i)=>{const x=[444,580,427,523][i];return <div key={s}>{text(209,764+i*26,x-216,String.fromCharCode(98+i)+'  '+s)}{field('u3-'+String.fromCharCode(98+i),x,762+i*26,996-x,'3'+String.fromCharCode(98+i)+' Satz')}{text(995,764+i*26,14,i===0||i===2?'?':'.')}</div>})}{checkGroup('u3',1007,855)}
 {title('4',895,'Aussagen und Fragen','KB 4')}{text(209,922,790,'Machen Sie Übungen wie in 3. Ihre Partnerin / Ihr Partner schreibt Sätze.','nabTitle')}{img('ink-partner',109,926,47,30)}<button className="nabP18OpenWriting" style={{left:1008,top:930}} onClick={()=>A(active==='partner'?'':'partner')} aria-label="4 eigene Sätze schreiben">✎</button>{active==='partner'&&<div className="nabP18WritingPanel"><button onClick={()=>A('')}>Schließen</button>{multi('partner-saetze',20,50,695,100,'4 eigene Sätze')}</div>}
 {title('5',984,'Kreuzen Sie an.','KB 5','Kommunikation')}
 {text(780,997,30,'☺')}{text(890,997,30,'☹')}{img('rings',415,1029,34,23)}{img('children',445,1067,50,38)}{img('rings2',483,1105,43,25)}{img('flag',541,1143,53,35)}
 {['Ist Lisa geschieden?','Sind das deine Kinder?','Vroni ist nicht verheiratet.','Roberto kommt nicht aus Spanien.'].map((s,i)=><div key={s}>{text(209,1029+i*38,430,String.fromCharCode(97+i)+'  '+s)}{i===0?<>{choice('example5','yes',758,1028,'5a Beispiel Ja')}{text(783,1029,60,'Ja.')}{choice('example5','no',865,1028,'5a Beispiel Nein')}{text(890,1029,70,'Nein.')}</>: <>{choice('u5-'+String.fromCharCode(97+i),i===1?'Ja':'Doch',758,1028+i*38,'5'+String.fromCharCode(97+i)+' ja doch')}{text(783,1029+i*38,65,i===1?'Ja.':'Doch.')}{choice('u5-'+String.fromCharCode(97+i),'Nein',865,1028+i*38,'5'+String.fromCharCode(97+i)+' Nein')}{text(890,1029+i*38,90,'Nein.')}</>}</div>)}
 {check('u5',1007,1155,{'u5-b':'Nein','u5-c':'Doch','u5-d':'Nein'})}
 {title('6',1200,'Ergänzen Sie ja, nein oder doch.','KB 5','Kommunikation')}
 {text(209,1240,722,'a  Ist deine Schwester verheiratet?      , meine Schwester ist verheiratet.')}{img('ink-ja',523,1239,26,23)}
 {['Leben deine Eltern in Kiel?','Du studierst nicht, oder?','Deine Schwester ist auch Schauspielerin, oder?','Deine Frau heißt nicht Sandra, oder?'].map((s,i)=>{const x=[480,460,650,566][i],y=[1266,1292,1318,1344][i];return <div key={s}>{text(209,y,x-216,String.fromCharCode(98+i)+'  '+s)}{field('u6-'+String.fromCharCode(98+i),x,y-3,88,'6'+String.fromCharCode(98+i))}{text(x+94,y,1040-x-94,[', meine Eltern leben nicht in Kiel.',', ich studiere Physik.',', sie ist auch Schauspielerin.',', sie heißt Sandra.'][i])}</div>})}
 {checkGroup('u6',1007,1358)}
 </>}
 {page==='19'&&(()=>{const k=1075/900,Y=1/.94;const T=(x:number,y:number,w:number,s:string,c='')=>text(x*k,y*k*Y,w*k,s,c);const F=(id:string,x:number,y:number,w:number,label:string)=>field(id,x*k,y*k*Y,w*k,label);const I=(n:string,x:number,y:number,w:number,h:number)=>img(n,x*k,y*k*Y,w*k,h*k);const H=(n:string,y:number,s:string,kb:string,side:string)=><>{T(91,y+5,40,kb,'nabKB')}<div className="nabNumber" style={{left:124*k,top:y*k}}>{n}</div>{T(160,y,680,s,'nabTitle')}{T(102,y+35,20,side,'nabSideText')}</>;return <>
 {head('BASISTRAINING')}<div className="nabModule">3</div>
 {H('7',193,'Ordnen Sie zu.','KB 6','Wörter')}{T(160,227,510,'Schwester | Vater | Sohn | Opa | Enkelin | (Ehe-)Frau | Großvater','nabBank')}
 {I('male',157,258,37,40)}{I('female',319,258,35,40)}{I('male',512,258,37,40)}{I('female',672,258,35,40)}
 {I('sohn',159,302,36,18)}{T(159,323,150,'Bruder')}{F('u7-m1',159,338,127,'7 Vater')}
 {T(320,302,150,'Tochter')}{F('u7-w1',320,318,123,'7 Schwester')}{T(320,344,150,'Mutter')}
 {T(514,302,150,'(Ehe-)Mann')}{T(514,323,150,'Enkel')}{F('u7-m2a',514,338,128,'7 Opa')}{F('u7-m2b',514,359,128,'7 Großvater')}
 {F('u7-w2a',672,296,123,'7 Ehefrau')}{F('u7-w2b',672,317,123,'7 Enkelin')}{T(672,344,150,'Oma')}{T(672,365,150,'Großmutter')}
 <div className="nabP19Divider"/>{checkGroup('u7',1010,462)}
 {H('8',405,'Silbenrätsel. Ergänzen Sie.','KB 6','Wörter')}{T(160,441,330,'der | el | el | groß | kin | schwes | tern | tern | tern','nabBank')}
 {I('a',129,474,160,116)}{I('b',313,485,141,105)}{I('c',476,466,159,123)}{I('d',655,436,185,127)}
 {T(159,619,75,'a  Meine')}{I('kinder',228,619,46,18)}{T(274,619,160,'auf Sylt.')}{T(159,641,75,'b  Meine')}{F('u8-b',228,636,107,'8b Eltern')}{T(337,641,150,'in den Alpen.')}
 {T(466,619,75,'c  Meine')}{F('u8-c',534,614,105,'8c Großeltern')}{T(643,619,230,'bei der goldenen Hochzeit.')}
 {T(466,641,130,'d  Ich und meine')}{F('u8-d',594,636,105,'8d Schwestern')}{T(704,641,140,'in Paris.')}{checkGroup('u8',1010,792)}
 {H('9',691,'Ordnen Sie zu.','KB 6','Strukturen')}{T(160,725,325,'dein | deine | mein | mein | mein | meine | meine','nabBank')}
 {T(160,758,20,'▪','nabSquare')}{T(179,758,63,'Sind das')}{I('deine',244,757,34,19)}{T(281,758,360,'(a) Kinder auf dem Bild?')}
 {T(160,780,20,'▴','nabTriangle')}{T(179,780,87,'Ja, das sind')}{F('u9-b',267,775,85,'9b meine')}{T(356,780,165,'(b) Kinder. Das hier ist')}{F('u9-c',524,775,62,'9c meine')}{T(591,780,245,'(c) Tochter Leonie und')}
 {T(179,801,85,'das hier ist')}{F('u9-d',264,796,75,'9d mein')}{T(343,801,210,'(d) Sohn Torben. Und hier ist')}{F('u9-e',558,796,73,'9e mein')}{T(635,801,150,'(e) Bruder.')}
 {T(160,822,20,'▪','nabSquare')}{T(179,822,84,'Was macht')}{F('u9-f',264,817,73,'9f dein')}{T(340,822,130,'(f) Bruder?')}
 {T(160,844,20,'▴','nabTriangle')}{F('u9-g',179,839,64,'9g Mein')}{T(247,844,580,'(g) Bruder lebt in Berlin und arbeitet als IT-Spezialist.')}{checkGroup('u9',1010,1024)}
 {H('10',915,'Familienrätsel. Ergänzen Sie und beantworten Sie die Fragen.','KB 7','Strukturen')}
 {I('meine',159,947,40,21)}{T(200,948,130,'Schwester heißt')}{F('u10-l1',320,943,99,'10 Schwester')}{T(423,948,200,'. Sie studiert Physik')}
 {T(160,969,73,'in Berlin.')}{F('u10-l2',235,964,53,'10 meine Eltern')}{T(292,969,186,'Eltern leben in Konstanz.')}{F('u10-l3',481,964,69,'10 mein Vater')}
 {T(160,990,280,'Vater Georg arbeitet als Journalist und')}{F('u10-l4',443,985,76,'10 meine Mutter')}{T(522,990,80,'Mutter')}
 {T(160,1011,247,'ist Lehrerin, genau wie mein Opa.')}{F('u10-l5',409,1006,77,'10 meine Oma')}{T(489,1011,110,'Oma Karen')}
 {T(160,1032,274,'arbeitet nicht mehr, sie ist Rentnerin.')}{F('u10-l6',437,1027,75,'10 meine Großeltern')}{T(515,1032,100,'Groß-')}{T(160,1053,410,'eltern leben in Österreich. Genau wie ich.')}
 {I('tree',600,963,232,171)}
 {['Wie heiße ich?','Wie heißt meine Mutter?','Wie heißt mein Opa?'].map((t,i)=><div key={t}>{T(160,1087+i*21,240,String.fromCharCode(97+i)+'  '+t)}{F('u10-'+String.fromCharCode(97+i),[291,365,335][i],1082+i*21,[216,195,216][i],'10'+String.fromCharCode(97+i))}</div>)}{checkGroup('u10',1010,1340)}
 </>})()}

 {text(Number(page)%2?991:50,1485,80,'Modul 1','nabFooter')}{text(Number(page)%2?810:130,1485,175,Number(page)%2?({'13':'dreizehn','15':'fünfzehn','17':'siebzehn','19':'neunzehn'} as Record<string,string>)[page]+' | '+page:page+' | '+({'12':'zwölf','14':'vierzehn','16':'sechzehn','18':'achtzehn'} as Record<string,string>)[page],'nabFooter')}
 </div><audio ref={audio} className="nabPlayer" controls hidden aria-label="Originalaudio Arbeitsbuch"/></div>;
}
