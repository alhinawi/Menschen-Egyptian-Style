const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.ttf':'font/ttf','.webp':'image/webp'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const f=path.join(root,'dist',url.pathname==='/'?'index.html':url.pathname);try{res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404);res.end('not found');}});
(async()=>{await new Promise(r=>server.listen(5192,'127.0.0.1',r));const browser=await chromium.launch({...(require('node:fs').existsSync('/usr/bin/google-chrome-stable')?{executablePath:'/usr/bin/google-chrome-stable'}:{}),args:['--no-sandbox']});try{
 const routes=[['index.html','cover','Kursbuch','A1.1'],['kb-a12-l13-16.html','cover','Kursbuch','A1.2'],['ab1.html','abcover','Arbeitsbuch','A1.1'],['ab-a12-l13-16.html','abcover','Arbeitsbuch','A1.2']];
 for(const width of [1280,390])for(const [route,token,book,level] of routes){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390});
 // The cover follows the interface language the reader picked (#1376), so this
 // pass has to seed Arabic: a bare browser takes the default and renders
 // "By Hinawi", which is not a defect. The English case at the end proves the
 // other direction.
 await page.addInitScript(()=>{try{localStorage.setItem('menschen-ui-language','ar')}catch{}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:5192/${route}#${token}`);
 await page.waitForFunction(()=>window.menschenBook&&document.querySelector('.fullscreenCover .coverArtwork')?.naturalWidth>0);
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.coverArtwork')).opacity==='1');
 assert.equal(await page.locator('.premiumCoverEdition').innerText(),book);
 assert.equal(await page.locator('.premiumCoverLevel').innerText(),level);
 assert.equal(await page.locator('.coverSocials a').count(),4);
 assert(await page.locator('.coverSocials').evaluate(el=>{const a=getComputedStyle(el.children[0]),b=getComputedStyle(el.children[1]);return a.backgroundColor===b.backgroundColor&&a.color===b.color&&a.borderColor===b.borderColor;}),'WhatsApp must match other outlined social icons');
 assert(await page.locator('.coverOwner').evaluate(el=>getComputedStyle(el.querySelector('h1')).fontSize===getComputedStyle(el.querySelector('.coverSmall')).fontSize),'Attribution must use equal font sizes');
 assert.equal(await page.locator('.coverOwner').innerText(),'مع\nهناوي');
 assert(await page.locator('.coverOwner').evaluate(el=>el.querySelector('.coverSmall').getBoundingClientRect().left>el.querySelector('h1').getBoundingClientRect().right),'RTL attribution prefix must be right of the name');
 const spacing=await page.locator('.coverOwner').evaluate(el=>{const name=el.querySelector('h1').getBoundingClientRect(),icons=el.querySelector('.coverSocials').getBoundingClientRect(),button=document.querySelector('.fullscreenCover .coverOpen').getBoundingClientRect();return {above:icons.top-name.bottom,below:button.top-icons.bottom};});
 assert(spacing.above>=5,`Socials too close to Arabic: ${JSON.stringify(spacing)}`);assert(spacing.below>=4,`Open book too close to socials: ${JSON.stringify(spacing)}`);
 const fit=await page.evaluate(()=>{const frame=document.querySelector('.premiumCover').getBoundingClientRect(),copy=document.querySelector('.coverCopy').getBoundingClientRect();const button=document.querySelector('.fullscreenCover .coverOpen').getBoundingClientRect(),art=document.querySelector('.premiumCoverArt').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1,footer:frame.bottom-copy.bottom,buttonBottom:button.bottom,height:innerHeight,artRight:art.right,width:innerWidth};});
 assert(!fit.overflow);assert(fit.buttonBottom<=fit.height);assert(fit.artRight<=fit.width);assert(fit.footer>=6,`Footer clips: ${JSON.stringify(fit)}`);
 await page.screenshot({path:`/downloads/covers-fullscreen-${book.toLowerCase()}-${level}-${width}.png`,fullPage:false});
 await page.locator('.coverLibrary').click();await page.getByRole('dialog',{name:/^(Library|المكتبة)$/,exact:true}).waitFor();await page.getByRole('button',{name:/^(Close menu|اقفل القائمة)$/,exact:true}).click();
 const before=await page.evaluate(()=>location.hash);await page.locator('.fullscreenCover .coverOpen').click();await page.waitForFunction(token=>location.hash!==`#${token}`,token);assert.notEqual(await page.evaluate(()=>location.hash),before);
 await page.locator('.fullscreenCover').waitFor({state:'detached'});assert.equal(await page.locator('.premiumCover').count(),0);
 // The separate account/settings panel must still open over the reader.
 const account=page.getByRole('button',{name:'الحساب والإعدادات'});
 if(await account.count()){await account.click();await page.getByRole('dialog').waitFor();assert((await page.getByRole('dialog').innerText()).length>20);}
 else console.log(`${route}: no account button in existing lesson markup`);
 assert.deepEqual(errors,[]);console.log(`${book} ${level} @${width}: artwork, footer, links, open book PASS`);await page.close();
 }
 // The same cover with the interface set to English: the attribution must read
 // "By Hinawi" and lay out left to right, which is the half a bare browser shows.
 {const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.addInitScript(()=>{try{localStorage.setItem('menschen-ui-language','en')}catch{}});
 await page.goto('http://127.0.0.1:5192/index.html#cover');
 await page.waitForFunction(()=>window.menschenBook&&document.querySelector('.fullscreenCover .coverArtwork')?.naturalWidth>0);
 assert.equal(await page.locator('.coverOwner').innerText(),'By\nHinawi');
 assert.equal(await page.locator('.coverOwner').getAttribute('dir'),'ltr');
 assert.equal(await page.locator('.coverSmall').innerText(),'By');
 console.log('en cover attribution PASS');await page.close();}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
