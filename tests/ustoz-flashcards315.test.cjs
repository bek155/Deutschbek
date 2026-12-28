const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../course/ustoz305-core.js');
const src=fs.readFileSync('course/ustoz305.js','utf8');
// A lightweight DOM fixture exercises the real screen click handlers and RPC boundary.
class Node{
 constructor(attrs={}){this.attrs=attrs;this.nodes=[];this.isConnected=true;this.disabled='disabled' in attrs;this.dataset={};for(const [k,v] of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;}
 set innerHTML(html){this.html=html;this.nodes.forEach(n=>n.disconnect());this.nodes=[];for(const match of html.matchAll(/<(?:button|textarea|div)\b([^<>]*)>/g)){let attrs={};for(const a of match[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]??'';if(attrs.id||Object.keys(attrs).some(k=>k.startsWith('data-')))this.nodes.push(new Node(attrs));}}
 get innerHTML(){return this.html||'';}
 disconnect(){this.isConnected=false;this.nodes.forEach(n=>n.disconnect());}
 querySelectorAll(selector){const attr=selector.startsWith('#')?'id':selector.slice(1,-1),value=selector.startsWith('#')?selector.slice(1):null;return this.nodes.flatMap(n=>[...(Object.hasOwn(n.attrs,attr)&&(value===null||n.attrs[attr]===value)?[n]:[]),...n.querySelectorAll(selector)]);}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}
 replaceChildren(n){this.nodes.forEach(x=>x.disconnect());this.nodes=[n];}
}
const settle=()=>new Promise(r=>setImmediate(r));
function fixture(){
 const view=new Node(),calls=[],store=new Map(),state={passes:{},reviews:{},responses:{},results:{}};
 const d={task:{id:'task'},pack:{words:Array.from({length:31},(_,i)=>({de:'Wort '+i,uz:'So‘z '+i,example:'Ich lerne.',translation:'Men o‘qiyman.'}))},state,status:C.status(state),extra_count:1};
 let mode='fail';const window={DBUstoz305Core:C,DBUstoz305Content:{},scrollTo(){}};
 const navigator={onLine:true};const ctx={window,navigator,document:{createElement:()=>new Node(),getElementById:()=>view},VK:'',user:{uid:'student'},isCloud:()=>true,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},api:async(path,method,b)=>{
  assert.equal(path,'/rest/v1/rpc/ustoz_course305');calls.push(b);assert.equal(b.p_data.answers.length,31);
  if(b.p_data.section==='v1'){
   const good=b.p_data.answers.map((a,i)=>a===d.pack.words[i].uz),score=good.filter(Boolean).length;
   state.passes.v1=score*10>=31*7;state.results.v1={score,total:31,correct:good,attempts:1,tokens:score*2};state.responses.v1=b.p_data.answers;
   return {state,status:C.status(state)};
  }
  assert.equal(b.p_data.section,'v0');assert.ok(b.p_data.answers.every(x=>x==='seen'));
  if(mode==='fail')throw Error('Internet uzildi');
  if(mode==='reject')return {state,status:C.status(state)};
  state.passes.v0=true;return {state,status:C.status(state)};
 }};
 vm.runInNewContext(src.replace('w.DBUstoz305={','w.__fixture={wordMenu};w.DBUstoz305={'),ctx);
 window.__fixture.wordMenu(d,()=>{});
 return {view,calls,store,state,navigator,mode:v=>mode=v,page:()=>view.nodes[0],stage:i=>view.querySelectorAll('[data-stage]')[i],get:id=>view.querySelector('#'+id)};
}
test('one learning confirmation opens only matching after server acceptance, including extra words',async()=>{
 const f=fixture();assert.equal(f.stage(1).disabled,true);f.stage(0).onclick();
 assert.match(f.page().querySelector('[data-content]').innerHTML,/Hammasini o‘rgandim/);assert.equal(f.get('c305Seen'),null);
 f.get('c305Flip').onclick();f.get('c305Next').onclick();f.get('c305Prev').onclick();
 f.get('c305Grade').onclick();await settle();assert.equal(f.page().querySelector('[data-status]').textContent,'Internet uzildi');assert.equal(f.get('c305Grade').disabled,false);
 f.get('c305Back').onclick();assert.equal(f.stage(1).disabled,true);f.stage(0).onclick();
 f.mode('reject');f.get('c305Grade').onclick();await settle();assert.match(f.page().querySelector('[data-status]').textContent,/hali saqlanmadi/);
 f.mode('ok');f.get('c305Grade').onclick();await settle();assert.equal(f.stage(1).disabled,false);assert.equal(f.stage(2).disabled,true);assert.equal(f.get('c305WordReview'),null);
 assert.equal(f.calls.length,3);f.stage(0).onclick();assert.equal(f.get('c305Grade'),null);assert.match(f.page().querySelector('[data-content]').innerHTML,/Kartochkalar o‘rganilgan/);
 f.get('c305Back').onclick();f.stage(1).onclick();assert.doesNotMatch(f.page().querySelector('[data-content]').innerHTML,/Tekshirishga yuborish/);
 f.view.querySelectorAll('[data-jump]')[30].onclick();f.get('c305Next').onclick();assert.match(f.page().querySelector('[data-status]').textContent,/Barcha savollarga javob bering/);assert.equal(f.calls.length,3);
});

test('automatic grading stores result locally, shows two-token rewards and unlocks at 70%',async()=>{
 const f=fixture();f.mode('ok');f.stage(0).onclick();f.get('c305Grade').onclick();await settle();f.stage(1).onclick();
 for(let i=0;i<31;i++){
  const html=f.page().querySelector('[data-content]').innerHTML;
  const choices=[...html.matchAll(/data-choice="(\d+)"[^>]*>([^<]*)<\/button>/g)];
  const selected=i<22?choices.find(x=>x[2]==='So‘z '+i):choices.find(x=>x[2]!=='So‘z '+i);
  assert.ok(selected);f.view.querySelectorAll('[data-choice]')[+selected[1]].onclick();
  if(i<30)f.get('c305Next').onclick();
 }
 await settle();assert.equal(f.state.results.v1.score,22);assert.equal(f.state.results.v1.tokens,44);assert.equal(f.state.passes.v1,true);
 assert.match(f.page().querySelector('[data-content]').innerHTML,/22\/31 · \+44 🪙/);
 assert.ok([...f.store.entries()].some(([k,v])=>k.endsWith('v1:result')&&JSON.parse(v).tokens===44));
 assert.equal(f.get('c305Grade'),null);f.get('c305Continue').onclick();assert.equal(f.stage(2).disabled,false);assert.equal(f.stage(3).disabled,true);
});
