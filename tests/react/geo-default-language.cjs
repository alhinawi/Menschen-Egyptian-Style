// Visitors with no saved choice get their country's language (UI + translation); a saved choice wins.
// When the country lookup fails (offline, blocked, slow) the interface follows the browser, but the
// translation stays Egyptian Arabic: the book is Egyptian-Arabic-first and the center has no internet.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=req.url.split('?')[0].split('#')[0];const f=path.join(root,'dist',u==='/'?'index.html':u);try{res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end('nf')}});
(async()=>{
await new Promise(r=>server.listen(5199,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox','--lang=en-US']});
// country null = the lookup itself fails, the way it does with no network.
const run=async(country,saved,{translation,probe=false,locale='en-US'}={})=>{const p=await b.newPage({viewport:{width:390,height:650},locale});if(country)await p.route('**/api/geo',r=>r.fulfill({json:{country}}));else await p.route('**/api/geo',r=>r.abort());await p.route('**/menscheny-api**',r=>r.fulfill({json:{}}));
 if(saved)await p.addInitScript(l=>localStorage.setItem('menschen-ui-language',l),saved);
 if(translation)await p.addInitScript(l=>localStorage.setItem('menschen-translation-language',l),translation);
 await p.goto('http://127.0.0.1:5199/index.html#howto');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');await p.waitForTimeout(600);
 const r=await p.evaluate(()=>({ui:document.documentElement.dataset.uiLanguage,dir:document.documentElement.dir,stored:localStorage.getItem('menschen-ui-language')}));
 if(probe){await p.goto('http://127.0.0.1:5199/l4-6.html#27');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');
  const word=await p.evaluate(()=>Object.entries(window.MENSCHEN_WORDS).find(([k,v])=>/[a-z]/i.test(k)&&v));
  await p.evaluate(([w])=>window.openBookMeaning(w,w,'word'),word);await p.waitForSelector('.meaningPopup[open]');
  r.translation=await p.evaluate(()=>document.querySelector('.meaningPopup').dataset.translationLanguage);}
 await p.close();return r};
const exp=[['EG',null,'ar'],['DE',null,'de'],['AT',null,'de'],['GB',null,'en'],['US',null,'en'],['AE',null,'en'],['SA',null,'ar'],['FR',null,'en'],['DE','en','en'],['EG','de','de']];
let bad=0;for(const[c,s,w]of exp){const r=await run(c,s);const ok=r.ui===w&&(s?r.stored===s:r.stored===null);if(!ok)bad++;console.log(ok?'PASS':'FAIL',c,s||'-',JSON.stringify(r))}
// The card, in order: Arabic browser -> Arabic; else the country's language when the book has
// meanings in it; else Arabic when the interface is Arabic; else English. The interface always
// follows the country. German has no corpus (src/meanings/german/ holds no batch), so a German
// visitor keeps a German interface and gets the English card.
for(const [label,country,loc,wantUi,wantTr] of [
 ['EG + ar browser','EG','ar-EG','ar','ar'],
 ['EG + en browser','EG','en-US','ar','ar'],
 ['GB + ar browser','GB','ar-EG','en','ar'],
 ['GB + en browser','GB','en-GB','en','en'],
 ['DE + de browser','DE','de-DE','de','en'],
 ['DE + ar browser','DE','ar-EG','de','ar'],
 ['BR + pt browser','BR','pt-BR','en','en'],
]){const r=await run(country,null,{probe:true,locale:loc});const ok=r.translation===wantTr&&r.ui===wantUi&&r.stored===null;if(!ok)bad++;console.log(ok?'PASS':'FAIL',label,'interface',wantUi,'translation',wantTr,JSON.stringify(r))}
// The reader picked the Arabic interface on a non-Arabic phone in a non-Arabic country, and never
// saved a translation language: the card must be Arabic. This is the case the QA found: an English
// phone, interface switched to Arabic, card said "who" for "Wer".
for(const [label,country,loc] of [
 ['saved ar interface, US','US','en-US'],
 ['saved ar interface, DE','DE','en-US'],
 ['saved ar interface, no lookup',null,'en-US'],
]){const r=await run(country,'ar',{probe:true,locale:loc});const ok=r.translation==='ar'&&r.ui==='ar';if(!ok)bad++;console.log(ok?'PASS':'FAIL',label,'translation ar',JSON.stringify(r))}
// No country answer: the interface still follows the browser (en-US here), the translation does not.
const offline=[['default',null,'ar'],['saved en','en','en'],['saved de','de','de']];
for(const[label,translation,want]of offline){const r=await run(null,null,{translation,probe:true});const ok=r.translation===want&&r.ui==='en';if(!ok)bad++;console.log(ok?'PASS':'FAIL','no lookup',label,JSON.stringify(r))}
await b.close();server.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);server.close();process.exit(1)});
