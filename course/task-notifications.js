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
   if(w.DBAndroidNotifications?.native())return w.DBAndroidNotifications.activate();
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
   if(w.DBAndroidNotifications?.native())return w.DBAndroidNotifications.deactivate();
   const reg=await registration(),sub=await reg.pushManager.getSubscription();
   if(sub){try{if(account())await rpc('db_task_push_unregister',{p_endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}
   setOwner(null);
 }
 async function accountChanged(){
   const id=account(),old=owner();
   if(w.DBAndroidNotifications?.native())w.DBAndroidNotifications.accountChanged();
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
   status(w.DBAndroidNotifications?.native()?w.DBAndroidNotifications.status():owner()===id?'Web Push yoqilgan.':'Bildirishnomalar ilova ichida mavjud.');
   if(w.DBAndroidNotifications?.native())w.DBAndroidNotifications.reminderControls(root);
   root.querySelector('#dbTaskInboxBack').onclick=back;root.querySelector('#dbTaskInboxRefresh').onclick=refresh;
   root.querySelector('#dbTaskPushOn').onclick=async()=>{try{await activate();status('✓ Telefon bildirishnomalari yoqildi.');}catch(e){status(e.message||'Web Push yoqilmadi.');}};
   root.querySelector('#dbTaskPushOff').onclick=async()=>{try{await deactivate();status('Telefon bildirishnomalari o‘chirildi.');}catch(e){status(e.message||'O‘chirilmadi.');}};
   drawInbox(root,id);refresh();
 }
 w.DBTaskNotices={refresh,open,accountChanged,activate,deactivate,updateLabels};
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',ev=>{if(ev.data?.type==='DEUTSCHBEK_TASK_OPEN'&&account())open(()=>w.DBTasks.student());});
})(window);

