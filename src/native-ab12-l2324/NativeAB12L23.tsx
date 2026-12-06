import './native-ab12-p90.css';
import {useNativeCanvas,Canvas,Words} from './shared';
import './native-ab12-p92.css';
import {useLayoutEffect,useRef,useState} from 'react';
import './native-ab12-p93.css';

type TapZone93={gap:number;left:number;width:number;top:number;height:number;tick:number};
/* p93 ex3: the printed letter strings become tap-to-separate. The raw string renders
   exactly as printed (one text node per printed line, same face); invisible tap zones
   tile every inter-letter gap (each zone spans from one glyph's midpoint to the next,
   i.e. one full glyph pitch per gap); a thin navy tick below the baseline marks each
   chosen separation. The segmented text is stored as the field value, so the house
   check grades it against the key with the normal normalisation and the marking reads
   it back from data-value. Line breaks inside a string (b) are logical, not gaps. */
function TapSplit93({id,x,y,w,pitch,lines,values,set}:{id:string;x:number;y:number;w:number;pitch:number;lines:string[];values:Record<string,string>;set:(id:string,v:string)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 const raw=lines.join('');
 const seg=values[id]??raw;
 const gaps=new Set<number>();{let li=0;for(const ch of seg){if(ch===' '){if(li>0)gaps.add(li-1)}else li++}}
 const [zones,setZones]=useState<TapZone93[]>([]);
 useLayoutEffect(()=>{
  const el=ref.current;if(!el)return;
  const measure=()=>{
   const box=el.getBoundingClientRect(),factor=box.width/el.offsetWidth||1;
   const z:TapZone93[]=[];let base=0;
   [...el.querySelectorAll<HTMLElement>('[data-line]')].forEach((lineEl,ln)=>{
    const node=lineEl.firstChild;if(!node||node.nodeType!==Node.TEXT_NODE)return;
    const lrect=lineEl.getBoundingClientRect();
    const ltop=(lrect.top-box.top)/factor,lh=lrect.height/factor;
    const n=lines[ln].length,rs:DOMRect[]=[];
    for(let i=0;i<n;i++){const r=document.createRange();r.setStart(node,i);r.setEnd(node,i+1);rs.push(r.getBoundingClientRect());r.detach()}
    const cx=(v:number)=>(v-box.left)/factor;
    for(let i=0;i<n-1;i++){const left=cx((rs[i].left+rs[i].right)/2),right=cx((rs[i+1].left+rs[i+1].right)/2);z.push({gap:base+i,left,width:right-left,top:ltop,height:lh,tick:cx((rs[i].right+rs[i+1].left)/2)})}
    if(ln<lines.length-1&&n){const last=rs[n-1],half=(last.right-last.left)/2/factor;z.push({gap:base+n-1,left:cx((last.left+last.right)/2),width:half+3,top:ltop,height:lh,tick:cx(last.right)+1})}
    base+=n;
   });
   setZones(z);
  };
  measure();document.fonts?.ready.then(()=>measure());
 },[id]);
 const toggle=(gi:number)=>{const g=new Set(gaps);if(g.has(gi))g.delete(gi);else g.add(gi);let out='';for(let i=0;i<raw.length;i++){out+=raw[i];if(g.has(i))out+=' '}set(id,out);ref.current?.removeAttribute('data-check-mark')};
 return <div ref={ref} className="naTap93" data-native-field={id} data-value={seg} role="group" style={{left:x,top:y,width:w,height:lines.length*pitch,['--p93' as string]:pitch+'px'}}>
  {lines.map((ln,i)=><div key={i} data-line={i} className="naTapLine93" style={{top:i*pitch}}>{ln}</div>)}
  {zones.map(z=><button key={z.gap} type="button" tabIndex={-1} aria-hidden className="naGap93" data-gap={id+':'+z.gap} style={{left:z.left,top:z.top+0.5,width:z.width,height:z.height-1}} onClick={()=>toggle(z.gap)}/>)}
  {zones.filter(z=>gaps.has(z.gap)).map(z=><div key={'t'+z.gap} className="naTick93" style={{left:z.tick-0.75,top:z.top+z.height*.58,height:z.height*.55}}/>)}
 </div>;
}

import {LineMatching} from '../exercises/LineMatching';
export function NativeAB12L23({page}:{page:string}){
 const c=useNativeCanvas(page);
 const {text,art,field,rule,ruleT,dot,check,title,kb,hand,audio}=c;const set=c.set;
 const ruleS=(x0:number,y0:number,x1:number,y1:number)=>{const dx=x1-x0,dy=y1-y0;return <div className="naRule naRuleT" style={{left:x0,top:y0,width:Math.hypot(dx,dy),transform:`rotate(${Math.atan2(dy,dx)}rad)`,transformOrigin:'0 50%'}}/>};
 const ruleC=(x0:number,y0:number,x1:number,y1:number,col:string)=>{const dx=x1-x0,dy=y1-y0;return <div style={{position:'absolute',left:x0,top:y0,width:Math.hypot(dx,dy),height:0,borderBottom:`1.5px solid ${col}`,transform:`rotate(${Math.atan2(dy,dx)}rad)`,transformOrigin:'0 50%'}}/>};
 return <Canvas page={page} root={c.root} player={c.player} scale={c.scale}>
 {page==='84'&&<>
  {art('hero',8,30,742,60)}
  {kb(58,136,'KB 3')}
  {title('1',88,124,620,'Ordnen Sie zu.','naRB naNw')}
  <div className="naSide naSideB" style={{left:64,top:165}}>WÖRTER</div>
  <div className="naBank" style={{left:122,top:162,width:592,height:22}}/>
  <div className="naBank" style={{left:122,top:186,width:592,height:20}}/>
  <div className="naText naS14 naNw" style={{left:124,top:164,width:600}}><Words text="Die Sonne scheint. | "/><span className="naStrikeB"><Words text="Es wird bald sehr windig."/></span><Words text=" | Es ist bewölkt. | Es ist kühl. | Es ist schön warm. |"/></div>
  <div className="naText naS14 naNw" style={{left:124,top:188,width:600}}><Words text="Es regnet schon lange. | "/><span className="naStrikeB"><Words text="Es wird kälter."/></span><Words text=" | Man sieht nicht viele Wolken. | Es gibt bald ein Gewitter."/></div>
  {art('foto-a',120,208,152,88)}
  {art('foto-b',336,208,152,88)}
  {art('foto-c',552,208,156,88)}
  {art('hand-b',336,300,152,17)}
  {art('hand-c',554,300,150,17)}
    {field('84-1-a1',121,297,151,'Foto A Zeile 1')}
  {field('84-1-a2',121,316,151,'Foto A Zeile 2')}
  {field('84-1-a3',121,336,151,'Foto A Zeile 3')}
  {field('84-1-b1',339,316,151,'Foto B Zeile 1')}
  {field('84-1-b2',339,336,151,'Foto B Zeile 2')}
  {field('84-1-c1',557,316,151,'Foto C Zeile 1')}
  {field('84-1-c2',557,336,151,'Foto C Zeile 2')}
  {check('84-1',714,344,{'84-1-a1':'Die Sonne scheint|Es ist schön warm|Man sieht nicht viele Wolken','84-1-a2':'Die Sonne scheint|Es ist schön warm|Man sieht nicht viele Wolken','84-1-a3':'Die Sonne scheint|Es ist schön warm|Man sieht nicht viele Wolken','84-1-b1':'Es ist bewölkt|Es ist kühl','84-1-b2':'Es ist bewölkt|Es ist kühl','84-1-c1':'Es regnet schon lange|Es gibt bald ein Gewitter','84-1-c2':'Es regnet schon lange|Es gibt bald ein Gewitter'})}
  {kb(58,380,'KB 3')}
  {title('2',88,376,620,'Ergänzen Sie.','naRB naNw')}
  <div className="naSide naSideB" style={{left:64,top:404}}>WÖRTER</div>
  {text(121,404,16,'a')}{text(140,404,110,'Es ist heute sehr','naS14 naNw')}{art('hand-2a',244,400,36,28)}{text(290,404,230,'(ginble). Man kann den Kirchturm im','naS14 naNw')}{field('84-2-a',544,404,78,'2 a Nebel')}{text(628,404,80,'(benle) fast','naS14 naNw')}
  {text(140,424,100,'nicht sehen.','naS14')}
  {text(121,444,16,'b')}{text(140,444,190,'Oh, sieh mal, wie schön der','naS14 naNw')}{field('84-2-b1',327,442,77,'2 b Schnee')}{text(410,444,300,'(cheens) in den Bergen ist. Morgen soll es','naS14 naNw')}
  {text(140,464,80,'noch mehr','naS14 naNw')}{field('84-2-b2',215,462,78,'2 b schneien')}{text(300,464,90,'(neisnech).','naS14 naNw')}
  {text(121,484,16,'c')}{text(140,484,250,'Morgen bekommen wir wieder mehr','naS14 naNw')}{field('84-2-c',386,481,75,'2 c Wind')}{text(466,484,290,'(dnwi). Dann können wir weiter segeln.','naS14 naNw')}
  {text(121,504,16,'d')}{text(140,504,255,'Die Kinder können nicht schlafen. Es','naS14 naNw')}{field('84-2-d1',391,501,78,'2 d donnert')}{text(475,504,90,'(tnnored) und','naS14 naNw')}{field('84-2-d2',572,501,78,'2 d blitzt')}{text(655,504,60,'(iltbtz).','naS14 naNw')}
  {text(121,524,16,'e')}{text(140,524,260,'Morgen wird das Wetter super. Es wird','naS14 naNw')}{field('84-2-e1',401,520,71,'2 e sonnig')}{text(478,524,240,'(gionns) und wir bekommen','naS14 naNw')}
  {text(140,544,30,'25','naS14')}{field('84-2-e2',157,540,78,'2 e Grad')}{text(245,544,60,'(drag).','naS14 naNw')}
  {check('84-2',640,538,{'84-2-a':'Nebel','84-2-b1':'Schnee','84-2-b2':'schneien','84-2-c':'Wind','84-2-d1':'donnert','84-2-d2':'blitzt','84-2-e1':'sonnig','84-2-e2':'Grad'})}
  {kb(58,584,'KB 3')}
  <div className="naTitle naRB" style={{left:88,top:579,width:660}}><b>3</b><Words text="Suchen Sie Wetterwörter in "/><span className="naBlue">1</span><Words text=" und "/><span className="naBlue">2</span><Words text=" und im Kursbuch."/></div>
  <div className="naSide naSideB" style={{left:64,top:590}}>WÖRTER</div>
  {text(118,606,620,'Ergänzen Sie in der Tabelle so viele Wörter wie möglich.','naInst naNw')}
  <div className="naTblBox" style={{left:122,top:627,width:590,height:75}}/>
  <div className="naTblHead" style={{left:123,top:628,width:588,height:24}}/>
  <div className="naTblH" style={{left:122,top:652,width:590}}/>
  <div className="naTblH" style={{left:122,top:677,width:590}}/>
  <div className="naTblV" style={{left:316,top:627,height:75}}/>
  <div className="naTblV" style={{left:514,top:627,height:75}}/>
  <div className="naTblCell" style={{left:128,top:631}}>Nomen</div>
  <div className="naTblCell" style={{left:322,top:631}}>Adjektive</div>
  <div className="naTblCell" style={{left:520,top:631}}>Verben</div>
  {art('hand-n1',124,654,62,18)}
  {art('hand-v1',516,655,56,17)}
  {art('hand-n2',124,678,62,18)}
  {art('hand-a2',320,678,48,20)}
  {text(522,677,20,'/','naPencil')}
  {field('84-3-a1',322,655,186,'3 Adjektive Zeile 1','naFieldBlank')}
  {kb(58,724,'KB 3')}
  {title('4',88,719,640,'Ergänzen Sie die Gespräche.','naRB naNw')}
  <div className="naSide naSideB" style={{left:64,top:795}}>KOMMUNIKATION</div>
  {text(121,745,16,'a')}{text(138,745,14,'■','naSq')}{text(150,745,55,'Morgen','naS14 naNw')}{art('hand-4a',202,747,106,20)}{text(312,745,350,'(Sonne, scheinen). Wollen wir an die See fahren?','naS14 naNw')}
  {text(138,765,14,'▲','naTri')}{text(150,765,110,'Ach nein, da','naS14 naNw')}{field('84-4-a',262,764,292,'4 a ist es immer so windig')}{text(560,765,150,'(immer, so, windig, sein).','naS14 naNw')}
  {text(150,785,320,'Ich möchte lieber im Café in der Sonne sitzen.','naS14 naNw')}
  {text(121,803,16,'b')}{text(138,803,14,'■','naSq')}{text(150,803,45,'Hier','naS14 naNw')}{field('84-4-b1',186,803,437,'4 b regnet es schon seit drei Tagen')}{text(640,803,100,'(es, regnen,','naS14 naNw')}
  {text(150,823,560,'schon, seit drei Tagen). Da kann man ja nur schlechte Laune bekommen. Wie ist denn','naS14 naNw')}
  {text(150,843,320,'das Wetter bei euch? Ist es auch so schlecht?','naS14 naNw')}
  {text(138,862,14,'▲','naTri')}{text(150,862,395,'Nein, wir haben wunderschönes Frühlingswetter.','naS14 naNw')}{field('84-4-b2',520,862,208,'4 b Es ist warm und sonnig')}
  {field('84-4-b2x',155,881,78,'4 b Fortsetzung','naFieldBlank')}{text(240,881,480,'(es, warm, sein, und, sonnig). Kommt uns doch am Wochenende besuchen!','naS14 naNw')}
  {text(121,900,16,'c')}{text(138,900,14,'■','naSq')}{text(150,900,300,'Wie ist das Wetter im Winter in Österreich?','naS14 naNw')}
  {text(138,920,14,'▲','naTri')}{text(150,920,105,'In den Bergen','naS14 naNw')}{field('84-4-c1',252,920,355,'4 c ist es kalt')}{text(615,920,100,'(es, kalt, sein) und','naS14 naNw')}
  {field('84-4-c2',154,939,224,'4 c gibt es viel Schnee')}{text(385,939,220,'(es, viel Schnee, geben). Aber oft','naS14 naNw')}{field('84-4-c3x',602,939,93,'4 c Fortsetzung','naFieldBlank')}
  {field('84-4-c3',154,959,331,'4 c scheint auch die Sonne')}{text(495,959,220,'(auch, Sonne, scheinen).','naS14 naNw')}
  {text(121,978,16,'d')}{text(138,978,14,'■','naSq')}{text(150,978,215,'Tschüs, bis heute Abend.','naS14 naNw')}{text(370,978,14,'▲','naTri')}{text(390,978,320,'Tschüs. Und vergiss deine Regenjacke nicht. Heute Nach-','naS14 naNw')}
  {text(150,998,55,'mittag','naS14 naNw')}{field('84-4-d',200,998,389,'4 d gibt es ein Gewitter')}{text(600,998,190,'(es, Gewitter, geben).','naS14 naNw')}
  {check('84-4',150,1014,{'84-4-a':'ist es immer so windig','84-4-b1':'regnet es schon seit drei Tagen','84-4-b2':'Es ist warm und sonnig','84-4-c1':'ist es kalt','84-4-c2':'gibt es viel Schnee|es gibt viel Schnee','84-4-c3':'scheint auch die Sonne','84-4-d':'gibt es ein Gewitter|gibt es Gewitter'})}
  {art('modul-tab',8,1048,54,22)}
  {text(70.3,1053,30,'84','naFootL23B naNw',11)}{text(92.0,1053,6,'|','naFootL23 naNw',12.3)}{text(110,1053,110,'vierundachtzig','naFootL23 naNw',12.3)}
 </>}
 {page==='85'&&<>
  <div className="naBasis" style={{left:72,top:64}}>BASISTRAINING</div>
  <div className="naRuleP" style={{left:205,top:84,width:534}}/>
  <div className="naRedL" style={{left:728,top:28,width:71,height:58}}>23</div>
  {kb(32,112,'KB 4')}
  {title('5',55,107,640,'Ergänzen und vergleichen Sie.','naRB naNw')}
  {art('globe',27,132,34,32)}
  <div className="naSide naSideB" style={{left:64,top:196}}>WÖRTER</div>
  <div className="naTblBox" style={{left:102,top:142,width:613,height:156}}/>
  <div className="naTblHead" style={{left:103,top:143,width:611,height:21,background:'#e6e0ca'}}/>
  <div className="naTblH" style={{left:102,top:164,width:613}}/>
  <div className="naTblV" style={{left:286,top:142,height:156}}/>
  <div className="naTblV" style={{left:458,top:142,height:156}}/>
  <div className="naTblCell naTblCellS" style={{left:109,top:147}}>Deutsch</div>
  <div className="naTblCell naTblCellS" style={{left:293,top:147}}>Englisch</div>
  <div className="naTblCell naTblCellS" style={{left:465,top:147}}>Meine Sprache oder andere Sprachen</div>
  {text(108,167,40,'der ','naS14 naNw')}{art('orden',130,165,41,20)}
  {text(292,167,100,'the north','naS14 naNw')}
  {text(108,189,60,'der O','naS14 naNw')}{field('85-5-1',143,184,58,'Osten')}
  {text(292,189,100,'the east','naS14 naNw')}
  {text(108,211,60,'der S','naS14 naNw')}{field('85-5-2',141,209,60,'Süden')}
  {text(292,211,100,'the south','naS14 naNw')}
  {text(108,234,60,'der W','naS14 naNw')}{field('85-5-3',147,234,54,'Westen')}
  {text(292,234,100,'the west','naS14 naNw')}
  {text(108,256,160,'Norddeutschland','naS14 naNw')}
  {text(292,256,160,'Northern Germany','naS14 naNw')}
  {text(108,277,160,'Süddeutschland','naS14 naNw')}
  {text(292,277,160,'Southern Germany','naS14 naNw')}
  {field('85-5-n1',465,163,240,'Meine Sprache Zeile 1','naFieldBlank')}
  {field('85-5-n2',465,185,240,'Meine Sprache Zeile 2','naFieldBlank')}
  {field('85-5-n3',465,207,240,'Meine Sprache Zeile 3','naFieldBlank')}
  {field('85-5-n4',465,230,240,'Meine Sprache Zeile 4','naFieldBlank')}
  {field('85-5-n5',465,252,240,'Meine Sprache Zeile 5','naFieldBlank')}
  {field('85-5-n6',465,273,240,'Meine Sprache Zeile 6','naFieldBlank')}
  {check('85-5',620,306,{'85-5-1':'osten|Osten','85-5-2':'süden|Süden','85-5-3':'westen|Westen'})}
  {kb(30,313,'KB 4')}
  <div className="naTitle naRB naNw" style={{left:55,top:311,width:680}}><b>6</b><Words text="Wie ist das Wetter in "/><span className="naBlue">…?</span><Words text=" Hören Sie und ordnen Sie zu."/></div>
  {audio('assets/ab-cd2-track36.mp3',28,336,'2 36','5')}
  <div className="naSide naSideB" style={{left:64,top:366}}>HÖREN</div>
  {art('map',80,338,298,374)}
  {art('wetter',378,383,144,279)}
  {field('85-6-1',150,440,30,'Kästchen bei Hamburg','naFieldBlank naFieldC')}
  {field('85-6-2',305,476,30,'Kästchen bei Berlin','naFieldBlank naFieldC')}
  {field('85-6-3',128,503,30,'Kästchen bei Köln','naFieldBlank naFieldC')}
  {field('85-6-4',240,623,32,'Kästchen bei München','naFieldBlank naFieldC')}
  {check('85-6',600,690,{'85-6-1':'4','85-6-2':'3','85-6-3':'2','85-6-4':'1'})}
  {kb(30,745,'KB 4')}
  <div className="naTitle naRB naNw" style={{left:55,top:743,width:680}}><b>7</b><Words text="Wählen Sie einen Ort auf der Wetterkarte in "/><span className="naBlue">6</span><Words text="."/></div>
  <div className="naSide naSideB" style={{left:64,top:806}}>SPRECHEN</div>
  <div className="naDots" style={{left:32,top:768}}/>
  {text(103,772,16,'a','naS14 naNw')}{text(118,772,600,'Wie ist das Wetter? Machen Sie Notizen.','naS14 naNw')}
  {text(103,805,16,'b','naS14 naNw')}{text(118,805,640,'Erzählen Sie. Ihre Partnerin / Ihr Partner rät: Wo sind Sie?','naS14 naNw')}
  <div className="naBubble" style={{left:140,top:833,width:355,height:75}}/>
  {text(155,845,330,'Hier ist das Wetter nicht so toll. Es ist neblig und nicht','naS14 naIt naNw')}
  {text(155,867,330,'besonders warm. Wir haben … Grad. … Wo bin ich?','naS14 naIt naNw')}
  <div className="naBubble" style={{left:528,top:856,width:160,height:60}}/>
  {text(548,873,130,'Bist du in …?','naS14 naIt naNw')}
  {kb(30,910,'KB 4')}
  {title('8',55,907,400,'Ordnen Sie zu.','naRB naNw')}
  <div className="naSide naSideB" style={{left:64,top:968}}>STRUKTUREN</div>
  <div className="naBank" style={{left:98,top:938,width:180,height:24}}/>
  {text(106,941,172,'arbeitslos | wolkenlos | farblos','naS14 naNw naBankInk')}
  {text(103,966,16,'a','naS14 naNw')}{text(118,966,445,'Heute ist so schönes Wetter. Die Sonne scheint und der Himmel ist','naS14 naNw')}{field('85-8-a',567,963,112,'wolkenlos')}{text(685,966,10,'.','naS14')}
  {text(103,988,16,'b','naS14 naNw')}{text(118,988,350,'Seit letztem Frühjahr sucht Hannes einen Job. Er ist','naS14 naNw')}{field('85-8-b',472,985,112,'arbeitslos')}{text(590,988,10,'.','naS14')}
  {text(103,1008,16,'c','naS14 naNw')}{text(118,1008,483,'In Norddeutschland war der Winter in diesem Jahr besonders grau und','naS14 naNw')}{field('85-8-c',605,1005,118,'farblos')}{text(729,1008,10,'.','naS14')}
  {check('85-8',118,1030,{'85-8-a':'wolkenlos','85-8-b':'arbeitslos','85-8-c':'farblos'})}
  {art('modul-tab',740,1043,68,20)}
  {text(717.3,1046,30,'85','naFootL23B naNw',11)}{text(700.0,1046,6,'|','naFootL23 naNw',12.3)}{text(598.7,1046,110,'fünfundachtzig','naFootL23 naNw',12.3)}
 </>}
 {page==='86'&&<>
  <div className="naBasisL" style={{left:92,top:66}}>BASISTRAINING</div>
  <div className="naRuleP" style={{left:277,top:85,width:451}}/>
  {kb(59,136,'KB 5')}
  {title('9',88,124,620,'Ordnen Sie zu.','naRB naNw')}
  <div className="naSide naSideB naSideC" style={{left:60,top:155}}>STRUKTUREN</div>
  <div className="naBank" style={{left:120,top:150,width:600,height:24}}/>
  <div className="naText naNw naBankInk" style={{left:124,top:152,width:600}}><Words text="er hat gestern lange gefeiert | es schneit zu viel | ihr Fahrrad ist kaputt | "/><span className="naStrikeB"><Words text="sie fahren morgen in"/></span></div>
  <div className="naText naNw naBankInk" style={{left:124,top:173,width:200}}><span className="naStrikeB"><Words text="den Urlaub"/></span></div>
  {art('imgA',119,206,156,78)}
  {art('imgB',284,206,160,78)}
  {art('imgC',456,206,153,78)}
  {art('imgD',625,206,147,78)}
  {text(119,327,16,'A','naNw naBookSerif')}{text(140,327,310,'Luca und Alina suchen den Reiseführer,','naNw naBookSerif')}
  {art('ex9a',138,344,230,20)}
  {text(119,375,16,'B','naNw naBookSerif')}{text(140,375,240,'Herr Brunner muss noch','naNw naBookSerif')}
  {text(140,393,300,'ein paar Stunden in München bleiben,','naNw naBookSerif')}
  {text(139,414,33,'denn','naNw naBookSerif')}{field('86-9-b',177,411,238,'9 B')}{text(419,414,10,'.')}
  {text(451,326,14,'C','naNw naBookSerif')}{text(469,326,170,'Urs ist heute sehr müde,','naNw naBookSerif')}
  {text(468,346,33,'denn','naNw naBookSerif')}{field('86-9-c',506,343,214,'9 C')}{text(724,346,10,'.')}
  {text(451,393,14,'D','naNw naBookSerif')}{text(468,393,260,'Sandra kommt heute nicht pünktlich,','naNw naBookSerif')}
  {text(468,415,33,'denn','naNw naBookSerif')}{field('86-9-d',506,411,221,'9 D')}{text(731,415,10,'.')}
  {check('86-9',640,442,{'86-9-b':'es schneit zu viel','86-9-c':'er hat gestern lange gefeiert','86-9-d':'ihr Fahrrad ist kaputt'})}
  {kb(59,470,'KB 5')}
  <div className="naTitle naRB naNw" style={{left:88,top:466,width:640}}><b>10</b><Words text="Ergänzen Sie die Sätze aus "/><span className="naBlue">9</span><Words text="."/></div>
  <div className="naSide naSideB naSideC" style={{left:48,top:492}}>STRUKTUREN</div>
  <div className="naSide naSideB naSideC" style={{left:62,top:492}}>ENTDECKEN</div>
  <div className="naTblBox" style={{left:130,top:488,width:605,height:111}}/>
  <div className="naTblHead" style={{left:131,top:489,width:603,height:24}}/>
  <div className="naTblH" style={{left:130,top:513,width:605}}/>
  <div className="naTblH" style={{left:130,top:537,width:605}}/>
  <div className="naTblH" style={{left:130,top:557,width:605}}/>
  <div className="naTblH" style={{left:130,top:578,width:605}}/>
  <div className="naTblV" style={{left:172,top:489,height:48}}/>
  <div className="naTblV" style={{left:255,top:488,height:111}}/>
  <div className="naTblV" style={{left:345,top:488,height:111}}/>
  <div className="naTblV" style={{left:433,top:488,height:111}}/>
  <div className="naTblCell naTblCellS" style={{left:174,top:496}}>Position 0</div>
  <div className="naTblCell naTblCellS" style={{left:262,top:496}}>Position 1</div>
  <div className="naTblCell naTblCellS" style={{left:351,top:496}}>Position 2</div>
  {text(140,520,30,'…')}
  {art('ex10ex',170,518,540,38)}
  {field('86-10-r1c0',172,537,83,'10 Zeile 1 Position 0','naFieldNL')}{field('86-10-r1c1',260,537,85,'10 Zeile 1 Position 1','naFieldNL')}{field('86-10-r1c2',350,537,83,'10 Zeile 1 Position 2','naFieldNL')}{field('86-10-r1c3',438,537,297,'10 Zeile 1 Rest','naFieldNL')}
  {field('86-10-r2c0',172,558,83,'10 Zeile 2 Position 0','naFieldNL')}{field('86-10-r2c1',260,558,85,'10 Zeile 2 Position 1','naFieldNL')}{field('86-10-r2c2',350,558,83,'10 Zeile 2 Position 2','naFieldNL')}{field('86-10-r2c3',438,558,297,'10 Zeile 2 Rest','naFieldNL')}
  {field('86-10-r3c0',172,579,83,'10 Zeile 3 Position 0','naFieldNL')}{field('86-10-r3c1',260,579,85,'10 Zeile 3 Position 1','naFieldNL')}{field('86-10-r3c2',350,579,83,'10 Zeile 3 Position 2','naFieldNL')}{field('86-10-r3c3',438,579,297,'10 Zeile 3 Rest','naFieldNL')}
  {check('86-10',620,608,{'86-10-r1c0':'denn','86-10-r1c1':'es','86-10-r1c2':'schneit','86-10-r1c3':'zu viel','86-10-r2c0':'denn','86-10-r2c1':'er','86-10-r2c2':'hat','86-10-r2c3':'gestern lange gefeiert','86-10-r3c0':'denn','86-10-r3c1':'ihr Fahrrad','86-10-r3c2':'ist','86-10-r3c3':'kaputt'})}
  {kb(59,640,'KB 5')}
  {title('11',88,630,640,'Schreiben Sie die Sätze mit denn.','naRB naNw')}
  <div className="naSide naSideB naSideC" style={{left:60,top:662}}>STRUKTUREN</div>
  {text(121,657,16,'a','naNw naBookSerif')}{text(140,657,480,'Ich kann leider nicht kommen. Ich habe einen Termin beim Zahnarzt.','naNw naBookSerif')}
  {art('ex11a',130,684,480,13)}
  {text(121,697,16,'b','naNw naBookSerif')}{text(140,697,560,'In dem Haus kann man nicht mehr wohnen. Nach dem Sturm war das Dach kaputt.','naNw naBookSerif')}
  {art('ex11b',128,714,87,18)}{field('86-11-b',223,719,505,'11 b','naF86b')}{text(728,718,10,'.')}
  {text(121,735,16,'c','naNw naBookSerif')}{text(139,735,480,'Ella kommt heute nicht mit in die Disco. Sie hat morgen eine Prüfung.','naNw naBookSerif')}
  {field('86-11-c',130,757,598,'11 c','naF86cd')}{text(729,753,10,'.')}
  {text(121,775,16,'d','naNw naBookSerif')}{text(139,775,560,'Mit dem Urlaub hatten wir wirklich Glück. Das Wetter war ein Traum.','naNw naBookSerif')}
  {field('86-11-d',130,796,598,'11 d','naF86cd')}{text(729,793,10,'.')}
  {check('86-11',620,816,{'86-11-b':'In dem Haus kann man nicht mehr wohnen, denn nach dem Sturm war das Dach kaputt|In dem Haus kann man nicht mehr wohnen denn nach dem Sturm war das Dach kaputt','86-11-c':'Ella kommt heute nicht in die Disco, denn sie hat morgen eine Prüfung|Ella kommt heute nicht mit in die Disco, denn sie hat morgen eine Prüfung','86-11-d':'Mit dem Urlaub hatten wir wirklich Glück, denn das Wetter war ein Traum'})}
  {kb(59,851,'KB 5')}
  {title('12',88,843,640,'Verbinden Sie.','naRB naNw')}
  <div className="naSide naSideB naSideC" style={{left:60,top:884}}>STRUKTUREN</div>
  {text(121,870,16,'a','naNw naBookSerif')}{text(121,890,16,'b','naNw naBookSerif')}{text(121,911,16,'c','naNw naBookSerif')}{text(121,931,16,'d','naNw naBookSerif')}
  <svg className="naEx12Ex" viewBox="0 0 807 1094" aria-hidden="true"><path d="M330 883 C372 883 380 923 390 923" fill="none" stroke="#5b84bd" strokeWidth="2"/><path d="M423 923 L463 923" fill="none" stroke="#5b84bd" strokeWidth="2"/></svg>
  <LineMatching id="86-12" left={['Soll ich das Kleid nehmen','Am See darf man nicht grillen','Ich mache gern Urlaub am Meer,','Der Techniker muss kommen,']} right={['denn','aber','oder','und']} values={c.values} onMatch={set} leftX={138} rightX={352} leftWidth={220} rightWidth={75} ys={[870,890,911,931]} rightDotXs={[385,385,385,385]} width={807} height={1094} fontSize={13.5} multiple={true}/>
  <LineMatching id="86-12r" left={['denn','aber','oder','und']} right={['die Spülmaschine funktioniert nicht.','am liebsten bin ich in den Bergen.','findest du den Rock schöner?','Baden ist auch verboten.']} values={c.values} onMatch={set} leftX={433} rightX={430} leftWidth={6} rightWidth={280} ys={[870,890,911,931]} leftDotXs={[441,441,441,441]} rightDotXs={[463,463,463,463]} width={807} height={1094} fontSize={13.5} multiple={true}/>
  {check('86-12',620,960,{'86-12-0':'2|','86-12-1':'3','86-12-2':'1','86-12-3':'0','86-12r-0':'0','86-12r-1':'1','86-12r-2':'2|','86-12r-3':'3'})}
  {art('modul-tab',8,1049,60,16)}
  {text(69.3,1051,30,'86','naFootL23B naNw',11)}{text(92.0,1051,6,'|','naFootL23 naNw',12.3)}{text(109.5,1051,110,'sechsundachtzig','naFootL23 naNw',12.3)}
 </>}
 {page==='87'&&<>
  <div className="naTrainHead" style={{left:71,top:63}}>TRAINING: HÖREN</div>
  <div className="naRuleP" style={{left:287,top:83,width:440}}/>
  <div className="naRedL" style={{left:727,top:26,width:69,height:59}}>23</div>
  <div className="naOrangeTab" style={{left:796,top:27,width:5,height:62}}/>
  {title('1',68,124,620,'Gespräch in der Kantine.','naRB naNw naS15')}
  {text(102,144,580,'Sehen Sie das Bild an. Was meinen Sie? Was passiert hier? Was sagen die Personen?','naInst naInst15 naNw')}
  <div className="naBank" style={{left:100,top:170,width:360,height:21}}/>
  <div className="naBankBlue" style={{left:107,top:172}}><Words text="Familie | Arbeit | "/><span className="naStrikeD"><Words text="Urlaub"/></span><Words text=" | Krankheit | Haushalt | Wetter …"/></div>
  {art('kantine',100,206,277,156)}
  {art('tail1',412,214,35,28)}
  <div className="naBubble" style={{left:415,top:203,width:231,height:57,border:'1px solid #dbd8cd'}}/>
  {text(465,213,160,'Der Mann sieht krank aus.','naBookSerif naBk87 naNw')}
  {text(506,231,90,'Vielleicht …','naBookSerif naBk87 naNw')}
  {art('tail2',457,302,42,30)}
  <div className="naBubble" style={{left:478,top:281,width:228,height:50,border:'1px solid #dbd8cd'}}/>
  {text(533,285,140,'Ich glaube, die Frau war','naBookSerif naBk87 naNw')}
  {text(573,304,60,'im Urlaub!','naBookSerif naBk87 naNw')}
  <div className="naTipBox" style={{left:414,top:344,width:302,height:77}}/>
  <div className="naTipTop" style={{left:420,top:350,width:296,height:5}}/>
  <div className="naTipBar" style={{left:420,top:350,width:9,height:69}}/>
  <div className="naTipp" style={{left:415,top:359,width:14,height:60}}>Tipp</div>
  {text(445,357,275,'Sie finden das Hören besonders schwierig?','naBookSerif naBk87 naNw')}
  {text(445,373,275,'Überlegen Sie vor dem Hören: Was ist die','naBookSerif naBk87 naNw')}
  {text(445,389,275,'Situation? Wo sind die Personen? Was sagen','naBookSerif naBk87 naNw')}
  {text(445,405,275,'die Personen vielleicht?','naBookSerif naBk87 naNw')}
  {audio('assets/ab-cd2-track37.mp3',26,449,'2 37','2')}
  {title('2',68,453,640,'Hören Sie nun das Gespräch und korrigieren Sie die Sätze.','naRB naNw naS15')}
  {text(103,483,16,'a','naBookSerif naBk87')}<div className="naText naBookSerif naBk87 naNw" style={{left:121,top:483,width:250}}><span className="naStrikeB"><Words text="Peter"/></span><Words text=" war im Urlaub krank."/></div>
  {art('hand2a',493,481,75,20)}{rule(496,497,65)}
  {text(103,503,16,'b','naBookSerif naBk87')}{text(121,503,280,'Das Hotelzimmer war sauber.','naBookSerif naBk87 naNw')}
  {text(103,523,16,'c','naBookSerif naBk87')}{text(121,523,280,'Das Wetter war zu warm.','naBookSerif naBk87 naNw')}
  {text(103,542,16,'d','naBookSerif naBk87')}{text(121,542,360,'Peters Frau möchte nächstes Jahr wieder nach Italien.','naBookSerif naBk87 naNw')}
  {text(103,562,16,'e','naBookSerif naBk87')}{text(121,562,370,'Der Urlaub von Peters Kollegin war nicht schön.','naBookSerif naBk87 naNw')}
  {text(103,581,16,'f','naBookSerif naBk87')}{text(121,581,200,'Sie war in Italien.','naBookSerif naBk87 naNw')}
  {field('87-2-b',497,497,151,'2 b')}
  {field('87-2-c',497,517,151,'2 c')}
  {field('87-2-d',497,536,151,'2 d')}
  {field('87-2-e',497,556,151,'2 e')}
  {field('87-2-f',497,575,151,'2 f')}
  {check('87-2',620,604,{'87-2-b':'schmutzig','87-2-c':'kalt','87-2-d':'nicht wieder','87-2-e':'schön','87-2-f':'Portugal'})}
  <div className="naTrainHead naTrain87s" style={{left:71,top:667}}>TRAINING: AUSSPRACHE</div>
  {text(365,675,105,'Vokal „ö“','naVokal naNw')}
  <div className="naRuleP" style={{left:434,top:686,width:281}}/>
  {audio('assets/ab-cd2-track38.mp3',26,723,'2 38','1')}
  {title('1',68,726,330,'Wann hören Sie „ö“? Kreuzen Sie an.','naRB naNw naS15')}
  {text(124,760,40,'1. Wort','naColH naNw')}{text(179,760,40,'2. Wort','naColH naNw')}
  {[0,1,2,3,4,5].map(i=><span key={i}>
    {text(101,775+i*19.4+((i===4)?1:0),14,String(i+1),'naBookSerif naBk87')}
    {dot('a1r'+(i+1),'1',136,774+Math.round(i*19.4),'Reihe '+(i+1)+' Wort 1',false,'naDotS')}
    {dot('a1r'+(i+1),'2',191,774+Math.round(i*19.4),'Reihe '+(i+1)+' Wort 2',false,'naDotS')}
  </span>)}
  {text(416,726,14,'b','naBookSerif naBk87')}{text(435,726,120,'Mädchen','naBookSerif naBk87 naNw')}{text(435,746,120,'Brötchen','naBookSerif naBk87 naNw')}{text(435,765,220,'Mädchen möchten Brötchen.','naBookSerif naBk87 naNw')}
  {text(416,799,14,'c','naBookSerif naBk87')}{text(435,796,120,'Fan','naBookSerif naBk87 naNw')}{text(435,814,120,'Föhn','naBookSerif naBk87 naNw')}{text(435,834,180,'Ein Föhn vom Fan','naBookSerif naBk87 naNw')}
  {text(416,863,14,'d','naBookSerif naBk87')}{text(435,863,120,'Kellner','naBookSerif naBk87 naNw')}{text(435,883,120,'Köln','naBookSerif naBk87 naNw')}{text(435,902,330,'Ein Kölner Kellner ist ein Kellner aus Köln.','naBookSerif naBk87 naNw')}
  {text(416,935,14,'e','naBookSerif naBk87')}{text(435,932,120,'sonnig','naBookSerif naBk87 naNw')}{text(435,951,120,'bewölkt','naBookSerif naBk87 naNw')}{text(435,970,300,'im Norden sonnig, im Osten bewölkt','naBookSerif naBk87 naNw')}
  {audio('assets/ab-cd2-track39.mp3',26,918,'2 39','2')}
  {title('2',68,921,400,'Hören Sie und sprechen Sie dann.','naRB naNw naS15')}
  {text(101,954,14,'a','naBookSerif naBk87')}{text(120,954,120,'Wetter','naBookSerif naBk87 naNw')}{text(114,971,120,'Wort','naBookSerif naBk87 naNw')}{text(121,989,200,'macht: Wetterwörter','naBookSerif naBk87 naNw')}
  {art('modul-tab',739,1047,59,17)}
  {text(716.6,1046,30,'87','naFootL23B naNw',11)}{text(699.9,1046,6,'|','naFootL23 naNw',12.3)}{text(586.5,1046,110,'siebenundachtzig','naFootL23 naNw',12.3)}
 </>}
 {page==='88'&&<>
  <div className="naTestHead" style={{left:81,top:65}}>TEST</div>
  <div className="naTestRule" style={{left:140,top:85,width:590}}/>
  <div className="naSideT" style={{left:52,top:157}}>WÖRTER</div>
  {title('1',68,124,640,'Das Wetter in Deutschland. Ordnen Sie zu.','naRB naNw naS15')}
  <div className="naBank" style={{left:111,top:153,width:457,height:19}}/>
  <div className="naBank88" style={{left:115,top:155}}><Words text="Wolken | scheint | Sturm | neblig | Grad | "/><span className="naStrikeB"><Words text="Gewitter"/></span><Words text=" | regnet | Himmel | warm"/></div>
  {text(111,184,16,'a','naBookSerif naBk88')}{text(130,183,155,'In Frankfurt gibt es ein','naBookSerif naBk88 naNw',14.2)}
  {art('hand1a',288,185,58,13)}{ruleT(290,198,54)}{text(350,183,55,'und es','naBookSerif naBk88 naNw',13.4)}{field('88-1a',396,178,97,'1 a')}{text(495,183,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,204,16,'b','naBookSerif naBk88')}{text(130,203,55,'In Köln','naBookSerif naBk88 naNw',14)}{field('88-1b1',183,198,96,'1 b1')}{text(284,203,115,'die Sonne, es ist','naBookSerif naBk88 naNw',14)}{field('88-1b2',395,198,96,'1 b2')}{text(493,203,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,223,16,'c','naBookSerif naBk88')}{text(130,222,125,'In Dresden ist der','naBookSerif naBk88 naNw',14)}{field('88-1c1',252,217,97,'1 c1')}{text(354,222,122,'blau, es gibt keine','naBookSerif naBk88 naNw',13.9)}{field('88-1c2',477,217,97,'1 c2')}{text(576,221,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,243,16,'d','naBookSerif naBk88')}{text(130,242,330,'In München ist es sehr windig, es gibt bald einen','naBookSerif naBk88 naNw',14.1)}{field('88-1d',460,237,97,'1 d')}{text(558,241,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,262,16,'e','naBookSerif naBk88')}{text(130,262,115,'In Hamburg ist es','naBookSerif naBk88 naNw',13.9)}{field('88-1e1',251,256,98,'1 e1')}{text(349,262,90,', es hat nur 3','naBookSerif naBk88 naNw',13.9)}{field('88-1e2',439,256,96,'1 e2')}{text(537,261,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naPts" style={{left:640,top:262}}>_ / 8 Punkte</div>
  {check('88-1',640,282,{'88-1a':'regnet','88-1b1':'scheint','88-1b2':'warm','88-1c1':'Himmel','88-1c2':'Wolken','88-1d':'Sturm','88-1e1':'neblig','88-1e2':'Grad'})}
  <div className="naSideT" style={{left:55,top:343}}>STRUKTUREN</div>
  {title('2',68,309,640,'Bilden Sie Wörter mit -los und ergänzen Sie.','naRB naNw naS15')}
  <div className="naBank" style={{left:111,top:338,width:255,height:18}}/>
  <div className="naBank88" style={{left:115,top:340,fontSize:12.6}}><Words text="kosten- | wolken- | arbeits- | "/><span className="naStrikeB"><Words text="fehler-"/></span><Words text=" | farb-"/></div>
  {text(111,369,16,'a','naBookSerif naBk88')}{text(130,369,82,'Mein Test ist','naBookSerif naBk88 naNw',14)}
  {art('hand2a',216,369,51,18)}{ruleT(218,383,46)}{text(266,369,10,'.','naBookSerif naBk88 naNw naPrd')}{text(274,369,240,'Ich habe keinen Fehler gemacht!','naBookSerif naBk88 naNw',14)}
  {text(111,388,16,'b','naBookSerif naBk88')}{text(130,387,468,'Man kann im Zentrum parken, aber es ist teuer. Hinter der Post ist es','naBookSerif naBk88 naNw',14)}{field('88-2b',596,383,124,'2 b')}{text(722,387,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,409,16,'c','naBookSerif naBk88')}{text(130,408,245,'Das Wetter ist schön, der Himmel ist','naBookSerif naBk88 naNw',14)}{field('88-2c',376,402,116,'2 c')}{text(494,406,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,428,16,'d','naBookSerif naBk88')}{text(130,427,278,'Es regnet seit Stunden. Alles ist grau und','naBookSerif naBk88 naNw',14.1)}{field('88-2d',407,421,116,'2 d')}{text(525,425,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(111,446,16,'e','naBookSerif naBk88')}{text(129,445,266,'Thomas hat keinen Job mehr, er ist jetzt','naBookSerif naBk88 naNw',14.1)}{field('88-2e',400,441,116,'2 e')}{text(518,444,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naPts" style={{left:640,top:447}}>_ / 4 Punkte</div>
  {check('88-2',640,467,{'88-2b':'kostenlos','88-2c':'wolkenlos','88-2d':'farblos','88-2e':'arbeitslos'})}
  <div className="naSideT" style={{left:55,top:527}}>STRUKTUREN</div>
  {title('3',68,493,640,'Schreiben Sie Sätze mit denn.','naRB naNw naS15')}
  {text(111,524,16,'a','naBookSerif naBk88')}{text(131,524,195,'Ich gehe heute zum Zahnarzt,','naBookSerif naBk88 naNw',14)}
  {art('hand3a',330,525,136,14)}{ruleT(333,539,130)}{text(465,524,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(130,544,150,'(ich / Zahnweh haben)','naCue88',13.5)}
  {text(111,564,16,'b','naBookSerif naBk88')}{text(130,563,325,'Wir fahren am Samstag zu den Großeltern, denn','naBookSerif naBk88 naNw',13.8)}{field('88-3b',456,558,264,'3 b')}{text(720,562,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(130,583,170,'(unsere Oma / krank sein)','naCue88',13.3)}
  {text(111,602,16,'c','naBookSerif naBk88')}{text(129,602,215,'Wir müssen zu Fuß gehen, denn','naBookSerif naBk88 naNw',13.8)}{field('88-3c',346,597,374,'3 c')}{text(722,600,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(130,622,185,'(der Aufzug / nicht funktionieren)','naCue88',13.7)}
  {text(111,641,16,'d','naBookSerif naBk88')}{text(130,640,175,'Niko macht ein Fest, denn','naBookSerif naBk88 naNw',14.1)}{field('88-3d',308,636,412,'3 d')}{text(720,639,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(130,661,195,'(er / Wohnung gefunden haben)','naCue88',13.4)}
  <div className="naPts" style={{left:640,top:662}}>_ / 3 Punkte</div>
  {check('88-3',640,682,{'88-3b':'denn unsere Oma ist krank|unsere Oma ist krank','88-3c':'denn der Aufzug funktioniert nicht|der Aufzug funktioniert nicht','88-3d':'denn er hat eine Wohnung gefunden|er hat eine Wohnung gefunden|denn er hat eine neue Wohnung gefunden|er hat eine neue Wohnung gefunden'})}
  <div className="naSideT" style={{left:52,top:741}}>KOMMUNIKATION</div>
  {title('4',68,707,640,'Ordnen Sie zu.','naRB naNw naS15')}
  <div className="naBank" style={{left:111,top:737,width:596,height:42}}/>
  <div className="naBank88b" style={{left:115,top:739,fontSize:13.3}}><Words text="ich arbeite am Wochenende | der Schnee ist traumhaft | ich backe gern | deine Partys sind immer"/></div>
  <div className="naBank88b" style={{left:115,top:759,fontSize:13.5}}><Words text="lustig | ich schreibe am Montag eine Prüfung | ich habe Geburtstag"/></div>
  {text(112,786,300,'Hallo, ich mache am Freitag eine Party, denn','naBookSerif naBk88 naNw',14)}{field('88-4a',415,782,305,'4 a')}{text(721,785,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(112,807,140,'Könnt ihr kommen?','naBookSerif naBk88 naNw',14)}
  <div className="naBltSq" style={{left:110,top:831,background:'#053594'}}/>
  {text(130,826,190,'Klar, ich komme gern, denn','naBookSerif naBk88 naNw',14)}{field('88-4b',318,821,402,'4 b')}{text(721,823,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naBltTr" style={{left:111,top:851,borderBottomColor:'#20ac4f'}}/>
  {text(130,844,265,'Leider nein. Ich muss viel lernen, denn','naBookSerif naBk88 naNw',14)}{field('88-4c',395,840,324,'4 c')}{text(721,842,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naBltCi" style={{left:111,top:870,background:'#a40265'}}/>
  {text(130,865,105,'Nur kurz, denn','naBookSerif naBk88 naNw',14)}{field('88-4d',236,860,229,'4 d')}{text(471,865,270,'und muss am Samstag früh aufstehen.','naBookSerif naBk88 naNw',14)}
  <div className="naBltTr" style={{left:111,top:890,borderBottomColor:'#f7ae0a'}}/>
  {text(129,883,300,'Tolle Idee. Ich bringe zwei Kuchen mit, denn','naBookSerif naBk88 naNw',14)}{field('88-4e',432,879,287,'4 e')}{text(721,881,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naBltSq" style={{left:110,top:909,background:'#df0702'}}/>
  {text(130,903,345,'Ich weiß nicht. Vielleicht gehe ich Ski fahren, denn','naBookSerif naBk88 naNw',14.2)}{field('88-4f',478,899,242,'4 f')}{text(721,902,10,'.','naBookSerif naBk88 naNw naPrd')}
  <div className="naPts" style={{left:640,top:928}}>_ / 6 Punkte</div>
  {check('88-4',640,950,{'88-4a':'ich habe Geburtstag','88-4b':'deine Partys sind immer lustig','88-4c':'ich schreibe am Montag eine Prüfung','88-4d':'ich arbeite am Wochenende','88-4e':'ich backe gern','88-4f':'der Schnee ist traumhaft'})}
  <div className="naScore" style={{left:205,top:932,width:373,height:106}}/>
  <div className="naScoreH" style={{left:205,top:932,width:373,height:27}}/>
  {text(212,938,120,'Wörter','naScoreT naNw')}{text(341,938,120,'Strukturen','naScoreT naNw')}{text(460,938,130,'Kommunikation','naScoreT naNw')}
  {[0,1,2].map(r=><span key={r}>
    <i className={'naSDot naSD'+(r===0?'R':r===1?'Y':'G')} style={{left:222,top:964+r*26}}/>{text(245,963+r*26,90,['0–4 Punkte','5–6 Punkte','7–8 Punkte'][r],'naScoreR naNw')}
    <i className={'naSDot naSD'+(r===0?'R':r===1?'Y':'G')} style={{left:342,top:964+r*26}}/>{text(369,963+r*26,90,['0–3 Punkte','4–5 Punkte','6–7 Punkte'][r],'naScoreR naNw')}
    <i className={'naSDot naSD'+(r===0?'R':r===1?'Y':'G')} style={{left:462,top:964+r*26}}/>{text(494,963+r*26,90,['0–3 Punkte','4 Punkte','5–6 Punkte'][r],'naScoreR naNw')}
  </span>)}
  {art('modul8-tab',0,1047,48,20)}
  {text(60.3,1051,30,'88','naFootL23B naNw',11)}{text(82.9,1051,6,'|','naFootL23 naNw',12.3)}{text(99.4,1051,110,'achtundachtzig','naFootL23 naNw',12.3)}
  <div className="naText naFoot88" style={{left:420,top:1046,width:180,textAlign:'right'}}>www.hueber.de/menschen/lernen</div>
 </>}
 {page==='90'&&<>
  {art('hero',0,2,807,80)}
  {kb(60,133,'KB 2')}
  <div className="naNum90" style={{left:90,top:127}}>1</div>
  {text(124,130,210,'Ergänzen Sie die Einladung.','naT90txt naNw',16.7)}
  <div className="naSide naSideB" style={{left:67,top:159}}>WÖRTER</div>
  <div className="naBank" style={{left:119,top:155,width:576,height:19}}/>
  <div className="naBank88" style={{left:124,top:159}}><Words text="Bescheid | Fluss | geben | Getränke | grillen | vergessen | Wald | Wetter | "/><span className="naStrikeB"><Words text="wunderbar"/></span><Words text=" | zufrieden"/></div>
  <div className="naStrip90" style={{left:120,top:195,width:573,height:10}}/>
  {ruleC(121,210.3,693,205.3,'#9e9fb0')}
  {text(146,220,32,'Hallo!','naBk90 naNw',11.5)}
  {text(146,234,60,'Ist es nicht','naBk90 naNw')}
  {art('hand-1a',200,236,72,12)}
  {text(265,234,266,'(a)? Für die Wochenenden haben wir ein Haus im','naBk90 naNw')}
  {field('90-1b',533,226,105,'1 b')}{text(648,232,24,'(b)','naBk90 naNw')}
  {text(145,250,236,'gefunden. Was für ein Glück! Wir sind super','naBk90 naNw')}
  {field('90-1c',384,244,117,'1 c')}{text(504,250,18,'(c).','naBk90 naNw')}
  {text(146,265,390,'Am Freitag, den 1. April würden wir das gern mit Euch feiern. Wir wollen','naBk90 naNw')}
  {field('90-1d',539,259,98,'1 d')}{text(660,264,20,'(d).','naBk90 naNw')}
  {text(146,278,115,'Hoffentlich spielt das','naBk90 naNw')}
  {field('90-1e',264,277,115,'1 e')}{text(384,278,38,'(e) mit.','naBk90 naNw')}
  {field('90-1f',424,275,114,'1 f')}{text(544,278,100,'(f) und Grillfleisch','naBk90 naNw')}
  {text(146,298,246,'kaufen wir. Aber bringt doch bitte Salate mit!','naBk90 naNw',11.9)}
  {text(147,312,175,'Und Zelte und Schlafsäcke nicht','naBk90 naNw')}
  {field('90-1g',325,307,118,'1 g','naFieldNL')}{ruleT(323,326,118)}
  {text(444,312,240,'(g)! Ihr könnt auch Badesachen mitbringen.','naBk90 naNw',12.0)}
  {text(147,330,95,'Es gibt dort einen','naBk90 naNw')}
  {field('90-1h',247,325,115,'1 h')}{text(366,330,84,'(h) in der Nähe.','naBk90 naNw')}
  {text(147,361,91,'Kommt Ihr? Bitte','naBk90 naNw')}
  {field('90-1i',242,356,112,'1 i')}{text(361,361,160,'(i) uns doch bis zum 15. März','naBk90 naNw')}
  {field('90-1j',521,354,105,'1 j')}{text(634,361,20,'(j).','naBk90 naNw',11.5)}
  {text(147,378,82,'Alisa und Leon','naBk90 naNw')}
  {text(147,410,352,'P.S.„Wohin soll ich denn kommen?“, werdet Ihr Euch jetzt fragen.','naBk90 naNw',12.1)}
  {text(147,426,320,'Ganz einfach: Die Wegbeschreibung findet Ihr im Anhang.','naBk90 naNw',12.2)}
  {check('90-1',640,376,{'90-1b':'Wald','90-1c':'zufrieden','90-1d':'grillen','90-1e':'Wetter','90-1f':'Getränke','90-1g':'vergessen','90-1h':'Fluss','90-1i':'gebt','90-1j':'Bescheid'})}
  {kb(53,483,'KB 3')}
  <div className="naNum90" style={{left:83,top:476}}>2</div>
  {text(118,479,265,'Welcher Tag ist heute? Notieren Sie.','naT90txt naNw',16.1)}
  <div className="naSide naSideB" style={{left:61,top:510}}>STRUKTUREN</div>
  {text(115,508,85,'Heute ist …','naBookSerif naBk88 naNw',14)}
  {text(113,538,12,'a','naSans90 naNw',14)}{text(131,538,36,'03.09.','naSans90 naNw',14)}
  {art('hand-2a',182,541,244,19)}
  {ruleS(185,552.8,718,564.7)}
  {text(113,558,12,'b','naSans90 naNw',14)}{text(131,558,36,'07.12.','naSans90 naNw',14)}
  {field('90-2b',183,552,531,'2 b','naFieldNL')}{ruleS(183,572.2,714,584.1)}
  {text(113,576,12,'c','naSans90 naNw',14)}{text(131,576,36,'15.01.','naSans90 naNw',14.6)}
  {field('90-2c',180,572,534,'2 c','naFieldNL')}{ruleS(180,592.4,714,603.2)}
  {text(113,597,12,'d','naSans90 naNw',14)}{text(131,597,36,'28.05.','naSans90 naNw',14)}
  {field('90-2d',180,591,534,'2 d','naFieldNL')}{ruleS(180,611.0,714,623.2)}
  {check('90-2',645,628,{'90-2b':'der siebte Zwölfte|der siebte Dezember','90-2c':'der fünfzehnte Erste|der fünfzehnte Januar','90-2d':'der achtundzwanzigste Fünfte|der achtundzwanzigste Mai'})}
  {kb(50,649,'KB 3')}
  <div className="naNum90" style={{left:79,top:642}}>3</div>
  {text(111,645,175,'Wann …? Notieren Sie.','naT90txt naNw',17.5)}
  <div className="naSide naSideB" style={{left:55,top:700}}>STRUKTUREN</div>
  {text(108,672,14,'a','naBookSerif naBk88',13)}{text(240,675,14,'b','naBookSerif naBk88',13)}{text(422,679,14,'c','naBookSerif naBk88',13)}{text(613,683,14,'d','naBookSerif naBk88',13)}
  {art('foto-a',122,675,108,145)}{art('foto-b',254,678,120,143)}{art('foto-c',436,682,128,147)}{art('foto-d',627,686,95,147)}
  {text(125,828,40,'1. August','naBookSerif naBk88 naNw',8.5)}
  {text(254,831,52,'26. Oktober','naBookSerif naBk88 naNw',8.5)}
  {text(444,833,48,'3. Oktober','naBookSerif naBk88 naNw',8.5)}
  {text(630,838,60,'24. Dezember –','naBookSerif naBk88 naNw',8.5)}
  {text(629,851,60,'26. Dezember','naBookSerif naBk88 naNw',8.5)}
  {text(107,871,14,'a','naBookSerif naBk88',14)}{text(125,871,300,'Wann ist der Bundesfeiertag in der Schweiz?','naBookSerif naBk88 naNw',14)}
  {art('hand-3a',124,891,98,12)}
  {ruleS(124,903.2,718,915.3)}{text(719,905,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(106,909,14,'b','naBookSerif naBk88',14)}{text(124,909,355,'Wann feiert man den Nationalfeiertag in Österreich?','naBookSerif naBk88 naNw',14)}
  {field('90-3b',123,925,594,'3 b','naFieldNL')}{ruleS(123,945.3,717,953.5)}{text(718,946,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(105,946,14,'c','naBookSerif naBk88',14)}{text(124,946,270,'Wann ist der Tag der Deutschen Einheit?','naBookSerif naBk88 naNw',14)}
  {field('90-3c',123,961,591,'3 c','naFieldNL')}{ruleS(123,980.9,714,994.1)}{text(715,986,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(104,985,14,'d','naBookSerif naBk88',14)}{text(124,985,320,'Wann feiert man in Deutschland Weihnachten?','naBookSerif naBk88 naNw',14)}
  {field('90-3d',123,999,591,'3 d','naFieldNL')}{ruleS(123,1018.6,714,1033.3)}{text(715,1024,10,'.','naBookSerif naBk88 naNw naPrd')}
  {check('90-3',648,996,{'90-3b':'Am sechsundzwanzigsten Oktober','90-3c':'Am dritten Oktober','90-3d':'Vom vierundzwanzigsten bis zum sechsundzwanzigsten Dezember'})}
  {art('modul8-tab',0,1043,41,14)}
  {text(52.3,1045,30,'90','naFootL23B naNw',11)}{text(74.9,1045,6,'|','naFootL23 naNw',12.3)}{text(92.7,1045,110,'neunzig','naFootL23 naNw',12.3)}
 </>}
 {page==='91'&&<>
  <div className="naBasis" style={{left:79,top:61}}>BASISTRAINING</div>
  <div className="naRuleP" style={{left:263,top:80,width:455,background:'#e6742a'}}/>
  <div className="naRedL" style={{left:728,top:28,width:71,height:58,background:'#f55e02'}}>24</div>
  {kb(32,124,'KB 3')}
  <div className="naSide naSideB" style={{left:56,top:160}}>STRUKTUREN</div>
  {title('4',55,119,640,'Ordnen Sie zu.','naRB naNw')}
  <div className="naBank" style={{left:107,top:149,width:350,height:19,background:'#fbf5d6'}}/>
  <div className="naBank88" style={{left:111,top:149}}><Words text="ab "/><span className="naPipe91">|</span><Words text=" "/><span className="naStrikeB"><Words text="am"/></span><Words text=" "/><span className="naPipe91">|</span><Words text=" am "/><span className="naPipe91">|</span><Words text=" bis "/><span className="naPipe91">|</span><Words text=" bis "/><span className="naPipe91">|</span><Words text=" für "/><span className="naPipe91">|</span><Words text=" nach "/><span className="naPipe91">|</span><Words text=" im "/><span className="naPipe91">|</span><Words text=" in "/><span className="naPipe91">|</span><Words text=" um "/><span className="naPipe91">|</span><Words text=" vom "/><span className="naPipe91">|</span><Words text=" von"/></div>
  {text(108,178,16,'a','naBookSerif')}{art('amex',121,178,26,19)}<div className="naText naBookSerif naEx4t naNw" style={{left:149,top:177,width:311}}><Words text="Mittwoch hat Isabella Prüfung. Wir treffen uns"/></div>
  {field('91-4a',464,175,62,'4 a um')}
  {text(530,177,185,'17.00 Uhr vor der Schule und','naBookSerif naEx4t naNw')}
  {text(126,198,130,'wollen ihr gratulieren.','naBookSerif naEx4t naNw')}
  {text(108,216,16,'b','naBookSerif')}{text(127,217,95,'Frau Stern hat','naBookSerif naEx4t naNw')}
  {field('91-4b1',226,213,61,'4 b1 am')}
  {text(292,217,140,'17. August Geburtstag.','naBookSerif naEx4t naNw')}
  {field('91-4b2',437,213,62,'4 b2 von')}
  {text(503,217,60,'15.00 Uhr','naBookSerif naEx4t naNw')}
  {field('91-4b3',568,213,62,'4 b3 bis')}
  {text(634,217,75,'16.00 Uhr','naBookSerif naEx4t naNw')}
  {text(126,237,320,'gibt es Kaffee und Kuchen in ihrem Büro.','naBookSerif naEx4t naNw')}
  {text(108,255,16,'c','naBookSerif')}
  {field('91-4c1',125,252,62,'4 c1 Im')}
  {text(189,256,210,'Juli hat Herr Bellmann Urlaub,','naBookSerif naEx4t naNw')}
  {field('91-4c2',402,252,62,'4 c2 vom')}
  {text(467,256,45,'5. Juli','naBookSerif naEx4t naNw')}
  {field('91-4c3',510,252,62,'4 c3 bis')}
  {text(576,256,90,'zum 19. Juli.','naBookSerif naEx4t naNw')}
  {text(108,275,16,'d','naBookSerif')}
  {field('91-4d',125,271,62,'4 d Nach')}
  {text(190,275,340,'dem Urlaub zieht er dann mit seiner Familie um.','naBookSerif naEx4t naNw')}
  {text(108,293,16,'e','naBookSerif')}
  {field('91-4e',125,290,62,'4 e In')}
  {text(190,294,520,'vier Wochen ist schon wieder Weihnachten. Und ich habe noch keine','naBookSerif naEx4t naNw')}
  {text(126,315,100,'Geschenke.','naBookSerif naEx4t naNw')}
  {text(108,332,16,'f','naBookSerif')}
  {field('91-4f1',125,329,63,'4 f1 Ab')}
  {text(191,333,100,'Montag bin ich','naBookSerif naEx4t naNw')}
  {field('91-4f2',294,329,62,'4 f2 für')}
  {text(360,333,150,'drei Wochen im Urlaub.','naBookSerif naEx4t naNw')}
  {check('91-4',640,330,{'91-4a':'um','91-4b1':'am','91-4b2':'von','91-4b3':'bis','91-4c1':'Im|im','91-4c2':'vom','91-4c3':'bis','91-4d':'Nach|nach','91-4e':'In|in','91-4f1':'Ab|ab','91-4f2':'für'})}
  {kb(32,387,'KB 3')}
  <div className="naSide naSideB" style={{left:56,top:437}}>HÖREN</div>
  {title('5',55,382,640,'Was ist richtig? Hören Sie und kreuzen Sie an.','naRB naNw')}
  <button data-audio-src={'assets/ab-cd2-track40.mp3'} className="naAudio" style={{left:20,top:398}} aria-label="Originalaudio 2 40–43 abspielen" onClick={()=>{const p=c.player.current;if(!p)return;const seq=['assets/ab-cd2-track40.mp3','assets/ab-cd2-track41.mp3','assets/ab-cd2-track42.mp3','assets/ab-cd2-track43.mp3'];let i=0;p.onended=()=>{i+=1;if(i<seq.length){p.src=seq[i];p.play().catch(()=>{})}else{p.onended=null}};p.src=seq[0];p.play().catch(()=>{})}}>▶ 2 40–43</button>
  {/* The marker plays tracks 40-43 in sequence, and the offline saver reads one URL per
      [data-audio-src] element, so the three later tracks are named here too. They carry no marker
      class, are hidden and inert: nothing can focus, tap, announce or lay them out. */}
  <span hidden aria-hidden="true" inert="" data-audio-src={'assets/ab-cd2-track41.mp3'} />
  <span hidden aria-hidden="true" inert="" data-audio-src={'assets/ab-cd2-track42.mp3'} />
  <span hidden aria-hidden="true" inert="" data-audio-src={'assets/ab-cd2-track43.mp3'} />
  {text(108,412,16,'a','naBookSerif')}{text(126,412,380,'Am 23. August kann man die Praxis wieder besuchen.','naBookSerif naNw')}
  {text(108,432,16,'b','naBookSerif')}{text(126,432,300,'Luisa schafft es sicher um 15.30 Uhr.','naBookSerif naNw')}
  {text(108,452,16,'c','naBookSerif')}{text(126,452,380,'Der Anrufer wartet noch 10 Minuten vor dem Kino.','naBookSerif naNw')}
  {text(108,472,16,'d','naBookSerif')}{text(126,472,260,'Michi hat am Sonntag keine Zeit.','naBookSerif naNw')}
  {dot('91-5a','true',519,414,'5 a richtig',true,'naDotR91')}
  {dot('91-5b','true',519,434,'5 b richtig',true,'naDotR91')}
  {dot('91-5c','true',519,454,'5 c richtig',true,'naDotR91')}
  {dot('91-5d','true',519,473,'5 d richtig',true,'naDotR91')}
  {check('91-5',660,475,{'91-5a':'false','91-5b':'true','91-5c':'true','91-5d':'false'})}
  {kb(32,523,'KB 3')}
  <div className="naSide naSideB" style={{left:56,top:576}}>WÖRTER</div>
  {title('6',55,518,640,'Was feiern die Personen?','naRB naNw')}
  {audio('assets/ab-cd2-track44.mp3',17,546,'2 44','6')}
  {text(85,549,16,'a','naLet6')}{text(110,549,230,'Hören Sie und nummerieren Sie.','naBookSerif naNw')}
  {field('91-6a-ostern',110,576,18,'6 a Ostern Nummer','naFieldBlank naCirc91')}
  {text(128,576,60,'Ostern','naBookSerif naNw')}
  {art('circ1',186,573,22,24)}
  {text(209,576,85,'Geburtstag','naBookSerif naNw')}
  {field('91-6a-weihnachten',294,576,18,'6 a Weihnachten Nummer','naFieldBlank naCirc91')}
  {text(316,576,100,'Weihnachten','naBookSerif naNw')}
  {field('91-6a-silvester',420,576,18,'6 a Silvester Nummer','naFieldBlank naCirc91')}
  {text(441,576,70,'Silvester','naBookSerif naNw')}
  {check('91-6a',660,576,{'91-6a-ostern':'4','91-6a-weihnachten':'3','91-6a-silvester':'2'})}
  {text(85,617,16,'b','naLet6')}<div className="naText naBookSerif naNw" style={{left:110,top:617,width:280}}><Words text="Ergänzen Sie aus "/><span className="naBlue naIt">a</span><Words text=" und vergleichen Sie."/></div>
  {art('globe',57,614,34,32)}
  <div className="naTblBox" style={{left:108,top:640,width:610,height:112}}/>
  <div className="naTblHead" style={{left:109,top:641,width:608,height:21}}/>
  <div className="naTblH" style={{left:108,top:662,width:610}}/>
  <div className="naTblH naTblHL91" style={{left:108,top:684,width:610}}/>
  <div className="naTblH naTblHL91" style={{left:108,top:706,width:610}}/>
  <div className="naTblH naTblHL91" style={{left:108,top:729,width:610}}/>
  <div className="naTblV" style={{left:280,top:640,height:112}}/>
  <div className="naTblV" style={{left:452,top:640,height:112}}/>
  <div className="naTblCell naTblCellS" style={{left:114,top:644}}>Deutsch</div>
  <div className="naTblCell naTblCellS" style={{left:287,top:644}}>Englisch</div>
  <div className="naTblCell naTblCellS" style={{left:459,top:644}}>Meine Sprache oder andere Sprachen</div>
  {([['91-6b-r1','Weihnachten',3,'h',681,'Deutsch Zeile 1'],['91-6b-r2','Geburtstag',7,'t',703,'Deutsch Zeile 2'],['91-6b-r3','Ostern',2,'t',726,'Deutsch Zeile 3'],['91-6b-r4','Silvester',3,'v',748,'Deutsch Zeile 4']] as [string,string,number,string,number,string][]).map(([id,ans,fi,fl,by,lb])=>{
    const els=[...ans.split('').map((ch,i)=>i===fi?null:<div key={'d'+i} className="naDash91" style={{left:114+i*11.2,top:by}}/>)];
    els.push(<div key="fl" className="naFix91" style={{left:113+fi*11.2,top:by-14}}>{fl}</div>);
    els.push(<span key="f">{field(id,110,by-18,ans.length*11.2+8,lb,'naFieldBlank naGap91')}</span>);
    return els;
  })}
  {text(287,666,100,'Christmas','naBookSerif naEng91 naNw')}
  {text(287,689,100,'birthday','naBookSerif naEng91 naNw')}
  {text(287,712,100,'Easter','naBookSerif naEng91 naNw')}
  {text(287,734,130,"New Year's Eve",'naBookSerif naEng91 naNw')}
  {field('91-6b-n1',459,663,250,'Meine Sprache Zeile 1','naFieldBlank')}
  {field('91-6b-n2',459,685,250,'Meine Sprache Zeile 2','naFieldBlank')}
  {field('91-6b-n3',459,707,250,'Meine Sprache Zeile 3','naFieldBlank')}
  {field('91-6b-n4',459,730,250,'Meine Sprache Zeile 4','naFieldBlank')}
  {check('91-6b',545,762,{'91-6b-r1':'Weihnachten','91-6b-r2':'Geburtstag','91-6b-r3':'Ostern','91-6b-r4':'Silvester'},'stack')}
  {kb(32,796,'KB 4')}
  {title('7',55,790,640,'Was ist das? Ergänzen Sie.','naRB naNw')}
  <div className="naSide naSideB" style={{left:56,top:831}}>WÖRTER</div>
  {art('sekt',302,822,107,71)}
  {art('rings',310,908,94,72)}
  {art('grad',652,808,86,70)}
  {art('boxes',655,905,105,93)}
  {text(108,821,16,'a','naBookSerif')}
  {text(108,840,190,'Der erste Tag des Jahres heißt','naBookSerif naEx4t naNw')}
  {field('91-7a',108,855,154,'7 a Neujahr')}
  {text(266,865,10,'.','naBookSerif')}
  {text(108,899,16,'b','naBookSerif')}
  {text(109,919,230,'Holger und Katrin wollen im','naBookSerif naNw')}
  {text(109,938,220,'Mai heiraten. Sie haben die','naBookSerif naNw')}
  {text(108,958,220,'ganze Familie und viele Freunde','naBookSerif naNw')}
  {text(109,978,22,'zur','naBookSerif naNw')}
  {field('91-7b',133,972,112,'7 b Hochzeit')}
  {text(254,978,90,'eingeladen.','naBookSerif naNw')}
  {text(434,821,16,'c','naBookSerif')}
  {text(433,840,110,'Tobias hat seine','naBookSerif naNw')}
  {field('91-7c',436,857,154,'7 c Prüfungen')}
  {text(592,861,90,'bestanden!','naBookSerif naNw')}
  {text(434,881,170,'Das möchte er groß feiern.','naBookSerif naNw')}
  {text(434,919,16,'d','naBookSerif')}
  {text(434,939,150,'Wir haben neue Nachbarn.','naBookSerif naNw')}
  {text(433,958,230,'Am Wochenende machen sie eine','naBookSerif naNw')}
  {field('91-7d',436,972,259,'7 d Einweihungsparty')}
  {text(699,984,10,'.','naBookSerif')}
  {check('91-7',320,768,{'91-7a':'Neujahr','91-7b':'Hochzeit','91-7c':'Prüfungen','91-7d':'Einweihungsparty'})}
  {art('modul8-tab',742,1043,65,25)}
  {text(723.6,1044,30,'91','naFootL23B naNw',11)}{text(706.9,1044,6,'|','naFootL23 naNw',12.3)}{text(606.3,1044,110,'einundneunzig','naFootL23 naNw',12.3)}
 </>}
 {page==='92'&&<>
  <div className="naBasisL" style={{left:88,top:61}}>BASISTRAINING</div>
  <div className="naRuleP" style={{left:274,top:82,width:454,background:'#e6742a'}}/>
  {kb(55,124,'KB 4')}
  <div className="naSide naSideB" style={{left:60,top:160}}>KOMMUNIKATION</div>
  {title('8',84,119,640,'Notieren Sie die passenden Glückwünsche.','naRB naNw')}
  {text(117,155,16,'a','naBookSerif')}{text(135,152,260,'Max wird morgen endlich 18 Jahre alt.','naBookSerif naEx4t naNw')}
  {rule(558,168,168)}{art('ex8a',559,156,138,12)}
  {text(117,173,16,'b','naBookSerif')}{text(135,171,385,'Sie treffen einen Bekannten am 2. Januar auf der Straße.','naBookSerif naEx4t naNw')}
  {field('92-8b',558,167,168,'8 b Frohes neues Jahr')}
  {text(117,193,16,'c','naBookSerif')}{text(135,191,365,'Ihr Bruder hat seine Führerscheinprüfung bestanden.','naBookSerif naEx4t naNw')}
  {field('92-8c',558,186,168,'8 c Gut gemacht')}
  {text(117,212,16,'d','naBookSerif')}{text(135,210,300,'Eine Freundin geht für ein Jahr ins Ausland.','naBookSerif naEx4t naNw')}
  {field('92-8d',558,206,168,'8 d Alles Gute')}
  {text(117,233,16,'e','naBookSerif')}{text(135,230,410,'Sie treffen eine Nachbarin am 26. Dezember im Treppenhaus.','naBookSerif naEx4t naNw')}
  {field('92-8e',558,225,168,'8 e Frohe Weihnachten')}
  {check('92-8',675,250,{'92-8b':'Frohes neues Jahr.|Frohes neues Jahr','92-8c':'Gut gemacht.|Gut gemacht','92-8d':'Alles Gute|Alles Gute.','92-8e':'Frohe Weihnachten.|Frohe Weihnachten'})}
  {kb(55,279,'KB 4')}
  <div className="naText naTitle naRB" style={{left:83,top:275}}><b>9</b></div>
  <div className="naText naTitle naRB naNw" style={{left:117,top:275,width:540}}><Words text="Schreiben Sie eigene Aufgaben wie in "/><span className="naBlue">8</span><Words text=" und tauschen Sie mit Ihrer"/></div>
  <div className="naText naTitle naRB naNw" style={{left:117,top:294,width:300}}><Words text="Partnerin / Ihrem Partner."/></div>
  <div className="naDotP92" style={{left:44,top:301,background:'#02acf2'}}/>
  <div className="naDotP92" style={{left:63,top:301,background:'#0088c1'}}/>
  {kb(55,347,'KB 5')}
  <div className="naSide naSideB" style={{left:60,top:385}}>STRUKTUREN</div>
  {title('10',83,343,640,'Was passt? Ordnen Sie zu.','naRB naNw')}
  {text(116,377,16,'a','naBookSerif')}{text(116,414,16,'b','naBookSerif')}{text(116,437,16,'c','naBookSerif')}{text(116,456,16,'d','naBookSerif')}
  <LineMatching id="92-10" left={['Natascha und Ella singen und schreiben\nLieder.','Klaus hat kein Geld.','Meine Tochter fährt gern Motorrad.','Am Freitag spielt unsere Lieblingsband in\nBerlin und es gibt keine Tickets mehr.']} right={['Ich würde ihr gern ein Motorrad\nschenken.','Wie schade! Wir würden gern zum\nKonzert gehen.','Aber er würde gern den Führer-\nschein machen.','Sie würden gern eine CD machen.']} values={c.values} onMatch={set} leftX={135} rightX={445} leftWidth={280} rightWidth={270} ys={[376,413,435,454]} itemHeights={[36,19,19,36]} rightYs={[366,405,444,483]} rightHeights={[36,38,36,19]} rightXs={[485,485,485,485]} rightWidths={[240,240,240,240]} leftWidths={[295,200,255,315]} width={807} height={1094} fontSize={13.7} rightFontSizes={[13.1,13.1,13.1,13.1]} multiline={true} lineHeight={18} example={[0,3]} className="lmScanFont"/>
  {check('92-10',640,325,{'92-10-0':'3|','92-10-1':'2','92-10-2':'0','92-10-3':'1'})}
  {kb(55,523,'KB 5')}
  <div className="naSide naSideB" style={{left:48,top:560}}>STRUKTUREN</div>
  <div className="naSide naSideB" style={{left:62,top:560}}>ENTDECKEN</div>
  <div className="naText naTitle naRB naNw" style={{left:82,top:518,width:640}}><b>11</b><Words text="Markieren Sie die Formen von "/><span className="naIt">würd-</span><Words text=" in "/><span className="naBlue">10</span><Words text=" und ergänzen Sie die Tabelle."/></div>
  {text(116,551,20,'Ich','naBookSerif naNw')}
  {text(116,571,20,'Du','naBookSerif naNw')}
  {text(236,569,60,'würdest','naBookSerif naNw')}
  {text(116,590,62,'Er/Es/Sie','naBookSerif naNw')}
  {text(116,610,34,'Wir','naBookSerif naNw')}
  {text(116,629,22,'Ihr','naBookSerif naNw')}
  {text(235,627,56,'würdet','naBookSerif naNw')}
  <div className="naText" style={{left:415,top:550,width:1,height:118,background:'#e6e6da'}}/>
  {text(116,649,48,'Sie/Sie','naBookSerif naNw')}
  {field('92-11ich',241,545,125,'11 Ich würde')}
  {field('92-11er',241,584,125,'11 Er/Es/Sie würde')}
  {field('92-11wir',241,603,125,'11 Wir würden')}
  {field('92-11sie',241,642,125,'11 Sie/Sie würden')}
  {text(449,573,215,'gern den Führerschein machen.','naBookSerif naEx4t naNw')}
  {text(449,593,150,'gern eine CD machen.','naBookSerif naEx4t naNw')}
  {text(449,612,220,'ihr gern ein Motorrad schenken.','naBookSerif naEx4t naNw')}
  {text(449,633,170,'gern zum Konzert gehen.','naBookSerif naEx4t naNw')}
  {check('92-11',677,642,{'92-11ich':'würde','92-11er':'würde','92-11wir':'würden','92-11sie':'würden'})}
  {kb(55,697,'KB 5')}
  <div className="naSide naSideB" style={{left:60,top:718}}>STRUKTUREN</div>
  {title('12',81,693,640,'Was sagen die Personen? Schreiben Sie.','naRB naNw')}
  <div className="naBank" style={{left:115,top:723,width:478,height:19,background:'#f9f9df'}}/>
  <div className="naBank88 naBank92" style={{left:119,top:725}}><Words text="im Wald wohnen "/><span className="naPipe92">|</span> <span className="naStrike92"><Words text="in den Süden fahren"/></span> <span className="naPipe92">|</span><Words text=" jeden Tag grillen "/><span className="naPipe92">|</span><Words text=" viel Geld verdienen"/></div>
  {art('pica',215,771,161,75)}
  {art('picb',281,884,118,76)}
  {art('picc',585,769,128,87)}
  {art('picd',588,876,127,84)}
  {text(114,755,16,'a','naLet92')}{rule(113,787,130)}{rule(113,807,82)}{art('ex12a',112,758,161,54)}
  {text(114,854,16,'b','naLet92')}{rule(113,885,130)}{rule(113,905,130)}
  {text(439,755,16,'c','naLet92')}{rule(440,790,130)}{rule(440,810,130)}
  {text(438,854,16,'d','naLet92')}{rule(439,887,130)}{rule(439,907,130)}
  {([['92-12b',113,869,'12 b Wunsch'],['92-12c',440,774,'12 c Wunsch'],['92-12d',439,871,'12 d Wunsch']] as const).map(([id,x,y,l])=><textarea key={id} className="naField naLined" aria-label={l} data-native-field={id} style={{left:x,top:y,width:132,['--la-h' as string]:'40px',['--la-lh' as string]:'20px'}} value={c.values[id]||''} onChange={e=>set(id,e.target.value)} autoComplete="off" spellCheck={false}/>)}
  {check('92-12',439,918,{'92-12b':'Ich würde gern jeden Tag grillen','92-12c':'Ich würde gern viel Geld verdienen','92-12d':'Ich würde gern im Wald wohnen'})}
  {art('modul8-tab',0,1044,52,20)}
  {text(61.3,1047,30,'92','naFootL23B naNw',11)}{text(83.9,1047,6,'|','naFootL23 naNw',12.3)}{text(100.5,1047,110,'zweiundneunzig','naFootL23 naNw',12.3)}
 </>}
 {page==='93'&&<>
  <div className="naTrainHead naTrainHead93" style={{left:75,top:60}}>TRAINING: SCHREIBEN</div>
  <div className="naRuleP" style={{left:343,top:82,width:452,background:'#ec7724'}}/>
  <div className="naRedL" style={{left:728,top:26,width:69,height:59,background:'#f74d03'}}>24</div>
  {title('1',72,117,640,'Lesen Sie die Einladung und ordnen Sie zu.','naRB naNw')}
  <div className="naBankBlue naBank93" style={{left:109,top:152}}><Words text="Viele Grüße | Liebe Studentinnen und Studenten | Bielefeld, 15 Juni 20.."/></div>
  {field('p93-s1a',285,185,168,'1 Ort und Datum')}
  {field('p93-s1b',117,205,272,'1 Anrede')}
  {text(391,220,14,',','naBookSerif naIt93')}
  {text(116,239,290,'am 28. Juli wollen wir das Semesterende feiern.','naBookSerif naIt93 naItL1 naNw')}
  {text(116,278,320,'Wie jedes Jahr wollen wir ein Picknick machen und na-','naBookSerif naIt93 naItL2 naNw')}
  {text(116,297,330,'türlich viel Spaß haben. Dieses Jahr haben wir auch ein','naBookSerif naIt93 naItL3 naNw')}
  {text(116,317,300,'Programm vorbereitet. Wir freuen uns schon sehr!','naBookSerif naIt93 naItL4 naNw')}
  {text(116,346,320,'Wir treffen uns um 10.00 Uhr am Hauptbahnhof und','naBookSerif naIt93 naItL5 naNw')}
  {text(116,365,340,'fahren mit Bussen an den Kalmbacher See. Macht Ihr auch','naBookSerif naIt93 naItL6 naNw')}
  {text(116,385,330,'dieses Jahr mit? Bitte gebt uns bis zum 30. Juni Bescheid.','naBookSerif naIt93 naItL7 naNw')}
  {field('p93-s1c',117,409,252,'1 Gruss')}
  {text(115,434,100,'Josh Weller','naBookSerif naIt93 naItL8 naNw')}
  {text(115,453,220,'Fachschaftsrat – Germanistik','naBookSerif naIt93 naItL9 naNw')}
  <div className="naTipBox" style={{left:487,top:232,width:257,height:151}}/>
  <div className="naTipTop naTipGold93" style={{left:487,top:232,width:257,height:3}}/>
  <div className="naTipBar naTipGold93" style={{left:487,top:232,width:10,height:151}}/>
  <div className="naTipp" style={{left:483,top:346,width:14,height:37}}>Tipp</div>
  {text(509,237,225,'Sie möchten einen Brief schreiben.','naBookSerif naTippT93 naTpL1 naNw')}
  {text(509,254,225,'Was ist besonders wichtig?','naBookSerif naTippT93 naTpL2 naNw')}
  {text(509,271,225,'Vergessen Sie nicht das Datum, die','naBookSerif naTippT93 naTpL3 naNw')}
  {text(509,288,225,'Anrede und den Gruß.','naBookSerif naTippT93 naTpL4 naNw')}
  {text(509,305,225,'Vor dem Schreiben: Wie gut kennen','naBookSerif naTippT93 naTpL5 naNw')}
  <div className="naText naBookSerif naTippT93 naTpL6 naNw" style={{left:509,top:321,width:225}}><Words text="Sie den Adressaten? Wollen Sie "/><i><span className="tapWord" role="button" tabIndex={0} data-word="du" data-phrase="Sie den Adressaten? Wollen Sie du">du</span></i></div>
  <div className="naText naBookSerif naTippT93 naTpL7 naNw" style={{left:509,top:338,width:225}}><Words text="oder "/><i><span className="tapWord" role="button" tabIndex={0} data-word="Sie" data-phrase="oder Sie sagen?">Sie</span></i><Words text=" sagen?"/></div>
  {text(509,355,225,'Schreiben Sie zu jedem Punkt ein bis','naBookSerif naTippT93 naTpL8 naNw')}
  {text(509,372,225,'zwei Sätze.','naBookSerif naTippT93 naTpL9 naNw')}
  {check('93-1',672,436,{'p93-s1a':'Bielefeld, 15 Juni 20..|Bielefeld, 15. Juni 20..|Bielefeld, 15. Juni 20...','p93-s1b':'Liebe Studentinnen und Studenten','p93-s1c':'Viele Grüße'})}
  {title('2',72,509,660,'Antworten Sie auf die Einladung in 1. Schreiben Sie etwas zu den drei Punkten.','naRB naNw')}
  <div className="naDashRule93" style={{left:106,top:551}}/>{text(118,541,600,'Danken Sie für die Einladung.','naDash93 naNw')}
  <div className="naDashRule93" style={{left:106,top:566}}/>{text(118,556,600,'Sagen Sie: Sie kommen gern zu dem Fest.','naDash93 naNw')}
  <div className="naDashRule93" style={{left:106,top:590}}/>{text(118,580,600,'Fragen Sie: Sollen Sie etwas mitbringen?','naDash93 naNw')}
  <div className="naTrainHead naTrainHead93" style={{left:74,top:634}}>TRAINING: AUSSPRACHE</div>
  {text(367,640,110,'Neueinsatz','naNeu93 naNw')}
  <div className="naRuleP" style={{left:449,top:655,width:268,background:'#ec7724'}}/>
  {audio('assets/ab-cd2-track45.mp3',26,684,'2 45','1')}
  {title('1',72,685,330,'Hören Sie und sprechen Sie nach.','naRB naNw')}
  {text(105,707,220,'Achten Sie auf die Pause!','naInst93 naNw')}
  {text(104,735,14,'a','naBookSerif naAF93')}{text(122,735,330,'April – im | April','naBookSerif naAF93 naNw')}
  {text(104,754,14,'b','naBookSerif naAF93')}{text(122,754,330,'Ostern – zu | Ostern','naBookSerif naAF93 naNw')}
  {text(104,773,14,'c','naBookSerif naAF93')}{text(122,773,330,'Abend – heute | Abend','naBookSerif naAF93 naNw')}
  {text(104,793,14,'d','naBookSerif naAF93')}{text(122,793,340,'Abschlussprüfung – meine | Abschlussprüfung','naBookSerif naAF93 naNw')}
  {text(104,812,14,'e','naBookSerif naAF93')}{text(122,812,330,'Uhr – acht | Uhr','naBookSerif naAF93 naNw')}
  {text(104,832,14,'f','naBookSerif naAF93')}{text(122,832,330,'Ulm – in | Ulm','naBookSerif naAF93 naNw')}
  {title('2',74,880,300,'Ergänzen Sie die Regel.','naRB naNw')}
  <div className="naRegelBox93" style={{left:105,top:909,width:287,height:55}}/>
  <div className="naRegelTab93" style={{left:105,top:909,width:14,height:55}}/>
  <div className="naTipp naRegelLbl93" style={{left:105,top:909,width:14,height:55}}>Regel</div>
  {text(130,915,250,'Vor Wörtern mit Vokal beginnt man','naBookSerif naRegelT93 naNw')}
  {text(130,932,250,'neu. Das heißt: Man macht eine kleine','naBookSerif naRegelT93 naNw')}
  {text(130,949,48,'Sprech-','naBookSerif naRegelT93 naNw')}
  {field('p93-a2',177,943,58,'2 Regel Sprech-')}
  {text(233,949,12,'.','naBookSerif naRegelT93 naNw')}
  {check('93-2',130,975,{'p93-a2':'Pause'})}
  {title('3',455,685,260,'Schreiben Sie zuerst die Sätze.','naRB naNw')}
  {text(487,707,240,'Flüstern Sie die Sätze und','naInst93 naNw')}
  {text(487,726,240,'sprechen Sie sie dann laut.','naInst93 naNw')}
  {text(487,755,14,'a','naBookSerif')}
  {<TapSplit93 id="93-3a" x={505} y={755} w={240} pitch={19} lines={['amerstenaugustwillichmiteuch','meineabschlussprüfungfeiern']} values={c.values} set={set}/>}
  {text(487,794,14,'b','naBookSerif')}
  {<TapSplit93 id="93-3b" x={505} y={794} w={240} pitch={20} lines={['kommtalleumachtuhrzumeinerein','weihungsparty']} values={c.values} set={set}/>}
  {text(487,833,14,'c','naBookSerif')}
  {<TapSplit93 id="93-3c" x={505} y={833} w={260} pitch={19} lines={['zuosternbekommtihrkleinegeschenke']} values={c.values} set={set}/>}
  {text(487,852,14,'d','naBookSerif')}
  {<TapSplit93 id="93-3d" x={505} y={852} w={260} pitch={19} lines={['meinefreundinhateinenfreundinulm']} values={c.values} set={set}/>}
  {check('93-3',678,715,{'93-3a':'Am ersten August will ich mit Euch meine Abschlussprüfung feiern','93-3b':'Kommt alle um acht Uhr zu meiner Einweihungsparty','93-3c':'Zu Ostern bekommt ihr kleine Geschenke','93-3d':'Meine Freundin hat einen Freund in Ulm'})}
  {audio('assets/ab-cd2-track46.mp3',444,888,'2 46','2')}
  {text(488,892,250,'Hören Sie und vergleichen Sie.','naInst93 naNw')}
  {audio('assets/ab-cd2-track47.mp3',409,937,'2 47','4')}
  {title('4',454,937,270,'Zungenbrecher: Hören Sie.','naRB naNw')}
  {text(485,968,280,'In Ulm und um Ulm und um Ulm herum.','naBookSerif naZung93 naNw')}
  {text(487,998,270,'Sprechen Sie: zuerst langsam und dann','naInst93b naNw')}
  {text(488,1016,200,'immer schneller.','naInst93b naNw')}
  {art('modul-tab',743,1046,56,20)}
  {text(718.6,1045,30,'93','naFootL23B naNw',11)}{text(701.0,1045,6,'|','naFootL23 naNw',12.3)}{text(597.3,1045,110,'dreiundneunzig','naFootL23 naNw',12.3)}
 </>}
 {page==='94'&&<>
  <div className="naTestHead naTestHead94" style={{left:84,top:63}}>TEST</div>
  <div className="naTestRule94" style={{left:152,top:83,width:586}}/>
  <div className="naSideT" style={{left:52,top:147}}>WÖRTER</div>
  {title('1',81,120,640,'Feste und Feiern. Ergänzen Sie die Nomen oder Verben in der richtigen Form.','naRB naNw naS15')}
  {text(115,152,16,'a','naBookSerif naBk88')}{text(133,152,382,'Bist du schon umgezogen? – Ja. In zwei Wochen ist meine','naBookSerif naBk88 naNw',14)}
  {art('hand1a',518,154,96,28)}{text(604,163.5,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(115,170,16,'b','naBookSerif naBk88')}{text(133,170,22,'Ich','naBookSerif naBk88 naNw',14)}{field('94-1b',158,167,172,'1 b')}{text(336,170,332,'dir herzlich zu deinem Geburtstag. – Vielen Dank!','naBookSerif naBk88 naNw',14)}
  {text(115,190.5,16,'c','naBookSerif naBk88')}{text(132,190.5,356,'Tanja und Martin wollen heiraten. – Ja, ich weiß. Die','naBookSerif naBk88 naNw',14)}{field('94-1c',494,187,174,'1 c')}{text(673,190.5,20,'ist','naBookSerif naBk88 naNw',14)}
  {text(133,210,100,'im September.','naBookSerif naBk88 naNw',14)}
  {text(115,229.5,16,'d','naBookSerif naBk88')}{text(132,229.5,246,'Wie heißt der letzte Tag des Jahres? –','naBookSerif naBk88 naNw',14)}{field('94-1d',385,226,173,'1 d')}{text(560,229.5,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(115,248,16,'e','naBookSerif naBk88')}{text(133,248,154,'Felix hat seine Prüfung','naBookSerif naBk88 naNw',14)}{field('94-1e',281,245,184,'1 e')}{text(467,248,152,'. – Toll, das freut mich!','naBookSerif naBk88 naNw',14)}
  {text(115,267,16,'f','naBookSerif naBk88')}{text(133,267,396,'Papa wird nächste Woche 50 Jahre alt. – Was sollen wir ihm','naBookSerif naBk88 naNw',14)}{field('94-1f',533,266,174,'1 f')}{text(709,267,10,'?','naBookSerif naBk88 naNw')}
  {text(115,287,16,'g','naBookSerif naBk88')}{text(132,287,104,'Wann feiert ihr','naBookSerif naBk88 naNw',14)}{field('94-1g',242,284,170,'1 g')}{text(416,287,140,'? – Am 24. Dezember.','naBookSerif naBk88 naNw',14)}
  <div className="naPts" style={{left:663,top:294}}>_ / 6 Punkte</div>
  {check('94-1',663,314,{'94-1b':'gratuliere','94-1c':'Hochzeit','94-1d':'Silvester','94-1e':'bestanden','94-1f':'schenken','94-1g':'Weihnachten'})}
  <div className="naSideT" style={{left:55,top:362}}>STRUKTUREN</div>
  {title('2',80,335,640,'Schreiben Sie das Datum in der richtigen Form.','naRB naNw naS15')}
  {text(114,365,16,'a','naBookSerif naBk88')}<div className="naBltSq" style={{left:131,top:371,background:'#224a99'}}/>{text(147,365,153,'Welches Datum ist heute?','naBookSerif naBk88 naNw',14)}<div className="naBltTr" style={{left:334,top:374,borderBottomColor:'#3bb577'}}/>{art('hand2a',348,370,76,14)}{text(415,367.5,10,'.','naBookSerif naBk88 naNw naPrd')}{text(426,366,26,'(12.)','naBookSerif naBk88 naNw',14)}
  <div className="naBltSq" style={{left:131,top:390,background:'#224a99'}}/>{text(146,384,249,'Wirklich? Dann ist ja morgen Freitag,','naBookSerif naBk88 naNw',14)}{field('94-2a',400,382,195,'2 a')}{text(600,386,33,'(13.).','naBookSerif naBk88 naNw',14)}
  {text(114,404,16,'b','naBookSerif naBk88')}<div className="naBltCi" style={{left:131,top:410,background:'#ab1d74'}}/>{text(147,404,340,'Meine Mutter feiert nur jedes vierte Jahr Geburtstag.','naBookSerif naBk88 naNw',14)}
  <div className="naBltTr" style={{left:131,top:428,borderBottomColor:'#3bb577'}}/>{text(150,424,55,'Warum?','naBookSerif naBk88 naNw',14)}
  <div className="naBltCi" style={{left:131,top:449,background:'#ab1d74'}}/>{text(150,443,44,'Sie hat','naBookSerif naBk88 naNw',14)}{field('94-2b',200,440,396,'2 b')}{text(602,445,120,'(29.2.) Geburtstag.','naBookSerif naBk88 naNw',14)}
  {text(113,462,16,'c','naBookSerif naBk88')}<div className="naBltSq" style={{left:131,top:468,background:'#224a99'}}/>{text(146,462,174,'Am Montag habe ich keine Schule.','naBookSerif naBk88 naNw',14)}
  <div className="naBltTr" style={{left:130,top:487,borderBottomColor:'#3bb577'}}/>{text(150,481,143,'Ach ja, richtig, das ist','naBookSerif naBk88 naNw',14)}{field('94-2c',300,479,228,'2 c')}{text(536,484,173,'(3.10). Das ist ein Feiertag.','naBookSerif naBk88 naNw',14)}
  {text(113,501,16,'d','naBookSerif naBk88')}<div className="naBltTr" style={{left:130,top:506,borderBottomColor:'#3bb577'}}/>{text(148,501,135,'Fahrt ihr in Urlaub?','naBookSerif naBk88 naNw',14)}
  <div className="naBltSq" style={{left:131,top:527,background:'#224a99'}}/>{text(148,522,18,'Ja,','naBookSerif naBk88 naNw',14)}{field('94-2d',172,518,415,'2 d')}{text(593,523,70,'(09.–15.08)','naBookSerif naBk88 naNw',14)}
  <div className="naPts" style={{left:662,top:548}}>_ / 4 Punkte</div>
  {check('94-2',662,568,{'94-2a':'der dreizehnte','94-2b':'am neunundzwanzigsten Februar','94-2c':'der dritte Oktober','94-2d':'vom neunten bis zum fünfzehnten August'})}
  <div className="naSideT" style={{left:55,top:595}}>STRUKTUREN</div>
  {title('3',80,569,640,'Wünsche. Schreiben Sie Sätze mit würd-.','naRB naNw naS15')}
  {text(114,598,16,'a','naBookSerif naBk88')}{text(133,598,45,'Bruno','naBookSerif naBk88 naNw',14)}
  {art('hand3a',176,599,151,20)}{text(319,598,50,'kaufen.','naBookSerif naBk88 naNw',14)}
  {text(130.5,618.5,170,'(Motorrad kaufen/gern)','naCue94',14)}
  {text(440,600,16,'d','naBookSerif naBk88')}{text(459,600,84,'Meine Eltern','naBookSerif naBk88 naNw',14)}{field('94-3d',548,597,173,'3 d')}{text(723,600,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(457,619.7,250,'(die neue Ausstellung besuchen/gern)','naCue94',14)}
  {text(114,638,16,'b','naBookSerif naBk88')}{text(131,638,32,'Tom,','naBookSerif naBk88 naNw',14)}{field('94-3b',167,634,212,'3 b')}{text(382,638,10,'?','naBookSerif naBk88 naNw')}
  {text(130.5,658.5,210,'(du/Fallschirm springen/gern)','naCue94',14)}
  {text(440,640,16,'e','naBookSerif naBk88')}{text(459,640,100,'Herr Wolf, wo','naBookSerif naBk88 naNw',14)}{field('94-3e',554,636,164,'3 e')}{text(720,640,10,'?','naBookSerif naBk88 naNw')}
  {text(457,658.5,110,'(Sie/leben/gern)','naCue94',14)}
  {text(113,675.5,16,'c','naBookSerif naBk88')}{text(132,675.5,149,'Amelie und Sarah, was','naBookSerif naBk88 naNw',14)}{field('94-3c',288,673,102,'3 c')}{text(394,675.5,10,'?','naBookSerif naBk88 naNw')}
  {text(130.5,696.5,130,'(ihr/machen/gern)','naCue94',14)}
  {text(441,678.5,16,'f','naBookSerif naBk88')}{text(459,678.5,24,'Wir','naBookSerif naBk88 naNw',14)}{field('94-3f',510,675,198,'3 f')}{text(712,678.5,10,'.','naBookSerif naBk88 naNw naPrd')}
  {text(457,697.6,160,'(jeden Tag feiern/gern)','naCue94',14)}
  <div className="naPts" style={{left:661,top:704}}>_ / 5 Punkte</div>
  {check('94-3',661,724,{'94-3b':'würdest du gern Fallschirm springen','94-3c':'würdet ihr gern machen','94-3d':'würden gern die neue Ausstellung besuchen','94-3e':'würden Sie gern leben','94-3f':'würden gern jeden Tag feiern'})}
  <div className="naSideT" style={{left:52,top:770}}>KOMMUNIKATION</div>
  {title('4',79,743,640,'Ergänzen Sie die Glückwünsche.','naRB naNw naS15')}
  {text(113,775.5,16,'a','naBookSerif naBk88')}{text(132,775.5,82,'Liebe Mama,','naBookSerif naBk88 naNw',14)}{field('94-4a',219,770,157,'4 a')}{text(381,775.5,200,'Glückwunsch zum Geburtstag!','naBookSerif naBk88 naNw',14)}
  {text(113,794.5,16,'b','naBookSerif naBk88')}{text(131,794.5,209,'10, 9, 8, 7, 6, 5, 4, 3, 2, 1 …. Gutes','naBookSerif naBk88 naNw',14)}{field('94-4b',345,791,157,'4 b')}{text(504,794.5,10,'!','naBookSerif naBk88 naNw')}
  {text(113,814.5,16,'c','naBookSerif naBk88')}{text(131,814.5,31,'Alles','naBookSerif naBk88 naNw',14)}{field('94-4c',166,809,156,'4 c')}{text(326,814.5,235,'! Wir hoffen, es geht dir bald besser.','naBookSerif naBk88 naNw',14)}
  {text(113,833.5,16,'d','naBookSerif naBk88')}{text(132,833.5,540,'Liebe Kunden, unser Geschäft ist vom 23.–27.12. geschlossen. Wir wünschen frohe','naBookSerif naBk88 naNw',14)}
  {field('94-4d',131,848,191,'4 d')}{text(328,854.5,10,'!','naBookSerif naBk88 naNw')}
  {text(113,873.5,16,'e','naBookSerif naBk88')}{text(131,873.5,181,'Ihr habt 5:1 gewonnen? Gut','naBookSerif naBk88 naNw',14)}{field('94-4e',318,868,192,'4 e')}{text(514,873.5,10,'!','naBookSerif naBk88 naNw')}
  <div className="naPts" style={{left:660,top:879}}>_ / 5 Punkte</div>
  {check('94-4',660,899,{'94-4a':'herzlichen','94-4b':'neues Jahr','94-4c':'Gute','94-4d':'Weihnachten','94-4e':'gemacht'})}
  <div style={{position:'absolute',left:110,top:906,width:383,height:26,background:'#f6f3d5'}}/>
  {text(114,913,120,'Wörter','naScoreH94 naNw')}{text(238,913,120,'Strukturen','naScoreH94 naNw')}{text(364,913,130,'Kommunikation','naScoreH94 naNw')}
  <div style={{position:'absolute',left:109,top:906,width:1.5,height:103,background:'#f5f3ee'}}/>{[232,358].map(x=><div key={x} style={{position:'absolute',left:x,top:906,width:1.5,height:103,background:'#f5f3ee'}}/>)}<div style={{position:'absolute',left:492,top:906,width:1.5,height:103,background:'#f5f3ee'}}/>{[957,982].map(y=><div key={y} style={{position:'absolute',left:109,top:y,width:384,height:1.5,background:'#f5f3ee'}}/>)}<div style={{position:'absolute',left:109,top:1008,width:384,height:1.5,background:'#f5f3ee'}}/>
  {[0,1,2].map(r=><span key={r}>
    {art('chip'+(r===0?'R':r===1?'Y':'G'),115,935+r*26,18,r===0?19:r===1?18:17)}{text(142,937+r*26,90,['0–3 Punkte','4 Punkte','5–6 Punkte'][r],'naScoreR94 naNw')}
    {art('chip'+(r===0?'R':r===1?'Y':'G'),239,935+r*26,18,r===0?19:r===1?18:17)}{text(265,937+r*26,90,['0–4 Punkte','5–7 Punkte','8–9 Punkte'][r],'naScoreR94 naNw')}
    {art('chip'+(r===0?'R':r===1?'Y':'G'),365,935+r*26,18,r===0?19:r===1?18:17)}{text(391,937+r*26,90,['0–2 Punkte','3 Punkte','4–5 Punkte'][r],'naScoreR94 naNw')}
  </span>)}
  {text(324,1013,167,'www.hueber.de/menschen/lernen','naFoot88')}
  {art('modul8-tab',0,1047,48,20)}
  {text(61.3,1049,30,'94','naFootL23B naNw',11)}{text(83.9,1049,6,'|','naFootL23 naNw',12.3)}{text(101,1049,110,'vierundneunzig','naFootL23 naNw',12.3)}
 </>}
 </Canvas>;
}
