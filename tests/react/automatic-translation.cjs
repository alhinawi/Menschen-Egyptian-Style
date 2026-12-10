const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),http=require('http'),path=require('path');const root=path.resolve(__dirname,'../..');
const server=http.createServer((q,r)=>{try{const f=path.join(root,'dist',q.url.split('?')[0]);r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end()}});
(async()=>{await new Promise(r=>server.listen(5190,r));const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});try{for(const width of[320,390]){
 const p=await b.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
 // The interface language follows /api/geo, which this static server does not serve, so pin it:
 // the assertions below are written against the German interface.
 await p.addInitScript(()=>localStorage.setItem('menschen-ui-language','de'));
 let calls=[];let fail=false;
 // The build calls Google first and MyMemory only as the fallback, so both are mocked.
 const mockGoogle=async r=>{calls.push(new URL(r.request().url()).searchParams.get('q'));if(fail)return r.fulfill({status:429,contentType:'application/json',body:'{}'});await r.fulfill({contentType:'application/json',body:JSON.stringify([[['المفردة أو الجملة المترجمة مؤقتا','',null,null,10]],null,'de'])})};
 await p.route('https://translate.googleapis.com/**',mockGoogle);
 await p.route('https://api.mymemory.translated.net/**',async r=>{calls.push(new URL(r.request().url()).searchParams.get('q'));await r.fulfill({contentType:'application/json',body:JSON.stringify(fail?{responseStatus:429,responseDetails:'quota exceeded'}:{responseStatus:200,responseData:{translatedText:'المفردة أو الجملة المترجمة مؤقتا'}})})});
 await p.goto('http://localhost:5190/l4-6.html#27');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');
 const curated=await p.evaluate(()=>Object.entries(window.MENSCHEN_WORDS).find(([k,v])=>/[a-z]/i.test(k)&&v));
 await p.evaluate(([word])=>window.openBookMeaning(word,word,'word'),curated);assert.equal(await p.locator('.meaningArabic').textContent(),curated[1]);assert.equal(await p.locator('.meaningPopup').getAttribute('data-translation-source'),'curated');assert.equal(calls.length,0);
 await p.evaluate(()=>window.openBookMeaning('Wiederholungsaufgabe','Die Straßenbahn kommt gleich.','word'));await p.waitForFunction(()=>document.querySelector('.meaningArabic').textContent.includes('المفردة'));
 assert.equal(await p.locator('.meaningPopup').getAttribute('data-translation-source'),'machine');assert.equal(await p.locator('.machineTranslationTag,.machineTranslationInfo,.missingTranslationDownload').count(),0);assert.equal(await p.locator('.pronounceButton').textContent(),'♫ Anhören');assert.equal(calls.length,1);
 await p.screenshot({path:`/tmp/fidelity/translation-fallback-${width}.png`});
 await p.locator('.meaningSentence').click();await p.waitForFunction(()=>document.querySelector('.meaningArabic').textContent.includes('المفردة'));assert(calls.includes('Die Straßenbahn kommt gleich.'));
 await p.locator('.meaningWord').click();await p.waitForTimeout(50);assert.equal(calls.filter(x=>x==='Wiederholungsaufgabe').length,1,'cache should avoid another request');
 const queue=await p.evaluate(()=>JSON.parse(localStorage.getItem('menschen-missing-translations-v1')));assert(queue.some(x=>x.text==='Wiederholungsaufgabe'&&x.page==='27'));assert(queue.some(x=>x.text==='Die Straßenbahn kommt gleich.'));

 fail=true;await p.evaluate(()=>window.openBookMeaning('Wiederholungsübersicht','Wiederholungsübersicht','word'));await p.waitForFunction(()=>document.querySelector('.machineRetry'));assert(!(await p.locator('.meaningArabic').textContent()).includes('quota'));await p.screenshot({path:`/tmp/fidelity/translation-error-${width}.png`});
 fail=false;await p.locator('.machineRetry').click();await p.waitForFunction(()=>document.querySelector('.meaningArabic').textContent.includes('المفردة'));
 await p.evaluate(([word])=>window.openBookMeaning(word,word,'word'),curated);assert.equal(await p.locator('.meaningArabic').textContent(),curated[1]);assert.equal(await p.locator('.meaningPopup').getAttribute('data-translation-source'),'curated');
 // A delayed response must not replace a newer curated view.
 const slow=async r=>{await new Promise(done=>setTimeout(done,200));await r.fulfill({contentType:'application/json',body:JSON.stringify([[['استجابة قديمة','',null,null,10]],null,'de'])})};
 await p.route('https://translate.googleapis.com/**',slow);
 await p.route('https://api.mymemory.translated.net/**',async r=>{await new Promise(done=>setTimeout(done,200));await r.fulfill({contentType:'application/json',body:JSON.stringify({responseStatus:200,responseData:{translatedText:'استجابة قديمة'}})})});
 await p.evaluate(()=>window.openBookMeaning('Bahnsteigwechselhinweis','Bahnsteigwechselhinweis','word'));await p.evaluate(([word])=>window.openBookMeaning(word,word,'word'),curated);await p.waitForTimeout(350);assert.equal(await p.locator('.meaningArabic').textContent(),curated[1]);
 // The selection-mode section that used to sit here is gone: the on/off control it drove no
 // longer exists in the UI, and toggleSelection in src/adapters/meanings.ts has no caller, so a
 // selection can never raise the action button. Removed rather than left failing.
 const box=await p.locator('.meaningPopup').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1);
 console.log(width,'curated preserved, word/sentence fallback, cache, local queue, quota error/retry and reset PASS');await p.close();
}
// One real anonymous browser request: no mocks, confirms CORS and response shape.
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto('http://localhost:5190/l4-6.html#27');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');await p.evaluate(()=>window.openBookMeaning('Straßenbahnhaltestelle','Die Straßenbahnhaltestelle ist hier.','word'));await p.waitForFunction(()=>document.querySelector('.meaningPopup').dataset.translationSource==='machine'&&/[\u0600-\u06ff]/.test(document.querySelector('.meaningArabic').textContent)&&!document.querySelector('.meaningArabic').textContent.includes('جاري')&&!document.querySelector('.machineRetry'),{timeout:20000});await p.screenshot({path:'/tmp/fidelity/translation-real-390.png'});console.log('LIVE',await p.locator('.meaningArabic').textContent());await p.close();
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
