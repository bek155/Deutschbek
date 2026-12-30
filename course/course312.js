/* Assignment dashboard: shared by admin and authorized USTOZ groups. */
(function(w){
'use strict';
const C=w.DBUstoz305Core;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>typeof isCloud==='function'&&isCloud()?user.uid:null;
const rpc=(action,data={})=>api('/rest/v1/rpc/db_course312','POST',{p_action:action,p_data:data});
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'});
const dateText=s=>s?String(s).slice(0,10):'Muddatsiz';
const timeText=s=>s?new Date(s).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',dateStyle:'medium',timeStyle:'short'}):'';
const btn=(id,t,primary=false)=>'<button id="'+id+'" type="button" class="btn'+(primary?'':' alt')+'">'+e(t)+'</button>';
const names={...C.names,v2:'Nemischadan o‘zbekchaga',v3:'O‘zbekchadan nemischaga',v4:'Artikl / ko‘plik',v5:'Eshitib yozish',v6:'Gapda qo‘llash'};
const planState={draft:'Qoralama',scheduled:'Rejalangan',sent:'Yuborilgan',failed:'Yuborilmadi',cancelled:'Bekor qilingan'};
const statusText=(v,k)=>v?.status?.complete?.[k]?'✓ Bajarilgan':v?.reviews?.[k]?.status==='pending'?'Tekshiriladi':v?.reviews?.[k]?.status==='returned'?'Qayta bajariladi':v?.results?.[k]?v.results[k].score+'/'+v.results[k].total:'Bajarilmagan';
function priorPack(pack,errors){
 const p=JSON.parse(JSON.stringify(pack)),bad=new Map();
 for(const x of errors||[]){if(x.resolved_at)continue;const k=x.section==='words'||/^v[2-6]$/.test(x.section)?'words':x.section;if(!Array.isArray(p[k]))continue;if(!bad.has(k))bad.set(k,new Set());bad.get(k).add(Number(x.item_no));}
 for(const [k,indices] of bad){p[k]=p[k].map((v,i)=>({v,i})).sort((a,b)=>Number(indices.has(b.i))-Number(indices.has(a.i))||a.i-b.i).map(x=>x.v);}
 return p;
}
const dateAdd=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
function calendarItems(tasks,plans,start,days){
 const end=dateAdd(start,days-1);
 return [...(tasks||[]).filter(t=>!t.cancelled&&t.due_on).map(t=>({...t,day:t.due_on,kind:'deadline'})),...(plans||[]).filter(p=>p.state==='scheduled'&&p.release_at).map(p=>({...p,day:new Date(p.release_at).toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'}),kind:'release'}))]
 .filter(t=>t.day>=start&&t.day<=end).sort((a,b)=>a.day.localeCompare(b.day)||a.kind.localeCompare(b.kind)||String(a.title).localeCompare(String(b.title)));
}
function page(title,back){
 try{w.speechSynthesis?.cancel();if(typeof stopPronunciation==='function')stopPronunciation();}catch(_){}
 VK='ui';const r=document.createElement('section');r.className='db-task-page db-course305 db-course312 notranslate';r.translate=false;r.account=uid();
 r.innerHTML=btn('c312Back','‹ Orqaga')+'<h2>'+e(title)+'</h2><div role="status" data-status class="db-task-meta"></div><div data-content><p class="m">Yuklanmoqda…</p></div>';
 document.getElementById('view').replaceChildren(r);r.querySelector('#c312Back').onclick=back;w.scrollTo(0,0);return r;
}
const live=r=>r.isConnected&&uid()===r.account;
const body=r=>r.querySelector('[data-content]');
const by=(r,id)=>r.querySelector('#'+id);
const msg=(r,s)=>{if(live(r))r.querySelector('[data-status]').textContent=s;};
const bar=(n,max=100)=>'<progress max="'+max+'" value="'+Math.max(0,Math.min(max,Number(n)||0))+'"></progress>';
const empty=s=>'<div class="mc m">'+e(s)+'</div>';
const card=(id,title,desc,icon)=>'<button type="button" class="navbtn c312-link" id="'+id+'"><i>'+icon+'</i><span>'+e(title)+'<small>'+e(desc)+'</small></span><b>›</b></button>';
const titles={assignments:'Darslar va vazifalar',home:'Vazifalar boshqaruvi',calendar:'Darslar kalendari',queue:'Tekshirish markazi',sent:'Yuborilgan vazifalar',learners:'O‘quvchilar tahlili',library:'Vazifalar kutubxonasi',errors:'Xatolar daftari',weekly:'Haftalik hisobot',drafts:'Qoralamalar va rejalar'};
function safeArray(v){return Array.isArray(v)?v:[];}
async function open(group,back,members,view='home'){
 const parentView=group.admin?'home':(['queue','errors','weekly'].includes(view)?'learners':'assignments');
 const home=()=>open(group,back,members,parentView), primary=['home','assignments','learners'].includes(view);
 const r=page((group.admin?'Admin':group.name)+' · '+(!group.admin&&view==='learners'?'Natijalar':titles[view]),(view==='home'||!group.admin&&primary)?back:home);
 if(!r.account||!navigator.onLine){body(r).innerHTML=empty('Boshqaruv uchun internet va email hisobi kerak.');return;}
 const scope={group:group.id},go=v=>open(group,back,members,v),again=()=>go(view);
 const next=tasks=>Math.min(999,Math.max(0,...tasks.map(t=>Number(t.lesson_no)||0))+1);
 try{
  const [summary,plans]=await Promise.all([rpc('summary',scope),rpc('plans',scope)]);if(!live(r))return;
  const tasks=safeArray(summary.tasks),queue=safeArray(summary.queue),learners=safeArray(summary.learners),allPlans=safeArray(plans),stats=summary.stats||{};
  const edit=(seed={})=>w.DBUstoz305.editor(group,again,members,next(tasks),seed);
  const taskDetail=id=>w.DBUstoz305.teacherDetail(id,again);
  if(view==='assignments'){
   body(r).innerHTML=btn('c312New','+ Yangi vazifa berish',true)+
    '<h3>Yuborilgan vazifalar</h3>'+
    (tasks.length?tasks.map((t,i)=>'<button type="button" class="navbtn c312-link" data-task="'+i+'"><i>📋</i><span>'+e(t.title)+'<small>'+e(t.level)+' · '+t.completed+'/'+t.total+' bajarilgan · '+e(dateText(t.due_on))+(t.cancelled?' · Bekor qilingan':'')+'</small>'+bar(t.total?100*t.completed/t.total:0)+'</span><b>›</b></button>').join(''):empty('Hozircha vazifalar yo‘q.'))+
    '<details class="mc"><summary>Darslar va vazifalar vositalari</summary>'+card('c312Calendar','Darslar kalendari','Yuborish va topshirish sanalari','📅')+card('c312Library','Vazifalar kutubxonasi','Tayyor vazifani qayta ishlatish','📚')+card('c312Drafts','Qoralamalar va rejalar','Rejali yuborish','🗂️')+btn('c312Legacy','Oddiy vazifalar va Schreiben')+'</details>';
   by(r,'c312New').onclick=()=>edit();
   for(const [id,v] of [['Calendar','calendar'],['Library','library'],['Drafts','drafts']])by(r,'c312'+id).onclick=()=>go(v);
   by(r,'c312Legacy').onclick=()=>w.DBTasks.admin({group:group.id,name:group.name,back:again});
   r.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>taskDetail(tasks[+b.dataset.task].id));
  }else if(view==='home'){
   body(r).innerHTML='<div class="mc c305-hero"><div class="mh"><b>'+e(group.admin?'Admin':'USTOZ')+'</b><button type="button" id="c312Refresh" class="mini">↻</button></div><div class="c312-stats">'+
   [['O‘quvchilar',members.length,'purple'],['Tekshiruvlar',stats.pending||0,'amber'],['Bajarilgan bo‘limlar',(stats.percent||0)+'%','green'],['Kechiktirganlar',stats.overdue||0,'red']].map(([k,v,c])=>'<div data-tone="'+c+'"><strong>'+e(v)+'</strong><small>'+e(k)+'</small></div>').join('')+'</div>'+btn('c312New','+ Yangi vazifa berish',true)+'</div>'+
   card('c312Calendar','Darslar kalendari','Yuborish va topshirish sanalari','📅')+card('c312Queue','Tekshirish markazi',(stats.pending||0)+' ta tekshiruv','✅')+
   card('c312Sent','Yuborilgan vazifalar',(stats.completed||0)+' / '+(stats.assigned||0)+' bajarilgan','📋')+
   card('c312Learners','O‘quvchilar tahlili','Har bir o‘quvchining 8 bo‘limi','👥')+card('c312Library','Vazifalar kutubxonasi','Tayyor vazifani qayta ishlatish','📚')+
   card('c312Errors','Xatolar daftari','Qayta mashq va tuzatilgan xatolar','✏️')+card('c312Weekly','Haftalik hisobot','Oxirgi 7 kunlik faollik','📊')+
   card('c312Drafts','Qoralamalar va rejalar',allPlans.filter(x=>x.state==='draft'||x.state==='scheduled'||x.state==='failed').length+' ta faol reja','🗂️')+
   btn('c312Legacy','Oddiy vazifalar va Schreiben');
   by(r,'c312New').onclick=()=>edit();by(r,'c312Refresh').onclick=again;
   for(const [id,v] of [['Calendar','calendar'],['Queue','queue'],['Sent','sent'],['Learners','learners'],['Library','library'],['Errors','errors'],['Weekly','weekly'],['Drafts','drafts']])by(r,'c312'+id).onclick=()=>go(v);
   by(r,'c312Legacy').onclick=()=>w.DBTasks.admin(group.admin?null:{group:group.id,name:group.name,back:home},home);
  }else if(view==='sent'){
   body(r).innerHTML=btn('c312New','+ Yangi vazifa',true)+(tasks.length?tasks.map((t,i)=>'<button type="button" class="navbtn c312-link" data-task="'+i+'"><i>📋</i><span>'+e(t.title)+'<small>'+e(t.level)+' · '+t.completed+'/'+t.total+' · '+e(dateText(t.due_on))+(t.cancelled?' · Bekor qilingan':'')+'</small>'+bar(t.total?100*t.completed/t.total:0)+'</span><b>›</b></button>').join(''):empty('Hozircha vazifalar yo‘q.'));
   by(r,'c312New').onclick=()=>edit();r.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>taskDetail(tasks[+b.dataset.task].id));
  }else if(view==='queue'){
   body(r).innerHTML=queue.length?queue.map((q,i)=>'<button type="button" class="navbtn c312-link" data-review="'+i+'"><i>✅</i><span>'+e(q.username)+' · '+e(names[q.section]||q.section)+'<small>'+e(q.title)+' · '+e(timeText(q.submitted_at))+'</small></span><b>›</b></button>').join(''):empty('Tekshirilmagan ish yo‘q.');
   r.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>{const q=queue[+b.dataset.review];if(q.type==='legacy')w.DBTasks.openWritingReview(q.task_id,q.user_id,q.username,group,again);else w.DBUstoz305.openReview(q.task_id,q.user_id,q.section,again);});
  }else if(view==='calendar'){
   body(r).innerHTML='<div class="mc"><label>Boshlanish sanasi<input type="date" id="c312Start" value="'+today()+'"></label><div class="db-task-actions">'+btn('c312Week','7 kun',true)+btn('c312Month','30 kun')+'</div>'+btn('c312PlanNew','+ Shu sanaga vazifa')+'</div><div id="c312CalendarRows"></div>';
   let days=7;
   function draw(){const start=by(r,'c312Start').value||today(),rows=calendarItems(tasks,allPlans,start,days);by(r,'c312CalendarRows').innerHTML=rows.length?rows.map((t,i)=>'<button type="button" class="navbtn c312-link" data-calendar="'+i+'"><i>'+(t.kind==='release'?'📤':'📅')+'</i><span>'+e(t.day)+' · '+e(t.title)+'<small>'+(t.kind==='release'?'Rejalangan: '+e(timeText(t.release_at)):'Topshirish muddati')+'</small></span><b>›</b></button>').join(''):empty('Tanlangan davrda reja yo‘q.');
    r.querySelectorAll('[data-calendar]').forEach(b=>b.onclick=()=>{const t=rows[+b.dataset.calendar];t.kind==='release'?go('drafts'):taskDetail(t.id);});}
   by(r,'c312Start').onchange=draw;by(r,'c312Week').onclick=()=>{days=7;draw();};by(r,'c312Month').onclick=()=>{days=30;draw();};by(r,'c312PlanNew').onclick=()=>edit({due_on:by(r,'c312Start').value});draw();
  }else if(view==='learners'){
   const rows=members.map(m=>{const u=learners.find(x=>x.user_id===m.id);return {...m,total:0,completed:0,percent:0,overdue:0,...u,id:m.id};});
   body(r).innerHTML='<div class="mc"><input id="c312LearnerSearch" placeholder="O‘quvchini qidirish"></div><div id="c312LearnerRows"></div>'+(!group.admin?'<details class="mc"><summary>Natijalar va tekshiruv vositalari</summary>'+card('c312Queue','Tekshirish markazi',(stats.pending||0)+' ta ish','✅')+card('c312Errors','Xatolar daftari','Qayta mashq','✏️')+card('c312Weekly','Haftalik hisobot','Oxirgi 7 kun','📊')+'</details>':'');
   if(!group.admin)for(const [id,v] of [['Queue','queue'],['Errors','errors'],['Weekly','weekly']])by(r,'c312'+id).onclick=()=>go(v);
   function draw(){const q=by(r,'c312LearnerSearch').value.toLowerCase().trim(),list=rows.filter(x=>String(x.username||'').toLowerCase().includes(q));by(r,'c312LearnerRows').innerHTML=list.length?list.map((u,i)=>'<button type="button" class="navbtn c312-link" data-learner="'+i+'"><i>👤</i><span>'+e(u.username||'O‘quvchi')+'<small>'+(u.total?e(u.percent||0)+'% bo‘lim bajarilgan · '+(u.completed||0)+' / '+u.total+' vazifa':'Vazifa berilmagan')+' · '+(u.overdue||0)+' kechikkan</small>'+(u.total?bar(u.percent||0):'')+'</span><b>›</b></button>').join(''):empty('O‘quvchi topilmadi.');r.querySelectorAll('[data-learner]').forEach(b=>b.onclick=()=>learnerDetail(group,back,members,list[+b.dataset.learner]));}
   by(r,'c312LearnerSearch').oninput=draw;draw();
  }else if(view==='library'){
   const library=safeArray(await rpc('library',scope));if(!live(r))return;
   body(r).innerHTML='<div class="mc"><input id="c312LibrarySearch" placeholder="Mavzu yoki daraja"></div><div id="c312LibraryRows"></div>';
   function draw(){const q=by(r,'c312LibrarySearch').value.toLowerCase().trim(),list=library.filter(x=>(x.title+' '+x.level+' '+x.group_name).toLowerCase().includes(q));
    by(r,'c312LibraryRows').innerHTML=list.length?list.map((t,i)=>'<button type="button" class="navbtn c312-link" data-library="'+i+'"><i>📚</i><span>'+e(t.title)+'<small>'+e(t.level)+' · '+e(t.group_name)+'</small></span><b>›</b></button>').join(''):empty('Saqlangan vazifalar yo‘q.');
    r.querySelectorAll('[data-library]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const t=await rpc('library_item',{...scope,task:list[+b.dataset.library].id});if(live(r))edit({title:t.title,level:t.level,pack:t.pack});}catch(err){msg(r,err.message);}finally{if(b.isConnected)b.disabled=false;}});}
   by(r,'c312LibrarySearch').oninput=draw;draw();
  }else if(view==='errors'){
   await renderErrors(r,group,members,scope,edit);
  }else if(view==='weekly'){
   const week=safeArray(await rpc('weekly',scope));if(!live(r))return;
   const rows=members.map(m=>({...m,...(week.find(x=>x.user_id===m.id)||{})}));
   body(r).innerHTML='<div class="mc"><h3>'+e(dateAdd(today(),-6))+' — '+today()+'</h3><p class="m">Yangi server kuzatuvi: o‘quvchi bajargan amallar hisoblanadi. Oldingi tarix sun’iy to‘ldirilmaydi.</p></div>'+
   (rows.length?rows.map(u=>'<div class="mc"><b>'+e(u.username||'O‘quvchi')+'</b>'+bar(u.active_days||0,7)+'<p class="m">'+(u.active_days||0)+'/7 faol kun · '+(u.worked||0)+' vazifa · '+(u.completed||0)+' yakunlangan · '+(u.errors||0)+' xato band</p></div>').join(''):empty('O‘quvchilar yo‘q.'));
  }else if(view==='drafts'){
   body(r).innerHTML=btn('c312New','+ Qoralama yaratish',true)+(allPlans.length?allPlans.map((p,i)=>'<div class="mc"><div class="mh"><b>'+e(p.title)+'</b><small>'+e(planState[p.state]||p.state)+'</small></div><p class="m">'+e(p.level)+' · '+p.recipients+' o‘quvchi'+(p.release_at?' · '+e(timeText(p.release_at)):'')+(p.due_on?' · Muddat '+e(p.due_on):'')+'</p>'+(p.error?'<p class="db-task-wrong">'+e(p.error)+'</p>':'')+((p.state==='draft'||p.state==='failed')&&p.mine?'<button class="btn alt" type="button" data-plan-edit="'+i+'">Tahrirlash</button>':'')+((['draft','scheduled','failed'].includes(p.state))?'<button class="btn alt" type="button" data-plan-cancel="'+i+'">Bekor qilish</button>':'')+(p.task_id?'<button class="btn alt" type="button" data-plan-task="'+i+'">Natijalar</button>':'')+'</div>').join(''):empty('Qoralama yoki reja yo‘q.'));
   by(r,'c312New').onclick=()=>edit();
   r.querySelectorAll('[data-plan-edit]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const x=await rpc('plan_get',{...scope,id:allPlans[+b.dataset.planEdit].id});if(live(r))edit({plan_id:x.id,title:x.title,level:x.level,lesson_no:x.lesson_no,due_on:x.due_on,form:x.form,users:x.users});}catch(err){msg(r,err.message);}finally{if(b.isConnected)b.disabled=false;}});
   r.querySelectorAll('[data-plan-cancel]').forEach(b=>b.onclick=async()=>{if(!confirm('Qoralama yoki reja bekor qilinsinmi?'))return;b.disabled=true;try{await rpc('plan_cancel',{...scope,id:allPlans[+b.dataset.planCancel].id});if(live(r))again();}catch(err){msg(r,err.message);b.disabled=false;}});
   r.querySelectorAll('[data-plan-task]').forEach(b=>b.onclick=()=>taskDetail(allPlans[+b.dataset.planTask].task_id));
  }
 }catch(err){if(live(r)){msg(r,err?.message||'Yuklab bo‘lmadi.');body(r).innerHTML=btn('c312Retry','Qayta urinish');by(r,'c312Retry').onclick=again;}}
}
// Calculate only recorded scores. Completion and proficiency are deliberately separate.
function sectionScore(t,k){
 const result=t.results?.[k],review=t.reviews?.[k];
 const valid=(score,total)=>Number.isFinite(score)&&Number.isFinite(total)&&total>0&&score>=0&&score<=total;
 if(valid(result?.score,result?.total))return {score:result.score,total:result.total};
 if(valid(review?.score,review?.total))return {score:review.score,total:review.total};
 if(Array.isArray(review?.marks)&&review.marks.length&&review.marks.every(x=>typeof x==='boolean'))return {score:review.marks.filter(Boolean).length,total:review.marks.length};
 if(k==='words'){
  if(valid(review?.score,t.word_count))return {score:review.score,total:t.word_count};
  const stages=['v1','v2','v3','v4','v5','v6'].map(v=>t.results?.[v]).filter(v=>valid(v?.score,v?.total));
  if(stages.length)return {score:stages.reduce((n,v)=>n+v.score,0),total:stages.reduce((n,v)=>n+v.total,0)};
 }
 return null;
}
function sectionSummary(rows,k){
 const scores=rows.filter(t=>!t.cancelled).map(t=>sectionScore(t,k)).filter(Boolean);
 const total=scores.reduce((n,x)=>n+x.total,0),score=scores.reduce((n,x)=>n+x.score,0);
 return total?{score,total,percent:Math.round(score*100/total)}:null;
}
function sectionHTML(rows){
 const labels={words:'Lug‘at',grammar:'Grammatika',exercises:'Samarali mashqlar',reading:'Lesen',listening:'Hören',writing:'Schreiben',speaking:'Sprechen',final:'Yakuniy test'};
 return Object.keys(C.names).map(k=>{const x=sectionSummary(rows,k);return '<div class="ad-row"><div class="mh"><b>'+e(labels[k]||C.names[k])+'</b><b>'+(x?x.percent+'%':'—')+'</b></div>'+(x?bar(x.percent)+'<small class="m">'+x.score+' / '+x.total+' to‘g‘ri</small>':'<small class="m">Hali baholanmagan</small>')+'</div>';}).join('');
}
async function learnerDetail(group,back,members,student){
 const go=()=>open(group,back,members,'learners'),r=page(student.username||'O‘quvchi',go),scope={group:group.id,student:student.id};
 try{const rows=safeArray(await rpc('learner_detail',scope));if(!live(r))return;
  body(r).innerHTML=(!group.admin?'<div class="mc"><h3>8 bo‘lim bo‘yicha o‘zlashtirish</h3><p class="m">Baholangan, bekor qilinmagan vazifalardagi to‘g‘ri javoblar ulushi. Lug‘atda ustoz bahosi bo‘lmasa, baholangan lug‘at mashqlari hisoblanadi.</p>'+sectionHTML(rows)+'</div>':'')+btn('c312LearnerErrors','Xatolar va qayta mashq')+(rows.length?rows.map((t,i)=>'<div class="mc"><div class="mh"><b>'+e(t.title)+'</b><b>'+t.status.count+'/8</b></div>'+bar(t.status.count,8)+'<div class="c305-status-grid">'+Object.keys(C.names).map(k=>'<div><span>'+e(C.names[k])+'</span><small>'+e(k==='words'&&t.reviews?.words?.score!=null?t.reviews.words.score+'/'+t.word_count+' · '+statusText(t,k):statusText(t,k))+'</small></div>').join('')+'</div><button type="button" class="btn alt" data-detail="'+i+'">Batafsil tekshirish</button></div>').join(''):empty('Bu o‘quvchida vazifa yo‘q.'));
  r.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>w.DBUstoz305.teacherStudentDetail(rows[+b.dataset.detail].id,student.id,()=>learnerDetail(group,back,members,student)));
  by(r,'c312LearnerErrors').onclick=()=>{const rr=page(student.username+' · Xatolar',()=>learnerDetail(group,back,members,student));renderErrors(rr,group,members,scope,seed=>w.DBUstoz305.editor(group,()=>learnerDetail(group,back,members,student),members,Math.min(999,Math.max(0,...rows.map(t=>t.lesson_no))+1),seed)).catch(err=>msg(rr,err.message));};
 }catch(err){msg(r,err.message);body(r).innerHTML=empty('Natijalar yuklanmadi.');}
}
async function renderErrors(r,group,members,scope,edit){
 const errors=safeArray(await rpc('errors',scope));if(!live(r))return;
 const grouped=new Map();for(const er of errors){const key=er.task_id+'|'+er.user_id;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(er);}
 const groups=[...grouped.values()];
 body(r).innerHTML=groups.length?groups.map((items,i)=>'<div class="mc"><div class="mh"><b>'+e(items[0].username)+'</b><small>'+items.filter(x=>!x.resolved_at).length+' ochiq</small></div><p>'+e(items[0].title)+'</p><details><summary>Xatolar ('+items.length+')</summary>'+items.map(x=>'<div class="c312-error"><b>'+e(names[x.section]||x.section)+' · '+(x.item_no+1)+'</b><p>'+e(x.question)+'</p><p class="'+(x.resolved_at?'db-task-good':'db-task-wrong')+'">'+e(x.answer)+' · '+(x.resolved_at?'Tuzatilgan':'Xato')+'</p><p class="m">To‘g‘ri javob: '+e(x.expected)+' · '+x.occurrences+' marta</p></div>').join('')+'</details>'+(items.some(x=>!x.resolved_at)&&members.some(m=>m.id===items[0].user_id)?'<button type="button" class="btn alt" data-repeat="'+i+'">Qayta vazifa tayyorlash</button>':'')+'</div>').join(''):empty('Xatolar hali qayd etilmagan.');
 r.querySelectorAll('[data-repeat]').forEach(b=>b.onclick=async()=>{const items=groups[+b.dataset.repeat],x=items[0];b.disabled=true;try{const t=await rpc('library_item',{group:group.id,task:x.task_id});if(live(r))edit({title:(t.title+' · Takrorlash').slice(0,150),level:t.level,pack:priorPack(t.pack,items),users:[x.user_id]});}catch(err){msg(r,err.message);}finally{if(b.isConnected)b.disabled=false;}});
}
w.DBCourse312={open,rpc,priorPack,calendarItems,sectionScore,sectionSummary};
})(window);
