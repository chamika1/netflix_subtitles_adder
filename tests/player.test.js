const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const SubtitleParser = require('../extension/subtitle-parser');
test('manager handles load, delay, pause visibility, invalid file, replacement and navigation', () => {
  class Element {
    constructor(tag) { this.tagName=tag.toUpperCase(); this.children=[]; this.style={}; this.events={}; this.isConnected=true; this.paused=false; this.currentTime=1.5; this.offsetWidth=125; }
    append(...nodes) { for(const n of nodes){ n.parentNode=this; this.children.push(n); } }
    addEventListener(name, fn) { this.events[name]=fn; }
    removeEventListener(name) { delete this.events[name]; }
    getBoundingClientRect() { return {left:0,top:0,right:640,bottom:360,width:640,height:360}; }
  }
  const body = new Element('body');
  let video = new Element('video'), handler;
  const timers=[];
  const location={pathname:'/watch/1'};
  const document={body,createElement:tag=>new Element(tag),querySelectorAll:()=>[video],addEventListener(){}};
  const context={document,location,SubtitleParser,innerWidth:800,innerHeight:600,getComputedStyle:()=>({visibility:'visible'}),
    window:{addEventListener(){}},setInterval:fn=>timers.push(fn),setTimeout(){},clearTimeout(){},
    chrome:{runtime:{onMessage:{addListener(fn){handler=fn;}}},storage:{local:{get(k,cb){cb({});}},onChanged:{addListener(){}}}}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../extension/content.js'),'utf8'),context);
  const send=(action,extra={})=>{let response;handler({action,...extra},null,r=>response=r);return response;};
  const overlay=body.children.find(n=>n.id==='custom-subtitle-container'), caption=overlay.children[0];
  assert.equal(send('getStatus').videoFound,true);
  assert.equal(send('loadSubtitles',{filename:'test.srt',content:'1\n00:00:01,000 --> 00:00:02,000\nසිංහල'}).count,1);
  assert.equal(caption.textContent,'සිංහල'); assert.equal(overlay.hidden,false);
  send('setDelay',{delay:1}); assert.equal(overlay.hidden,true);
  video.currentTime=2.5; video.events.timeupdate(); assert.equal(overlay.hidden,false);
  send('toggleSubtitles'); assert.equal(overlay.hidden,true);
  send('toggleSubtitles'); assert.equal(overlay.hidden,false);
  assert.ok(send('loadSubtitles',{filename:'bad.srt',content:'bad'}).error); assert.equal(send('getStatus').count,1);
  send('setSettings',{settings:{size:40,color:'#ff0000',bottom:20}}); assert.equal(caption.style.fontSize,'40px');
  const old=video;video=new Element('video'); video.currentTime=2.5;timers[0]();
  assert.equal(old.events.timeupdate,undefined);assert.equal(typeof video.events.timeupdate,'function');
  video.currentTime=10;video.events.timeupdate();assert.equal(overlay.hidden,true);
  location.pathname='/watch/2';timers[0]();assert.equal(send('getStatus').count,0);
});
