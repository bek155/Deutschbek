/* 321: authenticated MP3 uploads and account-scoped offline audio, no AI. */
(function(w){
'use strict';
const MAX=2097152, account=()=>typeof isCloud==='function'&&isCloud()?user.uid:null;
const rpc=(action,id,slot,audio=null)=>api('/rest/v1/rpc/course321_listening','POST',{p_action:action,p_task:id,p_slot:slot,p_audio:audio});
const key=(a,id,slot)=>a+'|'+id+'|'+slot;
let dbPromise, active=null;
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
 if(!w.indexedDB){reject(Error('Oflayn saqlash mavjud emas.'));return;}
 const r=w.indexedDB.open('deutschbek-listening321',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 }).catch(e=>{dbPromise=null;throw e});return dbPromise;}
async function op(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('audio',mode),r=fn(tx.objectStore('audio'));let v;r.onsuccess=()=>v=r.result;tx.oncomplete=()=>resolve(v);tx.onerror=()=>reject(tx.error||r.error);tx.onabort=()=>reject(tx.error||Error('Saqlanmadi.'));});}
const read=k=>op('readonly',s=>s.get(k)),save=(k,v)=>op('readwrite',s=>s.put(v,k));
function validMp3(b){return b.length>=4&&b.length<=MAX&&((b[0]===73&&b[1]===68&&b[2]===51)||(b[0]===255&&(b[1]&224)===224));}
async function encode(file){if(!file||file.size>MAX)throw Error('MP3 fayl 2 MB dan oshmasin.');const b=new Uint8Array(await file.arrayBuffer());if(!validMp3(b))throw Error('MP3 formatidagi audio tanlang.');let out='';for(let i=0;i<b.length;i+=8192)out+=String.fromCharCode(...b.subarray(i,i+8192));return w.btoa(out);}
function decode(v){if(typeof v!=='string'||v.length>2796204)throw Error('Audio hajmi noto‘g‘ri.');const s=w.atob(v),b=Uint8Array.from(s,c=>c.charCodeAt(0));if(!validMp3(b))throw Error('MP3 audio buzilgan.');return new Blob([b],{type:'audio/mpeg'});}
function stop(){if(active){active.pause();active=null;}}
function mount(host,id,slot,getText,{teacher=false}={}){
 if(!host)return;
 const a=account(),k=key(a,id,slot),doc=host.ownerDocument,make=(tag,t)=>{const e=doc.createElement(tag);if(t)e.textContent=t;return e;},live=()=>host.isConnected&&a&&account()===a;
 const title=make('b','Hören · '+slot+'-audio'),player=make('audio'),message=make('p','Audio tekshirilmoqda…'),load=make('button','⬇ Audioni yuklash va tinglash'),fallback=make('details'),summary=make('summary','Telefon ovozi (muqobil usul)'),tts=make('div');
 player.controls=true;player.preload='metadata';player.style.width='100%';player.hidden=true;
 player.onplay=()=>{w.DBHoeren320?.stop();stop();active=player;};player.onpause=()=>{if(active===player)active=null;};
 message.className='m';message.setAttribute('role','status');load.type='button';load.className='btn';
 fallback.append(summary,tts);host.replaceChildren(title,load,player,message,fallback);w.DBHoeren320?.mount(tts,getText);
 let url=null,revision=null,cached=null,meta=null,busy=false;
 const set=s=>{if(live())message.textContent=s;};
 function show(blob){if(!live())return;stop();if(url)w.URL.revokeObjectURL(url);url=w.URL.createObjectURL(blob);player.src=url;player.hidden=false;load.textContent='▶ Audioni qayta tinglash';}
 async function init(){
  if(!a){set('Email hisobiga kiring.');load.disabled=true;return;}
  try{cached=await read(k);}catch{}
  if(!live())return;
  if(navigator.onLine){try{meta=await rpc('meta',id,slot);if(!live())return;
    if(!meta.available){cached=null;set('Ustoz hali MP3 yuklamagan.');load.disabled=true;fallback.open=true;return;}
    if(cached?.revision!==meta.revision)cached=null;
   }catch{cached=null;set('Audio ma’lumoti olinmadi. Qayta urinib ko‘ring.');return;}}
  if(cached?.blob){revision=cached.revision;show(cached.blob);set('✓ Audio oflayn uchun yuklangan.');}
  else if(navigator.onLine)set('Audioni bir marta yuklab oling.');
  else {set('Audio hali yuklanmagan. Internetga ulaning.');fallback.open=true;}
 }
 load.onclick=async()=>{
  if(busy||!live())return;busy=true;load.disabled=true;
  try{
   if(navigator.onLine){meta=await rpc('meta',id,slot);if(!live())return;if(!meta.available){set('Ustoz hali MP3 yuklamagan.');fallback.open=true;return;}}
   if(!url|| (meta?.available&&revision!==meta.revision)){
    if(!navigator.onLine&&cached?.blob){show(cached.blob);revision=cached.revision;}
    else{if(!navigator.onLine)throw Error('Avval internet orqali audio yuklang.');set('Audio yuklanmoqda…');const v=await rpc('get',id,slot);if(!live())return;if(!v.available)throw Error('Audio topilmadi.');
     const blob=decode(v.audio);revision=v.revision;show(blob);
     if(live())try{await save(k,{blob,revision});cached={blob,revision};set('✓ Audio oflayn uchun yuklangan.');}catch{set('Audio yuklandi, ammo oflayn saqlab bo‘lmadi.');}
    }
   }
   if(live())try{await player.play();}catch{set('Audio tayyor. Pleyerdagi ▶ tugmasini bosing.');}
  }catch(e){set(e.message||'Audio yuklanmadi.');}finally{busy=false;if(live())load.disabled=false;}
 };
 player.onerror=()=>set('MP3 ijro etilmadi. Ustozdan yangi audio so‘rang.');
 if(teacher){
  const box=make('div'),label=make('label','MP3 audio (2 MB gacha)'),input=make('input'),submit=make('button','MP3 faylni saqlash');
  input.type='file';input.accept='.mp3,audio/mpeg';label.append(input);submit.type='button';submit.className='btn alt';box.append(label,submit);host.append(box);
  submit.onclick=async()=>{if(busy||!live())return;busy=true;submit.disabled=true;try{const file=input.files?.[0];if(!file)throw Error('MP3 faylni tanlang.');if(!navigator.onLine)throw Error('Internetga ulaning.');const encoded=await encode(file);if(!live())return;set('Audio serverga yuborilmoqda…');const v=await rpc('put',id,slot,encoded);if(!live())return;if(!v.available)throw Error('Audio saqlanmadi.');meta=v;revision=v.revision;cached=null;show(decode(encoded));load.disabled=false;input.value='';set('✓ Audio saqlandi. O‘quvchilar tinglashi mumkin.');}catch(e){set(e.message);}finally{busy=false;if(live())submit.disabled=false;}};
 }
 if(typeof w.MutationObserver==='function'){
  const ob=new w.MutationObserver(()=>{if(!host.isConnected||account()!==a){ob.disconnect();if(active===player)stop();else player.pause();if(url)w.URL.revokeObjectURL(url);}});
  ob.observe(doc.getElementById('view')||doc.body,{childList:true,subtree:true});
 }
 init().catch(e=>set(e.message));
}
w.DBHoeren321={mount,stop,validMp3,encode,decode};
})(window);
