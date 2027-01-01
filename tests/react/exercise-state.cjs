const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');const root=path.resolve(__dirname,'../..'),manifest=require('../../src/lessons/manifest.json'),SCAN=Object.fromEntries(fs.readdirSync(path.join(root,'src/scan-data'),{withFileTypes:true}).filter(e=>e.isDirectory()).flatMap(e=>fs.readdirSync(path.join(root,'src/scan-data',e.name)).filter(f=>f.endsWith('.json')).map(f=>{const d=JSON.parse(fs.readFileSync(path.join(root,'src/scan-data',e.name,f),'utf8'));return[d.book+':'+d.page,d]})));const server=http.createServer((req,res)=>{const f=path.join(root,'dist',req.url.split('?')[0]);try{res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end('not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const BASE='http://127.0.0.1:'+server.address().port;const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});try{const args=process.argv.slice(2);
// EXERCISE_SHARD=2/4 (or --shard 2/4) runs every fourth file of the sorted list, so CI can
// spread the 52-file sweep over parallel jobs instead of one long run.
const shardArg=args.find(a=>a.startsWith('--shard='))?.slice(8)||process.env.EXERCISE_SHARD||'';
const shard=shardArg.split('/').map(Number);
const only=args.filter(a=>!a.startsWith('--shard='));
const files=Object.entries(manifest).filter(([,c])=>c.reactExercises).filter(([f])=>!only.length||only.includes(f)).filter((_,i)=>!(shard.length===2&&shard[0]>0&&shard[1]>0)||i%shard[1]===shard[0]-1);
if(shard.length===2&&shard[0]>0)console.log('SHARD',shard[0]+'/'+shard[1],'files',files.length);
for(const [file,cfg]of files){let p=await b.newPage({viewport:{width:390,height:844}});await p.goto(BASE+'/'+file);await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');const result=await p.evaluate(()=>{let n=0,bad=[];for(const f of document.querySelectorAll('.batchQuiz,.simpleQuiz,#names,#speakers')){if(f.id==='names'){f.querySelector('input[name=paco][value=Paco]').checked=true;f.querySelector('input[name=nicole][value=Nicole]').checked=true}else if(f.id==='speakers'){[1,2,2,1,1,0,2,1,2].forEach((a,i)=>{f.querySelector('input[name=s'+i+'][value="'+a+'"]').checked=true})}else if(!f.querySelector('[data-answer]'))continue;const used=new Set();for(const el of f.querySelectorAll('[data-answer]')){if(el.type==='radio'){el.checked=true}else if(el.classList.contains('radioGroup')){el.querySelector('input[value="'+el.dataset.answer.split('|')[0]+'"]').checked=true}else if(el.type==='checkbox')el.checked=el.dataset.answer==='true';else{const answers=el.dataset.answer.split('|');let v=f.dataset.key==='ab2-t3'?answers.find(x=>!used.has(x))||answers[0]:answers[0];el.value=el.options?[...el.options].find(o=>answers.some(a=>a.normalize('NFC').toLowerCase().replace(/[.!?]+$/,'').trim().replace(/\s+/g,' ')===o.value.normalize('NFC').toLowerCase().replace(/[.!?]+$/,'').trim().replace(/\s+/g,' ')))?.value||'':v;used.add(v)}}f.requestSubmit();if(!f.querySelector('.feedback.good'))bad.push(f.dataset.key);n++}return{n,bad}});assert.deepEqual(result.bad,[],file);
let graded=result.n;
for(const meta of await p.locator('.hybridScan').evaluateAll(els=>els.map(e=>({book:e.dataset.scanBook,page:e.dataset.scanPage})))){
const scan=p.locator('.hybridScan[data-scan-book='+JSON.stringify(meta.book)+'][data-scan-page='+JSON.stringify(meta.page)+']');
 {const h=await scan.elementHandle();await p.evaluate(el=>{const pages=[...(window.menschenPages||[])];const i=pages.findIndex(pg=>pg&&pg.contains(el));if(i>=0)window.bookPage(i)},h);await p.waitForFunction(el=>{const pages=[...(window.menschenPages||[])];const i=pages.findIndex(pg=>pg&&pg.contains(el));return window.menschenBook&&window.menschenBook.getCurrentPageIndex&&window.menschenBook.getCurrentPageIndex()===i},h);await p.waitForFunction(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0},h,{timeout:5000});await p.waitForTimeout(120)}
 const book=await scan.getAttribute('data-scan-book'),pg=await scan.getAttribute('data-scan-page'),data=SCAN[book+':'+pg];
 assert(data,file+' scan-data '+book+':'+pg);if(!data.groups.length||!data.fields.some(f=>f.answer!==undefined))continue;
 // Fields that share one answer list hold one alternative each (a sort-into-columns task), so
 // the list is distributed across them instead of every field taking the first entry.
 const shared={};for(const f of data.fields){if(f.answer===undefined||f.kind==='radio'||f.kind==='checkbox')continue;if(!f.answer.includes('|'))continue;(shared[f.answer]=shared[f.answer]||[]).push(f.id)}
 const assign={};for(const [list,ids] of Object.entries(shared)){const alts=list.split('|');ids.forEach((id,i)=>{assign[id]=alts[i%alts.length]})}
 const radios={};
 for(const f of data.fields){
  if(f.answer===undefined)continue;
  const loc=scan.locator('[data-field-id='+JSON.stringify(f.id)+']');
  if(f.kind==='radio'){if(f.answer.split('|').includes('true'))radios[f.name||f.id]=f.id}
  else if(f.kind==='checkbox'){await loc.evaluate((e,want)=>{if(e.checked!==want)e.click()},f.answer.split('|').includes('true'))}
  else if(await loc.evaluate(e=>e.tagName==='SELECT')){const want=assign[f.id]||f.answer.split('|')[0];const hit=await loc.evaluate((e,w)=>{const os=[...e.options];const m=os.find(o=>o.value===w)||os.find(o=>o.value.toLowerCase()===String(w).toLowerCase())||os.find(o=>o.textContent.trim().toLowerCase()===String(w).trim().toLowerCase());return m?m.value:null;},want);assert.notEqual(hit,null,`${file} ${book}:${pg} ${f.id}: no option matches "${want}" (options: ${await loc.evaluate(e=>[...e.options].map(o=>o.value).join(', '))})`);await loc.selectOption(hit);}
  else await loc.fill(assign[f.id]||f.answer.split('|')[0]);
 }
 for(const id of Object.values(radios))await scan.locator('[data-field-id='+JSON.stringify(id)+']').evaluate(e=>e.click());
 // Matching tasks pair a left button with a right one through the store: click the left
 // item, let the state settle, then click the right item that carries data-match-right.
 for(const m of (data.matchings||[])){
  if(!m.answers)continue;
  const lefts=scan.locator('.sharedMatching button[aria-pressed]');
  for(let i=0;i<m.answers.length;i++){
   await lefts.nth(i).evaluate(e=>e.click());await p.waitForTimeout(150);
   await scan.locator('.sharedMatching [data-match-right="'+String(m.answers[i])+'"]').evaluate(e=>e.click());await p.waitForTimeout(150);
  }
 }
 for(const btn of await scan.locator('.hybridCheck button').all())await btn.evaluate(b=>b.click());
 const outs=await scan.locator('.hybridCheck output').allTextContents();
 assert(outs.length>0&&outs.every(t=>t.includes('Richtig')),file+' scan '+pg+' grading: '+outs.join(','));
 graded++;
}
assert(graded>0||await p.locator('[data-native-field],.nabField,.mField,.naField,.nkbField').count()>0,file+' must contain a graded legacy task or its native replacement');if(file==='l2-3.html'&&await p.locator('.batchQuiz').count()){await p.evaluate(()=>{const f=document.querySelector('.batchQuiz');f.querySelector('[data-answer]').value='definitely wrong';f.requestSubmit()});assert(await p.locator('.feedback.retry').count());await p.screenshot({path:'/downloads/react-native-exercise.png'})}console.log(file,result.n,'React-graded forms PASS');await p.close()}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
