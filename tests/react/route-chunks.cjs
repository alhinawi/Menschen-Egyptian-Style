const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http'),zlib=require('node:zlib');
const BASELINE=require('./bundle-baseline.json');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((q,r)=>{try{let u=q.url.split('?')[0];if(u==='/')u='/index.html';const f=path.join(root,'dist',u);r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end()}});
(async()=>{await new Promise(r=>server.listen(5297,r));const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});try{
 for(const [route,page,book] of [['l10-12','81','kb11'],['l21-24','70','kb12']]){
  const p=await b.newPage({viewport:{width:390,height:844}});const requests=[],errors=[];p.on('response',r=>{if(r.url().endsWith('.js'))requests.push(r.url())});p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://localhost:5297/'+route+'.html#'+page);await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');
  await p.waitForFunction(()=>{const page=[...document.querySelectorAll('.page')].find(e=>e.dataset.page===location.hash.slice(1));return page&&[...page.querySelectorAll('img')].every(e=>e.complete&&e.naturalWidth)});
  assert(!requests.some(u=>u.includes(book==='kb11'?'NativeKB12-':'NativeKb11-')),'unrelated native book downloaded');
  assert(!requests.some(u=>u.includes('seekable-audio-')),'seek code downloaded before use');
  const main=requests.find(u=>/main-[^/]+\.js$/.test(u));const mainPath=path.join(root,'dist',new URL(main).pathname);
  const mainRaw=fs.statSync(mainPath).size,mainGzip=zlib.gzipSync(fs.readFileSync(mainPath),{level:9}).length;
  // The sentence dictionary (1.28MB raw / 432KB gzip) must stay out of main: it is only needed
  // once a learner taps a sentence. A static import would drag it back into main and every reader
  // page would pay for it before the first line, which is what #1364 removed.

  const dict=require(path.join(root,'src','sentences','sentences-ar.json'));
  const probe=Object.values(dict).sort((a,b)=>b.length-a.length)[0];
  assert(!fs.readFileSync(mainPath,'utf8').includes(probe),'the main chunk must not contain the sentence dictionary');
  // A static import does not always inline the dictionary: Rollup can keep it as a shared chunk
  // and load it eagerly, which costs the same 432KB gzip on every page before the first line.
  assert(!requests.some(u=>/sentences-ar-.*\.js$/.test(u)),'the sentence dictionary must not be requested before the learner taps a sentence');
  // Rollup has two ways to put the dictionary back on the critical path: inline it into main, or
  // keep it as a chunk that is loaded before the learner asks for a sentence. Both cost the same
  // 432KB gzip before the first line, so check every chunk this page actually fetched.
  for(const u of requests){
   let text='';try{text=fs.readFileSync(path.join(root,'dist',new URL(u).pathname),'utf8')}catch{continue}
   assert(!text.includes(probe),'a chunk loaded before the learner taps a sentence contains the sentence dictionary: '+u);
  }
  assert(mainGzip<=BASELINE.budgetGzip,`main bundle ${mainGzip} bytes gzip is over the ${BASELINE.budgetGzip} budget (raw ${mainRaw})`);
  const slack=512;
  assert(mainGzip<=BASELINE.mainGzip+slack,`main bundle grew to ${mainGzip} bytes gzip, baseline ${BASELINE.mainGzip} measured ${BASELINE.measuredOn} (${slack} bytes of slack): shave it back or record why before raising the number`);
  if(mainGzip<BASELINE.mainGzip){BASELINE.mainGzip=mainGzip;BASELINE.measuredOn=new Date().toISOString().slice(0,10);fs.writeFileSync(path.join(__dirname,'bundle-baseline.json'),JSON.stringify(BASELINE,null,2)+'\n');console.log('main bundle shrank to',mainGzip,'bytes gzip; baseline lowered and written to tests/react/bundle-baseline.json');}
  console.log('main bundle',mainRaw,'raw /',mainGzip,'gzip (baseline',BASELINE.mainGzip+', budget',BASELINE.budgetGzip+')');
  await p.screenshot({path:'/tmp/bundle-after-'+page+'.png'});
  console.log(route,page,'route-only native/data chunks and deferred audio PASS',await p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.js')).reduce((sum,e)=>sum+e.transferSize,0)),'JS bytes');
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
