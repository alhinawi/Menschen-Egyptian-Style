// The reader's translation language: an explicit choice, never a default written as one.
//
// History, so nobody "fixes" the code back:
//  - 8e25f5f9 (16 Nov) removed the old 'auto' mode on purpose ("use explicit translation
//    language choices"): TranslationPreference became 'ar' | 'en' | 'de' and the translation
//    stopped following the interface language.
//  - aeb68b3d (#1261, default by visitor country) removed the read()-time rewrite of a stale
//    value to 'ar', on purpose: a default must never be saved as if the student chose it.
// So a stored 'auto' is a legacy value, not a choice: the reader opens Arabic and leaves the
// stored value alone until the student picks a language. The assertions below say exactly that.
//
// Runs against the built app in dist (the same bytes production serves). vite dev blanks the
// page after a reload in this environment on every route, which says nothing about the app.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert');
const root=path.resolve(__dirname,'../..','dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
const server=http.createServer((q,r)=>{try{let u=decodeURIComponent(q.url.split('?')[0].split('#')[0]);if(u==='/')u='/index.html';const f=path.join(root,u);r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end('nf')}});
(async()=>{
await new Promise(r=>server.listen(5290,'127.0.0.1',r));
fs.mkdirSync('test-results/translation-language',{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});
const ready=async p=>{await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true',{timeout:30000});await p.waitForTimeout(600);
 // The library opens on a fullscreen cover; step past it so the reader is reachable.
 const cover=p.locator('.coverOpen');if(await cover.count()){await cover.first().evaluate(el=>el.click()).catch(()=>{});await p.waitForTimeout(900);}};
const open=async(p,de,en)=>{await p.evaluate(([d])=>window.openBookMeaning(d,d,'sentence'),[de]);await p.locator('.meaningPopup[open]').waitFor();const t=p.locator('.meaningTranslation');const out={text:(await t.innerText()).trim(),lang:await t.getAttribute('lang'),source:await p.locator('.meaningPopup').getAttribute('data-translation-source')};await p.locator('.meaningClose').click();return out;};
try{
const p=await b.newPage({viewport:{width:390,height:844}});
await p.addInitScript(()=>{if(!localStorage.getItem('menschen-translation-language'))localStorage.setItem('menschen-translation-language','auto')});
await p.goto('http://127.0.0.1:5290/#9');await ready(p);
// A legacy 'auto' is not a choice: Arabic on screen, stored value untouched.
let m=await open(p,'Und wer bist du?');
assert.equal(m.lang,'ar-EG','a legacy auto must open the Egyptian Arabic translation');
assert((await p.evaluate(()=>localStorage.getItem('menschen-translation-language')))==='auto','the reader must not rewrite a value the student never chose');

// English interface and English translation, both chosen.
await p.locator('.profileTrigger').click();
await p.locator('.profileLanguageChoice[lang=en]').click();
await p.locator('.profileTranslationChoice').nth(1).click();
await p.locator('.profileTrigger').click();
m=await open(p,'Und wer bist du?');
assert.equal(m.text,'And who are you?','the chosen English translation must show');
assert.equal(m.lang,'en');
await p.screenshot({path:'test-results/translation-language/english-sentence-390.png'});

// Arabic translation while the interface stays English: the two choices are independent.
await p.locator('.profileTrigger').click();
await p.getByRole('button',{name:'Arabic',exact:true}).click();
await p.locator('.profileTrigger').click();
m=await open(p,'Und wer bist du?');
assert.equal(m.lang,'ar-EG');
assert(m.text.includes('مين'),'the Arabic sentence translation must show');
await p.screenshot({path:'test-results/translation-language/arabic-independent-390.png'});

// A chosen language survives a reload.
await p.reload();await ready(p);
m=await open(p,'Und wer bist du?');
assert.equal(m.lang,'ar-EG','the chosen Arabic must survive a reload');

// Three choices, and an honest missing state rather than a made-up translation.
await p.locator('.profileTrigger').click();
assert.equal(await p.locator('.profileTranslationChoice').count(),3,'the settings must offer three translation languages');
await p.locator('.profileLanguageChoice[lang=en]').click();
await p.locator('.profileTranslationChoice').nth(1).click();
await p.locator('.profileTrigger').click();
await p.evaluate(()=>window.openBookMeaning('NICHT_IM_KORPUS','NICHT_IM_KORPUS','word'));
assert((await p.locator('.meaningTranslation').innerText()).includes('not available'),'a word with no English gloss must say so');
assert.equal(await p.locator('.meaningPopup').getAttribute('data-translation-source'),'missing');
await p.locator('.meaningClose').click();

// German persists like any other explicit choice.
await p.locator('.profileTrigger').click();
await p.locator('.profileTranslationChoice').nth(2).click();
await p.locator('.profileTrigger').click();
await p.reload();await ready(p);
assert.equal(await p.evaluate(()=>localStorage.getItem('menschen-translation-language')),'de');
m=await open(p,'Und wer bist du?');
assert.equal(m.lang,'de');
await p.locator('.profileTrigger').click();
await p.screenshot({path:'test-results/translation-language/settings-390.png'});
console.log('PASS: legacy auto opens Arabic and is left untouched, explicit English/Arabic/German, reload persistence, three choices, honest missing-English state.');
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
