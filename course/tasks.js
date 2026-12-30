/* Deutschbek v301 — administrator assignments and student workspace. */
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
 const contextMap=new Map(),managementEpoch=new WeakMap();let opening=0,adminRoot=null,dbPromise;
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
   const db=await openDB();return new Promise((ok,no)=>{const tx=db.transaction('account','readwrite');tx.objectStore('account').put({rows:ctx.rows,pending:ctx.pending,attempts:ctx.attempts,writings:ctx.writings,drafts:ctx.drafts},ctx.id);tx.oncomplete=ok;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error||Error('Saqlash bekor qilindi.'));});
 }
 async function getContext(id){
   if(!contextMap.has(id)){
     const ctx={id,rows:[],pending:{},attempts:[],writings:{},drafts:{},loading:true,storageError:false,syncError:'',sync:null};
     ctx.ready=dbRead(id).then(v=>{ctx.rows=Array.isArray(v.rows)?v.rows:[];ctx.pending=v.pending||{};ctx.attempts=Array.isArray(v.attempts)?v.attempts:[];ctx.writings=v.writings||{};ctx.drafts=v.drafts||{};}).catch(()=>{ctx.storageError=true;}).finally(()=>{ctx.loading=false;});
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
 function rowsFor(id){return '/rest/v1/db_task_recipients?select=task_id,user_id,progress,updated_at,reward_plus,reward_minus,writing_approved,db_tasks(id,title,payload,due_on,cancelled,created_at,ustoz_group)&user_id=eq.'+encodeURIComponent(id)+'&order=task_id.asc';}
 function activeRows(ctx){return ctx.rows.filter(r=>r.db_tasks&&!r.db_tasks.cancelled).sort((a,b)=>String(b.db_tasks.created_at).localeCompare(String(a.db_tasks.created_at)));}
 function pFor(ctx,row){const latest=ctx.rows.find(r=>r.task_id===row.task_id)||row;return {...C.merge(latest.progress,ctx.pending[row.task_id]),writingApproved:latest.writing_approved||[]};}
 function count(ctx){const n=activeRows(ctx).filter(r=>!C.summarize(r.db_tasks.payload,pFor(ctx,r)).done).length;const el=$id('taskNavCount');if(el&&uid()===ctx.id){el.textContent=n?String(n):'';el.hidden=!n;}}
 function status(ctx){if(ctx.storageError)return 'Qurilmada saqlash imkoni bo‘lmadi. Internetda sinxronlang.';if(!navigator.onLine)return 'Oflayn · natijalar internetga ulanganda yuboriladi.';if(ctx.syncError)return 'Sinxronlashda muammo: '+ctx.syncError;if(Object.keys(ctx.pending).length||ctx.attempts.length)return 'Natijalar va tokenlar serverga yuborilmoqda…';return 'Natijalar saqlandi.';}
 function statusDraw(ctx){if(uid()!==ctx.id)return;const el=$id('dbTaskSyncStatus');if(el)el.textContent=status(ctx);count(ctx);const reward=$id('dbTaskReward');if(reward){const r=ctx.rows.find(x=>x.task_id===reward.dataset.task);if(r)reward.textContent=r.db_tasks?.ustoz_group?'Ustoz vazifasi · tokenlar o‘zgarmaydi':'Tokenlar: +'+(r.reward_plus||0)+' / −'+(r.reward_minus||0)+(ctx.attempts.some(a=>a.task===r.task_id)?' · sinxronlanmoqda':'');}}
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
         row.progress=updated[0].progress;row.updated_at=updated[0].updated_at;row.reward_plus=updated[0].reward_plus||0;row.reward_minus=updated[0].reward_minus||0;row.writing_approved=updated[0].writing_approved||[];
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
     finally{ctx.sync=null;statusDraw(ctx);if(ctx.drawList)ctx.drawList();if(ctx.drawDetail)ctx.drawDetail();}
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
   const el=document.createElement('section');el.className='db-task-page notranslate';el.setAttribute('translate','no');el.innerHTML='<h2>'+heading+'</h2>'+content;
   $id('view').replaceChildren(el);w.scrollTo(0,0);return el;
 }
 function live(el,id){return el.isConnected&&uid()===id;}
 // The bottom Vazifalar tab is shared: learner work remains visible, management
 // appears only for an admin or groups the server says this account may manage.
 async function mountManagement(host,id,back,onChange=null){
   if(!host||!live(host,id))return;
   const epoch=(managementEpoch.get(host)||0)+1;managementEpoch.set(host,epoch);const current=()=>live(host,id)&&managementEpoch.get(host)===epoch;
   const isBoss=typeof isAdmin==='function'&&isAdmin();
   let groups=[],teacher=false;
   function draw(){
     if(!current())return;
     const available=isBoss||teacher||groups.length>0;
     if(host.dataset)host.dataset.available=String(available);
     if(!available){host.hidden=true;host.replaceChildren();onChange?.(false);return;}
     host.hidden=!!onChange;
     host.innerHTML=(isBoss?'<div class="mc"><h3>Admin · Vazifa berish</h3>'+button('dbTaskDirectCourse','+ 7 bo‘limli vazifa','btn')+button('dbTaskDirectLegacy','Oddiy vazifalar va natijalar')+'</div>':'')+
       (teacher||groups.length?'<div class="mc"><h3>Ustoz · Guruh vazifalari</h3>'+(groups.length?groups.map((g,i)=>'<button type="button" class="navbtn" data-managed-group="'+i+'"><i>📋</i><span>'+e(g.name)+'<small>'+e(g.centerName||'')+' · '+Number(g.count||0)+' o‘quvchi</small></span><b>›</b></button>').join(''):'<p class="m">Vazifa berish uchun boshqariladigan guruh kerak.</p>'+button('dbTaskManageGroups','Guruhlarim'))+'</div>':'');
     if(isBoss){
       host.querySelector('#dbTaskDirectCourse').onclick=()=>{if(current()&&isAdmin())w.DBUstoz305.admin(back);};
       host.querySelector('#dbTaskDirectLegacy').onclick=()=>{if(current()&&isAdmin())admin(null,back);};
     }
     const groupBtn=host.querySelector('#dbTaskManageGroups');if(groupBtn)groupBtn.onclick=()=>{if(current())w.DBUstoz.open();};
     host.querySelectorAll('[data-managed-group]').forEach(b=>b.onclick=async()=>{
       if(!current())return;const g=groups[+b.dataset.managedGroup];if(!g)return;
       b.disabled=true;
       try{if(current())await w.DBUstoz.openGroup(g.id,back);}
       catch(err){if(current())toast(errorText(err));}finally{if(b.isConnected)b.disabled=false;}
     });
     onChange?.(true);
   }
   draw();
   if(!navigator.onLine||!w.DBUstoz)return;
   try{const info=await w.DBUstoz.rpc('overview');if(!current())return;
     const centers=Array.isArray(info?.centers)?info.centers:[];
     teacher=!!info?.entitled||centers.length>0;
     groups=(Array.isArray(info?.groups)?info.groups:[]).filter(g=>validId(g.id)).map(g=>({...g,centerName:centers.find(c=>c.id===g.center)?.name||''}));
     draw();
   }catch(err){if(current()&&isBoss)draw();}
 }
 async function student(initialSide='student'){
   const op=++opening,id=uid();VK='ui';setTab(6);
   if(!id){page('Vazifalar','<div class="mc db-task-empty">Admin vazifalarini ko‘rish uchun email bilan kiring.</div>');return;}
   const root=page('Vazifalar','<div class="db-task-actions">'+button('dbTaskRefresh','↻ Yangilash')+'<button class="btn alt" type="button" data-task-inbox>🔔 Bildirishnomalar</button></div><div class="db-task-actions" id="dbTaskRoleTabs" hidden>'+button('dbTaskStudentSide','O‘quvchi','btn')+button('dbTaskTeacherSide','USTOZ / Admin')+'</div><div id="dbTaskManagement" hidden></div><div id="dbTaskStudentPane"><div id="dbTaskSyncStatus" role="status" class="db-task-meta">Yuklanmoqda…</div><div id="dbCourse305List"></div><div class="db-task-list" id="dbTaskList"></div></div>');
   let side=initialSide==='teacher'?'teacher':'student';const manager=root.querySelector('#dbTaskManagement'),tabs=root.querySelector('#dbTaskRoleTabs'),pane=root.querySelector('#dbTaskStudentPane');
   function showSide(){if(!live(root,id))return;const allowed=manager.dataset.available==='true';tabs.hidden=!allowed;manager.hidden=!allowed||side!=='teacher';pane.hidden=!allowed?false:side!=='student';root.querySelector('#dbTaskStudentSide').className=side==='student'?'btn':'btn alt';root.querySelector('#dbTaskTeacherSide').className=side==='teacher'?'btn':'btn alt';}
   root.querySelector('#dbTaskStudentSide').onclick=()=>{side='student';showSide()};
   root.querySelector('#dbTaskTeacherSide').onclick=()=>{side='teacher';showSide()};
   const loadManagement=()=>mountManagement(manager,id,()=>student('teacher'),showSide).then(showSide);
   loadManagement();
   const ctx=await getContext(id);if(!live(root,id)||op!==opening)return;
   function draw(){
     if(!live(root,id)||op!==opening)return;
     const list=$id('dbTaskList');if(!list)return;
     const rows=activeRows(ctx);
     list.innerHTML=rows.length?rows.map((r,i)=>{
       const t=r.db_tasks,s=C.summarize(t.payload,pFor(ctx,r)),late=t.due_on&&t.due_on<today()&&!s.done;
       return '<button type="button" class="lv" data-task="'+i+'"><i>📋</i><div><span>'+e(t.title)+'</span><small>'+e(t.due_on?'Muddat: '+t.due_on:'Muddatsiz')+' · '+(s.done?'Bajarildi':late?'Muddati o‘tdi':'Bajarilishi '+s.percent+'%')+'</small>'+progressBar(s.percent)+'</div></button>';
     }).join(''):'<div class="mc db-task-empty">Avvalgi vazifalar yo‘q.</div>';
     list.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>detail(ctx,rows[+b.dataset.task].task_id));statusDraw(ctx);
   }
   ctx.drawList=draw;draw();w.DBUstoz305?.mountStudent($id('dbCourse305List'),student);const inbox=root.querySelector('[data-task-inbox]');inbox.onclick=()=>w.DBTaskNotices.open(student);w.DBTaskNotices.updateLabels(id);w.DBTaskNotices.refresh();
   $id('dbTaskRefresh').onclick=async()=>{loadManagement();await syncContext(ctx);if(!live(root,id))return;draw();w.DBUstoz305?.mountStudent($id('dbCourse305List'),student);};
   if(navigator.onLine){await syncContext(ctx);draw();}
 }
 function detail(ctx,id){
   const row=ctx.rows.find(r=>r.task_id===id);if(!row||row.db_tasks.cancelled){student();return;}
   const t=row.db_tasks,d=t.payload,previous=pFor(ctx,row).current;
   let tab=C.available(d).includes(previous?.section)?previous.section:C.available(d)[0],card=0,flip=false,cardResult=null,qi={tests:0,grammar_tests:0,exercises:0},mgroup=0,mselected=-1,mwrong=false;
   const groups=C.matchGroups(d.words||[]),pg=C.practiceGroups(d);
   const practice={group:null,index:0,review:false,list:[],revealed:false,hint:false,attempted:false};
   if(tab==='exercises'&&previous?.group&&pg[previous.group]?.includes(previous.index)){practice.group=previous.group;practice.index=previous.index;}
   const current=()=>({section:tab,index:position(),...(tab==='exercises'&&practice.group?{group:practice.group}:{})});
   if(previous?.section==='cards')card=Math.min(Math.max(0,Number(previous.index)||0),Math.max(0,d.words.length-1));
   if(Object.hasOwn(qi,tab))qi[tab]=Math.min(Math.max(0,Number(previous?.index)||0),Math.max(0,(d[tab]?.length||0)-1));
   if(tab==='match')mgroup=Math.max(0,groups.findIndex(g=>g.includes(previous?.index)));
   function position(){return tab==='exercises'?practice.index:tab==='cards'?card:tab==='match'?(mselected>=0?mselected:groups[mgroup]?.[0]||0):Object.hasOwn(qi,tab)?qi[tab]:0;}
   function markPosition(){if(tab)save(ctx,row,{current:current()});}

   const root=page(e(t.title),'<div class="db-task-actions">'+button('dbTaskBack','‹ Vazifalar')+'</div><div class="mc"><div class="db-task-meta">'+e(t.due_on?'Muddat: '+t.due_on:'Muddatsiz')+'</div><div id="dbTaskSummary"></div><div id="dbTaskReward" class="db-task-meta" data-task="'+e(id)+'"></div><div id="dbTaskSyncStatus" role="status" class="db-task-meta"></div></div><div class="db-task-nav" id="dbTaskSections"></div><div class="mc" id="dbTaskBody"></div><div class="mc"><label for="dbTaskNote">Adminga izoh</label><textarea id="dbTaskNote" maxlength="2000" placeholder="Izoh (ixtiyoriy)"></textarea>'+button('dbTaskNoteSave','Izohni saqlash')+'</div>');
   $id('dbTaskBack').onclick=student;
   $id('dbTaskNote').value=pFor(ctx,row).note||'';
   $id('dbTaskNoteSave').onclick=()=>{save(ctx,row,{note:$id('dbTaskNote').value.trim()});toast('Izoh saqlandi');};
   function drawSummary(){
     const s=C.summarize(d,pFor(ctx,row));
     $id('dbTaskSummary').innerHTML='<b>'+s.percent+'% · '+(s.done?'Bajarildi ✓':'Davom etmoqda')+'</b>'+progressBar(s.percent)+(s.grammarScore!==null?'<small>Grammatik test: '+s.grammarScore+'% · talab: 80%</small><br>':'')+(s.testScore!==null?'<small>Yakuniy test: '+s.testScore+'% · talab: 80%</small>':'');
     $id('dbTaskSections').innerHTML=C.available(d).map(k=>'<button type="button" data-section="'+k+'" aria-pressed="'+(tab===k)+'">'+sectionIcons[k]+' '+C.titles[k]+'<small>'+s.parts[k].done+'/'+s.parts[k].total+'</small></button>').join('');
     $id('dbTaskSections').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.section;flip=false;cardResult=null;mselected=-1;if(tab==='exercises'){practice.group=null;practice.review=false;practice.index=0;}markPosition();draw();});
     statusDraw(ctx);
   }
   const writingKey=i=>id+'|'+i;let writingReadEpoch=0;
   async function refreshWriting(){
     if(!navigator.onLine||uid()!==ctx.id)return;const epoch=++writingReadEpoch;
     try{const rows=await paged('/rest/v1/db_task_writing?select=*&task_id=eq.'+id+'&user_id=eq.'+ctx.id+'&order=item_index.asc',20,100);
       if(uid()!==ctx.id||epoch!==writingReadEpoch)return;
       for(const key of Object.keys(ctx.writings))if(key.startsWith(id+'|'))delete ctx.writings[key];
       rows.forEach(r=>ctx.writings[writingKey(r.item_index)]=r);
       await persist(ctx);await syncContext(ctx);if(live(root,ctx.id)&&tab==='exercises'&&practice.group==='writing')draw();
     }catch(err){if(live(root,ctx.id))toast(errorText(err));}
   }
   function resetPractice(){practice.revealed=false;practice.hint=false;practice.attempted=false;}
   function practiceNav(body,list){
     const i=list.indexOf(practice.index);
     body.querySelector('#dbPracticeBack').onclick=()=>{practice.group=null;practice.review=false;resetPractice();markPosition();draw();};
     const prev=body.querySelector('#dbPracticePrev'),next=body.querySelector('#dbPracticeNext');
     prev.disabled=i<=0;next.disabled=i>=list.length-1;
     const go=j=>{practice.index=list[j];if(practice.review)practice.group=d.exercises[practice.index].kind||'build';resetPractice();markPosition();draw();};
     prev.onclick=()=>go(i-1);next.onclick=()=>go(i+1);
   }
   const practiceButtons=()=>'<div class="db-task-actions">'+button('dbPracticeBack','‹ Mashqlar')+button('dbPracticePrev','‹ Oldingi')+button('dbPracticeNext','Keyingi ›')+'</div>';
   function drawPractice(body,p){
     const group=practice.group,due=C.reviewDue(d,p);
     if(!group){
       body.innerHTML='<h3>Samarali mashqlar</h3>'+(due.length?'<button type="button" class="btn alt" id="dbPracticeReview">↻ Takrorlash · '+due.length+' ta</button>':'')+'<div class="db-practice-grid">'+Object.keys(C.practiceTitles).map(g=>{
         const list=pg[g],done=list.filter(i=>g==='writing'?p.writingApproved.includes(i):C.correct(d.exercises[i],p.exercises[i])).length;
         const descr={build:'Satzbau · jumla, bo‘sh joy, tarjima',correct:'Fehlerkorrektur',transform:'Satzumformung',writing:'O‘qituvchi tekshiradi'}[g];
         return '<button type="button" class="db-practice-tile" data-practice="'+g+'" '+(list.length?'':'disabled')+'><b>'+e(C.practiceTitles[g])+'</b><small>'+e(descr)+'</small><span>'+done+' / '+list.length+'</span>'+progressBar(list.length?Math.round(100*done/list.length):0)+'</button>';
       }).join('')+'</div>';
       body.querySelectorAll('[data-practice]').forEach(b=>b.onclick=()=>{practice.group=b.dataset.practice;practice.review=false;practice.index=pg[practice.group].find(i=>practice.group==='writing'?!p.writingApproved.includes(i):!C.correct(d.exercises[i],p.exercises[i]))??pg[practice.group][0];resetPractice();markPosition();draw();if(practice.group==='writing')refreshWriting();});
       const review=body.querySelector('#dbPracticeReview');if(review)review.onclick=()=>{practice.list=due;practice.review=true;practice.index=due[0];practice.group=d.exercises[due[0]].kind||'build';resetPractice();markPosition();draw();};return;
     }
     const list=practice.review?practice.list:pg[group];if(!list?.includes(practice.index)){practice.group=null;drawPractice(body,p);return;}
     const i=practice.index,position=list.indexOf(i)+1;
     if(group==='writing'){
       const q=d.writing[i],key=writingKey(i),r=ctx.writings[key],draft=ctx.drafts[key],editable=!r||r.status==='revise';
       const val=draft?.body??(r?.status==='revise'?r.body:'');
       const label=(!r?'Yuborilmagan':r.status==='pending'?'Tekshirilmoqda':r.status==='approved'?'✓ Tasdiqlandi':'Qayta ishlash kerak');
       body.innerHTML='<h3>Schreiben</h3><p class="db-task-meta">'+position+' / '+list.length+' · '+label+'</p><p class="db-task-question notranslate" translate="no"><b>'+e(q.q)+'</b></p>'+(q.criteria?'<p class="db-task-meta">Mezon: '+e(q.criteria)+'</p>':'')+
         (r?'<div class="db-practice-feedback"><b>Yuborilgan matn</b><p class="db-writing-text">'+e(r.body)+'</p>'+(r.scores?.length===4?'<b>Baholash: '+r.scores.reduce((a,b)=>a+b,0)+'/20</b><p class="db-task-meta">Grammatika '+r.scores[0]+'/5 · Imlo '+r.scores[1]+'/5 · Lug‘at '+r.scores[2]+'/5 · Mazmun '+r.scores[3]+'/5</p>':'')+(r.corrected?'<b>Tuzatilgan matn</b><p class="db-writing-text">'+e(r.corrected)+'</p>':'')+(r.feedback?'<b>O‘qituvchi izohi</b><p class="db-writing-text">'+e(r.feedback)+'</p>':'')+'</div>':'')+
         (editable?'<label for="dbWritingBody">Nemischa matningiz</label><textarea id="dbWritingBody" lang="de" translate="no" maxlength="5000" rows="7" placeholder="Matn yozing…">'+e(val)+'</textarea><small id="dbWritingCount" class="db-task-meta"></small><div class="db-task-actions">'+button('dbWritingSave','Qoralamani saqlash')+button('dbWritingSend','Adminga yuborish','btn')+'</div>':'')+'<p id="dbWritingStatus" class="db-task-meta" role="status"></p>'+button('dbWritingRefresh','↻ Bahoni yangilash')+practiceButtons();
       body.querySelector('#dbWritingRefresh').onclick=refreshWriting;
       if(editable){const input=$id('dbWritingBody'),status=$id('dbWritingStatus');let timer;
         function track(){let old=ctx.drafts[key];if(!old||old.body!==input.value)ctx.drafts[key]={body:input.value,request:crypto.randomUUID()};$id('dbWritingCount').textContent=input.value.trim().split(/\s+/).filter(Boolean).length+' so‘z · '+input.value.length+'/5000';return ctx.drafts[key];}
         $id('dbWritingCount').textContent=input.value.trim().split(/\s+/).filter(Boolean).length+' so‘z · '+input.value.length+'/5000';
         input.oninput=()=>{track();clearTimeout(timer);timer=setTimeout(()=>persist(ctx),400);};
         $id('dbWritingSave').onclick=async()=>{track();await persist(ctx);status.textContent=ctx.storageError?'Qoralama saqlanmadi.':'Qoralama saqlandi.';};
         $id('dbWritingSend').onclick=async()=>{const item=track();if(!item.body.trim()){status.textContent='Avval matn yozing.';return;}await persist(ctx);if(!navigator.onLine){status.textContent='Qoralama saqlandi; yuborish uchun internetga ulaning.';return;}if(!confirm('Schreiben tekshirish uchun yuborilsinmi?'))return;
           const b=$id('dbWritingSend');b.disabled=true;status.textContent='Yuborilmoqda…';
           try{const result=await rpc('db_task_submit_writing',{p_task:id,p_index:i,p_request:item.request,p_body:item.body});if(uid()!==ctx.id)return;if(!result||result.item_index!==i)throw Error('Server tasdiqlamadi.');writingReadEpoch++;ctx.writings[key]=result;delete ctx.drafts[key];await persist(ctx);toast('Schreiben yuborildi.');if(live(root,ctx.id)){draw();w.DBTaskNotices.refresh();}await syncContext(ctx);}
           catch(err){if(status.isConnected){status.textContent=errorText(err);b.disabled=false;}}
         };
       }
       practiceNav(body,list);return;
     }
     const q=d.exercises[i],old=practice.review&&!practice.attempted?undefined:p.exercises?.[i],opts=C.options(q,i),ok=old!==undefined&&C.correct(q,old),wrong=old!==undefined&&!ok;
     const tokens=q.kind==='build'&&q.q.includes(' / ')?q.q.split(' / ').map(v=>v.trim()):null;
     body.innerHTML='<h3>'+e(C.practiceTitles[group])+'</h3><p class="db-task-meta">'+position+' / '+list.length+(practice.review?' · Takrorlash':'')+(q.topic?' · '+e(q.topic):'')+'</p>'+
       (tokens?'<p>Berilgan so‘zlardan to‘g‘ri gap tuzing. Kerakli grammatik shakllarni o‘zgartiring.</p><div class="db-practice-tokens">'+tokens.map(v=>'<span>'+e(v)+'</span>').join('')+'</div>':'<p class="db-task-question notranslate" translate="no"><b>'+e(q.q)+'</b></p>')+
       (opts.length?opts.map((o,n)=>'<button type="button" class="db-task-choice notranslate" translate="no" data-choice="'+n+'">'+e(o)+'</button>').join(''):'<label for="dbTaskAnswer">Javob</label><textarea id="dbTaskAnswer" lang="de" translate="no" maxlength="2000" rows="3" autocomplete="off" placeholder="Nemischa yozing…">'+e(old||'')+'</textarea>'+button('dbTaskCheck','Tekshirish','btn'))+
       (ok?'<p class="db-task-good">✓ To‘g‘ri.</p>':wrong?'<p class="db-task-wrong">Javob mos kelmadi. Qayta urinib ko‘ring.</p>':'')+
       (q.hint?button('dbPracticeHint',practice.hint?'Yordamni yashirish':'Yordam'):'')+(practice.hint&&q.hint?'<p class="db-task-meta">'+e(q.hint)+'</p>':'')+
       (wrong?button('dbPracticeReveal',practice.revealed?'Javobni yashirish':'Namunaviy javob'):'')+(practice.revealed&&wrong?'<div class="db-practice-feedback"><b>'+e(q.answer)+'</b>'+(q.alternatives?.length?'<p>'+e(q.alternatives.join(' / '))+'</p>':'')+'</div>':'')+
       ((ok||practice.revealed)&&q.explanation?'<p class="db-task-meta">'+e(q.explanation)+'</p>':'')+practiceButtons();
     function answer(value){if(!String(value).trim())return;const good=C.correct(q,value),r=C.recordPractice(p.review?.[i],good);practice.attempted=true;practice.revealed=false;save(ctx,row,{exercises:{[i]:value},...(r?{review:{[i]:r}}:{}),current:current()});draw();}
     body.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>answer(opts[+b.dataset.choice]));if($id('dbTaskCheck'))$id('dbTaskCheck').onclick=()=>answer($id('dbTaskAnswer').value);
     if($id('dbPracticeHint'))$id('dbPracticeHint').onclick=()=>{const input=$id('dbTaskAnswer'),v=input?.value;practice.hint=!practice.hint;draw();if(input&&$id('dbTaskAnswer'))$id('dbTaskAnswer').value=v;};
     if($id('dbPracticeReveal'))$id('dbPracticeReveal').onclick=()=>{practice.revealed=!practice.revealed;draw();};practiceNav(body,list);
   }
   ctx.drawDetail=()=>{if(live(root,ctx.id))drawSummary();};
   function draw(){
     if(!live(root,ctx.id))return;
     drawSummary();const body=$id('dbTaskBody'),p=pFor(ctx,row);
     if(!tab){body.textContent='Material yo‘q.';return;}
     if(tab==='theory'||tab==='grammar'||tab==='phrases'){
       body.innerHTML='<h3>'+C.titles[tab]+'</h3>'+d[tab].map((x,i)=>tab==='phrases'?'<div class="db-task-word"><div><b>'+e(x.de)+'</b><p>'+e(x.uz)+'</p></div><button type="button" class="mini" data-say="'+i+'" aria-label="Nemischa gapni tinglash">🔊</button></div>':'<p class="db-task-question">'+e(x)+'</p>').join('')+button('dbTaskRead',p.read?.[tab]?'✓ O‘rganildi':'O‘rgandim','btn');
       body.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(d[tab][+b.dataset.say].de,false,true));
       $id('dbTaskRead').onclick=()=>{save(ctx,row,{read:{[tab]:true}});draw();};return;
     }
     if(tab==='exercises'){drawPractice(body,p);return;}
     if(tab==='words'){
       body.innerHTML='<h3>So‘zlar ro‘yxati</h3>'+d.words.map((x,i)=>'<div class="db-task-word"><div><b>'+e(x.de)+'</b><p>'+e(x.uz)+(x.plural?' · '+e(x.plural):'')+'</p>'+(x.example?'<p>'+e(x.example)+(x.translation?' — '+e(x.translation):'')+'</p>':'')+'<button type="button" class="mini" data-say="'+i+'">🔊</button></div><button type="button" class="mini" data-learn="'+i+'" '+(p.words.includes(i)?'disabled':'')+'>'+(p.words.includes(i)?'✓':'Yodladim')+'</button></div>').join('');
       body.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(d.words[+b.dataset.say].de,false,true));
       body.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>{save(ctx,row,{words:[+b.dataset.learn]});b.disabled=true;b.textContent='✓';drawSummary();});return;
     }
     if(tab==='cards'){
       const x=d.words[card];
       body.innerHTML='<div class="db-task-meta">'+(card+1)+' / '+d.words.length+' · '+(p.cards.includes(card)?'Yodlangan':'Takrorlash')+(t.ustoz_group?'':' · +3 / −1 🪙')+'</div><button type="button" class="db-task-flip" id="dbTaskFlip"><strong>'+e(flip?x.uz:x.de)+'</strong>'+(flip?(x.translation?'<span>'+e(x.translation)+'</span>':''):(x.plural?'<span>'+e(x.plural)+'</span>':'')+(x.example?'<span>'+e(x.example)+'</span>':''))+'<small>Ag‘darish uchun bosing</small></button>'+
         '<label for="dbTaskCardAnswer">O‘zbekcha tarjimasini yozing</label><input id="dbTaskCardAnswer" maxlength="2000" autocomplete="off" placeholder="Tarjima">'+
         '<div class="db-task-actions">'+button('dbTaskCardCheck',t.ustoz_group?'Tekshirish':'Tekshirish +3 / −1','btn')+button('dbTaskCardUnknown',t.ustoz_group?'Bilmayman':'Bilmayman −1')+'</div>'+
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
       const options=(list,side)=>list.map(i=>'<button type="button" class="db-task-choice notranslate" translate="no" data-match-'+side+'="'+i+'" '+(solved.includes(i)?'disabled':'')+' aria-pressed="'+(side==='left'&&mselected===i)+'">'+e(side==='left'?d.words[i].de:d.words[i].uz)+(solved.includes(i)?' ✓':'')+'</button>').join('');
       body.innerHTML='<h3>Sherigini top</h3><p class="db-task-meta">Guruh '+(mgroup+1)+' / '+groups.length+' · '+solved.length+' / '+d.words.length+(t.ustoz_group?'':' · +3 / −1 🪙')+'</p><div class="db-task-match"><div>'+options(group,'left')+'</div><div>'+options(right,'right')+'</div></div>'+
         (mwrong?'<p class="db-task-wrong">Mos kelmadi. Yana urinib ko‘ring.</p>':'')+'<div class="db-task-actions">'+button('dbTaskMatchPrev','‹ Oldingi')+button('dbTaskMatchNext','Keyingi ›')+'</div>';
       body.querySelectorAll('[data-match-left]').forEach(b=>b.onclick=()=>{mselected=+b.dataset.matchLeft;mwrong=false;markPosition();draw();});
       body.querySelectorAll('[data-match-right]').forEach(b=>b.onclick=()=>{if(mselected<0)return;const i=mselected,answer=d.words[+b.dataset.matchRight].uz,ok=C.correct({answer:d.words[i].uz},answer);
         save(ctx,row,ok?{match:[i],current:{section:tab,index:i}}:{current:{section:tab,index:i}},{section:'match',index:i,answer,correct:ok});mwrong=!ok;if(ok){if(typeof sfx==='function')sfx(true);mselected=-1;}draw();});
       $id('dbTaskMatchPrev').disabled=mgroup===0;$id('dbTaskMatchNext').disabled=mgroup===groups.length-1;
       $id('dbTaskMatchPrev').onclick=()=>{mgroup--;mselected=-1;mwrong=false;markPosition();draw();};
       $id('dbTaskMatchNext').onclick=()=>{mgroup++;mselected=-1;mwrong=false;markPosition();draw();};
       return;
     }
     const q=d[tab][qi[tab]],i=qi[tab],old=p[tab]?.[i],opts=C.options(q,i);
     body.innerHTML='<h3>'+C.titles[tab]+'</h3><p class="db-task-meta">'+(i+1)+' / '+d[tab].length+(tab==='exercises'||t.ustoz_group?'':' · +5 / −1 🪙')+'</p><p class="db-task-question notranslate" translate="no"><b>'+e(q.q)+'</b></p>'+
       (opts.length?opts.map((o,n)=>'<button type="button" class="db-task-choice notranslate" translate="no" data-choice="'+n+'" aria-pressed="'+(old===o)+'">'+e(o)+'</button>').join(''):'<label for="dbTaskAnswer">Javob</label><input id="dbTaskAnswer" translate="no" maxlength="2000" autocomplete="off" value="'+e(old||'')+'">'+button('dbTaskCheck','Tekshirish','btn'))+
       (old!==undefined?'<p class="'+(C.correct(q,old)?'db-task-good':'db-task-wrong')+'">'+(C.correct(q,old)?'✓ To‘g‘ri':'Xato. To‘g‘ri javob: '+e(q.answer))+'</p>':'')+(old!==undefined&&q.explanation?'<p class="db-task-meta">'+e(q.explanation)+'</p>':'')+
       '<div class="db-task-actions">'+button('dbTaskPrevQ','‹ Oldingi')+button('dbTaskNextQ','Keyingi ›')+'</div>';
     function answer(value){if(!String(value).trim())return;const ok=C.correct(q,value);if(ok&&typeof sfx==='function')sfx(true);save(ctx,row,{[tab]:{[i]:value},current:{section:tab,index:i}},tab==='exercises'?null:{section:tab,index:i,answer:value,correct:ok});draw();}
     body.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>answer(opts[+b.dataset.choice]));
     if($id('dbTaskCheck')){$id('dbTaskCheck').onclick=()=>answer($id('dbTaskAnswer').value);$id('dbTaskAnswer').onkeydown=ev=>{if(ev.key==='Enter')answer(ev.currentTarget.value);};}
     $id('dbTaskPrevQ').disabled=i===0;$id('dbTaskNextQ').disabled=i===d[tab].length-1;
     $id('dbTaskPrevQ').onclick=()=>{qi[tab]--;markPosition();draw();};$id('dbTaskNextQ').onclick=()=>{qi[tab]++;markPosition();draw();};
   }
   markPosition();draw();if(tab==='exercises'&&practice.group==='writing')refreshWriting();
 }
 async function admin(scope,returnTo){
   scope=scope&&validId(scope.group)?scope:null;
   if((!scope&&!isAdmin())||!uid()){profil();return;}
   VK='ui';const id=uid();
   const root=page(scope?'Ustoz · '+e(scope.name):'Vazifalarni boshqarish','<div class="db-task-actions">'+button('dbTaskAdminBack',scope?'‹ Guruh':returnTo?'‹ Vazifalar':'‹ Admin panel')+'<button type="button" class="btn alt" data-task-inbox>🔔 Bildirishnomalar</button></div>'+(!scope?'<div class="mc"><h3>7 bo‘limli kurs vazifalari</h3><p class="db-task-meta">Lug‘at nazorati, Hören, Schreiben, Sprechen va 20 savolli yakuniy test.</p>'+button('dbTaskAdminCourse305','7 bo‘limli vazifa berish','btn')+'</div>':'')+'<div class="mc"><h3>'+ (scope?'Yangi vazifa':'Oddiy vazifa (fayl)') +'</h3><label for="dbTaskFile">Bitta fayl yuklang</label><input id="dbTaskFile" type="file" accept=".docx,.xlsx,.pdf,.txt,.csv"><p class="db-task-meta">DOCX, XLSX, matnli PDF, TXT yoki CSV · 8 MB gacha. Bo‘lim sarlavhalari bilan ajrating.</p><div class="db-task-actions">'+button('dbTaskTemplate','Shablonni yuklash')+button('dbTaskExample','Namunani ko‘rish')+'<a class="btn alt" href="./course/Akkusativ-v299.docx" download>📄 Akkusativ Word (299)</a>'+'</div><label for="dbTaskSource">Fayl matni (tahrirlash mumkin)</label><textarea id="dbTaskSource" rows="7" placeholder="Fayl yuklang yoki matnni kiriting"></textarea><label for="dbTaskTitle">Vazifa nomi</label><input id="dbTaskTitle" maxlength="200" placeholder="Vazifa nomi"><label for="dbTaskDue">Bajarish muddati (ixtiyoriy)</label><input type="date" id="dbTaskDue"><div id="dbTaskPreview"></div>'+button('dbTaskParse','Materialni tekshirish','btn')+'</div><div class="mc"><h3>Foydalanuvchilar</h3><label for="dbTaskSearch">Ism bo‘yicha qidirish</label><input id="dbTaskSearch" placeholder="Qidirish…" autocomplete="off"><label class="db-task-check"><input id="dbTaskAll" type="checkbox"> '+(scope?'Guruhdagi barcha o‘quvchilar':'Hamma foydalanuvchilar')+'</label><p id="dbTaskSelected" class="db-task-meta">Yuklanmoqda…</p><div class="db-task-users" id="dbTaskUsers"></div></div><div class="mc"><p id="dbTaskAdminStatus" role="status" class="db-task-meta"></p>'+button('dbTaskSend','📤 Tanlanganlarga yuborish','btn')+'</div><div class="mc"><div class="mh"><b>Yuborilgan vazifalar</b>'+button('dbTaskHistoryRefresh','↻','mini')+'</div><div id="dbTaskHistory"></div></div>');
   adminRoot=root;let roster=[],selected=new Set(),parsed=null,requestId=null,requestFingerprint='',busy=false;const reportRefresh=new Map();
   const status=s=>{if(live(root,id))$id('dbTaskAdminStatus').textContent=s;};
   function preview(){
     parsed=C.parse($id('dbTaskSource').value,$id('dbTaskTitle').value);
     if(!$id('dbTaskTitle').value.trim()&&parsed.title)$id('dbTaskTitle').value=parsed.title;
     const d=parsed.data;
     $id('dbTaskPreview').innerHTML='<div class="db-task-list">'+parsed.errors.map(x=>'<p class="db-task-wrong">'+e(x)+'</p>').join('')+parsed.warnings.map(x=>'<p class="db-task-meta">'+e(x)+'</p>').join('')+C.available(d).map(k=>{if(k==='exercises'){const g=C.practiceGroups(d);return '<details><summary>✍️ Samarali mashqlar · '+((d.exercises||[]).length+(d.writing||[]).length)+'</summary>'+Object.keys(C.practiceTitles).map(key=>'<details><summary>'+e(C.practiceTitles[key])+' · '+g[key].length+'</summary><div class="db-task-preview">'+e(g[key].map(i=>{const x=key==='writing'?d.writing[i]:d.exercises[i];return x.q+(key==='writing'?'\nMezon: '+x.criteria:'\nJavob: '+x.answer+(x.alternatives?.length?'\nMuqobil: '+x.alternatives.join(' / '):'')+(x.hint?'\nYordam: '+x.hint:'')+(x.explanation?'\nIzoh: '+x.explanation:''));}).join('\n\n'))+'</div></details>').join('')+'</details>';}return '<details><summary>'+sectionIcons[k]+' '+C.titles[k]+' · '+(['cards','match'].includes(k)?d.words.length:d[k].length)+'</summary><div class="db-task-preview">'+e((['cards','match'].includes(k)?d.words:d[k]).map(x=>typeof x==='string'?x:x.de?x.de+' — '+x.uz+(x.plural?' · '+x.plural:'')+(x.example?'\n'+x.example+' — '+x.translation:''):x.q+'\nJavob: '+x.answer+(x.options?.length?'\nVariantlar: '+x.options.join(' / '):'')).join('\n\n'))+'</div></details>';}).join('')+'</div>';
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
   $id('dbTaskAdminBack').onclick=scope?(scope.back||w.DBUstoz.open):(returnTo||adminPanel);root.querySelector('[data-task-inbox]').onclick=()=>w.DBTaskNotices.open(()=>admin(scope,returnTo));w.DBTaskNotices.updateLabels(id);w.DBTaskNotices.refresh();
   if(!scope)$id('dbTaskAdminCourse305').onclick=()=>w.DBUstoz305.admin(()=>admin(null,returnTo));
   $id('dbTaskTemplate').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([C.template],{type:'text/plain;charset=utf-8'}));a.download='Deutschbek-vazifa-shablon-300.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
   $id('dbTaskExample').onclick=()=>{$id('dbTaskSource').value=C.template;$id('dbTaskTitle').value=C.parse(C.template).title;preview();};
   $id('dbTaskSource').oninput=invalidate;$id('dbTaskTitle').oninput=setSend;$id('dbTaskParse').onclick=preview;
   $id('dbTaskFile').onchange=async ev=>{
     const f=ev.target.files?.[0];if(!f)return;invalidate();busy=true;setSend();status('Fayl o‘qilmoqda…');
     try{const text=await I.fileText(f);if(!live(root,id))return;$id('dbTaskSource').value=text;$id('dbTaskTitle').value=f.name.replace(/\.[^.]+$/,'');const result=C.parse(text);if(result.title)$id('dbTaskTitle').value=result.title;preview();status('Fayl ajratildi. Materiallarni tekshiring.');}
     catch(err){status(errorText(err));}finally{busy=false;if(live(root,id)){ev.target.value='';setSend();}}
   };
   $id('dbTaskSearch').oninput=drawUsers;
   $id('dbTaskAll').onchange=()=>{selected=$id('dbTaskAll').checked?new Set(roster.map(u=>u.id)):new Set();drawUsers();};
   $id('dbTaskSend').onclick=async()=>{
     if(busy||!parsed||parsed.errors.length||!selected.size||(!scope&&!isAdmin()))return;
     const title=$id('dbTaskTitle').value.trim(),due=$id('dbTaskDue').value||null,users=[...selected].sort();
     if(!title||title.length>200){status('Vazifa nomini tekshiring.');return;}
     if(due&&due<today()){status('Muddati o‘tgan sanani tanlamang.');return;}
     if(!confirm(users.length+' foydalanuvchiga “'+title+'” vazifasi yuborilsinmi?'))return;
     const payload=parsed.data,fingerprint=JSON.stringify([title,due,users,payload]);if(fingerprint!==requestFingerprint){requestFingerprint=fingerprint;requestId=crypto.randomUUID();}
     busy=true;setSend();status('Yuborilmoqda…');
     try{await rpc(scope?'ustoz_task_send':'db_task_send',{...(scope?{p_group:scope.group}:{}),p_id:requestId,p_title:title,p_payload:payload,p_due:due,p_users:users});if(!live(root,id))return;status('✓ '+users.length+' foydalanuvchiga yuborildi.');parsed=null;requestId=null;requestFingerprint='';$id('dbTaskSource').value='';$id('dbTaskTitle').value='';$id('dbTaskDue').value='';$id('dbTaskPreview').textContent='';selected.clear();drawUsers();history();}
     catch(err){status(errorText(err));}finally{busy=false;setSend();}
   };
   async function history(){
     if(!live(root,id))return;reportRefresh.clear();$id('dbTaskHistory').textContent='Yuklanmoqda…';
     try{
       const tasks=await paged('/rest/v1/db_tasks?select=id,title,due_on,cancelled,created_at,payload,ustoz_group&order=created_at.desc,id.asc'+(scope?'&ustoz_group=eq.'+encodeURIComponent(scope.group):''),30,300);
       if(!live(root,id))return;
       $id('dbTaskHistory').innerHTML=tasks.length?tasks.map((t,i)=>'<div class="ad-row"><div class="t"><b>'+e(t.title)+'</b><span>'+ (t.cancelled?'Bekor qilingan':'Faol')+'</span></div><div class="s">'+e(t.due_on||'Muddatsiz')+'</div><div class="db-task-actions"><button type="button" class="mini" data-report="'+i+'">Natijalar</button><button type="button" class="mini" data-edit="'+i+'">Tahrirlash</button><button type="button" class="mini r" data-cancel="'+i+'">'+(t.cancelled?'Tiklash':'Bekor qilish')+'</button></div><div id="dbTaskReport'+i+'"></div></div>').join(''):'<p class="db-task-meta">Hozircha yuborilgan vazifalar yo‘q.</p>';
       $id('dbTaskHistory').querySelectorAll('[data-report]').forEach(b=>b.onclick=async()=>{
         const i=+b.dataset.report,t=tasks[i],el=$id('dbTaskReport'+i);if(el.dataset.open){el.textContent='';delete el.dataset.open;reportRefresh.delete(t.id);return;}
         el.dataset.open='1';el.textContent='Yuklanmoqda…';
         async function refreshResult(){if(!el.isConnected||!el.dataset.open)return;
         try{const rec=await paged('/rest/v1/db_task_recipients?select=user_id,progress,updated_at,reward_plus,reward_minus,writing_approved&task_id=eq.'+t.id+'&order=user_id.asc',100);let pendingWriting=[];if(t.payload.writing?.length)try{pendingWriting=await paged('/rest/v1/db_task_writing?select=user_id,item_index,status&task_id=eq.'+t.id+'&status=eq.pending&order=user_id.asc,item_index.asc',100);}catch{}if(!el.isConnected||!el.dataset.open)return;
           el.innerHTML='<p class="db-task-meta">'+rec.filter(r=>C.summarize(t.payload,{...r.progress,writingApproved:r.writing_approved||[]}).done).length+' / '+rec.length+' bajarildi</p>'+rec.map(r=>{const s=C.summarize(t.payload,{...r.progress,writingApproved:r.writing_approved||[]}),u=roster.find(x=>x.id===r.user_id);return '<div class="ad-row"><b>'+e(u?.username||'Foydalanuvchi')+'</b> · '+s.percent+'%'+(s.testScore!==null?' · Test '+s.testScore+'%':'')+(s.done?' ✓':'')+'<p class="db-task-meta">'+e(C.currentLabel(t.payload,{...r.progress,writingApproved:r.writing_approved||[]}))+' · +'+(r.reward_plus||0)+' / −'+(r.reward_minus||0)+' 🪙</p><small class="db-task-meta">Oxirgi sinxronlash: '+e(new Date(r.updated_at).toLocaleString('uz-UZ'))+'</small>'+(r.progress?.note?'<p class="db-task-question">'+e(r.progress.note)+'</p>':'')+(C.wrongTopics(t.payload,r.progress).length?'<p class="db-task-meta">Mashqdagi xatolar: '+e(C.wrongTopics(t.payload,r.progress).map(([k,n])=>k+' ('+n+')').join(', '))+'</p>':'')+(t.payload.writing?.length?'<button type="button" class="mini" data-writing-user="'+e(r.user_id)+'">Schreiben · '+(r.writing_approved||[]).length+'/'+t.payload.writing.length+(pendingWriting.some(w=>w.user_id===r.user_id)?' · '+pendingWriting.filter(w=>w.user_id===r.user_id).length+' tekshirilmagan':'')+'</button>':'')+'</div>';}).join('');
           el.querySelectorAll('[data-writing-user]').forEach(b=>b.onclick=()=>adminWriting(t,b.dataset.writingUser,roster.find(u=>u.id===b.dataset.writingUser)?.username||'O‘quvchi',scope,returnTo));
         }catch(err){if(el.isConnected&&el.dataset.open)el.textContent=errorText(err);}}
         reportRefresh.set(t.id,refreshResult);await refreshResult();
       });
       $id('dbTaskHistory').querySelectorAll('[data-edit]').forEach(b=>b.onclick=async()=>{const t=tasks[+b.dataset.edit],title=prompt('Vazifa nomi',t.title);if(!title?.trim()||title.length>200)return;const due=prompt('Muddat (YYYY-MM-DD, bo‘sh = muddatsiz)',t.due_on||'');if(due===null)return;if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)){status('Sanani YYYY-MM-DD shaklida kiriting.');return;}try{await api('/rest/v1/db_tasks?id=eq.'+t.id,'PATCH',{title:title.trim(),due_on:due||null});history();}catch(err){status(errorText(err));}});
       $id('dbTaskHistory').querySelectorAll('[data-cancel]').forEach(b=>b.onclick=async()=>{const t=tasks[+b.dataset.cancel];if(!confirm(t.cancelled?'Vazifa qayta faollashtirilsinmi?':'Vazifa bekor qilinsinmi? Natijalar saqlanadi.'))return;b.disabled=true;try{await api('/rest/v1/db_tasks?id=eq.'+t.id,'PATCH',{cancelled:!t.cancelled});history();}catch(err){b.disabled=false;status(errorText(err));}});
     }catch(err){if(live(root,id))$id('dbTaskHistory').textContent=errorText(err);}
   }
   $id('dbTaskHistoryRefresh').onclick=history;setSend();const reportTimer=setInterval(()=>{if(!live(root,id)){clearInterval(reportTimer);return;}if(navigator.onLine)reportRefresh.forEach(fn=>fn());},30000);
   try{roster=(scope?(await w.DBUstoz.rpc('group_detail',{group:scope.group})).members:await paged('/rest/v1/profiles?select=id,username&order=id.asc',200)).filter(u=>validId(u.id));if(!live(root,id))return;drawUsers();history();}
   catch(err){status(errorText(err));if(live(root,id))$id('dbTaskSelected').textContent='Ro‘yxatni yuklab bo‘lmadi.';}
 }
 async function adminWriting(t,studentId,name,scope,returnTo,reviewBack){
   const id=uid();if(!id||(!scope&&!isAdmin()))return;
   const root=page('Schreiben — '+e(name),'<div class="db-task-actions">'+button('dbWritingAdminBack','‹ Vazifalar')+button('dbWritingAdminRefresh','↻ Yangilash')+'</div><p class="db-task-meta">'+e(t.title)+'</p><div id="dbWritingAdminList"></div>');
   $id('dbWritingAdminBack').onclick=reviewBack||(()=>admin(scope,returnTo));
   async function draw(){
     if(!live(root,id)||(!scope&&!isAdmin()))return;const list=$id('dbWritingAdminList');list.textContent='Yuklanmoqda…';
     try{const rows=await paged('/rest/v1/db_task_writing?select=*&task_id=eq.'+t.id+'&user_id=eq.'+studentId+'&order=item_index.asc',20,100);
       if(!live(root,id))return;
       list.innerHTML=(t.payload.writing||[]).map((q,i)=>{const r=rows.find(v=>v.item_index===i),pending=r?.status==='pending'&&!t.cancelled;
         return '<div class="mc db-writing-review" data-writing-index="'+i+'"><h3>Schreiben '+(i+1)+'</h3><p class="db-task-question">'+e(q.q)+'</p>'+(q.criteria?'<p class="db-task-meta">'+e(q.criteria)+'</p>':'')+(r?'<p class="db-task-meta">'+(r.status==='pending'?'Tekshirilmagan':r.status==='approved'?'Tasdiqlangan':'Qayta ishlashga qaytarilgan')+' · urinish '+r.revision+'</p><b>O‘quvchining matni</b><p class="db-writing-text">'+e(r.body)+'</p>':'<p class="db-task-meta">Hali yuborilmagan.</p>')+
         (pending?'<div class="db-score-grid">'+['Grammatika','Imlo','Lug‘at','Topshiriq'].map((k,j)=>'<label>'+k+' (0–5)<select data-score="'+j+'"><option value="" selected>Tanlang</option>'+Array.from({length:6},(_,v)=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label>').join('')+'</div><p class="db-task-meta" data-score-total>— / 20</p><label>Tuzatilgan matn (ixtiyoriy)<textarea maxlength="5000" data-corrected rows="5">'+e(r.body)+'</textarea></label><label>O‘qituvchi izohi<textarea maxlength="4000" data-feedback rows="4" placeholder="Xatolar va maslahatlar…"></textarea></label><div class="db-task-actions"><button class="btn" type="button" data-approve>Tasdiqlash</button><button class="btn alt" type="button" data-revise>Qayta ishlashga yuborish</button></div><p class="db-task-meta" data-review-status role="status"></p>':r?'<p>Bahosi: '+(r.scores?.length===4?r.scores.reduce((a,b)=>a+b,0)+'/20':'—')+'</p>'+(r.corrected?'<b>Tuzatilgan matn</b><p class="db-writing-text">'+e(r.corrected)+'</p>':'')+(r.feedback?'<b>O‘qituvchi izohi</b><p class="db-writing-text">'+e(r.feedback)+'</p>':''):'')+'</div>';
       }).join('');
       list.querySelectorAll('[data-writing-index]').forEach(card=>{const i=+card.dataset.writingIndex,r=rows.find(v=>v.item_index===i),yes=card.querySelector('[data-approve]'),no=card.querySelector('[data-revise]');if(!yes||!no)return;
         const scores=()=>[...card.querySelectorAll('[data-score]')].map(v=>v.value===''||v.value==null?null:Number(v.value));card.querySelectorAll('[data-score]').forEach(v=>v.onchange=()=>card.querySelector('[data-score-total]').textContent=(scores().some(v=>v===null)?'—':scores().reduce((a,b)=>a+b,0))+' / 20');
         async function submit(approve){if(!scope&&!isAdmin())return;const status=card.querySelector('[data-review-status]'),feedback=card.querySelector('[data-feedback]').value.trim(),corrected=card.querySelector('[data-corrected]').value.trim();if(scores().some(v=>v===null||!Number.isInteger(v)||v<0||v>5)){status.textContent='To‘rtta mezon uchun ham ball tanlang.';return;}if(!approve&&!feedback){status.textContent='Qayta ishlash sababini yozing.';return;}if(!confirm(approve?'Bahoni tasdiqlaysizmi?':'Qayta ishlashga yuborilsinmi?'))return;yes.disabled=no.disabled=true;status.textContent='Saqlanmoqda…';
           try{await rpc('db_task_review_writing',{p_task:t.id,p_user:studentId,p_index:i,p_revision:r.revision,p_scores:scores(),p_corrected:corrected,p_feedback:feedback,p_approve:approve});if(live(root,id)){toast('Baholash saqlandi.');draw();}}
           catch(err){if(status.isConnected){status.textContent=errorText(err);yes.disabled=no.disabled=false;}}
         } yes.onclick=()=>submit(true);no.onclick=()=>submit(false);
       });
     }catch(err){if(live(root,id))list.textContent=errorText(err);}
   }
   $id('dbWritingAdminRefresh').onclick=draw;await draw();
 }
 async function openWritingReview(taskId,studentId,name,group,back){
   const id=uid();if(!id||!validId(taskId)||!validId(studentId)||group.admin&&!isAdmin())return;
   try{const rows=await api('/rest/v1/db_tasks?select=id,title,payload,ustoz_group,cancelled&id=eq.'+taskId);
    if(uid()!==id)return;
    const t=rows?.[0];if(!t||t.cancelled||(t.ustoz_group||null)!==(group.id||null)){toast('Vazifa endi tekshiruvda emas.');return;}
    await adminWriting(t,studentId,name,group.admin?null:{group:group.id,name:group.name,back},back,back);
   }catch(err){if(uid()===id)toast(errorText(err));}
 }
 async function accountChanged(){
   ++opening;if(w.DBTaskNotices)w.DBTaskNotices.accountChanged();const id=uid(),el=$id('taskNavCount');if(el){el.hidden=true;el.textContent='';}
   if(!id)return;const ctx=await getContext(id);if(uid()!==id)return;count(ctx);if(navigator.onLine)syncContext(ctx);const url=new URL(location.href);if(url.searchParams.get('tasks')==='1'){url.searchParams.delete('tasks');history.replaceState(history.state,'',url.href);setTimeout(()=>{if(uid()===id)w.DBTaskNotices.open(student);},300);}
 }
 async function background(){if(w.DBTaskNotices)w.DBTaskNotices.refresh();const id=uid();if(!id)return;const ctx=await getContext(id);if(uid()===id&&navigator.onLine)await syncContext(ctx);}
 w.DBTasks={student,admin,accountChanged,background,mountManagement,openWritingReview};
 w.addEventListener('online',()=>{background();});
 // New assignments appear in the navigation badge even when another study screen is open.
 setInterval(background,60000);
 accountChanged();
})(window);
