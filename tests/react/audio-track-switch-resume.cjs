const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),http=require('http'),path=require('path');const root=path.resolve(__dirname,'../..');
// Mimics Cloudflare Pages: Range headers are ignored, full body with 200, no Accept-Ranges.
const server=http.createServer((q,r)=>{try{const f=path.join(root,'dist',q.url.split('?')[0]);r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.json':'application/json'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end()}});
const setSlider=(page,value)=>page.locator('.readerAudioPanel input[type=range]').evaluate((el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(v));el.dispatchEvent(new Event('input',{bubbles:true}))},value);
const readout=page=>page.locator('.readerAudioPanel output').innerText();
(async()=>{await new Promise(r=>server.listen(5297,r));const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});try{
 // Kursbuch A1.2 lesson 13-16, printed page 24: Aufgabe 1 is CD3 track 13, Aufgabe 2 is CD3 track 14,
 // both played through the one <audio> element the page keeps, so switching tracks reassigns its src.
 const open=async(width)=>{const p=await b.newPage({viewport:{width,height:844},deviceScaleFactor:2});await p.goto('http://localhost:5297/kb-a12-l13-16.html#24');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');await p.waitForTimeout(600);return p};
 const audio=p=>p.locator('.page[data-page="24"] audio.nkPlayer');
 // A student presses the enlarged marker the reader draws over the printed one.
 const marker=(p,track)=>p.locator('[data-large-audio][aria-label="Originalaudio 3 '+track+' abspielen"]').first();

 for(const width of[360,390]){
  // 1. The held position survives a switch to another track and back.
  const p=await open(width);
  await marker(p,13).click();
  await p.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a&&a.duration>2&&!a.paused&&a.currentTime>0.5});
  await setSlider(p,91);
  await p.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a.currentTime>88});
  const heldAt=await audio(p).evaluate(a=>a.currentTime);
  await marker(p,14).click();
  await p.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a.dataset.originalSrc?.includes('track14')&&!a.paused&&a.currentTime>0.5});
  await p.waitForTimeout(700);
  await marker(p,13).click();
  await p.waitForTimeout(2200);
  const back=await audio(p).evaluate(a=>a.currentTime);
  console.log(width,'held',heldAt.toFixed(1),'s on track 13, back on track 13 at',back.toFixed(1),'s, readout',await readout(p));
  assert(back>85,'switching tracks lost the held position: came back at '+back.toFixed(1)+'s');
  await p.screenshot({path:'/tmp/fidelity/audio-switch-resume-'+width+'.png'});
  await p.close();

  // 2. A seek made while a new track is still loading is held and shown, not dropped.
  const q=await open(width);
  // Hold the track-14 download so the load window is long enough to press inside it.
  await q.route('**/kb-cd3-track14.mp3',async route=>{await new Promise(r=>setTimeout(r,6000));await route.continue()});
  await marker(q,13).click();
  await q.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a&&a.duration>2&&!a.paused&&a.currentTime>0.5});
  await marker(q,14).click();
  await q.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return (a.getAttribute('src')||'').includes('track14')&&!(a.duration>2)});
  const durAtPress=await audio(q).evaluate(a=>a.duration);
  const loading=await q.locator('.readerAudioPanel input[type=range]').evaluate(el=>!el.disabled);
  assert(loading,'the seek bar was disabled during the load window, so a press there is dropped');
  await setSlider(q,40);
  const shownWhileLoading=await readout(q);
  await q.waitForTimeout(900);
  const stillShown=await readout(q);
  await q.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a.duration>2&&a.dataset.originalSrc?.includes('track14')},null,{timeout:15000});
  await q.waitForTimeout(1500);
  const landed=await audio(q).evaluate(a=>a.currentTime);
  console.log(width,'seek during load: element duration at press',durAtPress,'bar live',loading,'readout now',shownWhileLoading,'after 0.9s',stillShown,'landed at',landed.toFixed(1),'s');
  assert(/0:40/.test(stillShown),'the held number was not shown while the track loaded: '+stillShown);
  assert(landed>36,'the seek made during load was dropped: landed at '+landed.toFixed(1)+'s');
  await q.screenshot({path:'/tmp/fidelity/audio-loadseek-'+width+'.png'});
  await q.close();

  // 3. A track still downloading (it never reaches the blob swap) keeps its place too, and a track
  // that never produced audio is not treated as one the reader left part way through.
  const r=await open(width);
  // The element's own request plays; the copy the seekable layer fetches for its blob never lands.
  await r.route('**/kb-cd3-track1*.mp3',route=>route.request().resourceType()==='media'?route.continue():route.abort());
  await marker(r,13).click();
  await r.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a&&a.duration>2&&!a.paused&&a.currentTime>3},null,{timeout:30000});
  const beforeSwitch=await audio(r).evaluate(a=>({t:a.currentTime,swapped:!!a.dataset.originalSrc}));
  await marker(r,14).click();
  await r.waitForTimeout(150);
  const neverStarted=await audio(r).evaluate(a=>a.currentTime);
  await marker(r,13).click();
  await r.waitForTimeout(1800);
  const resumed=await audio(r).evaluate(a=>a.currentTime);
  console.log(width,'still downloading at',beforeSwitch.t.toFixed(1),'s, blob swap',beforeSwitch.swapped,'; track 14 had produced',neverStarted.toFixed(1),'s; back on 13 at',resumed.toFixed(1),'s');
  assert(resumed>2.5,'a track that was still downloading lost its place: came back at '+resumed.toFixed(1)+'s');
  assert(neverStarted<0.5,'track 14 produced audio before it was left, so the never-started case is untested');
  await r.screenshot({path:'/tmp/fidelity/audio-downloading-resume-'+width+'.png'});
  await r.close();

  // 4. A press made while the first track is still being fetched for memory supersedes that fetch,
  // and coming straight back must still resume: the download in flight belongs to the earlier press.
  const s=await open(width);
  await s.route('**/kb-cd3-track1*.mp3',async route=>{if(route.request().resourceType()==='media')return route.continue();await new Promise(res=>setTimeout(res,5000));await route.continue()});
  await marker(s,13).click();
  await s.waitForFunction(()=>{const a=document.querySelector('.page[data-page="24"] audio.nkPlayer');return a&&a.duration>2&&!a.paused&&a.currentTime>3},null,{timeout:30000});
  const at=await audio(s).evaluate(a=>({t:a.currentTime,swapped:!!a.dataset.originalSrc}));
  await marker(s,14).click();
  await s.waitForTimeout(150);
  await marker(s,13).click();
  await s.waitForTimeout(1800);
  const backAgain=await audio(s).evaluate(a=>a.currentTime);
  console.log(width,'superseded download at',at.t.toFixed(1),'s, blob swap',at.swapped,'; straight back at',backAgain.toFixed(1),'s');
  assert(backAgain>2.5,'a superseded download lost the first track\'s place: came back at '+backAgain.toFixed(1)+'s');
  await s.screenshot({path:'/tmp/fidelity/audio-superseded-resume-'+width+'.png'});
  await s.close();
 }
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
