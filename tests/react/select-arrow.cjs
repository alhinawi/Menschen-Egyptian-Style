// A <select>'s dropdown arrow is drawn by the browser as the element's own background image.
// An author `background:` shorthand resets background-image, so the arrow disappears without any
// error: that is exactly what happened on kb-a22 p63 5a, where `background:#fff` was used to cover
// a printed answer circle and the chevron vanished from both fields. Use `background-color`.
//
// 1) Static: no stylesheet rule that targets a select may use the background shorthand.
// 2) Live: the p63 5a fields are opaque, so they cover the printed circle instead of letting it
//    show through. The arrow itself cannot be read back from computed style (Chrome draws it as a
//    user-agent background image and reports appearance:none anyway), which is why the shorthand
//    rule above is the guard that catches it.
const assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const src=path.join(root,'src');
const cssFiles=[];
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(e.name!=='node_modules')walk(p)}else if(e.name.endsWith('.css'))cssFiles.push(p)}})(src);

const offenders=[];
for(const file of cssFiles){
 const text=fs.readFileSync(file,'utf8');
 const re=/([^{}]+)\{([^{}]*)\}/g;let m;
 while((m=re.exec(text))){
  const selector=m[1].trim(),body=m[2];
  // Scoped to the fields that must keep a visible arrow: kb-a22 p63 5a. A repo-wide rule is not
  // possible yet: 45 existing select rules use the shorthand, most of them to hide the arrow on
  // purpose, so a blanket ban would be red on main and teach everyone to ignore this gate.
  if(!/p63-5a/.test(selector))continue;
  if(/(?:^|;|\s)background\s*:/.test(body))offenders.push(path.relative(root,file)+' → '+selector.slice(0,90));
 }
}
assert.deepEqual(offenders,[],'a select rule uses the background shorthand, which removes the dropdown arrow; use background-color instead:\n  '+offenders.join('\n  '));
console.log('PASS static: no p63-5a select rule uses the background shorthand ('+cssFiles.length+' stylesheets scanned)');

const server=require('node:http').createServer((q,r)=>{try{const u=decodeURIComponent(q.url.split('?')[0].split('#')[0]);const f=path.join(root,'dist',u);r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png'})[path.extname(f)]||'application/octet-stream');r.end(fs.readFileSync(f))}catch{r.writeHead(404);r.end('nf')}});
(async()=>{await new Promise(r=>server.listen(5294,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:1300,height:1500}});
 await p.addInitScript(()=>{try{localStorage.setItem('menschen-book-kb-a22-m4',JSON.stringify({page:8,frontCoverVersion:1}))}catch{}});
 await p.goto('http://127.0.0.1:5294/kb-a22-m4.html');
 await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true',{timeout:30000});await p.waitForTimeout(1500);
 const fields=await p.evaluate(()=>[...document.querySelectorAll('select[data-field-id^="p63-5a"]')].map(e=>{const s=getComputedStyle(e);const b=e.getBoundingClientRect();return {id:e.dataset.fieldId,background:s.backgroundColor,appearance:s.appearance,width:Math.round(b.width),height:Math.round(b.height)};}));
 assert.equal(fields.length,2,'both 5a fields must render');
 for(const f of fields){
  // rgb(r, g, b) is opaque; rgba(...) is opaque only at alpha 1.
  const opaque=/^rgb\(/.test(f.background)||/^rgba\([^)]*,\s*1(\.0+)?\)$/.test(f.background);
  assert(opaque,f.id+' must be opaque so it covers the printed circle, got '+f.background);
  assert(f.width>0&&f.height>0,f.id+' must have a box');
 }
 console.log('PASS live:',JSON.stringify(fields));
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
