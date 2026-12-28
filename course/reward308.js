/* Token claims contain no amount; the server decides every cloud reward. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.DBReward308=x;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();
 const exact=s=>String(s??'').normalize('NFC');
 const question=s=>exact(s).replace(/ – /g,' — ');
 const word=s=>norm(s).replace(/^(der|die|das) /,'').replace(/[.!?]+$/,'').trim();
 const deck=words=>words.map(w=>norm(w[0])+'\x1f'+norm(w[1])).sort().join('\n');
 const key=(kind,q,a)=>kind==='card'?word(q):kind==='asaka'?word(q):exact(q)+'\x1f'+exact(a);
 function event(kind,q,correct,answer,id,time){return {kind,q:kind==='card'?norm(q):kind==='quiz'||kind==='final'?question(q):exact(q),correct:kind==='card'?norm(correct):exact(correct),answer:exact(answer),id,at:time};}
 function queue(p,e){
   p.rewards=Array.isArray(p.rewards)?p.rewards:[];
   // Positive duplicate claims already queued need no more storage. Wrong attempts remain distinct.
   if((e.kind==='card'||e.kind==='match'||e.kind==='asaka'||e.answer===e.correct)&&p.rewards.some(v=>v.kind===e.kind&&key(v.kind,v.q,v.correct)===key(e.kind,e.q,e.correct)&&(v.kind==='card'||v.kind==='match'||v.kind==='asaka'||v.answer===v.correct)))return false;
   p.rewards.push(e);return true;
 }
 function take(p){const out=[];let size=2;for(const e of (Array.isArray(p.rewards)?p.rewards:[])){const next=JSON.stringify(e).length+1;if(out.length>=80||(out.length&&size+next>140000))break;out.push(e);size+=next;}return out;}
 function acknowledge(p,events){const ids=new Set(events.map(e=>e.id));p.rewards=(p.rewards||[]).filter(e=>!ids.has(e.id));}
 return {norm,exact,word,deck,key,event,queue,take,acknowledge};
});
