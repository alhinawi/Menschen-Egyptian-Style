import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
// Static files keep their original URL, and copyrighted source PDFs stay excluded.
// One SPA entry (index.html); closeBundle emits a per-route html for every
// legacy URL with its own title/OG meta stamped in, so crawlers that run no
// JS still get the right preview and old links keep working.
const ROOT = {
  title: 'Menschen Egyptian Style · Deutsch',
  ogTitle: 'Menschen Egyptian Style · Deutsch',
  description: 'Flip real pages, hear the original audio, and tap any word for its meaning in Egyptian Arabic. All levels · Kursbuch + Arbeitsbuch.',
  ogImage: 'assets/og.png',
  url: 'https://menscheny.pages.dev/',
};
function stamp(html, file, m) {
  const swap = (from, to, count) => {
    const parts = html.split(from);
    if (parts.length - 1 !== count) throw new Error(`stamp ${file}: expected ${count} of ${from.slice(0, 60)}, found ${parts.length - 1}`);
    html = parts.join(to);
  };
  swap(`<title>${ROOT.title}</title>`, `<title>${m.title}</title>`, 1);
  swap(`content="${ROOT.ogTitle}"`, `content="${m.ogTitle}"`, 2);
  swap(`content="${ROOT.description}"`, `content="${m.description}"`, 3);
  swap(`content="${ROOT.url}"`, `content="${ROOT.url}${file}"`, 1);
  swap(`href="${ROOT.url}"`, `href="${ROOT.url}${file}"`, 1);
  swap(`${ROOT.url}${ROOT.ogImage}"`, `${ROOT.url}${m.ogImage}"`, 2);
  return html;
}
// Cloudflare Pages free plan caps a site at 20,000 files, and the build
// container was killed while copying all 21,687 audio files (~1.3 GB). On
// Cloudflare builds (CF_PAGES=1) we ship a PRIORITIZED SUBSET of the recorded
// audio that keeps the whole deployment around 19k files, plus a manifest of
// what made the cut (src/generated/cf-audio-manifest.json, written in
// buildStart and imported by src/tts-audio.ts). Pronunciation for a clip that
// is not in the build falls back to /api/tts (a Pages Function speaking
// Microsoft Edge neural voices, edge-cached). Vercel and local builds keep the
// full audio copy and behave exactly as before.
//
// Priority (owner's call: feedback SFX first, then KB before AB, common
// vocabulary first):
//   0  selection-audio   - exercise/unit listening clips (no TTS fallback path)
//   1  KB lesson audio   - a11l*/a12l*/k17-20 clips, A1.1 lessons before A1.2
//   2  KB A1.2 fill-exercise audio (a12fs/a12fw)
//   3  generic vocabulary clips (w*/xw*/s*/xs*)
//   5  Arbeitsbuch clips (ab*, a12ab* in assets/tts)
// Feedback SFX (correct/wrong answer voices) are not part of this copy at all:
// they live in src/assets/feedback and are bundled by Vite itself, so they are
// always in the build. CD album tracks (assets/ab11) stay excluded - they have
// no transcripts for TTS to cover and their buttons are hidden in TTS mode.
const ON_CLOUDFLARE_PAGES = !!process.env.CF_PAGES;
const AUDIO_FILE = /\.(mp3|wav|ogg|m4a|flac)$/i;
// Words are always static before sentence recordings use the remaining budget.
const WORD_AUDIO_FILES = new Set(JSON.parse(fs.readFileSync('src/word-audio-paths.json', 'utf8')));
// The audio budget adapts to the rest of the build: count the files the
// asset copy and the Vite bundle produce regardless of audio, and give audio
// whatever room is left under the hard limit, minus a safety margin. Content
// batches keep adding crops and corpus files, so a fixed budget drifts into
// the cap as the non-audio share grows.
const VITE_OUTPUT_ALLOWANCE = 1100; // bundle js/css/html + feedback SFX (~840 today)
const BUDGET_SAFETY = 100;
function countNonAudioFiles() {
  let n = 0;
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (!AUDIO_FILE.test(entry.name)) n++;
    }
  })('assets');
  for (const f of fs.readdirSync('.')) {
    if (fs.statSync(f).isFile() && /\.(css|svg|png|jpg|webp|mp3)$/.test(f)) n++;
  }
  return n;
}
function audioBudget() {
  return Math.max(1000, HARD_FILE_LIMIT - countNonAudioFiles() - VITE_OUTPUT_ALLOWANCE - BUDGET_SAFETY);
}
const HARD_FILE_LIMIT = 19905; // abort the build rather than deploy over the cap
const MANIFEST_FILE = path.join('src', 'generated', 'cf-audio-manifest.json');