/* Android-only push + reminders; admin sender also available in the browser. */
(function(w){
 'use strict';
 const native=()=>w.Capacitor?.isNativePlatform?.()&&w.Capacitor.getPlatform()==='android';
 const plugins=()=>w.Capacitor?.Plugins||{};
 const account=()=>typeof isCloud==='function'&&isCloud()&&user?.uid?user.uid:null;
 const KEY='db-android-fcm', REMINDER=32401, read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
 const save=value=>value?localStorage.setItem(KEY,JSON.stringify(value)):localStorage.removeItem(KEY);
 let activeOwner=null,started=false,pending=null;
 const status=()=>!w.DEUTSCHBEK_FCM_CONFIGURED?'FCM hali sozlanmagan. Mahalliy eslatma ishlaydi.':read()?.uid===account()?'Android Push yoqilgan.':'Android Push o‘chirilgan.';
 const endpoint='/rest/v1/db_android_push_devices';
 async function removeToken(t){if(t?.uid===account())await api(endpoint+'?token=eq.'+encodeURIComponent(t.token),'DELETE');}
 async function deactivate(){
   const old=read();activeOwner=null;
   if(pending){pending.reject(Error('Bekor qilindi'));pending=null;}
   try{await removeToken(old);}catch{}
   if(w.DEUTSCHBEK_FCM_CONFIGURED)await plugins().PushNotifications.unregister();
   save(null);
 }
 async function setup(){
   if(started)return;const push=plugins().PushNotifications;
   await push.addListener('registration',async({value})=>{
     const request=pending,uid=activeOwner;
     if(!uid||account()!==uid){await push.unregister().catch(()=>{});return;}
     try{
       await api(endpoint,'POST',{token:value,user_id:uid,updated_at:new Date().toISOString()},'resolution=merge-duplicates,return=minimal');
       if(account()!==uid||activeOwner!==uid){await push.unregister();throw Error('Hisob o‘zgardi');}
       save({uid,token:value});request?.resolve(true);
     }catch(e){request?.reject(e);}
     if(pending===request)pending=null;
   });
   await push.addListener('registrationError',()=>{pending?.reject(Error('Firebase ro‘yxatdan o‘tish xatosi'));pending=null;});
   await push.addListener('pushNotificationReceived',n=>{if(account()&&typeof toast==='function')toast(n.title||'Deutschbek bildirishnomasi');});
   await push.addListener('pushNotificationActionPerformed',()=>{if(account()&&typeof home==='function')home();});
   started=true;
 }
 async function activate(){
   if(!w.DEUTSCHBEK_FCM_CONFIGURED)throw Error('Firebase sozlanmagan.');
   const uid=account();if(!uid)throw Error('Email bilan kiring.');
   const push=plugins().PushNotifications;
   if((await push.requestPermissions()).receive!=='granted')throw Error('Bildirishnomaga ruxsat berilmadi.');
   await setup();
   if(read()?.uid&&read().uid!==uid)await deactivate();
   activeOwner=uid;
   if(pending)return pending.promise;
   let timer;
   const promise=new Promise((resolve,reject)=>{
     timer=setTimeout(()=>{pending=null;reject(Error('Firebase javob bermadi. Qayta urinib ko‘ring.'));},20000);
     pending={resolve,reject};
   });
   pending.promise=promise;
   try{await push.register();return await promise;}catch(e){pending=null;throw e;}finally{clearTimeout(timer);}
 }
 async function accountChanged(){
   if(!native())return;
   const previous=read(),uid=account();
   if(previous&&previous.uid!==uid){try{await deactivate();}catch{save(null);}}
   else if(uid&&previous?.uid===uid&&w.DEUTSCHBEK_FCM_CONFIGURED){try{await activate();}catch{}}
 }
 async function cancelReminder(){await plugins().LocalNotifications.cancel({notifications:[{id:REMINDER}]});}
 function reminderControls(root){
   const intro=root.querySelector('#dbTaskPushStatus').parentElement;
   intro.querySelector('.db-task-meta').textContent='Android bildirishnomalari (FCM) hamda internet talab qilmaydigan kundalik eslatma.';
   const section=document.createElement('div');section.className='mc';
   section.innerHTML='<h3>Kundalik eslatma</h3><label for="dbReminderTime">Vaqt</label> <input type="time" id="dbReminderTime" value="19:00"><div class="db-task-actions"><button class="btn" id="dbReminderOn">Saqlash</button><button class="btn alt" id="dbReminderOff">O‘chirish</button></div><p class="db-task-meta" role="status" id="dbReminderStatus"></p>';
   intro.after(section);
   const time=section.querySelector('input'),msg=section.querySelector('[role=status]');
   const saved=localStorage.getItem('db-android-reminder');if(saved)time.value=saved;
   section.querySelector('#dbReminderOn').onclick=async()=>{try{
     const p=plugins().LocalNotifications;
     if((await p.requestPermissions()).display!=='granted')throw Error('Bildirishnomaga ruxsat berilmadi.');
     if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.value))throw Error('Vaqtni kiriting.');
     const [hour,minute]=time.value.split(':').map(Number);await cancelReminder();
     await p.schedule({notifications:[{id:REMINDER,title:'Deutschbek',body:'Bugungi nemis tili mashg‘ulotini unutmang!',schedule:{on:{hour,minute},repeats:true}}]});
     localStorage.setItem('db-android-reminder',time.value);msg.textContent='Kundalik eslatma saqlandi.';
   }catch(e){msg.textContent=e.message||'Eslatma xatosi';}};
   section.querySelector('#dbReminderOff').onclick=async()=>{try{await cancelReminder();localStorage.removeItem('db-android-reminder');msg.textContent='Eslatma o‘chirildi.';}catch(e){msg.textContent=e.message;}};
 }
 function adminControls(){
   const anchor=document.getElementById('dbTaskAdminOpen');
   if(!anchor||document.getElementById('dbAndroidAdminPush')||typeof isAdmin!=='function'||!isAdmin())return;
   const box=document.createElement('div');box.id='dbAndroidAdminPush';box.className='mc';
   box.innerHTML='<h3>Android bildirishnomasi</h3><label for="dbPushTarget">Qabul qiluvchi</label><select class="sel" id="dbPushTarget"><option value="all">Barcha ruxsat bergan qurilmalar</option></select><label for="dbPushTitle">Sarlavha</label><input id="dbPushTitle" maxlength="80" value="Deutschbek"><label for="dbPushBody">Xabar</label><textarea id="dbPushBody" maxlength="300" placeholder="Bildirishnoma matni"></textarea><button type="button" class="btn">Yuborish</button><p role="status" class="db-task-meta"></p>';
   anchor.after(box);const select=box.querySelector('select'),button=box.querySelector('button'),msg=box.querySelector('[role=status]');
   api('/rest/v1/profiles?select=id,username&order=username&limit=300').then(rows=>{for(const r of rows||[]){const opt=document.createElement('option');opt.value=r.id;opt.textContent=r.username||r.id;select.append(opt);}}).catch(()=>{msg.textContent='Foydalanuvchilar ro‘yxati yuklanmadi.';});
   button.onclick=async()=>{const title=box.querySelector('input').value.trim(),body=box.querySelector('textarea').value.trim(),target=select.value;if(!title||!body){msg.textContent='Sarlavha va xabarni kiriting.';return;}if(!confirm('Bildirishnoma yuborilsinmi?'))return;button.disabled=true;try{
      const res=await api('/functions/v1/db-android-push','POST',{title,body,target});msg.textContent='Yuborildi: '+res.sent+' · Xato: '+res.failed+' · Qurilmalar: '+res.devices;
   }catch(e){msg.textContent=e.message||'Xabar yuborilmadi.';}finally{button.disabled=false;}};
 }
 w.DBAndroidNotifications={native,status,activate,deactivate,accountChanged,reminderControls};
 if(native()){
   document.addEventListener('click',async e=>{
     const button=e.target.closest?.('#out,#lo');if(!button||!account()||!read())return;
     e.preventDefault();e.stopImmediatePropagation();const original=button.onclick;
     try{await deactivate();}catch{if(!confirm('Push o‘chirilmadi. Baribir chiqasizmi?'))return;}
     original?.call(button);
   },true);
   accountChanged();
 }
 new MutationObserver(adminControls).observe(document.body,{childList:true,subtree:true});
 adminControls();
})(window);

