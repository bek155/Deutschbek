const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('course/ustoz-ring313.js','utf8');
const expired='2026-12-27T00:00:00Z',future='2026-12-29T00:00:00Z',start=Date.parse('2026-12-28T00:00:00Z');
function fixture(){
 let now=start,account='teacher',mounted=false,reply={entitled:true,valid_until:future},requests=0,interval;
 const events={},classes=new Set(['avw','plan-plus','glow']),badge={hidden:true};let ornament=null;
 const avatar={classList:{toggle:(c,active)=>active?classes.add(c):classes.delete(c)},querySelector:s=>s==='.ustoz-ring-ornament'?ornament:null,prepend:n=>{ornament=n;n.remove=()=>{if(ornament===n)ornament=null;};}};
 const document={querySelector:()=>mounted?avatar:null,getElementById:()=>mounted?badge:null,createElement:()=>({setAttribute(){}}),addEventListener:(n,f)=>events[n]=f,visibilityState:'visible'};
 class Clock extends Date{static now(){return now}}
 const navigator={onLine:true},window={addEventListener:(n,f)=>events[n]=f,DBUstoz:{rpc:async(action)=>{assert.equal(action,'overview');requests++;return typeof reply==='function'?reply():reply;}}};
 const ctx={window,document,navigator,isCloud:()=>!!account,get user(){return {uid:account}},setInterval:f=>{interval=f;},Date:Clock};
 vm.runInNewContext(src,ctx);
 return {api:window.DBUstozRing313,classes,badge,get ornament(){return ornament},get requests(){return requests},mount:()=>{mounted=true;return window.DBUstozRing313.mount()},unmount:()=>mounted=false,change:v=>account=v,answer:v=>reply=v,tick:async(ms=30000)=>{now+=ms;interval();await new Promise(r=>setImmediate(r));},online:async b=>{navigator.onLine=b;events[b?'online':'offline']();await new Promise(r=>setImmediate(r));}};
}
test('active server tariff shows 12 rotating ornaments and badge; original Plus classes are retained',async()=>{
 const f=fixture();await f.mount();assert.equal(f.requests,1);assert.equal(f.badge.hidden,false);assert.ok(f.classes.has('ustoz-ring-active'));assert.ok(f.classes.has('plan-plus'));assert.ok(f.classes.has('glow'));assert.equal((f.ornament.innerHTML.match(/<g transform=/g)||[]).length,12);
 const prev=f.ornament;await f.tick();assert.equal(f.ornament,prev);assert.equal(f.requests,2);
});
test('expired entitlement, ordinary learner memberships, invitations and local plan do not show the ring',async()=>{
 const f=fixture();f.answer({entitled:true,valid_until:expired,memberships:[{id:'class'}],invitations:[{kind:'staff'}],centers:[]});
 await f.mount();assert.equal(f.badge.hidden,true);assert.equal(f.ornament,null);assert.ok(f.classes.has('plan-plus'));
});
test('authorized attached teacher shares active center tariff, but student only or revoked tariff loses ring',async()=>{
 const f=fixture();f.answer({entitled:false,centers:[{owner:false}]});await f.mount();assert.ok(f.ornament);
 f.answer({entitled:false,centers:[],memberships:[{id:'class'}]});await f.tick();assert.equal(f.ornament,null);assert.equal(f.badge.hidden,true);
});
test('offline and RPC failure hide ring without altering existing subscription appearance',async()=>{
 const f=fixture();await f.mount();await f.online(false);assert.equal(f.ornament,null);assert.ok(f.classes.has('glow'));await f.online(true);assert.ok(f.ornament);
 f.answer(()=>{throw Error('network')});await f.tick();assert.equal(f.ornament,null);assert.equal(f.badge.hidden,true);
});
test('late previous-account response cannot give the ring to another account',async()=>{
 const f=fixture();let resolve;f.answer(()=>new Promise(r=>{resolve=r;}));const a=f.mount();await Promise.resolve();f.change('learner');f.answer({entitled:false,centers:[]});await f.mount();resolve({entitled:true,valid_until:future});await a;assert.equal(f.ornament,null);assert.equal(f.badge.hidden,true);
});
test('no entitlement fetch outside profile; new release has isolated CSS and precached assets',async()=>{
 const f=fixture();await f.tick();assert.equal(f.requests,0);await f.mount();f.unmount();await f.tick();assert.equal(f.requests,1);
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),css=fs.readFileSync('course/ustoz-ring313.css','utf8');
 const v=Number(/APP_VERSION = (\d+)/.exec(html)[1]);assert.ok(v>=313);assert.ok(sw.includes('VERSION = "'+v+'"'));for(const ext of ['css','js']){assert.ok(html.includes('course/ustoz-ring313.'+ext+'?v='+v));assert.ok(sw.includes('course/ustoz-ring313.'+ext+'?v='+v));}
 assert.match(css,/ustozRing313Rotate 6s linear infinite/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/pointer-events:none/);assert.match(html,/id="ustozProfileBadge" hidden/);
});