function audioPriority(rel) {
  const m = rel.replace(/\\/g, '/').match(/^assets\/([^/]+)\/([^/]+)$/);
  if (!m) {
    // Root-level audio is all CD lesson tracks (kb-cd*, ab-cd*, *-trackNN):
    // no transcripts exist, so /api/tts cannot cover them and the on-page
    // track players would be dead. Ship them right after selection-audio.
    const base = rel.split('/').pop().toLowerCase();
    if (/-(cd\d-)?track\d+/.test(base)) return [0, 1, 0, rel];
    return [8, 0, 0, rel];
  }
  const dir = m[1], base = m[2].toLowerCase();
  if (WORD_AUDIO_FILES.has(rel)) return [0, 2, 0, rel];
  if (dir === 'ab11') return null; // CD album tracks: excluded (see above)
  if (dir === 'selection-audio') return [0, 0, 0, rel];
  let mm;
  if ((mm = base.match(/^a11l(\d{4})[sw]/))) return [1, 1, +mm[1].slice(0, 2), rel];
  if ((mm = base.match(/^a11l(\d{1,2})[sw]/))) return [1, 1, +mm[1], rel];
  if ((mm = base.match(/^a12l(\d{4})[swpu]/))) return [1, 2, +mm[1].slice(0, 2), rel];
  if ((mm = base.match(/^a12l(\d{1,2})[swpu]/))) return [1, 2, +mm[1], rel];
  if ((mm = base.match(/^k(\d{2})\d{2}[sw]/))) return [1, 2, +mm[1], rel];
  if ((mm = base.match(/^a12f[sw](\d+)/))) return [2, 2, Math.floor(+mm[1] / 100), rel];
  if (dir === 'tts') return [5, 2, 0, rel]; // a12ab* = Arbeitsbuch A1.2
  if (/^ab/.test(base)) return [5, 1, 0, rel]; // Arbeitsbuch after all KB
  return [3, 0, 0, rel]; // generic vocabulary
}

function listAllAudio() {
  const out = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (AUDIO_FILE.test(entry.name)) out.push(p.replace(/\\/g, '/'));
    }
  })('assets');
  return out;
}

// All audio lives on the menscheny-audio CDN (every clip at its original
// /assets/... path); CF builds ship none of it locally. The _redirects rule
// written in closeBundle catches direct asset URLs (track players, docks).
const AUDIO_ON_CDN = true;

// Audio files a Cloudflare build ships, in priority order, capped to budget.
function cfAudioSelection() {
  if (AUDIO_ON_CDN) return [];
  const ranked = [];
  for (const rel of listAllAudio()) {
    const key = audioPriority(rel);
    if (key) ranked.push([key, rel]);
  }
  ranked.sort((a, b) => {
    for (let i = 0; i < 4; i++) {
      const x = a[0][i], y = b[0][i];
      if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
  });
  return ranked.slice(0, audioBudget()).map(([, rel]) => rel);
}

function countFiles(dir) {
  let n = 0;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, entry.name);
    n += entry.isDirectory() ? countFiles(p) : 1;
  }
  return n;
}

