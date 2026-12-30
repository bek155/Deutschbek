/* Deutschbek 319: local outbox, voice submissions and manual rubric; no AI. */
(function(w){
'use strict';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>typeof isCloud==='function'&&isCloud()?user.uid:null;
const rpc=(a,d)=>api('/rest/v1/rpc/ustoz_course305','POST',{p_action:a,p_data:d});
const voice=(a,t,i,v={},student=null)=>api('/rest/v1/rpc/course319_voice','POST',{p_action:a,p_task:t,p_slot:i,p_mime:v.mime||null,p_audio:v.audio||null,p_student:student});
const bands=[['content','Mazmun',40],['grammar','Grammatika',30],['vocab','Lug‘at',20],['structure','Matn tuzilishi',10]];
let dbPromise,flushing=null;
function db(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!w.indexedDB){reject(Error('Qurilmada ovoz/qoralama saqlash mavjud emas.'));return;}
 const req=w.indexedDB.open('deutschbek-course319',1);req.onupgradeneeded=()=>req.result.createObjectStore('items');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);}).catch(err=>{dbPromise=null;throw err;});
 return dbPromise;
}
async function dbOp(mode,fn){const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction('items',mode),req=fn(tx.objectStore('items'));let result;req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error('Qurilmada saqlab bo‘lmadi.'));});}
const read=k=>dbOp('readonly',s=>s.get(k)),write=(k,v)=>dbOp('readwrite',s=>s.put(v,k)),del=k=>dbOp('readwrite',s=>s.delete(k)),keys=()=>dbOp('readonly',s=>s.getAllKeys());
const storageKey=(account,id,kind)=>account+'|'+id+'|'+kind;
const guard=account=>{if(!account||uid()!==account)throw Error('Hisob o‘zgardi.');};
const queueKey=(a,t,k)=>storageKey(a,t,'queue:'+k);
async function sendWriting(id,answers){
 const a=uid();guard(a);const key=queueKey(a,id,'writing');if(!(await read(key)))await write(key,{id,kind:'writing',answers});
 await flush();guard(a);return !(await read(queueKey(a,id,'writing')));
}
async function flush(){
 const account=uid();if(!account||!navigator.onLine)return false;
 if(flushing){await flushing.catch(()=>{});if(uid()!==account)return false;}
 const work=(async()=>{
  const list=(await keys()).filter(k=>typeof k==='string'&&k.startsWith(account+'|')&&k.includes('|queue:'));
  for(const key of list){
   if(!navigator.onLine||uid()!==account)break;const q=await read(key);if(!q)continue;
   try{
    guard(account);const d=await rpc('student_detail',{task:q.id});guard(account);
    const rev=d.state?.reviews?.[q.kind];
    if(rev?.status==='pending'||rev?.status==='approved'){
     const same=q.kind==='writing'?JSON.stringify(d.state.responses?.writing)===JSON.stringify(q.answers):rev.mode==='audio'&&q.submitting===true;
     if(!same)continue;
    }else if(q.kind==='writing'){await rpc('request_review',{task:q.id,section:'writing',answers:q.answers});guard(account);}
    else if(q.kind==='speaking'){
      for(let i=0;i<q.count;i++){
       guard(account);const v=await read(storageKey(account,q.id,'voice:'+i));if(!v)throw Error('Ovozli javob yo‘q.');await voice('put',q.id,i,v);guard(account);
      }
      await write(key,{...q,submitting:true});guard(account);await rpc('request_review',{task:q.id,section:'speaking',mode:'audio'});guard(account);
    }
    guard(account);await del(key);
   }catch(err){if(uid()!==account)break;/* retain for retry, no false confirmation */}
  }
 })();
 flushing=work;try{await work;return true;}finally{if(flushing===work)flushing=null;}
}
function audioElement(v){
 const el=document.createElement('audio');el.controls=true;el.preload='none';el.style.width='100%';
 if(v?.audio&&/^audio\/(webm|ogg|mp4|wav|mpeg)$/.test(v.mime)&&/^[A-Za-z0-9+/=]+$/.test(v.audio))el.src='data:'+v.mime+';base64,'+v.audio;
 return el;
}
async function encode(blob){const b=new Uint8Array(await blob.arrayBuffer());if(!b.length||b.length>524288)throw Error('Ovoz hajmi 512 KB dan oshmasin.');let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
function speaking(d,back,ui){
 const {page,content,note,live}=ui,r=page('Sprechen',back),a=uid(),id=d.task.id,qs=d.pack.speaking,rev=d.state.reviews?.speaking,readonly=['pending','approved'].includes(rev?.status),items=Array(qs.length).fill(null);
 let active=null,timer=null,stream=null,closed=false,acquiring=false,queued=false;
 function cleanup(){clearTimeout(timer);if(active?.state==='recording')try{active.stop()}catch{};stream?.getTracks().forEach(t=>t.stop());stream=null;}
 const observer=new MutationObserver(()=>{if(!live(r)){closed=true;cleanup();observer.disconnect()}});observer.observe(document.getElementById('view'),{childList:true});
 content(r).innerHTML='<div class="mc"><p class="m">'+(readonly?'Yuborilgan javoblar.': 'Har bir savolga 30 soniyagacha ovozli javob yozing. Mikrofon ruxsati kerak. Ovoz faqat guruh ustoziga / vakolatli adminga yuboriladi; AI ishlatilmaydi.')+'</p>'+(rev?.feedback?'<p>'+e(rev.feedback)+'</p>':'')+qs.map((q,i)=>'<div class="c305-review-row"><b>'+(i+1)+'. '+e(q)+'</b><div data-c319-preview="'+i+'"></div>'+(!readonly?'<button type="button" class="btn alt" data-c319-record="'+i+'">🎙 Ovoz yozish</button>':'')+'</div>').join('')+(!readonly?'<button class="btn" id="c319SpeechSend" type="button" disabled>Javoblarni yuborish</button><button class="btn alt" id="c319InPerson" type="button">Ustozga yuzma-yuz topshirish</button>':'')+'</div>';
 const send=r.querySelector('#c319SpeechSend');const face=r.querySelector('#c319InPerson');if(face)face.onclick=async()=>{if(queued||active||acquiring||!navigator.onLine){note(r,'Avval yozishni tugating va internetga ulaning.');return;}if(!confirm('Ovoz yubormasdan ustozga yuzma-yuz topshirasizmi?'))return;face.disabled=true;try{guard(a);await rpc('request_review',{task:id,section:'speaking',mode:'manual'});guard(a);if(live(r))back();}catch(err){note(r,err.message);face.disabled=false;}};
 function draw(i){if(!live(r))return;const host=r.querySelector('[data-c319-preview="'+i+'"]');host.replaceChildren();if(items[i])host.append(audioElement(items[i]));if(send)send.disabled=queued||acquiring||items.some(x=>!x)||!!active;}
 async function load(){for(let i=0;i<qs.length;i++){try{guard(a);items[i]=readonly&&navigator.onLine?await voice('get',id,i):await read(storageKey(a,id,'voice:'+i));if(!items[i]?.audio)items[i]=null;draw(i);}catch(err){note(r,err.message);}}if(!readonly&&await read(queueKey(a,id,'speaking'))){queued=true;r.querySelectorAll('[data-c319-record]').forEach(b=>b.disabled=true);draw(0);note(r,'Ovozli javoblar yuborish navbatida.');}}
 load().catch(err=>note(r,err.message));
 r.querySelectorAll('[data-c319-record]').forEach(b=>b.onclick=async()=>{
  const i=Number(b.dataset.c319Record);
  if(queued||acquiring)return;
  if(active){if(active.slot===i&&active.state==='recording')active.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia||!w.MediaRecorder){note(r,'Bu brauzer ovoz yozishni qo‘llamaydi. Boshqa qurilma yoki ustoz bilan yuzma-yuz topshiring.');return;}
  b.disabled=true;acquiring=true;
  try{
   guard(a);stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!live(r)||closed){cleanup();return;}
   const formats=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'];const mime=formats.find(x=>w.MediaRecorder.isTypeSupported?.(x));
   acquiring=false;const rec=new w.MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:32000});active=rec;rec.slot=i;const chunks=[];
   rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
   rec.onstop=async()=>{cleanup();active=null;b.textContent='🎙 Qayta yozish';b.disabled=false;try{
     if(closed||!live(r))return;guard(a);const type=(rec.mimeType||chunks[0]?.type||'').split(';')[0];if(!/^audio\/(webm|ogg|mp4|wav|mpeg)$/.test(type))throw Error('Ovoz formati mos emas.');
     const value={mime:type,audio:await encode(new Blob(chunks,{type}))};guard(a);await write(storageKey(a,id,'voice:'+i),value);items[i]=value;draw(i);note(r,'✓ Ovoz qurilmada saqlandi.');
    }catch(err){note(r,err.message);}};
   rec.onerror=()=>{cleanup();active=null;draw(i);b.disabled=false;note(r,'Ovoz yozilmadi. Qayta urining.');};
   rec.start();b.disabled=false;b.textContent='■ To‘xtatish';if(send)send.disabled=true;note(r,'Ovoz yozilmoqda…');timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},30000);
  }catch(err){acquiring=false;cleanup();active=null;b.disabled=false;draw(i);note(r,err.message||'Mikrofonni ochib bo‘lmadi.');}
 });
 if(send)send.onclick=async()=>{if(queued||active||acquiring||items.some(x=>!x))return;send.disabled=true;queued=true;r.querySelectorAll('[data-c319-record]').forEach(b=>b.disabled=true);try{guard(a);await write(queueKey(a,id,'speaking'),{id,kind:'speaking',count:qs.length});await flush();guard(a);if(!(await read(queueKey(a,id,'speaking')))){if(live(r))back();}else note(r,'Qurilmada saqlandi · internetga ulanishingiz bilan yuboriladi.');}catch(err){note(r,err.message);if(!(await read(queueKey(a,id,'speaking')).catch(()=>null))){queued=false;r.querySelectorAll('[data-c319-record]').forEach(b=>b.disabled=false);}}finally{if(live(r))draw(0);}};
}
function reviewWriting(data,s,p,back,ui){
 const {page,content,note,run}=ui,r=page('Schreiben · '+s.username,back);
 content(r).innerHTML='<div class="mc">'+p.writing.map((q,i)=>'<div class="c305-review-row"><b>'+(i+1)+'. '+e(q)+'</b><div class="db-writing-text">'+e(s.state.responses?.writing?.[i]).replace(/\n/g,'<br>')+'</div>'+bands.map(([k,name,max])=>'<label>'+e(name)+' / '+max+'<input type="number" min="0" max="'+max+'" step="1" data-band="'+i+'-'+k+'" required placeholder="0–'+max+'"></label>').join('')+'</div>').join('')+'<p id="c319RubricTotal" class="m">Jami: —</p><label>Izoh va tuzatishlar<textarea id="c319Feedback" maxlength="10000"></textarea></label><button type="button" class="btn" id="c319Grade">Baholash</button></div>';
 const total=r.querySelector('#c319RubricTotal'),b=r.querySelector('#c319Grade');
 function values(){return p.writing.map((q,i)=>Object.fromEntries(bands.map(([k,name,max])=>{const el=r.querySelector('[data-band="'+i+'-'+k+'"]'),v=Number(el.value);return [k,el.value!==''&&Number.isInteger(v)&&v>=0&&v<=max?v:null]})));}
 function calc(){const vs=values(),all=vs.flatMap(v=>Object.values(v));b.disabled=all.some(v=>v===null);total.textContent=b.disabled?'Jami: —':'Jami: '+Math.round(all.reduce((a,b)=>a+b,0)/p.writing.length)+'%';return vs;}
 r.querySelectorAll('[data-band]').forEach(x=>x.oninput=calc);calc();
 b.onclick=()=>{const rubrics=calc();if(b.disabled)return;run(r,b,()=>rpc('review',{task:data.task.id,student:s.id,section:'writing',rubrics,feedback:r.querySelector('#c319Feedback').value}),back);};
}
function mountReviewAudio(root,task,student){
 root.querySelectorAll('[data-c319-audio]').forEach(host=>{const b=document.createElement('button');b.type='button';b.className='btn alt';b.textContent='▶ Ovozli javobni yuklash';host.append(b);b.onclick=async()=>{b.disabled=true;try{const v=await voice('get',task,Number(host.dataset.c319Audio),{},student);if(root.isConnected){if(!v.audio)throw Error('Ovoz topilmadi.');host.replaceChildren(audioElement(v));}}catch(err){if(root.isConnected){b.textContent=err.message+' · Qayta urinish';b.disabled=false;}}};});
}
w.addEventListener?.('online',()=>flush().catch(()=>{}));
w.DBCourse319={speaking,sendWriting,reviewWriting,mountReviewAudio,flush};
})(window);
