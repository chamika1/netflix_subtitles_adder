// Run with node tests/browser-smoke.cjs (requires Chromium on PATH).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'local-subs-'));
try {
  const html = `<!doctype html><meta charset="utf-8">
<style>${fs.readFileSync(path.join(root,'extension/styles.css'),'utf8')}</style>
<video style="width:640px;height:360px"></video>
<pre id="result">PENDING</pre>
<script>
let handler;
window.chrome = {runtime:{onMessage:{addListener(fn){handler=fn}}},storage:{local:{get(k,cb){cb({})}},onChanged:{addListener(){}}}};
</script>
<script>${fs.readFileSync(path.join(root,'extension/subtitle-parser.js'),'utf8')}</script>
<script>${fs.readFileSync(path.join(root,'extension/content.js'),'utf8')}</script>
<script>
const result = document.querySelector('#result');
const checks = [];
function check(label, pass) { if (!pass) throw Error(label); checks.push(label); }
function message(action, args={}) { let response; handler({action,...args},null,r=>response=r); return response; }
function videoTime(v,t) { Object.defineProperty(v,'currentTime',{value:t, configurable:true}); v.dispatchEvent(new Event('timeupdate')); }
function caption(){return document.querySelector('#custom-subtitle');}
function shown(){return !document.querySelector('#custom-subtitle-container').hidden;}
(async()=>{try{
let v = document.querySelector('video');
check('player detected', message('getStatus').videoFound);
videoTime(v, 1.5);
const srt = '1\\n00:00:01,000 --> 00:00:02,000\\nසිංහල &lt;img src=x&gt;';
check('load valid subtitle',message('loadSubtitles',{content:srt,filename:'test.srt'}).count===1);
check('renders plain Sinhala text', shown() && caption().textContent==='සිංහල <img src=x>' && !caption().querySelector('img'));
message('setDelay',{delay:1});
check('delay hides early cue',!shown());
videoTime(v,2.5);
check('positive delay displays later',shown());
message('toggleSubtitles');
check('hide immediately',!shown());
message('toggleSubtitles');
check('show immediately',shown());
check('bad upload preserves previous cues',!!message('loadSubtitles',{content:'bad',filename:'bad.srt'}).error && message('getStatus').count===1);
message('setSettings',{settings:{size:40,color:'#ff0000',background:20,bottom:20}});
check('styles applied',caption().style.fontSize==='40px' && caption().style.color==='rgb(255, 0, 0)');
const replacement = document.createElement('video'); replacement.style.cssText=v.style.cssText; v.replaceWith(replacement);
videoTime(replacement,2.5);
await new Promise(r=>setTimeout(r,650));
check('replacement player detected',shown() && message('getStatus').videoFound);
videoTime(replacement,10);
check('replacement video events update cue',!shown());
message('clearSubtitles');
check('remove clears state',!message('getStatus').subtitlesLoaded);
result.textContent='PASS: '+checks.join('; ');
}catch(e){result.textContent='FAIL: '+e.message}})();
</script>`;
  const file = path.join(dir, 'fixture.html');
  fs.writeFileSync(file, html);
  const r = spawnSync(process.env.CHROMIUM || 'chromium', ['--headless','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--disable-gpu','--virtual-time-budget=3000','--dump-dom','--user-data-dir='+path.join(dir,'profile'),'file://'+file], {encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  const result = /<pre id="result">([^<]+)<\/pre>/.exec(r.stdout || '')?.[1];
  if (r.status !== 0 || !result?.startsWith('PASS:')) throw Error(result || r.stderr || 'Chromium failed');
  console.log(result);
} finally { fs.rmSync(dir,{recursive:true,force:true}); }
