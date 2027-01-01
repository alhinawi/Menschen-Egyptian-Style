import {getTranslationLanguage, subscribeTranslationLanguage} from '../meanings/translation-language';
import {automaticArabic,hasCuratedTranslation,recordMissingTranslation} from '../meanings/automaticTranslation';
import {serviceLifecycle} from './lifecycle';
import {flushSync} from 'react-dom';
import {selectionStore} from '../meanings/selectionStore';
import {recordPronunciationUrl,ttsUrl,trackAudioUrl} from '../tts-audio';
import {meaningStore} from '../meanings/meaningStore';
import {resolveSentence} from '../sentences/resolveSentence';
import type {MeaningSnapshot} from '../meanings/meaningStore';
export default function mount(){
const lifecycle=serviceLifecycle(),setTimeout=lifecycle.timeout,requestAnimationFrame=lifecycle.frame;
let onArtResize: (()=>void)|undefined;
/* Local Egyptian Arabic meanings. Pronunciation plays only after a learner taps. */
return(()=>{
// The sentence dictionary is not needed to read the page, so it is not in the first load:
// fetch it when the browser is idle (a tap is usually later than that), and immediately on
// the first tap so a learner who taps straight away is not waiting on the idle callback.
const idle=(window as any).requestIdleCallback;
if(typeof idle==='function')idle(()=>ensureSentences(),{timeout:4000});else setTimeout(ensureSentences,2500);
document.addEventListener('pointerdown',()=>ensureSentences(),{once:true,capture:true});
document.addEventListener('keydown',()=>ensureSentences(),{once:true,capture:true});
const names={nicole:'نيكول',paco:'باكو',winfried:'ڤينفريد',wachter:'ڤاختر',rodriguez:'رودريجز',ewa:'إيڤا',wolska:'ڤولسكا',angela:'أنجيلا',merkel:'ميركل',wolfgang:'ڤولفجانج',amadeus:'أماديوس',mozart:'موتسارت',johann:'يوهان',von:'من / ڤون في الأسامي',goethe:'جوته',cleopatra:'كليوباترا',agatha:'أجاثا',christie:'كريستي',mahatma:'مهاتما',gandhi:'غاندي',pablo:'بابلو',picasso:'بيكاسو',mutter:'أم',teresa:'تريزا',riemann:'ريمان',nathalie:'ناتالي',valerie:'ڤاليري',wulf:'ڤولف'};
Object.assign(window.MENSCHEN_WORDS,names);
const selectionNorm=(s: string)=>s.normalize('NFC').replace(/[’]/g,"'").replace(/^\s*(?:[0-9]+|[a-z](?=\s))\s*[.)]?\s*(?=[A-ZÄÖÜ])/,'').toLocaleLowerCase('de').replace(/([a-zäöüß])(\d)/g,'$1 $2').replace(/(\d)([a-zäöüß])/g,'$1 $2').replace(/[^a-zäöüß0-9]+/g,' ').trim();
const norm=(s: string)=>s.normalize('NFC').trim().replace(/[’]/g,"'").replace(/\s+/g,' ').replace(/^[.,:;!?"'„“”‚‘()\[\]{}<>|/\\–—-]+|[.,:;!?"'„“”‚‘()\[\]{}<>|/\\–—-]+$/g,'').replace(/[.!?…]+$/g,'').toLocaleLowerCase('de');
const phrases=new Map(Object.entries(window.MENSCHEN_PHRASES).map(([k,v])=>[norm(k),v]));
// Full-sentence translations (reviewed Egyptian Arabic) win over the old line-level entries,
// but they are 1.3MB of JSON that only matters once a learner taps a sentence. Loading them
// with the lesson made every reader page pay 427KB gzip before the student could read. They
// now arrive on their own: started when the page goes idle, and again on the first tap, and
// the popup refills itself when they land (its pending state is already on screen).
let sentencePhrases: Map<string,string>|null=null;let sentencesLoading=false;
function ensureSentences(){
 if(sentencePhrases||sentencesLoading)return;sentencesLoading=true;
 void import('../sentences/sentences-ar.json').then(m=>{
  sentencePhrases=new Map(Object.entries(m.default as Record<string,string>).map(([k,v])=>[norm(k),v]));
  if(current)refresh();
 }).catch(()=>{sentencesLoading=false});
}
const phraseFor=(text: string)=>sentencePhrases?.get(norm(text))??phrases.get(norm(text));
// Separable verbs print with a middle dot (ab·stimmen); dictionary keys use a hyphen or the closed form. Try those fallbacks after the exact lookup.
const stripWordAccents=(s: string)=>s.normalize('NFD').replace(/[\u0323\u0332]/g,'').normalize('NFC');
const lookupWord=(t: string)=>{const n=norm(t),s=stripWordAccents(n);return words[n]??words[s]??words[s.replace(/·/g,'-')]??words[s.replace(/·/g,'')]??words[n.replace(/·/g,'-')]??words[n.replace(/·/g,'')]};
const words=window.MENSCHEN_WORDS,records=window.PRONUNCIATION_INDEX||[];
const dialog=document.querySelector<HTMLDialogElement>('.meaningPopup')!;
let current: any,mode: 'word'|'sentence'='word',tapMode: 'word'|'sentence'='word';try{tapMode=(localStorage.getItem('menschen-translation-mode') as 'word'|'sentence')||'word'}catch{}
const activeAudio=new Audio();// Free fallback: browser speech synthesis (German) for texts that have no recording yet.
const ttsAvailable=()=>typeof window.speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined';
const ttsStop=()=>{if(ttsAvailable())speechSynthesis.cancel()};
function speak(text: string){if(!ttsAvailable()||!text)return false;ttsStop();const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';const voices=speechSynthesis.getVoices().filter(v=>/^de([-_]|$)/i.test(v.lang));const pref=voices.find(v=>/^de[-_]de$/i.test(v.lang))||voices[0];if(pref)u.voice=pref;u.rate=0.95;speechSynthesis.speak(u);return true}
let audioPath: string|undefined,audioQueue: string[]=[],queueAt=0;activeAudio.onended=()=>{if(++queueAt<audioQueue.length){activeAudio.src=audioQueue[queueAt];activeAudio.play().catch(()=>{})}};
function speakCurrent(){return speak(current?.selectionParts?current.selectionParts.map((p: any)=>p.text).join(' '):(current?(mode==='sentence'?current.phrase:current.word):''))}
// Chain: real recording -> /api/tts (both come back as audioPath) -> browser
// speech synthesis -> error toast. A playback failure on any URL falls through
// to the browser voice; the toast only shows when even that is unavailable.
let playGen=0;
// Exclusive chain: original recording -> /api/tts -> browser voice -> toast.
// A failure only falls through when it is the LATEST playback request and it
// really failed - an AbortError means a newer press superseded this one (the
// new playback is already in charge), and NotAllowedError means the browser
// blocked autoplay (ask the user to press the button, don't stack voices).
function playFailed(err: any,gen: number){
 if(gen!==playGen)return;if(err&&(err.name==='AbortError'||err.name==='NotAllowedError'))return;
 const browserFallback=()=>{if(gen!==playGen)return;if(speakCurrent())meaningStore.update({voice:'device'});else meaningStore.update({voice:'none',audioDisabled:true})};
 // Keep the free server voice available during a CDN outage or first deployment.
 if(!current?.selectionParts&&audioPath?.startsWith('https://menscheny-audio.pages.dev/')){
  const text=mode==='sentence'?current?.phrase:current?.word;
  if(text){activeAudio.src=ttsUrl(text);activeAudio.play().catch((error: any)=>{if(error?.name!=='AbortError'&&error?.name!=='NotAllowedError')browserFallback()});return}
 }
 browserFallback();
}
// ---- A tapped sentence plays the book's own recording, from its own second ----
// The recording the page's marker plays carries every printed line at a known
// second (src/audio-transcripts). A sentence card whose text matches one of
// those lines seeks there instead of playing the 1.1s pronunciation clip.
// No match keeps the old clip exactly as it was: the import stays dynamic, so a
// page that never taps a sentence downloads none of it.
let anchorPage: HTMLElement|null=null;
let trackSegment: {phrase: string;src: string;start: number;end: number}|null=null;
let segmentTicket=0;
const flatLine=(t: string)=>String(t||'').toLowerCase().replace(/[„“”"'’`´«»]/g,' ').replace(/[^a-zäöüß0-9\s]/g,' ').replace(/\s+/g,' ').trim();
function matchTranscriptLine(lines: any[],want: string){
 if(!want)return null;
 const timed=lines.filter((l: any)=>l&&typeof l.start==='number'&&typeof l.end==='number'&&typeof l.de==='string');
 const exact=timed.find((l: any)=>flatLine(l.de)===want);if(exact)return exact;
 const contained=timed.filter((l: any)=>{const d=flatLine(l.de);return d&&(d.includes(want)||want.includes(d))&&Math.min(d.length,want.length)>=20});
 if(contained.length)return contained[0];
 // Nothing else: an exact line or a line that contains the printed sentence.
 // A near match is not a match - the wrong second is worse than the old clip,
 // because the learner has no way to tell the recording started somewhere else.
 return null;
}
async function resolveSentenceTrack(phrase: string,page: HTMLElement|null){
 const want=flatLine(phrase),ticket=++segmentTicket;
 if(!want||!page){trackSegment=null;return}
 const sources: string[]=[];
 for(const el of page.querySelectorAll<HTMLElement>('[data-audio-src],[data-src]')){
  const src=el.dataset.audioSrc||el.dataset.src||'';
  if(src&&!sources.includes(src))sources.push(src);
 }
 if(!sources.length){trackSegment=null;if(current)refresh();return}
 const books=await import('../audio-transcripts');
 for(const src of sources){
  const book=books.transcriptBookOf(src);
  if(book)await books.loadTranscriptBook(book);
  const transcript=books.transcriptFor(src)||await books.loadTranscript(src);
  if(!transcript?.lines?.length)continue;
  const hit=matchTranscriptLine(transcript.lines,want);
  if(!hit)continue;
  if(ticket!==segmentTicket)return;
  trackSegment={phrase:want,src,start:hit.start,end:hit.end};
  if(current&&flatLine(mode==='sentence'?current.phrase:current.word)===want)refresh();
  return;
 }
 if(ticket!==segmentTicket)return;
 trackSegment=null;if(current)refresh();
}
const sentenceSegment=()=>mode==='sentence'&&trackSegment&&current&&flatLine(current.phrase)===trackSegment.phrase?trackSegment:null;
// This host answers a Range request with the whole body, so a media element
// cannot seek until the track is a blob; seekable-audio does that swap on play
// and holds the second across it. Stopping at the line's end keeps a sentence
// card to its sentence.
function playSegment(seg: {src: string;start: number;end: number},gen: number){
 activeAudio.dataset.segmentEnd=String(seg.end);
 activeAudio.src=trackAudioUrl(seg.src);
 void import('../seekable-audio').then(m=>m.requestSeek(activeAudio,seg.start,true)).catch(()=>{});
 activeAudio.play().catch((e: any)=>playFailed(e,gen));
}
activeAudio.addEventListener('timeupdate',()=>{const end=Number(activeAudio.dataset.segmentEnd||0);if(end&&activeAudio.currentTime>=end){delete activeAudio.dataset.segmentEnd;activeAudio.pause()}});
function play(){activeAudio.pause();ttsStop();const gen=++playGen;
 if(current?.selectionParts){const parts=current.selectionParts;if(parts.every((p: any)=>p.audio?.length)){audioQueue=parts.flatMap((p: any)=>p.audio||[]);queueAt=0;activeAudio.src=audioQueue[0];activeAudio.play().catch((e: any)=>playFailed(e,gen));return}if(speak(parts.map((p: any)=>p.text).join(' ')))return;audioQueue=parts.flatMap((p: any)=>p.audio||[]);if(!audioQueue.length)return;queueAt=0;activeAudio.src=audioQueue[0];activeAudio.play().catch((e: any)=>playFailed(e,gen));return}
 const seg=sentenceSegment();
 if(seg){audioQueue=[];queueAt=0;playSegment(seg,gen);return}
 if(!audioPath){speakCurrent();return}
 audioQueue=[audioPath];queueAt=0;activeAudio.src=audioQueue[0];activeAudio.play().catch((e: any)=>playFailed(e,gen))}
let translationVersion=0;
function refresh(autoplay=false){
 const version=++translationVersion;const missing:{text:string;index:number}[]=[];
 let view: Partial<MeaningSnapshot>;
 if(current?.selectionParts){const parts=current.selectionParts;audioPath=parts.flatMap((p: any)=>p.audio||[])[0];view={mode:'sentence',german:parts.map((p: any)=>p.text).join('\n\n'),arabic:parts.map((p:any,index:number)=>{if(hasCuratedTranslation(p.arabic))return p.arabic;missing.push({text:p.text,index});return '…'}).join('\n\n'),wordDisabled:true,sentenceDisabled:true,audioDisabled:!audioPath&&!ttsAvailable(),voice:audioPath?'recording':(ttsAvailable()?'device':'none'),pendingHidden:parts.every((p: any)=>p.audio?.length)||ttsAvailable(),pending:'بعض أجزاء التحديد مفيهاش تسجيل. هنشغّل الأجزاء المتاحة.'};}
 else{const seg=sentenceSegment();const text=mode==='sentence'?current.phrase:current.word;const translated=mode==='sentence'?(phraseFor(text)??lookupWord(text)):lookupWord(text);const record=records.find((r: any)=>r.type===mode&&norm(r.text)===norm(text))||(mode==='sentence'?records.find((r: any)=>r.type==='word'&&norm(r.text)===norm(text)):undefined);audioPath=recordPronunciationUrl(record);if(!hasCuratedTranslation(translated))missing.push({text,index:0});view={german:text,arabic:hasCuratedTranslation(translated)?translated:'…',sentenceDisabled:!current.phrase,wordDisabled:!current.word,mode,audioDisabled:!seg&&!audioPath&&!ttsAvailable(),voice:seg?'recording':(audioPath?'recording':(ttsAvailable()?'device':'none')),pendingHidden:!!seg||!!audioPath||ttsAvailable(),pending:mode==='sentence'?'مفيش نطق للجملة دي. التسجيلات الأصلية شغّالة جوّه التمارين.':'مفيش نطق للكلمة دي. تقدر تختار الجملة لو ليها نطق.'};}
 if(getTranslationLanguage()!=='ar'){missing.length=0;view.arabic='';}
 view.machine=missing.length>0;view.machineState=missing.length?'loading':'idle';
 flushSync(()=>meaningStore.update(view));if(autoplay)play();
 if(missing.length){
  const parts=current.selectionParts?current.selectionParts.map((p:any)=>hasCuratedTranslation(p.arabic)?p.arabic:'…'):[view.arabic];
  for(const item of missing)recordMissingTranslation(item.text,current.selectionParts?'selection':mode);
  void Promise.all(missing.map(async item=>{try{return {index:item.index,text:await automaticArabic(item.text),failed:false}}catch{return {index:item.index,text:'الترجمة مش متاحة دلوقتي. جرّب تاني بعد شوية.',failed:true}}})).then(results=>{
   if(version!==translationVersion)return;
   for(const result of results)parts[result.index]=result.text;
   meaningStore.update({arabic:parts.join('\n\n'),machineState:results.some(r=>r.failed)?'error':'done'});
  });
 }
}

const unsubscribeTranslationLanguage=subscribeTranslationLanguage(()=>{if(current)refresh();});
// Full printed sentence for a tapped word, else the clicked printed line, else the old phrase. Never throws.
const slash=(t: string)=>t.replace(/\bPartnerin (Ihren|Mein|Dein|Seinen) Partner/g,'Partnerin / $1 Partner');
function fullPhrase(word: HTMLElement|null|undefined,fallback: string){return repairFragment(slash(fullPhrase0(word,fallback)).replace(/(\s*\/\s*){2,}/g,' / ').replace(/(\s*[–—]\s*){2,}/g,' – ').replace(/(\s+[-–—]\s+){2,}/g,' – ').replace(/(\s*(\.{3}|…)\s*){2,}/g,' ... ').replace(/\.\.\.\?\s*(\.\.\.\?)+/g,'...?').replace(/\s*\/\s*$/,'').replace(/^\/\s*/,'').replace(/\s{2,}/g,' ').trim(),word)}
const repairFragment=(text: string, word: HTMLElement|null|undefined)=>{
 if(!word||!text)return text;const toks=text.split(/\s+/);
 if(!/^[a-zäöüß]/.test(toks[0]))return text;
 const pg=word.closest('.page');const list=pg?Array.from(pg.querySelectorAll<HTMLElement>('.tapWord')):[];
 // The fragment is the first token of the phrase, which need not be the tapped word: find its own word and the one before it.
 const j=list.findIndex(el=>(el.textContent||'').trim()===toks[0]);const prv=j>0?list[j-1]:null;
 const pw=prv?String(prv.dataset.word||''):'';
 // A word ending in a hyphen is a print break whatever its case: «Perso-» + «nalpronomen» is Personalpronomen.
 if(/-$/.test(pw)&&/[A-Za-zÄÖÜäöüß]$/.test(pw.slice(0,-1))){toks[0]=pw.slice(0,-1)+toks[0];return toks.join(' ')}
 return text};
function fullPhrase0(word: HTMLElement|null|undefined,fallback: string){try{if(!word)return fallback;const res=resolveSentence(word);const r=res?.sentence;if(!r)return fallback;const n=r.split(/\s+/).length;const suspect=!res.cell&&(!!res.twin||(!/[.!?…]["“”)]*$/.test(r)&&n>6)||n>45||/\b(\S+) \1\b/.test(r)||(!/[.!?…]["“”)]*$/.test(r)&&/\s(Ich|Du|Er|Sie|Wir|Ihr|Der|Die|Das|Und|Wo|Was|Wer|Wann|Wie)(\s|$)/.test(r)));if(!suspect)return r;const ln=res?.line;const lnBad=!!ln&&(/\b(\S+) \1\b/.test(ln)||(!/[.!?…]["“”)]*$/.test(ln)&&ln.split(/\s+/).length>6));return ln&&!lnBad&&ln.length>=word.textContent!.trim().length?ln:fallback}catch{return fallback}}
function open(word: string|undefined, phrase: string, wanted: 'word'|'sentence',anchor?: Element|null){
 activeAudio.pause();ttsStop();
 anchorPage=(anchor?.closest?.('.page') as HTMLElement|null)??null;trackSegment=null;segmentTicket++;
 current={word:(word||'').replace(/^[.,:;!?…]+|[.,:;!?…]+$/g,''),phrase};mode=wanted;refresh();
 if(!dialog.open){dialog.showModal();dialog.focus()}
 if(mode!=='sentence'){play();return}
 // One sound, after the transcript answers: the card is open at once, and the
 // learner hears the sentence's own second instead of a clip that starts over.
 // A press on Listen in the meantime bumps playGen and takes over.
 const gen=playGen;
 void resolveSentenceTrack(phrase,anchorPage).then(()=>{if(playGen!==gen||!dialog.open||!current)return;if(flatLine(current.phrase)!==flatLine(phrase))return;play()});
}
window.openBookMeaning=open;
meaningStore.connect({retryTranslation(){refresh()},word(){mode='word';refresh(true)},sentence(){mode='sentence';refresh(true);void resolveSentenceTrack(current?.phrase||'',anchorPage).then(()=>{if(mode==='sentence'&&dialog.open)refresh()})},play,pause:()=>{activeAudio.pause();ttsStop()}});
window.initMeanings=()=>{
const selector='.abBody p,.abBody h1,.abBody h2,.abBody h3,.abBody td,.abBody th,.abBody .wordbank,.page h1,.page h2,.page .instruction,.page .assign>span,.page .dialog,.page .person span,.page .bookDialogue span,.page .gapdialog p,.page .bookLines,.page .speakerTable td:first-child,.page .grammar td,.page .communicationTable td,.page .feelings,.page .communication,.batch p,.batch .profile label,.batch .treePerson span,.batch .opinion label>span,.batch .choiceRows label>span,.batch .corrections span,.batch .nameRiddle span,.batch .grammarNote';
const escape=(s: string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phraseRx=new RegExp(Object.keys(window.MENSCHEN_PHRASES).sort((a,b)=>b.length-a.length).map(escape).join('|'),'giu');
function wordNodes(text: string, phrase: string){const out=document.createDocumentFragment();for(const token of text.split(/([A-Za-zÄÖÜäöüß]+(?:[’'-][A-Za-zÄÖÜäöüß]+)*)/)){if(/^[A-Za-zÄÖÜäöüß]/.test(token)){const span=document.createElement('span');span.className='tapWord';span.textContent=token;span.dataset.word=token;span.dataset.phrase=phrase;span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',token+' · Bedeutung');out.append(span)}else out.append(document.createTextNode(token))}return out}
for(const el of document.querySelectorAll(selector)){const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement!.closest('.tapWord,.tapSentence,.translation,button:not(.feeling),select,input,.number,.lnv-panelBox')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const nodes: Node[]=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){const text=node.textContent!;if(!/[A-Za-zÄÖÜäöüß]/.test(text))continue;const out=document.createDocumentFragment();let pos=0;phraseRx.lastIndex=0;for(const match of text.matchAll(phraseRx)){const from=match.index,to=from+match[0].length;if(/[A-Za-zÄÖÜäöüß]/.test(text[from-1]||'')||/[A-Za-zÄÖÜäöüß]/.test(text[to]||''))continue;if(from>pos)out.append(wordNodes(text.slice(pos,from),text.trim()));const sentence=document.createElement('span');sentence.className='tapSentence';sentence.dataset.phrase=match[0];sentence.tabIndex=-1;sentence.append(wordNodes(match[0],match[0]));out.append(sentence);pos=to;}if(pos<text.length)out.append(wordNodes(text.slice(pos),text.trim()));(node as ChildNode).replaceWith(out)}}

function setMode(){document.body.dataset.translationMode=tapMode;selectionStore.update({mode:tapMode});document.querySelectorAll<HTMLElement>('.tapSentence').forEach(s=>{s.tabIndex=tapMode==='sentence'?0:-1;s.setAttribute('role',tapMode==='sentence'?'button':'group');s.setAttribute('aria-label',s.dataset.phrase+' · Satzbedeutung')})}setMode();const toggleMode=()=>{tapMode=tapMode==='word'?'sentence':'word';try{localStorage.setItem('menschen-translation-mode',tapMode)}catch{}setMode()};
// No mode: the text stays selectable, a tap still opens its card and a horizontal drag still turns
// the page. The three gestures are separated by movement and by how long the press is held.
document.body.dataset.textSelection='false';selectionStore.update({selecting:false,actionHidden:true});
let chosen='',chosenRange: Range|null=null;
createArtworkLayers();
// A focusable word swallows a drag: Chromium focuses the span on mousedown and never starts a text
// selection. The word under a mouse press stops being focusable for the length of that press, so a
// drag selects; a plain click still opens the card, and the keyboard keeps its tab stop.
const refocusable=new Set<HTMLElement>();
document.addEventListener('mousedown',(e: any)=>{if(e.button)return;const t=e.target instanceof Element?e.target.closest('.tapWord,.tapSentence') as HTMLElement|null:null;if(!t||!t.hasAttribute('tabindex'))return;t.dataset.tab=t.getAttribute('tabindex')||'0';t.removeAttribute('tabindex');refocusable.add(t)},true);
const restoreFocusable=()=>{for(const t of refocusable){if(t.dataset.tab!==undefined){t.tabIndex=Number(t.dataset.tab)||0;delete t.dataset.tab}}refocusable.clear()};
document.addEventListener('mouseup',restoreFocusable,true);
// A long press is the phone idiom for selecting text. Held still on a word it selects that word and
// the action pill appears; the click that follows the press must not also open the card.
let holdTimer=0,holdAt:[number,number]|null=null,holdConsumed=false;
const cancelHold=()=>{if(holdTimer){clearTimeout(holdTimer);holdTimer=0}holdAt=null};
document.addEventListener('pointerdown',(e: any)=>{if(e.pointerType==='mouse')return;const t=e.target instanceof Element?e.target.closest('.tapWord') as HTMLElement|null:null;if(!t)return;holdAt=[e.clientX,e.clientY];holdConsumed=false;if(holdTimer)clearTimeout(holdTimer);holdTimer=window.setTimeout(()=>{holdTimer=0;const node=Array.from(t.childNodes).find(n=>n.nodeType===Node.TEXT_NODE&&(n.textContent||'').trim());if(!node)return;const r=document.createRange();r.selectNodeContents(node);const sel=window.getSelection();sel?.removeAllRanges();sel?.addRange(r);holdConsumed=true;selectionChanged()},450)},true);
document.addEventListener('pointermove',(e: any)=>{if(!holdAt)return;if(Math.hypot(e.clientX-holdAt[0],e.clientY-holdAt[1])>8)cancelHold()},true);
document.addEventListener('pointerup',()=>{cancelHold();setTimeout(()=>{holdConsumed=false},400)},true);
document.addEventListener('pointercancel',()=>{cancelHold()},true);

const artworkTapStop=(e: any)=>{if(document.body.dataset.textSelection==='true')return;e.stopPropagation()};
function createArtworkLayers(){for(const pg of document.querySelectorAll<HTMLElement>('.page')){pg.querySelectorAll<HTMLElement>('.artText').forEach((e: any)=>e.remove());const pr=pg.getBoundingClientRect(),ratio=pr.width/900;if(!ratio)continue;for(const img of pg.querySelectorAll<HTMLImageElement>('img')){const imgSrc=img.getAttribute('src');if(!imgSrc)continue;const regions=window.ARTWORK_TEXT?.[imgSrc.split('/').pop()!];if(!regions)continue;const r=img.getBoundingClientRect(),style=getComputedStyle(img),contain=style.objectFit==='contain',cover=style.objectFit==='cover';let width=r.width/ratio,height=r.height/ratio,iw=width,ih=height;const aspect=img.naturalWidth/img.naturalHeight;if(contain||cover){const factor=(contain?Math.min:Math.max)(width/img.naturalWidth,height/img.naturalHeight);iw=img.naturalWidth*factor;ih=img.naturalHeight*factor}const left=(r.left-pr.left)/ratio+(width-iw)/2,top=(r.top-pr.top)/ratio+(height-ih)/2;for(const region of regions){const el=document.createElement('span');el.className='artText';el.dataset.unitId=region.id;const tokens=region.text.split(/([A-Za-zÄÖÜäöüß]+(?:[’'-][A-Za-zÄÖÜäöüß]+)*)/).filter((t: string)=>t!=='');if(tokens.length===1&&/^[A-Za-zÄÖÜäöüß]/.test(tokens[0])){el.classList.add('tapWord');el.dataset.word=tokens[0];el.dataset.phrase=region.text;el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',tokens[0]+' · Bedeutung');el.textContent=tokens[0]}else{for(const token of tokens){if(/^[A-Za-zÄÖÜäöüß]/.test(token)){const w=document.createElement('span');w.className='tapWord';w.dataset.word=token;w.dataset.phrase=region.text;w.tabIndex=0;w.setAttribute('role','button');w.setAttribute('aria-label',token+' · Bedeutung');w.textContent=token;el.append(w)}else el.append(document.createTextNode(token))}}el.addEventListener('mousedown',artworkTapStop);el.addEventListener('touchstart',artworkTapStop);const [x,y,w,h]=region.box;Object.assign(el.style,{left:(left+x*iw)+'px',top:(top+y*ih)+'px',width:(w*iw)+'px',height:(h*ih)+'px',fontSize:Math.max(7,h*ih*.75)+'px'});pg.append(el)}}}}
window.createArtworkLayers=createArtworkLayers;
const rerunArtworkLayers=()=>{requestAnimationFrame(createArtworkLayers);setTimeout(createArtworkLayers,250);setTimeout(createArtworkLayers,900)};
// Deferred PageImages activate after the flip event, so rerun the layer pass
// until their src attributes (and thus their regions) are in place.
window.menschenBook?.on('flip',rerunArtworkLayers);window.addEventListener('hashchange',()=>setTimeout(rerunArtworkLayers,0));
onArtResize=()=>requestAnimationFrame(createArtworkLayers);window.addEventListener('resize',onArtResize);
requestAnimationFrame(createArtworkLayers);setTimeout(createArtworkLayers,600);setTimeout(createArtworkLayers,2000);
function selectionChanged(){if(dialog.open)return;const sel=window.getSelection(),text=sel?.toString().trim();const node=sel?.anchorNode,el=(node?.nodeType===Node.ELEMENT_NODE?node:node?.parentElement) as Element;if(!text||!el?.closest('.page')||text.length>1500){selectionStore.update({actionHidden:true});return}chosen=text;chosenRange=sel!.getRangeAt(0).cloneRange();selectionStore.update({actionHidden:false});selectionStore.update({actionLabel:'ترجم التحديد واسمعه: '+text})}
document.addEventListener('selectionchange',selectionChanged);document.querySelector<HTMLInputElement>('#pageJump')!.addEventListener('change',()=>{rerunArtworkLayers()});function compose(text: string){
 const n=selectionNorm(text),exact=Object.entries(window.MENSCHEN_PHRASES).find(([k])=>selectionNorm(k)===n);const exactWord=words[n];const clip=(t: any)=>{const r=records.find((r: any)=>selectionNorm(r.text)===selectionNorm(t));return recordPronunciationUrl(r)};
 if(exact||exactWord)return {text,arabic:exact?.[1]||exactWord,audio:[clip(exact?.[0]||text)].filter(Boolean)};
 const entries=Object.entries(window.MENSCHEN_PHRASES).map(([k,v])=>({k,v,n:selectionNorm(k)})).filter(x=>x.n).sort((a,b)=>b.n.length-a.n.length);let rest=n,arabic: string[]=[],audio: string[]=[];
 while(rest){const found=entries.find((e: any)=>rest===e.n||rest.startsWith(e.n+' '));if(!found)return null;arabic.push(found.v as string);const path=clip(found.k);if(path)audio.push(path);rest=rest.slice(found.n.length).trim()}
 return {text,arabic:arabic.join(' '),audio};
}
function selectedUnits(text: string, range?: Range|null){
 const units=window.BOOK_TEXT_UNITS||[],n=selectionNorm(text);const file=location.pathname.split('/').pop()||'index.html';let candidates=units.filter((u: any)=>u.occurrences.some((o: any)=>o.file===file));
 const page=range?.startContainer?.parentElement?.closest('.page');if(page&&range!.endContainer?.parentElement?.closest('.page')===page)candidates=candidates.filter((u: any)=>u.occurrences.some((o: any)=>o.page===(page as HTMLElement).dataset.page));
 const verb=range?.startContainer?.parentElement?.closest('.verbSentence');if(verb){const unit=candidates.find((u: any)=>selectionNorm(u.text)===selectionNorm((verb as HTMLElement).dataset.phrase!));if(unit)return [unit]}
 const artwork=range?[...document.querySelectorAll<HTMLElement>('.artText')].filter((e: any)=>range.intersectsNode(e)&&e.textContent.trim()).map((e: any)=>candidates.find((u: any)=>u.id===e.dataset.unitId)).filter(Boolean):[];
 const exact=candidates.find((u: any)=>selectionNorm(u.text)===n);if(exact&&!artwork.length)return [exact];
 if(range){const grouped=new Map<Element,{text: string, hit: boolean}>();for(const pg of document.querySelectorAll<HTMLElement>('.page')){const walk=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);while(walk.nextNode()){const node=walk.currentNode;if(node.nodeType===Node.ELEMENT_NODE&&!(node as Element).matches('br,input'))continue;let el=(node.nodeType===Node.TEXT_NODE?node.parentElement:node) as Element;if(el!.closest('button,select,textarea,.n,.sub,.pageNo,.number,.bigN,.feedback,.helper')||(el!.matches('input')&&['radio','checkbox'].includes((el as HTMLInputElement).type)))continue;let target=el.matches('input,br')?el.parentElement!:el;while(target.parentElement&&target.matches('span,b,strong,i,em,small,a')&&!target.matches('.treePerson>span,.person>div>span,.assign>span'))target=target.parentElement;if(!grouped.has(target))grouped.set(target,{text:'',hit:false});const g=grouped.get(target)!;g.text+=el.matches('br')?' ':el.matches('input')?'___':node.textContent!;if(node.nodeType===Node.TEXT_NODE&&node.textContent!.trim()&&range.intersectsNode(node))g.hit=true}}
 const overlap=[...artwork];for(const g of grouped.values()){if(!g.hit)continue;const unit=candidates.find((u: any)=>selectionNorm(u.text)===selectionNorm(g.text));if(unit&&!overlap.includes(unit))overlap.push(unit)}if(overlap.length)return overlap;
 }

 if(artwork.length)return artwork;
 const containing=candidates.filter((u: any)=>selectionNorm(u.text).includes(n));if(containing.length)return [containing.sort((a: any,b: any)=>a.text.length-b.text.length)[0]];
 const hits=candidates.filter((u: any)=>{const t=selectionNorm(u.text);return t.length>2&&n.includes(t)});
 if(hits.length){hits.sort((a: any,b: any)=>n.indexOf(selectionNorm(a.text))-n.indexOf(selectionNorm(b.text))||b.text.length-a.text.length);return hits.filter((u: any,i: number)=>!hits.some((v: any,j: number)=>j!==i&&v.text.length>u.text.length&&selectionNorm(v.text).includes(selectionNorm(u.text))))}
 return [];
}
const cleanSelection=(t:string)=>t.replace(/[•·●○◦▪▫‣⁃∙※]/g,' ').replace(/\s+/g,' ').trim();
const translateSelection=()=>{const text=cleanSelection(chosen);selectionStore.update({actionHidden:true});if(!text)return;let matched=selectedUnits(text,chosenRange);let parts=matched.map((u: any)=>{const base=compose(u.text)||{text:u.text,arabic:u.arabic,audio:[u.audio].filter(Boolean)};return {text:u.text,arabic:window.BOOK_UNIT_ARABIC?.[u.id]||base.arabic||'الجزء ده لسه ناقص من الترجمة.',audio:window.BOOK_UNIT_AUDIO?.[u.id]?[window.BOOK_UNIT_AUDIO[u.id]]:base.audio||[]}});if(!parts.length){const composed=compose(text);if(composed)parts=[composed]}
 if(!parts.length)parts=[{text,arabic:'مفيش ترجمة للجزء ده.',audio:[]}];
 activeAudio.pause();ttsStop();current={selectionParts:parts};mode='sentence';refresh();if(!dialog.open){dialog.showModal();dialog.focus()}play();window.getSelection()?.removeAllRanges()};

selectionStore.connect({toggleMode,translate:translateSelection});
function pageTapWords(pg: Element|null){if(!pg)return [] as HTMLElement[];const out: HTMLElement[]=[];const w=document.createTreeWalker(pg,NodeFilter.SHOW_ELEMENT,{acceptNode:n=>(n as Element).classList?.contains('tapWord')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP});while(w.nextNode())out.push(w.currentNode as HTMLElement);return out}
// Line-break hyphens split one printed word into two tap targets ("spre-" + "chen"). Resolve both halves to the full word so the dictionary lookup and the popup show the complete word.
function resolveHyphen(el: HTMLElement){const word=el.dataset.word||'';if(!word)return word;const list=pageTapWords(el.closest('.page'));const i=list.indexOf(el);if(i<0)return word;
 if(/-$/.test(word)&&list[i+1]){const nxt=(list[i+1].dataset.word||'').replace(/^[.,:;!?…]+/,'');if(/^[a-zäöüß]/.test(nxt))return word.slice(0,-1)+nxt}
 const prv=list[i-1];if(prv&&/-$/.test(prv.dataset.word||'')&&/^[a-zäöüß]/.test(word))return (prv.dataset.word||'').slice(0,-1)+word;
 return word}
let tapDown:[number,number]|null=null;
// A press that moved is a drag or a text selection, not a tap. This is the handler that
// opens a card, so the check belongs here and not only on the redirect below.
const movedSincePress=(e:any)=>e.detail>0&&tapDown!==null&&Math.hypot(e.clientX-tapDown[0],e.clientY-tapDown[1])>8;
const stage=document.querySelector<HTMLElement>('#pageStage')!;
// One way in: a tap and a keypress both resolve the same word and call open() themselves, so a card
// never waits on a synthetic click reaching a listener that may not be there. Enter used to call
// e.target.click(), which the native pages swallow (a keyboard click carries no coordinates, so no
// hit area holds it) and which does nothing at all when no click listener is attached yet.
const openFromTarget=(word: Element|null, sentence: Element|null)=>{
 const w=word as HTMLElement|null, sn=sentence as HTMLElement|null;
 if(!w&&!sn)return;
 if(tapMode==='sentence'||!w)open(w?.dataset.word,fullPhrase(w,sn?.dataset.phrase||w?.dataset.phrase||''),'sentence',w||sn);
 else open(resolveHyphen(w),fullPhrase(w,sn?.dataset.phrase||w.dataset.phrase||''),'word',w||sn);
};
stage.addEventListener('click',(e: any)=>{if(holdConsumed||movedSincePress(e))return;const word=e.target.closest('.tapWord'),sentence=e.target.closest('.tapSentence');if(!word&&!sentence)return;e.stopPropagation();openFromTarget(word,sentence)});
stage.addEventListener('keydown',(e: any)=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target instanceof Element?e.target:null;if(!t)return;const word=t.closest('.tapWord'),sentence=t.closest('.tapSentence');if(!word&&!sentence)return;e.preventDefault();e.stopPropagation();openFromTarget(word,sentence)});for(const span of document.querySelectorAll<HTMLElement>('.tapWord,.tapSentence'))for(const type of ['mousedown','touchstart'])span.addEventListener(type,(e: any)=>e.stopPropagation());
// Tap rule for the Arbeitsbuch shells and every other page that is not the Kursbuch canvas (NativeKb11 applies the same rule itself):
// a word's hit area is its own box grown toward each side by half the gap to its nearest neighbour, never past ~2.8% of the page width
// sideways or the 24 px band vertically. The word whose grown area holds the tap and whose centre is nearest the finger wins; a tap held by no area opens nothing.
let tapRedirect=false;
// A press that moved is a drag or a text selection, not a tap: the browser still fires a click on the common ancestor, which must not become a card.
stage.addEventListener('pointerdown',(e: any)=>{tapDown=[e.clientX,e.clientY]},true);
stage.addEventListener('click',(e: any)=>{if(holdConsumed||tapRedirect||!(e.target instanceof Element))return;if(movedSincePress(e))return;const tgt:Element=e.target;if(tgt.closest('[aria-hidden="true"]'))return;if(tgt.closest('.nkbCanvas,.tapSentence'))return;const tapped=tgt.closest('.tapWord') as HTMLElement|null;if(!tapped&&tgt.closest('input,select,textarea,button,a,audio,output,label,[contenteditable],[data-native-field],.mDrawing'))return;const pg=tgt.closest('.page') as HTMLElement|null;if(!pg)return;const pr=pg.getBoundingClientRect();if(!pr.width)return;const reachX=0.028*pr.width;const ws:{n:HTMLElement;l:number;t:number;r:number;b:number}[]=[];for(const n of pageTapWords(pg)){const q=n.getBoundingClientRect();if(q.width>0&&q.height>0)ws.push({n,l:q.left,t:q.top,r:q.right,b:q.bottom})}
 let best:HTMLElement|null=null,bd=Infinity;const cx=e.clientX,cy=e.clientY;
 for(const a of ws){let gl=Infinity,gr=Infinity,gt=Infinity,gb=Infinity;for(const o of ws){if(o===a)continue;const vOver=o.t<a.b&&o.b>a.t,hOver=o.l<a.r&&o.r>a.l;if(vOver){if(o.r<=a.l)gl=Math.min(gl,a.l-o.r);else if(o.l>=a.r)gr=Math.min(gr,o.l-a.r)}if(hOver){if(o.b<=a.t)gt=Math.min(gt,a.t-o.b);else if(o.t>=a.b)gb=Math.min(gb,o.t-a.b)}}
  const capY=Math.max(0,(24-(a.b-a.t))/2),g=(v:number,cap:number)=>Math.max(0,Math.min(cap,v===Infinity?cap:v/2));
  if(cx<a.l-g(gl,reachX)||cx>a.r+g(gr,reachX)||cy<a.t-g(gt,capY)||cy>a.b+g(gb,capY))continue;const d=Math.hypot(cx-(a.l+a.r)/2,cy-(a.t+a.b)/2);if(d<bd){bd=d;best=a.n}}
 if(best===tapped)return;if(!best){if(tapped){e.preventDefault();e.stopPropagation()}return}
 e.preventDefault();e.stopPropagation();tapRedirect=true;try{best.click()}finally{tapRedirect=false}},true);
};
return()=>{unsubscribeTranslationLanguage();translationVersion++;if(onArtResize)window.removeEventListener('resize',onArtResize);lifecycle.dispose();activeAudio.onended=null;activeAudio.pause();ttsStop();activeAudio.removeAttribute('src');meaningStore.connect({});selectionStore.connect({});delete window.openBookMeaning;delete window.initMeanings};
})();

}
