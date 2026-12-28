/* v299 in-app inbox + permission-based PWA Web Push. */
(function(w){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const account=()=>typeof isCloud==='function'&&isCloud()&&user?.uid?user.uid:null;
 const rpc=(name,body)=>api('/rest/v1/rpc/'+name,'POST',body||{});
 const states=new Map();let lastAccount=null,openRoot=null;
 const key='db-task-push-device-owner';
 function owner(){try{return localStorage.getItem(key);}catch{return null;}}
 function setOwner(id){try{if(id)localStorage.setItem(key,id);else localStorage.removeItem(key);}catch{}}
 function bytes(s){const v=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));return Uint8Array.from(v,c=>c.charCodeAt(0));}
 const supports=()=>typeof Notification!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in w;
 async function registration(){
   if(!supports())throw Error('Bu qurilmada yopiq ilova uchun Web Push mavjud emas. Ilova ichidagi bildirishnomalar ishlaydi.');
   const reg=await navigator.serviceWorker.getRegistration();
   if(!reg?.active)throw Error('Ilovani bir marta yangilang, keyin qayta urinib ko‘ring.');
   return reg;
 }
 async function activate(){
   const id=account();if(!id)throw Error('Email bilan kiring.');
   if(!supports())throw Error('Bu qurilmada Web Push mavjud emas. Bildirishnomalar ilova ichida keladi.');
   const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Bildirishnomaga ruxsat berilmadi.');
   const reg=await registration(),pub=await rpc('db_task_push_key');
   if(!pub||typeof pub!=='string')throw Error('Push xizmati hali sozlanmagan.');
   if(account()!==id)return;
   let sub=await reg.pushManager.getSubscription();
   if(sub&&owner()!==id){await sub.unsubscribe();sub=null;}
   const keyBytes=bytes(pub);
   if(sub?.options?.applicationServerKey&&Array.from(new Uint8Array(sub.options.applicationServerKey)).join(',')!==Array.from(keyBytes).join(',')){await sub.unsubscribe();sub=null;}
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes});
   const payload=sub.toJSON();
   if(account()!==id){await sub.unsubscribe();return;}
   await rpc('db_task_push_register',{p_endpoint:payload.endpoint,p256dh:payload.keys.p256dh,p_auth:payload.keys.auth});
   setOwner(id);return true;
 }
 async function deactivate(){
   const reg=await registration(),sub=await reg.pushManager.getSubscription();
   if(sub){try{if(account())await rpc('db_task_push_unregister',{p_endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}
   setOwner(null);
 }
 async function accountChanged(){
   const id=account(),old=owner();
   if(old&&old!==id&&supports())try{const reg=await registration(),sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();setOwner(null);}catch{}
   lastAccount=id;if(id)refresh();
 }
 function state(id){if(!states.has(id))states.set(id,{rows:[],known:new Set(),initial:false,error:''});return states.get(id);}
 function updateLabels(id){
   if(account()!==id)return;const n=state(id).rows.filter(r=>!r.read_at).length;
   document.querySelectorAll('[data-task-inbox]').forEach(b=>b.textContent='🔔 Bildirishnomalar'+(n?' ('+n+')':''));
 }
 async function refresh(){
   const id=account();if(!id||!navigator.onLine)return;
   const s=state(id);if(s.flight)return s.flight;
   s.flight=(async()=>{try{
     const rows=await api('/rest/v1/db_task_notices?select=id,title,body,kind,created_at,read_at,task_id&order=created_at.desc,id.desc&limit=100');
     if(account()!==id||!Array.isArray(rows))return;
     const fresh=rows.filter(r=>!r.read_at&&!s.known.has(r.id));
     if(fresh.length&&typeof toast==='function')toast(fresh.length===1?fresh[0].title+' 🔔':fresh.length+' ta yangi bildirishnoma 🔔');
     rows.forEach(r=>s.known.add(r.id));s.rows=rows;s.initial=true;s.error='';
   }catch(err){s.error=err?.message||'Bildirishnomalarni yuklab bo‘lmadi.';}
   finally{s.flight=null;updateLabels(id);if(openRoot?.isConnected&&openRoot.dataset.uid===id)drawInbox(openRoot,id);}})();
   return s.flight;
 }
 function drawInbox(root,id){
   const s=state(id),list=root.querySelector('#dbTaskNoticeList');
   list.innerHTML=s.error?'<p class="db-task-meta">'+esc(s.error)+'</p>':'';
   list.innerHTML+=s.rows.length?s.rows.map((r,i)=>'<div class="ad-row"><b>'+esc(r.title)+'</b> '+(!r.read_at?'<span class="db-task-pill">Yangi</span>':'')+'<p class="db-task-question">'+esc(r.body)+'</p><small class="db-task-meta">'+esc(new Date(r.created_at).toLocaleString('uz-UZ'))+'</small>'+(!r.read_at?'<button class="mini" type="button" data-seen="'+i+'">O‘qildi</button>':'')+'</div>').join(''):'<p class="db-task-meta">Hozircha bildirishnoma yo‘q.</p>';
   list.querySelectorAll('[data-seen]').forEach(b=>b.onclick=async()=>{const r=s.rows[+b.dataset.seen];try{await api('/rest/v1/db_task_notices?id=eq.'+r.id,'PATCH',{read_at:new Date().toISOString()});r.read_at=new Date().toISOString();drawInbox(root,id);updateLabels(id);}catch(e){toast(e.message||'Xato');}});
 }
 function open(back){
   const id=account();if(!id)return;
   const root=document.createElement('section');root.className='db-task-page';root.dataset.uid=id;openRoot=root;
   root.innerHTML='<h2>Bildirishnomalar</h2><div class="db-task-actions"><button class="btn alt" id="dbTaskInboxBack">‹ Orqaga</button><button class="btn alt" id="dbTaskInboxRefresh">↻ Yangilash</button></div><div class="mc"><h3>Telefon bildirishnomalari</h3><p class="db-task-meta">Qo‘llab-quvvatlovchi brauzer yoki o‘rnatilgan PWA-da ruxsat bersangiz, yangi vazifa haqida ilova yopiq bo‘lganda ham xabar keladi.</p><div class="db-task-actions"><button class="btn" id="dbTaskPushOn">Yoqish</button><button class="btn alt" id="dbTaskPushOff">O‘chirish</button></div><p id="dbTaskPushStatus" role="status" class="db-task-meta"></p></div><div class="mc" id="dbTaskNoticeList"></div>';
   document.getElementById('view').replaceChildren(root);
   const status=s=>{if(root.isConnected)root.querySelector('#dbTaskPushStatus').textContent=s;};
   status(owner()===id?'Web Push yoqilgan.':'Bildirishnomalar ilova ichida mavjud.');
   root.querySelector('#dbTaskInboxBack').onclick=back;root.querySelector('#dbTaskInboxRefresh').onclick=refresh;
   root.querySelector('#dbTaskPushOn').onclick=async()=>{try{await activate();status('✓ Web Push yoqildi.');}catch(e){status(e.message||'Web Push yoqilmadi.');}};
   root.querySelector('#dbTaskPushOff').onclick=async()=>{try{await deactivate();status('Web Push o‘chirildi.');}catch(e){status(e.message||'O‘chirilmadi.');}};
   drawInbox(root,id);refresh();
 }
 w.DBTaskNotices={refresh,open,accountChanged,activate,deactivate,updateLabels};
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',ev=>{if(ev.data?.type==='DEUTSCHBEK_TASK_OPEN'&&account())open(()=>w.DBTasks.student());});
})(window);
