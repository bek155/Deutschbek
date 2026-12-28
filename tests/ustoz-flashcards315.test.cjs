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
 const ctx={window,document:{createElement:()=>new Node(),getElementById:()=>view},VK:'',user:{uid:'student'},isCloud:()=>true,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},api:async(path,method,b)=>{
  assert.equal(path,'/rest/v1/rpc/ustoz_course305');calls.push(b);assert.equal(b.p_data.section,'v0');
  assert.equal(b.p_data.answers.length,31);assert.ok(b.p_data.answers.every(x=>x==='seen'));
  if(mode==='fail')throw Error('Internet uzildi');
  if(mode==='reject')return {state,status:C.status(state)};
  state.passes.v0=true;return {state,status:C.status(state)};
 }};
 vm.runInNewContext(src.replace('w.DBUstoz305={','w.__fixture={wordMenu};w.DBUstoz305={'),ctx);
 window.__fixture.wordMenu(d,()=>{});
 return {view,calls,mode:v=>mode=v,page:()=>view.nodes[0],stage:i=>view.querySelectorAll('[data-stage]')[i],get:id=>view.querySelector('#'+id)};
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
 f.get('c305Back').onclick();f.stage(1).onclick();assert.match(f.page().querySelector('[data-content]').innerHTML,/Tekshirishga yuborish/);
 f.get('c305Grade').onclick();assert.match(f.page().querySelector('[data-status]').textContent,/Barcha savollarga javob bering/);assert.equal(f.calls.length,3);
});
