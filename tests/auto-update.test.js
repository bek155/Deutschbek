/* Run: node --test tests/auto-update.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {MessageChannel} = require('node:worker_threads');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../course/auto-update.js'),'utf8');
function fixture({native=true, online=true, ready=true, running=288, release=289, worker=288}={}) {
  const events = {}, docEvents = {}, swEvents = {}, intervalFns = [], store = new Map(), messages=[];
  let requests=0, applied=0, flushed=0, safe=ready, nextWorker=worker, nextRelease=release, now=1700000000000;
  const asset=(name, stamp)=>({name,state:'uploaded',size:123,updated_at:stamp});
  const data=()=>({prerelease:true,assets:[asset('Deutschbek-web-'+nextRelease+'.zip','2026-12-22T00:00:00Z'),asset('web-version.json','2026-12-22T00:01:00Z')]});
  const sw={addEventListener:(name,fn)=>swEvents[name]=fn,
    register:async()=>({update:async()=>{requests++;}}),
    controller:{postMessage:function(m,ports){ports[0].postMessage({version:nextWorker});ports[0].close();}}
  };
  const root={
    navigator:{onLine:online,serviceWorker:native?undefined:sw},
    document:{visibilityState:'visible',addEventListener:(name,fn)=>docEvents[name]=fn},
    location:{href:'https://bek155.github.io/Deutschbek/'},
    addEventListener:(name,fn)=>events[name]=fn,
    setInterval:fn=>intervalFns.push(fn),setTimeout:(fn,ms)=>{if(ms===3000){fn();return 0;}return setTimeout(fn,ms);},
    clearTimeout,MessageChannel,sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    fetch:async()=>{requests++;return {ok:true,json:async()=>data()};}
  };
  vm.runInNewContext(src,{window:root,Date:class extends Date{static now(){return now;}}});
  const api=root.DeutschbekAutoUpdate;
  const opt={native,version:running,updateUrl:root.location.href,safe:()=>safe,
    flush:async()=>{flushed++;},notify:m=>messages.push(m),apply:()=>{applied++;}};
  const updater=api.mount(opt);
  return {api,updater,opt,root,events,swEvents,intervalFns,store,messages,
    setSafe:v=>{safe=v},setWorker:v=>{nextWorker=v},setRelease:v=>{nextRelease=v},
    advance:ms=>{now+=ms},get applied(){return applied},get requests(){return requests},get flushed(){return flushed}};
}
test('only uploaded version with completed manifest is accepted (including APK prerelease)',()=>{
  const {api}=fixture();
  const a=(name,updated_at,state='uploaded')=>({name,updated_at,state,size:10});
  const old='2026-12-22T00:01:00Z', newer='2026-12-22T00:02:00Z';
  const assets=[a('Deutschbek-web-288.zip',old),a('Deutschbek-web-289.zip',newer),a('web-version.json',old)];
  assert.equal(api.publishedVersion({prerelease:true,assets}),288);
  assets[2].updated_at=newer;
  assert.equal(api.publishedVersion({prerelease:true,assets}),289);
  assets[1].state='new';
  assert.equal(api.publishedVersion({assets}),288);
  assert.equal(api.publishedVersion({draft:true,assets}),0);
  assert.equal(api.pageVersion('<html>var APP_VERSION = 288;</html>'),288);
  assert.equal(api.pageVersion('<html>var APP_VERSION = 288;'),0);
});
test('offline launch makes no update request; reconnect automatically detects and applies',async()=>{
  const f=fixture({online:false});f.updater.start();
  assert.equal(f.requests,0);assert.equal(await f.updater.check(false,true),'offline');
  f.root.navigator.onLine=true;f.events.online();
  await f.updater.check(false,true);assert.equal(f.applied,1);assert.equal(f.flushed,1);
});
test('lesson or recovery screen defers update until safe; duplicate attempts are suppressed',async()=>{
  const f=fixture({ready:false});
  assert.equal(await f.updater.check(false,true),'ready');assert.equal(f.applied,0);
  f.setSafe(true);assert.equal(await f.updater.tryApply(),true);assert.equal(f.applied,1);
  assert.equal(await f.updater.tryApply(),false);assert.equal(f.applied,1);
  const next=f.api.mount(f.opt);
  await next.check(false,true);assert.equal(f.applied,1);
});
test('no reload for an equal installed version',async()=>{
  const f=fixture({release:288});
  assert.equal(await f.updater.check(false,true),'current');assert.equal(f.applied,0);
});
test('PWA waits for active worker and applies once it controls the page',async()=>{
  const f=fixture({native:false});
  f.updater.start();await f.updater.check(false,true);assert.equal(f.applied,0);
  f.setWorker(289);f.swEvents.controllerchange();
  await new Promise(resolve=>setTimeout(resolve,25));
  assert.equal(f.applied,1);
});
test('a connection loss during progress sync cancels the navigation',async()=>{
  const f=fixture();const up=f.api.mount({...f.opt,flush:async()=>{f.root.navigator.onLine=false;}});
  await up.check(false,true);assert.equal(f.applied,0);
  f.root.navigator.onLine=true;await up.tryApply();assert.equal(f.applied,0);
});

function workerFixture(htmlVersion, missing=''){
  const handlers={}, writes=new Map();let skipped=0, network=0, offline=false;
  const source=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  const current=Number(/const VERSION = "(\d+)";/.exec(source)[1]);
  const location=new URL('https://bek155.github.io/Deutschbek/sw.js');
  const key=u=>new URL(typeof u==='string'?u:u.url,location).href;
  const cache={put:async(u,r)=>writes.set(key(u),r),match:async(u)=>writes.get(key(u))};
  const self={location,addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{skipped++;}};
  const context={self,URL,Response,Promise,Request:class{constructor(u){this.url=key(u);}},
    fetch:async(req)=>{network++;if(offline)throw Error('offline');const u=key(req);
      if(missing&&u.includes(missing))return new Response('missing',{status:404});
      return new Response(u.endsWith('/index.html')?'<html>var APP_VERSION = '+htmlVersion+';</html>':'asset');},
    caches:{open:async()=>cache,match:async()=>undefined}};
  vm.runInNewContext(source,context);
  return {handlers,cache,current,get skipped(){return skipped},get network(){return network},
    install:()=>{let result;handlers.install({waitUntil:p=>result=p});return result;},
    setOffline:()=>{offline=true}, fetchAsset:(url)=>{let result;handlers.fetch({request:{method:'GET',mode:'cors',url},respondWith:p=>result=p});return result;},
    navigate:(url)=>{let result;handlers.fetch({request:{method:'GET',mode:'navigate',url},respondWith:p=>result=p});return result;}};
}
test('worker refuses mismatched HTML and missing required files before activation',async()=>{
  const current=Number(/const VERSION = "(\d+)";/.exec(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'))[1]);
  const wrong=workerFixture(current-1);
  await assert.rejects(wrong.install(),/versions differ/);assert.equal(wrong.skipped,0);
  const broken=workerFixture(current,'auto-update.js');
  await assert.rejects(broken.install(),/Essential shell/);assert.equal(broken.skipped,0);
});
test('worker activates only after complete shell and serves cached matching HTML',async()=>{
  const current=Number(/const VERSION = "(\d+)";/.exec(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'))[1]);
  const f=workerFixture(current);await f.install();assert.equal(f.skipped,1);
  const network=f.network;
  const response=await f.navigate('https://bek155.github.io/Deutschbek/');
  assert.match(await response.text(),new RegExp('APP_VERSION = '+current));
  assert.equal(f.network,network);
});

test('all 70 C1 history texts are required offline assets, even before first visit',async()=>{
  const current=Number(/const VERSION = "(\d+)";/.exec(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'))[1]);
  const missing=workerFixture(current,'group-7.json');
  await assert.rejects(missing.install(),/Essential shell/);assert.equal(missing.skipped,0);
  const f=workerFixture(current);await f.install();f.setOffline();
  const network=f.network;
  for(const file of ['index',...Array.from({length:7},(_,i)=>'group-'+(i+1))]){
    const res=await f.fetchAsset('https://bek155.github.io/Deutschbek/course/c1-history/'+file+'.json?v=1');
    assert.equal(await res.text(),'asset');
  }
  assert.equal(f.network,network);
});

test('all A1 v297 lessons and practice modules are installed atomically and served without network',async()=>{
  const current=Number(/const VERSION = "(\d+)";/.exec(require('node:fs').readFileSync('sw.js','utf8'))[1]);
  for(const file of ['a1-v297-data.js','a1-v297.js']){
    const missing=workerFixture(current,file);await assert.rejects(missing.install(),/Essential shell/);assert.equal(missing.skipped,0);
  }
  const f=workerFixture(current);await f.install();f.setOffline();const network=f.network;
  for(const file of ['a1-v297-data.js','a1-v297.js']){
    const response=await f.fetchAsset('https://bek155.github.io/Deutschbek/course/'+file+'?v='+(file==='a1-v297.js'?current:297));
    assert.equal(await response.text(),'asset');
  }
  assert.equal(f.network,network);
});
