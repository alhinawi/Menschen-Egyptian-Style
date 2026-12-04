// Visitors with no saved choice get their country's language (UI + translation); a saved choice wins.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=req.url.split('?')[0].split('#')[0];const f=path.join(root,'dist',u==='/'?'index.html':u);try{res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end('nf')}});
(async()=>{
await new Promise(r=>server.listen(5199,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--no-sandbox']});
const run=async(country,saved)=>{const p=await b.newPage({viewport:{width:390,height:650}});await p.route('**/api/geo',r=>r.fulfill({json:{country}}));await p.route('**/menscheny-api**',r=>r.fulfill({json:{}}));
 if(saved)await p.addInitScript(l=>localStorage.setItem('menschen-ui-language',l),saved);
 await p.goto('http://127.0.0.1:5199/index.html#howto');await p.waitForFunction(()=>document.documentElement.dataset.bookReady==='true');await p.waitForTimeout(600);
 const r=await p.evaluate(()=>({ui:document.documentElement.dataset.uiLanguage,dir:document.documentElement.dir,stored:localStorage.getItem('menschen-ui-language')}));await p.close();return r};
const exp=[['EG',null,'ar'],['DE',null,'de'],['AT',null,'de'],['GB',null,'en'],['US',null,'en'],['AE',null,'en'],['SA',null,'ar'],['FR',null,'en'],['DE','en','en'],['EG','de','de']];
let bad=0;for(const[c,s,w]of exp){const r=await run(c,s);const ok=r.ui===w&&(s?r.stored===s:r.stored===null);if(!ok)bad++;console.log(ok?'PASS':'FAIL',c,s||'-',JSON.stringify(r))}
await b.close();server.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);server.close();process.exit(1)});