(function(w){
 if(!w.DBAndroidNotifications?.native())return;
 const plugin=()=>w.Capacitor?.Plugins?.DeutschbekUpdates;
 async function check(){try{const result=await plugin().check();if(result.status==='ready'&&typeof toast==='function')toast(result.version+'-versiya yuklandi. Keyingi ochishda avtomatik yangilanadi.');}catch(e){console.warn('Android update:',e.message);}}
 const old=w.DBAndroidNotifications.reminderControls;
 w.DBAndroidNotifications.reminderControls=function(root){old(root);
  const box=document.createElement('div');box.className='mc';
  box.innerHTML='<h3>Avtomatik yangilanish</h3><label for="dbAndroidNetwork">Yuklash tarmog‘i</label><select class="sel" id="dbAndroidNetwork"><option value="wifi">Faqat Wi-Fi</option><option value="any">Wi-Fi va mobil internet</option></select><p role="status" class="db-task-meta">Yangi darslar keyingi ochishda qo‘llanadi.</p><button class="btn alt">Hozir tekshirish</button>';
  root.append(box);const select=box.querySelector('select'),msg=box.querySelector('[role=status]');
  plugin().policy().then(r=>select.value=r.value).catch(()=>{});
  select.onchange=async()=>{try{await plugin().policy({value:select.value});msg.textContent='Sozlama saqlandi.';}catch(e){msg.textContent=e.message;}};
  box.querySelector('button').onclick=async()=>{try{const r=await plugin().check();msg.textContent=r.status==='ready'?'Yangi versiya yuklandi. Ilovani qayta oching.':r.status==='wifi'?'Tanlangan tarmoqqa ulaning.':r.status==='waiting'?'Birozdan keyin qayta tekshiring.':'Yangilanish topilmadi.';}catch(e){msg.textContent=e.message;}};
 };
 if(plugin()){check();w.addEventListener('focus',check);w.setInterval(()=>{if(document.visibilityState==='visible')check();},300000);}
})(window);
