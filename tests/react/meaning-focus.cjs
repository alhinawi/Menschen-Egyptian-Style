// The meaning card must not light up a focus ring for a touch user, and must keep one for
// the keyboard: the dialog takes focus on open, and Tab moves to the buttons.
const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'../..');
const server=http.createServer((q,r)=>{let u=q.url.split('?')[0];
  if(u==='/api/geo'){r.setHeader('Content-Type','application/json');r.end('{"country":"EG"}');return}
  if(!path.extname(u)&&!fs.existsSync(path.join(root,'dist',u)))u='/index.html';
  const f=path.join(root,'dist',u);
  try{r.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end()}});
(async()=>{await new Promise(r=>server.listen(5341,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const p=await ctx.newPage();const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto('http://localhost:5341/l1#9',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true',{},{timeout:20000});
  await p.waitForSelector('.page[data-page="9"] .tapWord');
  await p.locator('.page[data-page="9"] .tapWord').first().tap();
  await p.waitForTimeout(500);
  const touch=await p.evaluate(()=>{const a=document.activeElement,w=document.querySelector('.meaningWord'),d=document.querySelector('dialog.meaningPopup');
    return{dialogOpen:!!(d&&d.open),active:a?a.tagName+'.'+(a.className||'').toString().split(' ')[0]:null,
      wordRing:!!(w&&w.matches(':focus-visible')),wordOutline:w?getComputedStyle(w).outlineStyle:null,
      panelOutline:d?getComputedStyle(d).outlineStyle:null}});
  assert(touch.dialogOpen,'card must open on a tap');
  assert.equal(touch.active,'DIALOG.meaningPopup','a tap must focus the panel, not the Word tab');
  assert.equal(touch.wordRing,false,'the Word tab must not match :focus-visible after a tap');
  assert.equal(touch.wordOutline,'none','no ring on the Word tab after a tap');
  assert.equal(touch.panelOutline,'none','no ring around the panel after a tap');
  console.log('PASS touch opens the card without a focus ring');
  await p.keyboard.press('Tab');await p.waitForTimeout(250);
  const key=await p.evaluate(()=>{const a=document.activeElement;return{active:a?a.tagName+'.'+(a.className||'').toString().split(' ')[0]:null,fv:a?a.matches(':focus-visible'):false,outline:a?getComputedStyle(a).outlineStyle:null}});
  assert(key.fv,'Tab must move focus to a :focus-visible element');
  assert.notEqual(key.outline,'none','the keyboard focus ring must stay');
  console.log('PASS Tab keeps the keyboard ring on',key.active);
  assert.deepEqual(errors,[]);
  await ctx.close();
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