export default defineConfig({define:{__MENSCHEN_TTS__:JSON.stringify(ON_CLOUDFLARE_PAGES),__MENSCHEN_DESKTOP__:JSON.stringify(!!process.env.MENSCHEN_DESKTOP)},plugins:[react(),{name:'book-static-assets',
 buildStart(){
  // The manifest mirrors the closeBundle copy exactly: the frontend resolves a
  // pronunciation to its recorded file when the manifest lists it, else /api/tts.
  fs.mkdirSync(path.dirname(MANIFEST_FILE), {recursive:true});
  const selected = ON_CLOUDFLARE_PAGES ? cfAudioSelection() : [];
  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(selected));
  if(ON_CLOUDFLARE_PAGES)console.log(`[cf-audio] manifest: ${selected.length} of ${listAllAudio().length} audio files selected (adaptive budget ${audioBudget()})`);
 },
 closeBundle(){
 const audioSet = ON_CLOUDFLARE_PAGES ? new Set(JSON.parse(fs.readFileSync(MANIFEST_FILE,'utf8'))) : null;
 for(const name of fs.readdirSync('.')){
  if(name==='assets'){
   if(ON_CLOUDFLARE_PAGES)fs.cpSync(name,'dist/assets',{recursive:true,filter:file=>{
    const rel = path.relative('.', file).replace(/\\/g, '/');
    return !AUDIO_FILE.test(file) || audioSet.has(rel);
   }});
   else fs.cpSync(name,'dist/assets',{recursive:true});
  }
  else if(/\.(css|svg|png|jpg|webp|mp3)$/.test(name))fs.copyFileSync(name,path.join('dist',name));
 }
 // The worker is stamped with a build id, a hash of everything the deploy ships. Without it
 // sw.js is byte-identical across deploys, the browser never installs a new worker, and an
 // installed app keeps the build it first got for as long as it stays installed.
 if(fs.existsSync('sw.js')){
  const hash = crypto.createHash('sha256');
  const MEDIA = /\.(mp3|wav|ogg|m4a|webp|jpg|jpeg|png|ico|svg|woff2?)$/i;
  const walk = dir => {
   for(const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){
    const full = path.join(dir,entry.name);
    const rel = path.relative('dist',full).replace(/\\/g,'/');
    if(rel === 'sw.js')continue;
    if(entry.isDirectory()){walk(full);continue;}
    hash.update(rel).update('\u0000');
    // Every file the app itself is made of, by content, so a deploy that changes anything a
    // reader can see changes the worker. Media is named by its own hashes and would cost a
    // second pass over hundreds of MB, so it is skipped.
    if(!MEDIA.test(rel))hash.update(fs.readFileSync(full));
   }
  };
  if(fs.existsSync('dist'))walk('dist');
  const build = hash.digest('hex').slice(0,12);
  const worker = fs.readFileSync('sw.js','utf8');
  if(!worker.includes('__MENSCHEN_BUILD__'))throw new Error('sw.js lost its __MENSCHEN_BUILD__ placeholder');
  fs.writeFileSync(path.join('dist','sw.js'), worker.replace('__MENSCHEN_BUILD__', build));
  console.log(`[sw] build ${build}`);
 }
 const spa = fs.readFileSync('dist/index.html','utf8');
 const metas = JSON.parse(fs.readFileSync('src/route-meta.json','utf8'));
 for(const [file, m] of Object.entries(metas)){
  if(file==='index.html')continue;
  fs.writeFileSync(path.join('dist',file), stamp(spa,file,m));
 }
 const total = countFiles('dist');
 if(ON_CLOUDFLARE_PAGES){
  // Redirect only audio paths to the CDN. Directory splats where a directory
  // holds nothing but mp3s; exact rules elsewhere, so images and the JS/CSS
  // bundles under /assets are never touched.
  const lines=[];
  for(const dir of fs.readdirSync('assets',{withFileTypes:true})){
   if(!dir.isDirectory())continue;
   const files=fs.readdirSync(path.join('assets',dir.name));
   const mp3s=files.filter(f=>AUDIO_FILE.test(f));
   if(!mp3s.length)continue;
   if(mp3s.length===files.length)lines.push(`/assets/${dir.name}/* https://menscheny-audio.pages.dev/assets/${dir.name}/:splat 302`);
   else if(files.length-mp3s.length<=2)lines.push(`/assets/${dir.name}/* https://menscheny-audio.pages.dev/assets/${dir.name}/:splat 302`); // non-mp3 strays here are build-time docs, never fetched
   else for(const f of mp3s)lines.push(`/assets/${dir.name}/${f} https://menscheny-audio.pages.dev/assets/${dir.name}/${f} 302`);
  }
  // Root-level recordings share a handful of families (ab-cd1-track, kb-a21-cd1-track, ...). One
  // prefix rule per family replaces hundreds of exact rules: a splat inside the segment keeps the
  // file small and still redirects only audio, because no image, bundle or directory starts with a
  // family name.
  // The families are derived from src/audio-cdn-manifest.json, not from fs.readdirSync('assets'):
  // the manifest is the record of what is published on the audio host, while a family that exists
  // only there and was never committed here would get no rule and fall through to the SPA shell.
  // Only root-level keys count (the directory splats above cover everything nested), and the
  // trailing track number is dropped so the prefix stops at the family name and the splat carries
  // the rest of the filename.
  const AUDIO_MANIFEST = JSON.parse(fs.readFileSync('src/audio-cdn-manifest.json','utf8'));
  const ROOT_AUDIO_FAMILIES = [...new Set(Object.keys(AUDIO_MANIFEST)
    .filter(key => key.split('/').length === 2)
    .map(key => path.basename(key).replace(AUDIO_FILE,'').replace(/\d+$/,'')))].sort();
  for(const family of ROOT_AUDIO_FAMILIES)lines.push(`/assets/${family}* https://menscheny-audio.pages.dev/assets/${family}:splat 302`);
  fs.writeFileSync(path.join('dist','_redirects'),lines.join('\n')+'\n');
  console.log(`[cf-audio] _redirects: ${lines.length} audio rules`);
 }
 // Say what each number is for: the local build carries every audio file for the offline
 // copy, while a Cloudflare build serves audio from the audio host and stays far under the
 // cap. Printing "cap 20,000" next to the local count read like a deploy about to fail.
 const shippedToPages = ON_CLOUDFLARE_PAGES ? total : total - listAllAudio().length;
 console.log(`[cf-audio] dist holds ${total} files (${shippedToPages} without the audio that is served from the audio host; Pages cap 20,000)`);
 if(ON_CLOUDFLARE_PAGES && total > HARD_FILE_LIMIT)throw new Error(`dist has ${total} files, over the safety limit of ${HARD_FILE_LIMIT} (Cloudflare cap 20,000) - the adaptive audio budget already shrank to fit; raise VITE_OUTPUT_ALLOWANCE or move content off Pages`);
}}],build:{outDir:'dist',emptyOutDir:true,rolldownOptions:{input:{main:'index.html'},output:{manualChunks(id){const m=/scan-data\/(kb-a2\d|ab-a2\d|kb-b1\d|ab-b1\d)\/p(\d+)\.json/.exec(id.replace(/\\/g,'/'));return m?'scan-'+m[1]+'-'+Math.floor(Number(m[2])/25):undefined}}}},server:{host:'127.0.0.1'}});
