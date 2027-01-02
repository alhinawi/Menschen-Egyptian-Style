// Closed banks are explicit, page-scoped, and independent of the answer key.
//
// Identity rule, learned the hard way: a page's book comes from the page itself
// (data-native-book, stamped from the lesson config), never from the route name.
// Deriving identity from a filename fails in both directions: ab-a21-m1 looks like
// ab-a11, and kb-a22-m4 belongs to no name list at all. That mistake shipped in this
// test until 31 Dec 2026 and it silently compared one book's rules against another
// book's pages (PRs 1167/1168 changed the pages under it and nobody could see why).
// A route without a book is a failure here, not a skip.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),rules=require('../../src/exercises/fixed-choices.json');
const manifest=require('../../src/lessons/manifest.json');
// When the page and the rule disagree, the printed book is the judge: not the page and
// not the rule. The default direction is that the page gains what the print carries
// (p70 Kuchen, p72 manchmal, p82 Gepaeck, p85 geschlafen), never that the rule is cut
// down to the size of a short page. Cutting the rule to match a short page matches the
// rule to the defect. And when the print itself is unreadable - a bad scan, a word that
// cannot be read - the page stays in NOT_COVERED with a written reason: no guessing a
// word into a bank. (owner, 2026-12-31, from QA)
// Rule pages whose ids do not exist on the page that renders today. Closed list, one line each,
// with the measured reason. The gate prints them every run; a listed page that starts matching
// fails the run so the entry cannot rot. Fixing these is content work, not a test change.
const NOT_COVERED={
};
const server=http.createServer((q,r)=>{try{const f=path.join(root,'dist',q.url.split('?')[0]);r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end()}});
(async()=>{
 await new Promise(r=>server.listen(5196,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome-stable',args:['--no-sandbox']});
 const seen=new Set(),unknown=[],counted={},notCovered=[],deadIds=[],fieldCount={};
 let count=0;
 try{
  const page=await b.newPage();
  // The reader resumes the last page read in a book; without this the sweep silently
  // opens a different module's pages and measures them under this route's name.
  await page.addInitScript(()=>{try{localStorage.clear()}catch{}});
  for(const [file,c] of Object.entries(manifest).filter(([f,c])=>c.reader&&!f.includes('viewer'))){
   await page.goto('http://127.0.0.1:5196/'+file);
   try{await page.waitForFunction(()=>document.documentElement.dataset.bookReady==='true')}
   catch(e){throw new Error(file+': page did not boot within 30s ('+e.message.split('\n')[0]+')')}
   const pages=await page.evaluate(()=>[...document.querySelectorAll('.page')].map(h=>({pg:h.dataset.page,book:h.getAttribute('data-native-book')})));
   const expected=manifest[file]&&manifest[file].book;
   const wrong=pages.filter(p=>p.book&&expected&&p.book!==expected);
   assert.deepEqual(wrong.map(p=>p.book),[],file+': opened pages of the wrong book (expected '+expected+')');
   assert.equal(await page.evaluate(()=>document.querySelectorAll('.page').length>0),true,file+': no pages rendered');
   for(const p of pages){
    if(!p.book){unknown.push(file+' page '+p.pg);continue}
    const key=p.book+':'+p.pg;
    const rs=rules[key];
    if(!rs)continue;
    seen.add(key);
    const holder=page.locator('.page[data-page="'+p.pg+'"]');
    fieldCount[key]=await holder.locator('[data-native-field],[data-field-id]').count();
    if(NOT_COVERED[key]){notCovered.push(key);const present=await holder.locator('[data-native-field]').evaluateAll(es=>es.map(e=>e.getAttribute('data-native-field')));
     const nowPresent=rs.flatMap(r=>r.ids||[]).filter(i=>present.includes(i));
     assert.deepEqual(nowPresent,[],key+': listed NOT_COVERED but these ids now exist: '+nowPresent.join(', '));
     continue}
    for(const rule of rs){
     assert.equal(rule.options.length,new Set(rule.options).size,key+' duplicate option');
     const ids=rule.ids||(rule.prefix?await holder.locator('[data-native-field^="'+rule.prefix+'"]').evaluateAll(es=>es.map(e=>e.getAttribute('data-native-field'))):[]);
     for(const id of ids){
      const el=holder.locator('[data-native-field="'+id+'"],[data-field-id="'+id+'"]');
      // A rule id with no field on the page that renders today is a dead rule: the
      // student never sees the bank. Collect them all and fail once at the end, so a
      // run reports the count instead of dying on the first one and hiding the rest.
      if(await el.count()===0){deadIds.push(key+' '+id);continue}
      assert.equal(await el.count(),1,key+' '+id+' resolves once');
      assert.equal(await el.evaluate(e=>e.tagName),'SELECT',key+' '+id+' is a select');
      const bank=await el.locator('option').evaluateAll(os=>os.map(o=>o.value));
      if(bank.slice(1).some(v=>/^\d+:/.test(v))){
       // A vowel-mark field: '62:lang' draws the mark at 62% of the line with class lang.
       // The number is a position, the word after it is the bank word, and the full values
       // must stay distinct or the two positions collapse into one choice.
       const words=bank.slice(1).map(v=>v.replace(/^\d+:/,''));
       assert.deepEqual([...new Set(words)].sort(),[...new Set(rule.options)].sort(),key+' '+id+' bank words');
       assert.equal(new Set(bank).size,bank.length,key+' '+id+' options must stay distinct (offset included)');
      }else assert.deepEqual(bank,['',...rule.options],key+' '+id+' exact bank');
      count++;counted[key]=(counted[key]||0)+1;
     }
    }
   }
  }
 }finally{await b.close();server.close()}
 const nc=[...new Set(notCovered)];
 if(nc.length)console.log('NOT covered by this gate (closed list, '+nc.length+'):\n  '+nc.map(k=>k+' — '+NOT_COVERED[k]).join('\n  '));
 const stale=Object.keys(NOT_COVERED).filter(k=>!seen.has(k));
 assert.deepEqual(stale,[],'NOT_COVERED lists pages that no route renders: '+stale.join(', '));
 assert.deepEqual(unknown,[],'book unknown for '+unknown.length+' page(s): '+unknown.slice(0,8).join(', '));
 const allKeys=Object.keys(rules);
 const never=allKeys.filter(k=>!seen.has(k));
 assert.deepEqual(never,[],'rule pages that no route renders (the rule can never apply): '+never.join(', '));
 // The two gates this suite was missing. A dead id means the rule names a field the page
 // does not draw, so the book's word bank never reaches the student; a rule page that
 // renders zero fields means the page itself came up empty and every id on it is dead
 // for a different reason. Both are counted, both fail the run, and the count is printed
 // whether the run passes or fails.
 const zeroField=Object.keys(rules).filter(k=>seen.has(k)&&(fieldCount[k]||0)===0);
 const ruleIdCount=Object.keys(rules).reduce((n,k)=>n+(rules[k]||[]).reduce((m,r)=>m+(r.ids||[]).length,0),0);
 console.log('fixed choices: '+allKeys.length+' rule pages, '+count+' fields matched, '+ruleIdCount+' rule ids checked, '+deadIds.length+' dead, '+zeroField.length+' rule pages with zero fields');
 assert.deepEqual(zeroField,[],'rule pages that rendered zero fields ('+zeroField.length+'): '+zeroField.join(', '));
 assert.deepEqual(deadIds,[],'rule ids with no field on the page that renders today ('+deadIds.length+'): '+deadIds.slice(0,12).join(', ')+(deadIds.length>12?' …':''));
 console.log('PASS fixed choices: '+allKeys.length+' pages, '+count+' fields, every rule page rendered and every bank matched');
})().catch(e=>{console.error(e);process.exitCode=1});
