const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');const root=path.resolve(__dirname,'../..');const server=http.createServer((req,res)=>{const f=path.join(root,'dist',req.url.split('?')[0]);try{res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end('not found')}});
(async()=>{await new Promise(r=>server.listen(5190,'127.0.0.1',r));const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});try{const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:5190/ab-a12-l13-16.html#6');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');const task=p.locator('.page[data-page="6"] [data-check="6-3a"]');await task.locator('button').evaluate(e=>e.click());assert.match(await task.locator('output').textContent(),/Noch/);for(const [id,answer]of Object.entries({'6-r1':'Restaurant','6-r2':'Zentrum','6-r3':'Bahnhof','6-r4':'Bank','6-r5':'Post','6-r6':'Ampel'}))await p.locator('[data-native-field="'+id+'"]').fill(answer);await task.locator('button').evaluate(e=>e.click());assert.match(await task.locator('output').textContent(),/Richtig/);assert.equal(await p.locator('#pageJump option').count(),await p.locator('.page').count());console.log('native vocabulary wrong/right feedback and printed page choices PASS');await p.goto('http://127.0.0.1:5190/ab-l10-12.html');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');
 // The route opens on page 78 and the rating row lives on page 98. A field on a page that is not
 // showing has no box, so a click on it waits until the test times out instead of failing on the
 // behaviour it meant to measure. Jump with the reader's own page control, and check the page the
 // reader actually landed on before measuring anything.
 const jump=async(n)=>{await p.evaluate(n=>{const s=document.querySelector('#pageJump');const o=[...s.options].find(o=>Number(o.value)===n);if(!o)throw new Error('no page option '+n);s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))},n);await p.waitForTimeout(800);};
 await jump(20);assert.equal(await p.evaluate(()=>location.hash),'#98','the page control lands on page 98');
 // The self-assessment row is a set of radios in the HybridScan rendering
 // (input.hybridField[data-field-id="rate-0-0"] ...), not the BookMarkup-era
 // .rateRow/.rateDot spans this test was written against: those classes exist
 // nowhere in the shipped page. Selected state is `checked`, not a class.
 // Page-scoped on purpose: the id rate-0-0 exists on both page 98 and page 99 of this route, and a
 // document-wide .first() picked whichever the DOM put first, so the test could click a hidden copy
 // on another page and still call the result a rating.
 const dot=p.locator('.page[data-page="98"] [data-field-id="rate-0-0"]');
 const store=async(pg)=>p.evaluate(pg=>localStorage.getItem('menschen-hybrid-ab-a11-'+pg),pg);
 await dot.click({force:true});await p.waitForTimeout(300);
 assert.equal(await dot.isChecked(),true,'rating radio selects');
 assert.equal(await store(98),'{"rate-0":"0"}','the selected rating is stored');
 // Tapping a rating a second time to clear it is NOT supported in the current shape, and this test
 // does not assert it. It was built and measured three times (Jan 2 2027): the value left storage,
 // but the dot stayed filled until something else re-rendered it; and the fix that made the dot
 // follow the store ran on timers (250/600/1200 ms) whose result differed between two runs of the
 // same assertion. A state that depends on the clock is worse than a feature that is not there, so
 // the clear was dropped and a rating stays one-way. If it returns, it needs a shape that does not
 // depend on timers, and this comment is the record of why the obvious one was rejected.
 await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');await p.waitForTimeout(500);
 assert.equal(await p.locator('.page[data-page="98"] [data-field-id="rate-0-0"]').isChecked(),true,'a saved rating survives a reload');
 assert.equal(await store(98),'{"rate-0":"0"}','a saved rating stays stored after a reload');
 console.log('native rating select and reload persistence PASS');
 // The other half of the rule: an answer radio stays one-way. A chosen answer is a choice, not a
 // judgement, and a second tap on it must not erase it. Page 94 carries ordinary radios (t2-b).
 await jump(16);assert.equal(await p.evaluate(()=>location.hash),'#94','the page control lands on page 94');
 const answer=p.locator('.page[data-page="94"] [data-field-id="t2-b-hat"]');
 await answer.click({force:true});await p.waitForTimeout(300);
 assert.equal(await answer.isChecked(),true,'answer radio selects');
 await answer.click({force:true});await p.waitForTimeout(400);
 assert.equal(await answer.isChecked(),true,'a chosen answer is not cleared by a second tap');
 assert.equal(await store(94),'{"t2-b":"hat"}','the answer stays stored');
 console.log('answer radio stays one-way PASS');
assert.deepEqual(errors,[]);await p.close()}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
