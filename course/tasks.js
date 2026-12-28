/* Deutschbek v299 — administrator assignments and student workspace. */
(function(w){
 'use strict';
 const C=w.DBTaskCore, I=w.DBTaskImport;
 const $id=id=>document.getElementById(id);
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uid=()=>typeof isCloud==='function'&&isCloud()&&user?.uid?user.uid:null;
 const rpc=(name,body)=>api('/rest/v1/rpc/'+name,'POST',body);
 const errorText=err=>err?.message||'Xatolik yuz berdi. Internetni tekshiring.';
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'});
 const validId=id=>typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id);
 const button=(id,label,cls='btn alt')=>'<button type="button" class="'+cls+'" id="'+id+'">'+label+'</button>';
 const progressBar=n=>'<div class="bar" aria-label="'+n+'%"><i style="width:'+n+'%"></i></div>';
 const sectionIcons={theory:'📖',words:'📚',cards:'🗂️',match:'🧩',grammar:'🧩',grammar_tests:'📝',phrases:'💬',exercises:'✍️',tests:'✅'};
 const contextMap=new Map();let opening=0,adminRoot=null,dbPromise;
 function openDB(){
   if(!dbPromise)dbPromise=new Promise((ok,no)=>{
     if(!w.indexedDB){no(Error('Oflayn saqlash mavjud emas.'));return;}
     const r=indexedDB.open('deutschbek-personal-assignments-v1',1);
     r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('account'))r.result.createObjectStore('account');};
     r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
   }).catch(err=>{dbPromise=null;throw err;});
   return dbPromise;
 }
 async function dbRead(id){
   const db=await openDB();return new Promise((ok,no)=>{const r=db.transaction('account','readonly').objectStore('account').get(id);r.onsuccess=()=>ok(r.result||{});r.onerror=()=>no(r.error);});
 }
 async function dbWrite(ctx){
   const db=await openDB();return new Promise((ok,no)=>{const tx=db.transaction('account','readwrite');tx.objectStore('account').put({rows:ctx.rows,pending:ctx.pending,attempts:ctx.attempts},ctx.id);tx.oncomplete=ok;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error||Error('Saqlash bekor qilindi.'));});
 }
 async function getContext(id){
   if(!contextMap.has(id)){
     const ctx={id,rows:[],pending:{},attempts:[],loading:true,storageError:false,syncError:'',sync:null};
     ctx.ready=dbRead(id).then(v=>{ctx.rows=Array.isArray(v.rows)?v.rows:[];ctx.pending=v.pending||{};ctx.attempts=Array.isArray(v.attempts)?v.attempts:[];}).catch(()=>{ctx.storageError=true;}).finally(()=>{ctx.loading=false;});
     contextMap.set(id,ctx);
   }
   const c=contextMap.get(id);await c.ready;return c;
 }
 async function persist(ctx){
   try{await dbWrite(ctx);ctx.storageError=false;}catch{ctx.storageError=true;}
 }
 async function paged(base,size=100,max=5000){
   const all=[];for(let offset=0;offset<max;offset+=size){
     const rows=await api(base+'&limit='+size+'&offset='+offset);
     if(!Array.isArray(rows))throw Error('Server javobi noto‘g‘ri.');
     all.push(...rows);if(rows.length<size)return all;
   }
   // Never silently mistake a truncated roster for "all".
   const more=await api(base+'&limit=1&offset='+max);
   if(more?.length)throw Error('Ro‘yxat '+max+' tadan katta. Admin bilan bog‘laning.');
   return all;
 }
 function rowsFor(id){return '/rest/v1/db_task_recipients?select=task_id,user_id,progress,updated_at,reward_plus,reward_minus,db_tasks(id,title,payload,due_on,cancelled,created_at)&user_id=eq.'+encodeURIComponent(id)+'&order=task_id.asc';}
 function activeRows(ctx){return ctx.rows.filter(r=>r.db_tasks&&!r.db_tasks.cancelled).sort((a,b)=>String(b.db_tasks.created_at).localeCompare(String(a.db_tasks.created_at)));}
 function pFor(ctx,row){const latest=ctx.rows.find(r=>r.task_id===row.task_id)||row;return C.merge(latest.progress,ctx.pending[row.task_id]);}
 function count(ctx){const n=activeRows(ctx).filter(r=>!C.summarize(r.db_tasks.payload,pFor(ctx,r)).done).length;const el=$id('taskNavCount');if(el&&uid()===ctx.id){el.textContent=n?String(n):'';el.hidden=!n;}}
 function status(ctx){if(ctx.storageError)return 'Qurilmada saqlash imkoni bo‘lmadi. Internetda sinxronlang.';if(!navigator.onLine)return 'Oflayn · natijalar internetga ulanganda yuboriladi.';if(ctx.syncError)return 'Sinxronlashda muammo: '+ctx.syncError;if(Object.keys(ctx.pending).length||ctx.attempts.length)return 'Natijalar va tokenlar serverga yuborilmoqda…';return 'Natijalar saqlandi.';}
 function statusDraw(ctx){if(uid()!==ctx.id)return;const el=$id('dbTaskSyncStatus');if(el)el.textContent=status(ctx);count(ctx);const reward=$id('dbTaskReward');if(reward){const r=ctx.rows.find(x=>x.task_id===reward.dataset.task);if(r)reward.textContent='Tokenlar: +'+(r.reward_plus||0)+' / −'+(r.reward_minus||0)+(ctx.attempts.some(a=>a.task===r.task_id)?' · sinxronlanmoqda':'');}}
 async function syncContext(ctx){
   if(ctx.sync)return ctx.sync;
   if(uid()!==ctx.id||!navigator.onLine)return;
   ctx.sync=(async()=>{
     ctx.syncError='';
     try{
       // Re-fetch before applying queued per-field changes, preserving other devices' answers.
       const remote=await paged(rowsFor(ctx.id),40);
       if(uid()!==ctx.id)return;
       ctx.rows=remote;
       for(const [id,delta] of Object.entries(ctx.pending)){
         if(uid()!==ctx.id)return;
         const row=ctx.rows.find(r=>r.task_id===id);
         if(!row||row.db_tasks?.cancelled){if(ctx.pending[id]===delta)delete ctx.pending[id];continue;}
         const next=C.merge(row.progress,delta);
         const updated=await api('/rest/v1/db_task_recipients?task_id=eq.'+id+'&user_id=eq.'+ctx.id,'PATCH',{progress:next},'return=representation');
         if(uid()!==ctx.id)return;
         if(!Array.isArray(updated)||updated.length!==1)throw Error('Vazifa natijasini saqlab bo‘lmadi.');
         row.progress=updated[0].progress;row.updated_at=updated[0].updated_at;row.reward_plus=updated[0].reward_plus||0;row.reward_minus=updated[0].reward_minus||0;
         if(ctx.pending[id]===delta)delete ctx.pending[id];
       }
       let walletChanged=false;
       for(const a of ctx.attempts.slice()){
         if(uid()!==ctx.id)return;
         const row=ctx.rows.find(r=>r.task_id===a.task);
         if(!row||row.db_tasks?.cancelled){ctx.attempts=ctx.attempts.filter(x=>x.key!==a.key);continue;}
         const result=await rpc('db_task_attempt',{p_task:a.task,p_section:a.section,p_index:a.index,p_answer:a.answer});
         if(uid()!==ctx.id)return;
         if(!result||typeof result.delta!=='number')throw Error('Token javobi tasdiqlanmadi.');
         if(result.delta>0){row.reward_plus=(row.reward_plus||0)+result.delta;toast('+'+result.delta+' 🪙');}
         if(result.delta<0){row.reward_minus=(row.reward_minus||0)-result.delta;toast(result.delta+' 🪙');}
         walletChanged=true;ctx.attempts=ctx.attempts.filter(x=>x.key!==a.key);await persist(ctx);
       }
       if(walletChanged&&uid()===ctx.id&&typeof sync==='function')await sync();
       await persist(ctx);
     }catch(err){ctx.syncError=errorText(err);await persist(ctx);}
     finally{ctx.sync=null;statusDraw(ctx);if(ctx.drawList)ctx.drawList();}
   })();
   await ctx.sync;
 }
 function save(ctx,row,delta,attempt){
   if(uid()!==ctx.id)return;
   if(!activeRows(ctx).some(r=>r.task_id===row.task_id)){toast('Vazifa bekor qilingan.');student();return;}
   ctx.pending[row.task_id]=C.merge(ctx.pending[row.task_id],delta);
   if(attempt){
     const key=row.task_id+'|'+attempt.section+'|'+attempt.index+'|'+attempt.correct;
     if(!ctx.attempts.some(a=>a.key===key))ctx.attempts.push({key,task:row.task_id,...attempt});
   }
   persist(ctx).then(()=>statusDraw(ctx));statusDraw(ctx);
   if(navigator.onLine)syncContext(ctx).then(()=>{if(!ctx.syncError&&(Object.keys(ctx.pending).length||ctx.attempts.length))syncContext(ctx);});
 }
 function page(heading,content){
   const el=document.createElement('section');el.className='db-task-page';el.innerHTML='<h2>'+heading+'</h2>'+content;
   $id('view').replaceChildren(el);w.scrollTo(0,0);return el;
 }
 function live(el,id){return el.isConnected&&uid()===id;}
 async function student(){
   const op=++opening,id=uid();VK='ui';setTab(6);
   if(!id){page('Vazifalar','<div class="mc db-task-empty">Admin vazifalarini ko‘rish uchun email bilan kiring.</div>');return;}
   const root=page('Mening vazifalarim','<div class="db-task-actions">'+button('dbTaskRefresh','↻ Yangilash')+'<button class="btn alt" type="button" data-task-inbox>🔔 Bildirishnomalar</button></div><div id="dbTaskSyncStatus" role="status" class="db-task-meta">Yuklanmoqda…</div><div class="db-task-list" id="dbTaskList"></div>');
   const ctx=await getContext(id);if(!live(root,id)||op!==opening)return;
   function draw(){
     if(!live(root,id)||op!==opening)return;
     const list=$id('dbTaskList');if(!list)return;
     const rows=activeRows(ctx);
     list.innerHTML=rows.length?rows.map((r,i)=>{
       const t=r.db_tasks,s=C.summarize(t.payload,pFor(ctx,r)),late=t.due_on&&t.due_on<today()&&!s.done;
       return '<button type="button" class="lv" data-task="'+i+'"><i>📋</i><div><span>'+e(t.title)+'</span><small>'+e(t.due_on?'Muddat: '+t.due_on:'Muddatsiz')+' · '+(s.done?'Bajarildi':late?'Muddati o‘tdi':'Bajarilishi '+s.percent+'%')+'</small>'+progressBar(s.percent)+'</div></button>';
     }).join(''):'<div class="mc db-task-empty">Hozircha vazifa yo‘q.</div>';
     list.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>detail(ctx,rows[+b.dataset.task].task_id));statusDraw(ctx);
   }
   ctx.drawList=draw;draw();const inbox=root.querySelector('[data-task-inbox]');inbox.onclick=()=>w.DBTaskNotices.open(student);w.DBTaskNotices.updateLabels(id);w.DBTaskNotices.refresh();
   $id('dbTaskRefresh').onclick=async()=>{await syncContext(ctx);draw();};
   if(navigator.onLine){await syncContext(ctx);draw();}
 }
 function detail(ctx,id){
   const row=ctx.rows.find(r=>r.task_id===id);if(!row||row.db_tasks.cancelled){student();return;}
   const t=row.db_tasks,d=t.payload,previous=pFor(ctx,row).current;
   let tab=C.available(d).includes(previous?.section)?previous.section:C.available(d)[0],card=0,flip=false,cardResult=null,qi={tests:0,grammar_tests:0,exercises:0},mgroup=0,mselected=-1,mwrong=false;
   const groups=C.matchGroups(d.words||[]);
   if(previous?.section==='cards')card=Math.min(Math.max(0,Number(previous.index)||0),Math.max(0,d.words.length-1));
   if(Object.hasOwn(qi,tab))qi[tab]=Math.min(Math.max(0,Number(previous?.index)||0),Math.max(0,d[tab].length-1));
   if(tab==='match')mgroup=Math.max(0,groups.findIndex(g=>g.includes(previous?.index)));
   function position(){return tab==='cards'?card:tab==='match'?(mselected>=0?mselected:groups[mgroup]?.[0]||0):Object.hasOwn(qi,tab)?qi[tab]:0;}
   function markPosition(){if(tab)save(ctx,row,{current:{section:tab,index:position()}});}

   const root=page(e(t.title),'<div class="db-task-actions">'+button('dbTaskBack','‹ Vazifalar')+'</div><div class="mc"><div class="db-task-meta">'+e(t.due_on?'Muddat: '+t.due_on:'Muddatsiz')+'</div><div id="dbTaskSummary"></div><div id="dbTaskReward" class="db-task-meta" data-task="'+e(id)+'"></div><div id="dbTaskSyncStatus" role="status" class="db-task-meta"></div></div><div class="db-task-nav" id="dbTaskSections"></div><div class="mc" id="dbTaskBody"></div><div class="mc"><label for="dbTaskNote">Adminga izoh</label><textarea id="dbTaskNote" maxlength="2000" placeholder="Izoh (ixtiyoriy)"></textarea>'+button('dbTaskNoteSave','Izohni saqlash')+'</div>');
   $id('dbTaskBack').onclick=student;
   $id('dbTaskNote').value=pFor(ctx,row).note||'';
   $id('dbTaskNoteSave').onclick=()=>{save(ctx,row,{note:$id('dbTaskNote').value.trim()});toast('Izoh saqlandi');};
   function drawSummary(){
     const s=C.summarize(d,pFor(ctx,row));
     $id('dbTaskSummary').innerHTML='<b>'+s.percent+'% · '+(s.done?'Bajarildi ✓':'Davom etmoqda')+'</b>'+progressBar(s.percent)+(s.grammarScore!==null?'<small>Grammatik test: '+s.grammarScore+'% · talab: 80%</small><br>':'')+(s.testScore!==null?'<small>Yakuniy test: '+s.testScore+'% · talab: 80%</small>':'');
     $id('dbTaskSections').innerHTML=C.available(d).map(k=>'<button type="button" data-section="'+k+'" aria-pressed="'+(tab===k)+'">'+sectionIcons[k]+' '+C.titles[k]+'<small>'+s.parts[k].done+'/'+s.parts[k].total+'</small></button>').join('');
     $id('dbTaskSections').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.section;flip=false;cardResult=null;mselected=-1;markPosition();draw();});
     statusDraw(ctx);
   }
   function draw(){
     if(!live(root,ctx.id))return;
     drawSummary();const body=$id('dbTaskBody'),p=pFor(ctx,row);
     if(!tab){body.textContent='Material yo‘q.';return;}
     if(tab==='theory'||tab==='grammar'||tab==='phrases'){
       body.innerHTML='<h3>'+C.titles[tab]+'</h3>'+d[tab].map((x,i)=>tab==='phrases'?'<div class="db-task-word"><div><b>'+e(x.de)+'</b><p>'+e(x.uz)+'</p></div><button type="button" class="mini" data-say="'+i+'" aria-label="Nemischa gapni tinglash">🔊</button></div>':'<p class="db-task-question">'+e(x)+'</p>').join('')+button('dbTaskRead',p.read?.[tab]?'✓ O‘rganildi':'O‘rgandim','btn');
       body.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(d[tab][+b.dataset.say].de,false,true));
       $id('dbTaskRead').onclick=()=>{save(ctx,row,{read:{[tab]:true}});draw();};return;
     }
     if(tab==='words'){
       body.innerHTML='<h3>So‘zlar ro‘yxati</h3>'+d.words.map((x,i)=>'<div class="db-task-word"><div><b>'+e(x.de)+'</b><p>'+e(x.uz)+(x.plural?' · '+e(x.plural):'')+'</p>'+(x.example?'<p>'+e(x.example)+(x.translation?' — '+e(x.translation):'')+'</p>':'')+'<button type="button" class="mini" data-say="'+i+'">🔊</button></div><button type="button" class="mini" data-learn="'+i+'" '+(p.words.includes(i)?'disabled':'')+'>'+(p.words.includes(i)?'✓':'Yodladim')+'</button></div>').join('');
       body.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(d.words[+b.dataset.say].de,false,true));
       body.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>{save(ctx,row,{words:[+b.dataset.learn]});b.disabled=true;b.textContent='✓';drawSummary();});return;
     }
     if(tab==='cards'){
       const x=d.words[card];
       body.innerHTML='<div class="db-task-meta">'+(card+1)+' / '+d.words.length+' · '+(p.cards.includes(card)?'Yodlangan':'Takrorlash')+' · +3 / −1 🪙</div><button type="button" class="db-task-flip" id="dbTaskFlip"><strong>'+e(flip?x.uz:x.de)+'</strong>'+(flip?(x.translation?'<span>'+e(x.translation)+'</span>':''):(x.plural?'<span>'+e(x.plural)+'</span>':'')+(x.example?'<span>'+e(x.example)+'</span>':''))+'<small>Ag‘darish uchun bosing</small></button>'+
         '<label for="dbTaskCardAnswer">O‘zbekcha tarjimasini yozing</label><input id="dbTaskCardAnswer" maxlength="2000" autocomplete="off" placeholder="Tarjima">'+
         '<div class="db-task-actions">'+button('dbTaskCardCheck','Tekshirish +3 / −1','btn')+button('dbTaskCardUnknown','Bilmayman −1')+'</div>'+
         (cardResult===null?'':'<p class="'+(cardResult?'db-task-good':'db-task-wrong')+'">'+(cardResult?'✓ To‘g‘ri':'To‘g‘ri javob: '+e(x.uz))+'</p>')+
         '<div class="db-task-actions">'+button('dbTaskPrev','‹ Oldingi')+button('dbTaskSay','🔊')+button('dbTaskNext','Keyingi ›')+'</div>';
       function check(value){if(!String(value).trim())return;const ok=C.correct({answer:x.uz},value);cardResult=ok;flip=true;
         save(ctx,row,ok?{cards:[card],words:[card],current:{section:tab,index:card}}:{current:{section:tab,index:card}},{section:'cards',index:card,answer:value,correct:ok});draw();
       }
       $id('dbTaskCardCheck').onclick=()=>check($id('dbTaskCardAnswer').value);
       $id('dbTaskCardAnswer').onkeydown=ev=>{if(ev.key==='Enter')check(ev.currentTarget.value);};
       $id('dbTaskCardUnknown').onclick=()=>check('__bilmayman__');
       $id('dbTaskFlip').onclick=()=>{flip=!flip;draw();};$id('dbTaskSay').onclick=()=>speak(x.de,false,true);
       $id('dbTaskPrev').onclick=()=>{card=(card+d.words.length-1)%d.words.length;flip=false;cardResult=null;markPosition();draw();};
       $id('dbTaskNext').onclick=()=>{card=(card+1)%d.words.length;flip=false;cardResult=null;markPosition();draw();};
       return;
     }
     if(tab==='match'){
       const group=groups[mgroup],right=group.length>1?group.slice(1).concat(group[0]):group.slice(),solved=p.match||[];
       const options=(list,side)=>list.map(i=>'<button type="button" class="db-task-choice" data-match-'+side+'="'+i+'" '+(solved.includes(i)?'disabled':'')+' aria-pressed="'+(side==='left'&&mselected===i)+'">'+e(side==='left'?d.words[i].de:d.words[i].uz)+(solved.includes(i)?' ✓':'')+'</button>').join('');
       body.innerHTML='<h3>Sherigini top</h3><p class="db-task-meta">Guruh '+(mgroup+1)+' / '+groups.length+' · '+solved.length+' / '+d.words.length+' · +3 / −1 🪙</p><div class="db-task-match"><div>'+options(group,'left')+'</div><div>'+options(right,'right')+'</div></div>'+
         (mwrong?'<p class="db-task-wrong">Mos kelmadi. Yana urinib ko‘ring.</p>':'')+'<div class="db-task-actions">'+button('dbTaskMatchPrev','‹ Oldingi')+button('dbTaskMatchNext','Keyingi ›')+'</div>';
       body.querySelectorAll('[data-match-left]').forEach(b=>b.onclick=()=>{mselected=+b.dataset.matchLeft;mwrong=false;markPosition();draw();});
       body.querySelectorAll('[data-match-right]').forEach(b=>b.onclick=()=>{if(mselected<0)return;const i=mselected,answer=d.words[+b.dataset.matchRight].uz,ok=C.correct({answer:d.words[i].uz},answer);
         save(ctx,row,ok?{match:[i],current:{section:tab,index:i}}:{current:{section:tab,index:i}},{section:'match',index:i,answer,correct:ok});mwrong=!ok;if(ok)mselected=-1;draw();});
       $id('dbTaskMatchPrev').disabled=mgroup===0;$id('dbTaskMatchNext').disabled=mgroup===groups.length-1;
       $id('dbTaskMatchPrev').onclick=()=>{mgroup--;mselected=-1;mwrong=false;markPosition();draw();};
       $id('dbTaskMatchNext').onclick=()=>{mgroup++;mselected=-1;mwrong=false;markPosition();draw();};
       return;
     }
     const q=d[tab][qi[tab]],i=qi[tab],old=p[tab]?.[i],opts=C.options(q,i);
     body.innerHTML='<h3>'+C.titles[tab]+'</h3><p class="db-task-meta">'+(i+1)+' / '+d[tab].length+(tab==='exercises'?'':' · +5 / −1 🪙')+'</p><p class="db-task-question"><b>'+e(q.q)+'</b></p>'+
       (opts.length?opts.map((o,n)=>'<button type="button" class="db-task-choice" data-choice="'+n+'" aria-pressed="'+(old===o)+'">'+e(o)+'</button>').join(''):'<label for="dbTaskAnswer">Javob</label><input id="dbTaskAnswer" maxlength="2000" autocomplete="off" value="'+e(old||'')+'">'+button('dbTaskCheck','Tekshirish','btn'))+
       (old!==undefined?'<p class="'+(C.correct(q,old)?'db-task-good':'db-task-wrong')+'">'+(C.correct(q,old)?'✓ To‘g‘ri':'Xato. To‘g‘ri javob: '+e(q.answer))+'</p>':'')+(old!==undefined&&q.explanation?'<p class="db-task-meta">'+e(q.explanation)+'</p>':'')+
       '<div class="db-task-actions">'+button('dbTaskPrevQ','‹ Oldingi')+button('dbTaskNextQ','Keyingi ›')+'</div>';
     function answer(value){if(!String(value).trim())return;const ok=C.correct(q,value);save(ctx,row,{[tab]:{[i]:value},current:{section:tab,index:i}},tab==='exercises'?null:{section:tab,index:i,answer:value,correct:ok});draw();}
     body.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>answer(opts[+b.dataset.choice]));
     if($id('dbTaskCheck')){$id('dbTaskCheck').onclick=()=>answer($id('dbTaskAnswer').value);$id('dbTaskAnswer').onkeydown=ev=>{if(ev.key==='Enter')answer(ev.currentTarget.value);};}
     $id('dbTaskPrevQ').disabled=i===0;$id('dbTaskNextQ').disabled=i===d[tab].length-1;
     $id('dbTaskPrevQ').onclick=()=>{qi[tab]--;markPosition();draw();};$id('dbTaskNextQ').onclick=()=>{qi[tab]++;markPosition();draw();};
   }
   markPosition();draw();
 }
 async function admin(){
   if(!isAdmin()||!uid()){profil();return;}
   VK='ui';const id=uid();
   const root=page('Vazifalarni boshqarish','<div class="db-task-actions">'+button('dbTaskAdminBack','‹ Admin panel')+'<button type="button" class="btn alt" data-task-inbox>🔔 Bildirishnomalar</button></div><div class="mc"><h3>Yangi vazifa</h3><label for="dbTaskFile">Bitta fayl yuklang</label><input id="dbTaskFile" type="file" accept=".docx,.xlsx,.pdf,.txt,.csv"><p class="db-task-meta">DOCX, XLSX, matnli PDF, TXT yoki CSV · 8 MB gacha. Bo‘lim sarlavhalari bilan ajrating.</p><div class="db-task-actions">'+button('dbTaskTemplate','Shablonni yuklash')+button('dbTaskExample','Namunani ko‘rish')+'<a class="btn alt" href="./course/Akkusativ-v299.docx" download>📄 Akkusativ Word namuna</a>'+'</div><label for="dbTaskSource">Fayl matni (tahrirlash mumkin)</label><textarea id="dbTaskSource" rows="7" placeholder="Fayl yuklang yoki matnni kiriting"></textarea><label for="dbTaskTitle">Vazifa nomi</label><input id="dbTaskTitle" maxlength="200" placeholder="Vazifa nomi"><label for="dbTaskDue">Bajarish muddati (ixtiyoriy)</label><input type="date" id="dbTaskDue"><div id="dbTaskPreview"></div>'+button('dbTaskParse','Materialni tekshirish','btn')+'</div><div class="mc"><h3>Foydalanuvchilar</h3><label for="dbTaskSearch">Ism bo‘yicha qidirish</label><input id="dbTaskSearch" placeholder="Qidirish…" autocomplete="off"><label class="db-task-check"><input id="dbTaskAll" type="checkbox"> Hamma foydalanuvchilar</label><p id="dbTaskSelected" class="db-task-meta">Yuklanmoqda…</p><div class="db-task-users" id="dbTaskUsers"></div></div><div class="mc"><p id="dbTaskAdminStatus" role="status" class="db-task-meta"></p>'+button('dbTaskSend','📤 Tanlanganlarga yuborish','btn')+'</div><div class="mc"><div class="mh"><b>Yuborilgan vazifalar</b>'+button('dbTaskHistoryRefresh','↻','mini')+'</div><div id="dbTaskHistory"></div></div>');
   adminRoot=root;let roster=[],selected=new Set(),parsed=null,requestId=null,requestFingerprint='',busy=false;const reportRefresh=new Map();
   const status=s=>{if(live(root,id))$id('dbTaskAdminStatus').textContent=s;};
   function preview(){
     parsed=C.parse($id('dbTaskSource').value,$id('dbTaskTitle').value);
     if(!$id('dbTaskTitle').value.trim()&&parsed.title)$id('dbTaskTitle').value=parsed.title;
     const d=parsed.data;
     $id('dbTaskPreview').innerHTML='<div class="db-task-list">'+parsed.errors.map(x=>'<p class="db-task-wrong">'+e(x)+'</p>').join('')+parsed.warnings.map(x=>'<p class="db-task-meta">'+e(x)+'</p>').join('')+C.available(d).map(k=>'<details><summary>'+sectionIcons[k]+' '+C.titles[k]+' · '+(['cards','match'].includes(k)?d.words.length:d[k].length)+'</summary><div class="db-task-preview">'+e((['cards','match'].includes(k)?d.words:d[k]).map(x=>typeof x==='string'?x:x.de?x.de+' — '+x.uz+(x.plural?' · '+x.plural:'')+(x.example?'\n'+x.example+' — '+x.translation:''):x.q+'\nJavob: '+x.answer+(x.options?.length?'\nVariantlar: '+x.options.join(' / '):'')).join('\n\n'))+'</div></details>').join('')+'</div>';
     setSend();return parsed;
   }
   function setSend(){if(live(root,id))$id('dbTaskSend').disabled=busy||!parsed||parsed.errors.length>0||!selected.size||!$id('dbTaskTitle').value.trim();}
   function invalidate(){parsed=null;$id('dbTaskPreview').textContent='Materialni qayta tekshiring.';setSend();}
   function drawUsers(){
     const q=$id('dbTaskSearch').value.trim().toLowerCase();
     const list=roster.filter(x=>(x.username||'').toLowerCase().includes(q));
     $id('dbTaskUsers').innerHTML=list.length?list.map(u=>'<label class="db-task-check"><input type="checkbox" data-uid="'+e(u.id)+'" '+(selected.has(u.id)?'checked':'')+'> '+e(u.username||'Nomsiz')+'</label>').join(''):'<p class="db-task-meta">Foydalanuvchi topilmadi.</p>';
     $id('dbTaskUsers').querySelectorAll('[data-uid]').forEach(b=>b.onchange=()=>{if(b.checked)selected.add(b.dataset.uid);else selected.delete(b.dataset.uid);selection();});
     selection();
   }
   function selection(){const all=$id('dbTaskAll');all.checked=roster.length>0&&selected.size===roster.length;all.indeterminate=selected.size>0&&!all.checked;$id('dbTaskSelected').textContent=selected.size+' / '+roster.length+' tanlandi';setSend();}
   $id('dbTaskAdminBack').onclick=adminPanel;root.querySelector('[data-task-inbox]').onclick=()=>w.DBTaskNotices.open(admin);w.DBTaskNotices.updateLabels(id);w.DBTaskNotices.refresh();
   $id('dbTaskTemplate').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([C.template],{type:'text/plain;charset=utf-8'}));a.download='Deutschbek-vazifa-shablon.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
   $id('dbTaskExample').onclick=()=>{$id('dbTaskSource').value=C.template;$id('dbTaskTitle').value='Alltag – Kundalik hayot';preview();};
   $id('dbTaskSource').oninput=invalidate;$id('dbTaskTitle').oninput=setSend;$id('dbTaskParse').onclick=preview;
   $id('dbTaskFile').onchange=async ev=>{
     const f=ev.target.files?.[0];if(!f)return;invalidate();busy=true;setSend();status('Fayl o‘qilmoqda…');
     try{const text=await I.fileText(f);if(!live(root,id))return;$id('dbTaskSource').value=text;$id('dbTaskTitle').value=f.name.replace(/\.[^.]+$/,'');const result=C.parse(text);if(result.title)$id('dbTaskTitle').value=result.title;preview();status('Fayl ajratildi. Materiallarni tekshiring.');}
     catch(err){status(errorText(err));}finally{busy=false;if(live(root,id)){ev.target.value='';setSend();}}
   };
   $id('dbTaskSearch').oninput=drawUsers;
   $id('dbTaskAll').onchange=()=>{selected=$id('dbTaskAll').checked?new Set(roster.map(u=>u.id)):new Set();drawUsers();};
   $id('dbTaskSend').onclick=async()=>{
     if(busy||!parsed||parsed.errors.length||!selected.size||!isAdmin())return;
     const title=$id('dbTaskTitle').value.trim(),due=$id('dbTaskDue').value||null,users=[...selected].sort();
     if(!title||title.length>200){status('Vazifa nomini tekshiring.');return;}
     if(due&&due<today()){status('Muddati o‘tgan sanani tanlamang.');return;}
     if(!confirm(users.length+' foydalanuvchiga “'+title+'” vazifasi yuborilsinmi?'))return;
     const payload=parsed.data,fingerprint=JSON.stringify([title,due,users,payload]);if(fingerprint!==requestFingerprint){requestFingerprint=fingerprint;requestId=crypto.randomUUID();}
     busy=true;setSend();status('Yuborilmoqda…');
     try{await rpc('db_task_send',{p_id:requestId,p_title:title,p_payload:payload,p_due:due,p_users:users});if(!live(root,id))return;status('✓ '+users.length+' foydalanuvchiga yuborildi.');parsed=null;requestId=null;requestFingerprint='';$id('dbTaskSource').value='';$id('dbTaskTitle').value='';$id('dbTaskDue').value='';$id('dbTaskPreview').textContent='';selected.clear();drawUsers();history();}
     catch(err){status(errorText(err));}finally{busy=false;setSend();}
   };
   async function history(){
     if(!live(root,id))return;reportRefresh.clear();$id('dbTaskHistory').textContent='Yuklanmoqda…';
     try{
       const tasks=await paged('/rest/v1/db_tasks?select=id,title,due_on,cancelled,created_at,payload&order=created_at.desc,id.asc',30,300);
       if(!live(root,id))return;
       $id('dbTaskHistory').innerHTML=tasks.length?tasks.map((t,i)=>'<div class="ad-row"><div class="t"><b>'+e(t.title)+'</b><span>'+ (t.cancelled?'Bekor qilingan':'Faol')+'</span></div><div class="s">'+e(t.due_on||'Muddatsiz')+'</div><div class="db-task-actions"><button type="button" class="mini" data-report="'+i+'">Natijalar</button><button type="button" class="mini" data-edit="'+i+'">Tahrirlash</button><button type="button" class="mini r" data-cancel="'+i+'">'+(t.cancelled?'Tiklash':'Bekor qilish')+'</button></div><div id="dbTaskReport'+i+'"></div></div>').join(''):'<p class="db-task-meta">Hozircha yuborilgan vazifalar yo‘q.</p>';
       $id('dbTaskHistory').querySelectorAll('[data-report]').forEach(b=>b.onclick=async()=>{
         const i=+b.dataset.report,t=tasks[i],el=$id('dbTaskReport'+i);if(el.dataset.open){el.textContent='';delete el.dataset.open;reportRefresh.delete(t.id);return;}
         el.dataset.open='1';el.textContent='Yuklanmoqda…';
         async function refreshResult(){if(!el.isConnected||!el.dataset.open)return;
         try{const rec=await paged('/rest/v1/db_task_recipients?select=user_id,progress,updated_at,reward_plus,reward_minus&task_id=eq.'+t.id+'&order=user_id.asc',100);if(!el.isConnected||!el.dataset.open)return;
           el.innerHTML='<p class="db-task-meta">'+rec.filter(r=>C.summarize(t.payload,r.progress).done).length+' / '+rec.length+' bajarildi</p>'+rec.map(r=>{const s=C.summarize(t.payload,r.progress),u=roster.find(x=>x.id===r.user_id);return '<div class="ad-row"><b>'+e(u?.username||'Foydalanuvchi')+'</b> · '+s.percent+'%'+(s.testScore!==null?' · Test '+s.testScore+'%':'')+(s.done?' ✓':'')+'<p class="db-task-meta">'+e(C.currentLabel(t.payload,r.progress))+' · +'+(r.reward_plus||0)+' / −'+(r.reward_minus||0)+' 🪙</p><small class="db-task-meta">Oxirgi sinxronlash: '+e(new Date(r.updated_at).toLocaleString('uz-UZ'))+'</small>'+(r.progress?.note?'<p class="db-task-question">'+e(r.progress.note)+'</p>':'')+'</div>';}).join('');
         }catch(err){if(el.isConnected&&el.dataset.open)el.textContent=errorText(err);}}
         reportRefresh.set(t.id,refreshResult);await refreshResult();
       });
       $id('dbTaskHistory').querySelectorAll('[data-edit]').forEach(b=>b.onclick=async()=>{const t=tasks[+b.dataset.edit],title=prompt('Vazifa nomi',t.title);if(!title?.trim()||title.length>200)return;const due=prompt('Muddat (YYYY-MM-DD, bo‘sh = muddatsiz)',t.due_on||'');if(due===null)return;if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)){status('Sanani YYYY-MM-DD shaklida kiriting.');return;}try{await api('/rest/v1/db_tasks?id=eq.'+t.id,'PATCH',{title:title.trim(),due_on:due||null});history();}catch(err){status(errorText(err));}});
       $id('dbTaskHistory').querySelectorAll('[data-cancel]').forEach(b=>b.onclick=async()=>{const t=tasks[+b.dataset.cancel];if(!confirm(t.cancelled?'Vazifa qayta faollashtirilsinmi?':'Vazifa bekor qilinsinmi? Natijalar saqlanadi.'))return;b.disabled=true;try{await api('/rest/v1/db_tasks?id=eq.'+t.id,'PATCH',{cancelled:!t.cancelled});history();}catch(err){b.disabled=false;status(errorText(err));}});
     }catch(err){if(live(root,id))$id('dbTaskHistory').textContent=errorText(err);}
   }
   $id('dbTaskHistoryRefresh').onclick=history;setSend();const reportTimer=setInterval(()=>{if(!live(root,id)){clearInterval(reportTimer);return;}if(navigator.onLine)reportRefresh.forEach(fn=>fn());},30000);
   try{roster=(await paged('/rest/v1/profiles?select=id,username&order=id.asc',200)).filter(u=>validId(u.id));if(!live(root,id))return;drawUsers();history();}
   catch(err){status(errorText(err));if(live(root,id))$id('dbTaskSelected').textContent='Ro‘yxatni yuklab bo‘lmadi.';}
 }
 async function accountChanged(){
   ++opening;if(w.DBTaskNotices)w.DBTaskNotices.accountChanged();const id=uid(),el=$id('taskNavCount');if(el){el.hidden=true;el.textContent='';}
   if(!id)return;const ctx=await getContext(id);if(uid()!==id)return;count(ctx);if(navigator.onLine)syncContext(ctx);const url=new URL(location.href);if(url.searchParams.get('tasks')==='1'){url.searchParams.delete('tasks');history.replaceState(history.state,'',url.href);setTimeout(()=>{if(uid()===id)w.DBTaskNotices.open(student);},300);}
 }
 async function background(){if(w.DBTaskNotices)w.DBTaskNotices.refresh();const id=uid();if(!id)return;const ctx=await getContext(id);if(uid()===id&&navigator.onLine)await syncContext(ctx);}
 w.DBTasks={student,admin,accountChanged,background};
 w.addEventListener('online',()=>{background();});
 // New assignments appear in the navigation badge even when another study screen is open.
 setInterval(background,60000);
 accountChanged();
})(window);
