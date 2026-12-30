/* Deutschbek 305: teacher and learner screens for the eight-part course. */
(function(w){
'use strict';
const C=w.DBUstoz305Core,D=w.DBUstoz305Content;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>typeof isCloud==='function'&&isCloud()?user.uid:null;
const rpc=(action,data={})=>api('/rest/v1/rpc/ustoz_course305','POST',{p_action:action,p_data:data});
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'});
const by=(r,id)=>r.querySelector('#'+id);
const btn=(id,label,primary=false)=>'<button type="button" class="btn'+(primary?'':' alt')+'" id="'+id+'">'+e(label)+'</button>';
const escText=t=>e(t).replace(/\n/g,'<br>');
const icons={words:'📚',grammar:'🧩',exercises:'✏️',reading:'📖',listening:'🎧',writing:'📝',speaking:'🗣️',final:'🏆'};
const statusText=(s,k)=>s?.status?.complete?.[k]?'✓ Tasdiqlangan':s?.state?.reviews?.[k]?.status==='pending'?'⏳ Ustoz tekshiradi':s?.state?.reviews?.[k]?.status==='returned'?'↻ Qayta ishlash kerak':'Bajarilishi kerak';
function stop(){w.DBHoeren321?.stop();w.DBHoeren320?.stop();try{w.speechSynthesis?.cancel();if(typeof stopPronunciation==='function')stopPronunciation();}catch(_){}}
function play(s){if(typeof speak==='function')speak(s,false,true);else if(w.speechSynthesis&&w.SpeechSynthesisUtterance){const u=new SpeechSynthesisUtterance(s);u.lang='de-DE';u.rate=.9;w.speechSynthesis.cancel();w.speechSynthesis.speak(u);}else throw Error('Nemischa TTS ovozini o‘rnating.');}
function page(title,back){
 stop();VK='ui';const r=document.createElement('section');r.className='db-task-page db-course305 notranslate';r.translate=false;
 r.innerHTML=btn('c305Back','‹ Orqaga')+'<h2>'+e(title)+'</h2><div class="db-task-meta" data-status role="status"></div><div data-content><p class="m">Yuklanmoqda…</p></div>';
 document.getElementById('view').replaceChildren(r);by(r,'c305Back').onclick=()=>{stop();back();};w.scrollTo(0,0);r.account=uid();return r;
}
const live=r=>r.isConnected&&uid()===r.account;
const content=r=>r.querySelector('[data-content]');
const note=(r,t)=>{if(live(r))r.querySelector('[data-status]').textContent=t;};
function ready(r){if(!r.account){note(r,'Email hisobiga kiring.');content(r).textContent='';return false;}if(!navigator.onLine){note(r,'Kurs vazifalarini sinxronlash uchun internet kerak. Qoralamalar qurilmada saqlanadi.');content(r).textContent='';return false;}return true;}
async function run(r,b,work,after){if(b)b.disabled=true;note(r,'Saqlanmoqda…');try{const v=await work();if(live(r)){note(r,'✓ Saqlandi');await after?.(v);}}catch(err){note(r,err?.message||'Serverga ulanib bo‘lmadi.');}finally{if(b?.isConnected)b.disabled=false;}}
const bar=n=>'<progress max="8" value="'+n+'" aria-label="'+n+' / 8"></progress>';
const key=(id,k)=>'ustoz305:'+uid()+':'+id+':'+k;
function draft(id,k,n,fallback=[]){try{const a=JSON.parse(localStorage.getItem(key(id,k))||'null');if(Array.isArray(a)&&a.length===n)return a;}catch(_){}return Array.from({length:n},(_,i)=>String(fallback[i]??''));}
function saveDraft(id,k,a){try{localStorage.setItem(key(id,k),JSON.stringify(a));return true;}catch(_){return false;}}
function dropDraft(id,k){try{localStorage.removeItem(key(id,k));}catch(_){}}
async function admin(back){
 if(typeof isAdmin!=='function'||!isAdmin()){profil();return;}
 const r=page('Admin · 8 bo‘limli vazifalar',back);if(!ready(r))return;
 try{
  const members=[];for(let offset=0;;offset+=500){const rows=await rpc('admin_roster',{offset});if(!live(r))return;members.push(...rows);if(rows.length<500)break;if(members.length>=10000)throw Error('Foydalanuvchilar juda ko‘p.');}
  await teacher({id:null,name:'Admin',admin:true},back,members);
 }catch(err){note(r,err.message);content(r).textContent='';}
}
async function teacher(group,back,members){
 if(w.DBCourse312)return w.DBCourse312.open(group,back,members,group.admin?'home':'assignments');
 const r=page(group.admin?'Admin · 8 bo‘limli vazifalar':group.name+' · Kurs boshqaruvi',back);if(!ready(r))return;
 try{
 const tasks=await rpc('teacher_list',{group:group.id});if(!live(r))return;
 const active=tasks.filter(t=>!t.cancelled),pending=active.reduce((n,t)=>n+t.pending,0);
 content(r).innerHTML='<div class="mc c305-hero"><div class="mh"><b>'+(group.admin?'Admin':'USTOZ 2.0')+'</b>'+(group.admin?'':'<span class="pb plan-ustoz">305</span>')+'</div><div class="c305-stats"><div><strong>'+members.length+'</strong><small>O‘quvchi</small></div><div><strong>'+active.length+'</strong><small>Dars vazifasi</small></div><div><strong>'+pending+'</strong><small>Tekshiruv</small></div></div>'+btn('c305New','+ Yangi 8 bo‘limli vazifa',true)+(group.taskHub?btn('c305Legacy','Oddiy vazifalar va Schreiben'):'')+'</div><h3>Darslar rejasi</h3>'+
 (tasks.length?tasks.map((t,i)=>'<button type="button" class="navbtn c305-list" data-t="'+i+'"><i>📋</i><span>'+e(t.lesson_no+'. '+t.title)+'<small>'+e(t.level)+' · '+t.completed+'/'+t.total+' o‘quvchi · '+(t.cancelled?'Bekor qilingan':t.pending+' tekshiruv')+(t.due_on?' · '+e(t.due_on):'')+'</small></span><b>›</b></button>').join(''):'<div class="mc m">Hali dars vazifasi yo‘q.</div>');
 by(r,'c305New').onclick=()=>editor(group,()=>teacher(group,back,members),members,Math.min(999,Math.max(0,...active.map(x=>x.lesson_no))+1));
 if(group.taskHub)by(r,'c305Legacy').onclick=()=>w.DBTasks.admin({group:group.id,name:group.name,back:()=>teacher(group,back,members)});
 r.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>teacherDetail(tasks[+b.dataset.t].id,()=>teacher(group,back,members)));
 }catch(err){note(r,err.message);content(r).textContent='';}
}
const fields=[
 ['words','Lug‘at — 30 ta','Nemischa | O‘zbekcha | Ko‘plik (ixtiyoriy) | Misol gap | Gap tarjimasi | Bo‘sh joyli gap (ixtiyoriy) | Gap javobi'],
 ['grammar','Grammatik — 20 ta','Savol | Javob | Noto‘g‘ri variantlar (ixtiyoriy)'],
 ['exercises','Übungen — 20 ta','Mashq | Javob | Noto‘g‘ri variantlar (ixtiyoriy)'],
 ['readingText','Lesen matni','Nemischa matn'],['reading','Lesen — 10 ta','Savol | Javob | Noto‘g‘ri variantlar (ixtiyoriy)'],
 ['audio1','Hören — 1-audio','Nemischa tinglash matni'],['audio2','Hören — 2-audio','Nemischa tinglash matni'],
 ['listening','Hören — 10 ta','Audio raqami (1 yoki 2) | Savol | Javob | Noto‘g‘ri variantlar (ixtiyoriy)'],
 ['writing','Schreiben — 2 ta','Har qatorda bitta yozma topshiriq'],['speaking','Sprechen — 5 ta','Har qatorda bitta og‘zaki savol'],
 ['final','Abschlusstest — 20 ta','Toifa (wort / grammatik / satzbau / korrektur / lesen) | Savol | To‘g‘ri javob | Noto‘g‘ri variantlar']
];
function catalog(level){
 try{const id={A1:'a1Course',A2:'a2Course',B1:'b1Course'}[level];return id?JSON.parse(document.getElementById(id).textContent):level==='B2'&&typeof B2_COURSE!=='undefined'?B2_COURSE:level==='C1'?Array.from({length:10},(_,i)=>w['C1Kapitel'+(i+1)+'Content']?C.chapterRaw(w['C1Kapitel'+(i+1)+'Content'],i+1):null).filter(Boolean):[];}catch(_){return [];}
}
function editor(group,back,members,next,seed=null){
 const r=page('Yangi dars vazifasi',back);if(!ready(r))return;const canImport=group.admin||group.taskHub;
 content(r).innerHTML=''+(canImport?'<div class="mc"><label>8 bo‘limli Word/TXT fayl<input type="file" id="c305File" accept=".docx,.txt"></label><p class="m">To‘liq 8 bo‘limli shablon. Yuklangan matnni yuborishdan oldin tekshiring.</p>'+btn('c305Download','8 bo‘limli TXT shablon')+'</div>':'')+'<div class="mc"><label>Daraja<select id="c305Level">'+['A1','A2','B1','B2','C1'].map(l=>'<option>'+l+'</option>').join('')+'</select></label><label>Dars tanlang<select id="c305Catalog"></select></label>'+btn('c305Load','Dars ma’lumotidan qoralama yaratish')+btn('c305Sample','Tayyor Akkusativ namunasi')+btn('c305WFragen','Tayyor W-Fragen · So‘roq so‘zlar')+'<p class="m">Tayyor namunalar to‘liq. Mavjud kursdan yaratilgan qoralamani yuborishdan oldin soni, javoblari va matnini tekshiring. C1 darslari boblar bo‘yicha qoralamaga olinadi.</p><label>Dars raqami<input id="c305No" type="number" min="1" max="999" value="'+next+'"></label><label>Mavzu<input id="c305Title" maxlength="150" placeholder="Mavzu nomi"></label><label>Topshirish muddati<input id="c305Due" type="date" min="'+today()+'"></label></div><div class="mc"><h3>Kimga yuboriladi?</h3><label class="db-task-check"><input type="checkbox" id="c305All" '+(!group.admin?'checked':'')+'> '+(group.admin?'Barcha foydalanuvchilar':'Butun guruh')+'</label>'+(group.admin?'<input id="c305Search" placeholder="Ism bo‘yicha qidirish"><p class="m" id="c305Selected"></p>':'')+'<div class="db-task-users">'+members.map((u,i)=>'<label class="db-task-check"><input type="checkbox" data-user="'+i+'" '+(!group.admin?'checked':'')+'> '+e(u.username||'O‘quvchi')+'</label>').join('')+'</div></div><h3>8 ta topshiriq mazmuni</h3><div class="c305-fields">'+fields.map(([k,n,help])=>'<details class="mc"><summary><b>'+e(n)+'</b> <small data-count="'+k+'"></small></summary><p class="m">'+e(help)+'</p><textarea spellcheck="false" id="c305F'+k+'" rows="6"></textarea></details>').join('')+'</div><div class="mc"><div id="c305Errors" role="status"></div>'+btn('c305Check','Tarkibni tekshirish')+btn('c305Send','Vazifani yuborish',true)+(w.DBCourse312?btn('c312SaveDraft','Qoralamani saqlash')+'<label>Yuborish sanasi va vaqti (Toshkent vaqti)<input id="c312Release" type="datetime-local"></label>'+btn('c312Schedule','Rejalashtirib yuborish'):'')+'</div>';
 let fileBusy=false,sendBusy=false,planId=seed?.plan_id||null;const el=k=>by(r,'c305F'+k),level=by(r,'c305Level'),cat=by(r,'c305Catalog'),send=by(r,'c305Send');
 if(w.DBHoeren320){for(const k of ['audio1','audio2']){const host=document.createElement('div');el(k).insertAdjacentElement('afterend',host);w.DBHoeren320.mount(host,()=>el(k).value);}}
 function updateCat(){cat.innerHTML=catalog(level.value).map((l,i)=>'<option value="'+i+'">'+(i+1)+'. '+e(l.title)+'</option>').join('')||'<option value="">Qo‘lda kiriting</option>';by(r,'c305Load').disabled=!catalog(level.value).length;}
 function updateCounts(){fields.forEach(([k])=>{const n=el(k).value.trim()?el(k).value.trim().split(/\n/).filter(x=>x.trim()).length:0;r.querySelector('[data-count="'+k+'"]').textContent=C.counts[k]?n+'/'+C.counts[k]:n?'✓':'';});}
 function load(p,title){const f=C.format(p);fields.forEach(([k])=>el(k).value=f[k]||'');by(r,'c305Title').value=title;updateCounts();validate();}
 function validate(){updateCounts();const selected=r.querySelectorAll('[data-user]:checked').length;if(group.admin)by(r,'c305Selected').textContent=selected+' / '+members.length+' tanlandi';let p;try{p=C.parse(Object.fromEntries(fields.map(([k])=>[k,el(k).value])));const errors=C.validate(p);by(r,'c305Errors').innerHTML=errors.length?'<ul>'+errors.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<p class="db-task-good">✓ 8 ta bo‘lim va 20 ta yakuniy savol to‘liq.</p>';send.disabled=fileBusy||sendBusy||!!errors.length||!by(r,'c305Title').value.trim()||!selected||selected>500;return errors.length?null:p;}catch(err){note(r,err.message);send.disabled=true;return null;}}
 level.onchange=updateCat;updateCat();
 if(canImport){
  const headings={words:"SO'ZLAR",grammar:'GRAMMATIK TEST',exercises:'MASHQLAR',readingText:'LESEN MATNI',reading:'LESEN SAVOLLARI',audio1:'HÖREN 1',audio2:'HÖREN 2',listening:'HÖREN SAVOLLARI',writing:'SCHREIBEN',speaking:'SPRECHEN',final:'YAKUNIY TEST'};
  by(r,'c305Download').onclick=()=>{const f=C.format(D.wfragen()),txt='MAVZU: W-Fragen – So‘roq so‘zlar (A1)\n\n'+fields.map(([k])=>'['+headings[k]+']\n'+f[k]).join('\n\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download='Deutschbek-8-bolim-W-Fragen.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
  by(r,'c305File').onchange=async ev=>{const file=ev.target.files?.[0];if(!file||fileBusy||sendBusy)return;fileBusy=true;ev.target.disabled=true;send.disabled=true;note(r,'Fayl o‘qilmoqda…');try{const result=C.importText(await w.DBTaskImport.fileText(file));if(!live(r))return;if(result.level){level.value=result.level;updateCat();}fields.forEach(([k])=>el(k).value=result.form[k]);by(r,'c305Title').value=result.title||file.name.replace(/\.[^.]+$/,'');const p=validate();note(r,p?'✓ 8 bo‘limli fayl o‘qildi. Tarkibni tekshirib yuboring.':'Fayl yuklandi, quyidagi xatolarni tuzating.');}catch(err){note(r,err.message);validate();}finally{fileBusy=false;if(live(r)){ev.target.value='';ev.target.disabled=false;validate();}}};
  if(group.admin)by(r,'c305Search').oninput=ev=>{const q=ev.target.value.toLowerCase().trim();r.querySelectorAll('[data-user]').forEach(b=>b.parentElement.hidden=!(members[+b.dataset.user].username||'').toLowerCase().includes(q));};
 }
 by(r,'c305Sample').onclick=()=>{level.value='A1';updateCat();load(D.sample(),'Akkusativ · Einkaufen');};
 by(r,'c305WFragen').onclick=()=>{level.value='A1';updateCat();load(D.wfragen(),'W-Fragen · So‘roq so‘zlar');};
 by(r,'c305Load').onclick=async()=>{const raw=catalog(level.value)[+cat.value];if(!raw)return;const selectedLevel=level.value,selectedIndex=+cat.value;await run(r,by(r,'c305Load'),async()=>{if(w.DBCards)await w.DBCards.ensure(selectedLevel).catch(()=>{});return C.makeDraft(raw,selectedLevel==='A1'?w.A1_V297_DATA?.[selectedIndex]:raw.extra||null,row=>w.DBCards?.lookup(selectedLevel,row),selectedLevel);},p=>load(p,raw.title));};
 by(r,'c305All').onchange=ev=>{r.querySelectorAll('[data-user]').forEach(b=>b.checked=ev.target.checked);validate();};
 r.querySelectorAll('[data-user]').forEach(b=>b.onchange=()=>{const count=r.querySelectorAll('[data-user]:checked').length;by(r,'c305All').checked=count===members.length;by(r,'c305All').indeterminate=count>0&&count<members.length;validate();});
 fields.forEach(([k])=>el(k).oninput=validate);by(r,'c305Title').oninput=validate;by(r,'c305Check').onclick=validate;
 send.onclick=async()=>{if(fileBusy||sendBusy)return;const p=validate();if(!p)return;const users=[...r.querySelectorAll('[data-user]:checked')].map(b=>members[+b.dataset.user].id),lesson_no=Number(by(r,'c305No').value);if(!Number.isInteger(lesson_no)||lesson_no<1||lesson_no>999){note(r,'Dars raqami noto‘g‘ri.');return;}if(users.length>500){note(r,'Bir vazifada 500 tagacha o‘quvchi tanlang.');return;}if(!confirm(users.length+' o‘quvchiga 8 ta topshiriq yuborilsinmi?'))return;sendBusy=true;try{await run(r,send,async()=>{const v=await rpc('send',{group:group.id,level:level.value,lesson_no,title:by(r,'c305Title').value.trim(),due_on:by(r,'c305Due').value,users,pack:p});if(planId&&w.DBCourse312){try{await w.DBCourse312.rpc('plan_cancel',{group:group.id,id:planId});}catch(_){alert('Vazifa yuborildi. Qoralama avtomatik yopilmadi; uni Qoralamalar bo‘limidan bekor qiling.');}}return v;},back);}finally{sendBusy=false;if(live(r))validate();}};
 if(w.DBCourse312){
  const data=()=>({group:group.id,id:planId,title:by(r,'c305Title').value.trim(),level:level.value,lesson_no:Number(by(r,'c305No').value),due_on:by(r,'c305Due').value,form:Object.fromEntries(fields.map(([k])=>[k,el(k).value])),users:[...r.querySelectorAll('[data-user]:checked')].map(b=>members[+b.dataset.user].id)});
  async function savePlan(action,button){
   if(fileBusy||sendBusy)return;const d=data();
   if(!Number.isInteger(d.lesson_no)||d.lesson_no<1||d.lesson_no>999||d.users.length>500){note(r,'Dars raqami yoki o‘quvchilar sonini tekshiring.');return;}
   if(action==='schedule'){
    const p=validate(),release=by(r,'c312Release').value;
    if(!p||!d.title||!d.users.length||!release){note(r,'8 bo‘lim, mavzu, o‘quvchilar va yuborish vaqtini to‘ldiring.');return;}
    d.release_at=release+':00+05:00';d.pack=p;
    if(new Date(d.release_at)<=new Date()||(d.due_on&&d.due_on<release.slice(0,10))){note(r,'Kelajakdagi yuborish vaqtini va topshirish muddatini tanlang.');return;}
    if(!confirm(d.users.length+' o‘quvchiga '+release.replace('T',' ')+' da (Toshkent vaqti) yuborilsinmi?'))return;
   }
   sendBusy=true;send.disabled=true;
   try{await run(r,button,()=>w.DBCourse312.rpc(action,d),v=>{planId=v.id;if(action==='schedule')back();else note(r,'✓ Qoralama serverda saqlandi.');});}
   finally{sendBusy=false;if(live(r))validate();}
  }
  by(r,'c312SaveDraft').onclick=()=>savePlan('draft_save',by(r,'c312SaveDraft'));
  by(r,'c312Schedule').onclick=()=>savePlan('schedule',by(r,'c312Schedule'));
 }
 if(group.admin){validate();}else load(D.sample(),'Akkusativ · Einkaufen');
 if(seed){
  if(seed.level){level.value=seed.level;updateCat();}
  if(seed.pack)load(seed.pack,seed.title||'');
  if(seed.form){fields.forEach(([k])=>el(k).value=seed.form[k]||'');by(r,'c305Title').value=seed.title||'';}
  if(seed.lesson_no)by(r,'c305No').value=seed.lesson_no;
  if(seed.due_on)by(r,'c305Due').value=seed.due_on;
  if(Array.isArray(seed.users)||seed.pack){const chosen=new Set(seed.users||[]);r.querySelectorAll('[data-user]').forEach(b=>{b.checked=chosen.has(members[+b.dataset.user].id);});const n=r.querySelectorAll('[data-user]:checked').length;by(r,'c305All').checked=members.length>0&&n===members.length;by(r,'c305All').indeterminate=n>0&&n<members.length;}
  validate();
 }
}
async function teacherDetail(id,back){
 const r=page('Vazifa natijalari',back);if(!ready(r))return;
 try{const data=await rpc('teacher_detail',{task:id});if(!live(r))return;const t=data.task;
 content(r).innerHTML='<div class="mc"><h3>'+e(t.title)+'</h3><p class="m">'+e(t.level)+' · '+t.lesson_no+'-dars'+(t.due_on?' · '+e(t.due_on):'')+'</p>'+(!t.cancelled?btn('c305Cancel','Vazifani bekor qilish'):'<p class="m">Bekor qilingan</p>')+'</div>'+data.students.map((s,i)=>'<div class="mc"><div class="mh"><b>'+e(s.username||'O‘quvchi')+'</b><b>'+s.status.count+'/8</b></div>'+bar(s.status.count)+'<div class="c305-status-grid">'+Object.keys(C.names).map(k=>'<div><span>'+icons[k]+' '+e(C.names[k])+'</span><small>'+e(statusText(s,k))+'</small></div>').join('')+'</div>'+btn('c305Student'+i,'Batafsil va tekshirish')+'</div>').join('');
 if(!t.cancelled&&w.DBHoeren321){const box=document.createElement('div');box.className='mc';const h=document.createElement('h3');h.textContent='Hören · MP3 audio yuklash';box.append(h);for(let slot=1;slot<=2;slot++){const host=document.createElement('div');box.append(host);w.DBHoeren321.mount(host,id,slot,()=>t.pack.audio[slot-1],{teacher:true});}content(r).prepend(box);}
 if(by(r,'c305Cancel'))by(r,'c305Cancel').onclick=()=>{if(confirm('Vazifa o‘quvchilarga yopilsinmi? Natijalar saqlanadi.'))run(r,by(r,'c305Cancel'),()=>rpc('cancel',{task:id}),back);};
 data.students.forEach((s,i)=>by(r,'c305Student'+i).onclick=()=>teacherStudent(data,s,()=>teacherDetail(id,back)));
 }catch(err){note(r,err.message);content(r).textContent='';}
}
async function teacherStudentDetail(id,studentId,back){
 const r=page('O‘quvchi natijalari',back);if(!ready(r))return;
 try{const data=await rpc('teacher_detail',{task:id});if(!live(r))return;
  const student=data.students.find(x=>x.id===studentId);
  if(!student)throw Error('O‘quvchining natijasi topilmadi.');
  teacherStudent(data,student,()=>teacherStudentDetail(id,studentId,back),back);
 }catch(err){note(r,err.message);content(r).textContent='';}
}
async function openReview(id,studentId,k,back){
 const r=page('Tekshiruv',back);if(!ready(r))return;
 try{const data=await rpc('teacher_detail',{task:id});if(!live(r))return;const s=data.students.find(x=>x.id===studentId);
  if(!s||data.task.cancelled||!['words','writing','speaking'].includes(k)||s.state.reviews?.[k]?.status!=='pending'){note(r,'Bu tekshiruv endi navbatda emas.');content(r).textContent='';return;}
  review(data,s,{...data.task.pack,words:data.task.pack.words.concat(s.extra_words||[])},k,back);
 }catch(err){note(r,err.message);content(r).textContent='';}
}
function teacherStudent(data,s,back,exit=back){
 const t=data.task,p={...t.pack,words:t.pack.words.concat(s.extra_words||[])},r=page(s.username||'O‘quvchi',exit);
 content(r).innerHTML='<div class="mc"><h3>'+e(t.title)+'</h3>'+bar(s.status.count)+'<b>'+s.status.count+' / 8 tasdiqlangan</b></div>'+Object.keys(C.names).map(k=>{
 const rev=s.state.reviews?.[k],res=s.state.results?.[k];
 return '<div class="mc"><div class="mh"><b>'+icons[k]+' '+e(C.names[k])+'</b><small>'+e(statusText(s,k))+'</small></div>'+(res?'<p>'+res.score+'/'+res.total+' · '+res.attempts+' urinish'+(res.first_score!==undefined?' · Birinchi: '+res.first_score+' · Eng yaxshi: '+res.best_score:'')+'</p>':rev?.total?'<p>'+Math.round(100*rev.score/rev.total)+'% · '+rev.score+'/'+rev.total+'</p>':'')+(rev?.feedback?'<p class="m">'+escText(rev.feedback)+'</p>':'')+(k==='words'?'<p class="m">'+p.words.length+' so‘z · '+(s.extra_words||[]).length+' takror</p>':'')+(rev?.status==='pending'&&!t.cancelled?btn('c305Review'+k,'Tekshirish',true):'')+(res&&s.state.responses?.[k]?'<details><summary>Javoblar</summary>'+p[k].map((q,i)=>'<p>'+e(q.q)+'<br><b>'+e(s.state.responses[k][i])+'</b> · '+(res.correct[i]?'✓':'✗')+'</p>').join('')+'</details>':'')+'</div>';
 }).join('');
 ['words','writing','speaking'].forEach(k=>{const b=by(r,'c305Review'+k);if(b)b.onclick=()=>review(data,s,p,k,back);});
}
function review(data,s,p,k,back){
 if(w.DBCourse319&&k==='writing')return w.DBCourse319.reviewWriting(data,s,p,back,{page,content,note,live,rpc,run});
 const r=page(C.names[k]+' · '+s.username,back);
 content(r).innerHTML='<div class="mc"><p class="m">'+(k==='words'?'Tarjimalarni yashirib og‘zaki so‘rang. Har bir so‘zni belgilang.':k==='speaking'?(s.state.reviews?.speaking?.mode==='audio'?'Ovozli javoblarni eshiting va har birini baholang.':'O‘quvchi bilan yuzma-yuz savol-javob qiling. Har bir savolni baholang.'):'O‘quvchining yozgan matnini o‘qing va har bir topshiriqni baholang.')+'</p>'+(k==='words'?'<label class="db-task-check"><input type="checkbox" id="c305Reveal"> Tarjimalarni ko‘rsatish</label>':'')+p[k].map((v,i)=>'<div class="c305-review-row"><b>'+(i+1)+'. '+e(k==='words'?v.de:v)+'</b>'+(k==='words'?'<small class="c305-translation" hidden>'+e(v.uz)+' · '+e(v.plural)+'</small>':k==='writing'?'<div class="db-writing-text">'+escText(s.state.responses?.writing?.[i])+'</div>':k==='speaking'&&s.state.reviews?.speaking?.mode==='audio'?'<div data-c319-audio="'+i+'"></div>':'')+'<div class="c305-mark"><label><input type="radio" name="mark'+i+'" value="yes"> ✓ '+(k==='words'?'Yodlagan':'Qabul')+'</label><label><input type="radio" name="mark'+i+'" value="no"> ✗ '+(k==='words'?'Yodlamagan':'Qayta')+'</label></div></div>').join('')+'<label>Izoh va tuzatishlar<textarea id="c305Feedback" maxlength="10000"></textarea></label>'+btn('c305ReviewSave','Natijani saqlash',true)+'</div>';
 if(k==='speaking'&&w.DBCourse319)w.DBCourse319.mountReviewAudio(r,data.task.id,s.id);
 if(by(r,'c305Reveal'))by(r,'c305Reveal').onchange=ev=>r.querySelectorAll('.c305-translation').forEach(el=>el.hidden=!ev.target.checked);
 by(r,'c305ReviewSave').onclick=()=>{const marks=p[k].map((_,i)=>r.querySelector('input[name="mark'+i+'"]:checked')?.value);if(marks.some(x=>!x)){note(r,'Barcha bandlarni belgilang.');return;}run(r,by(r,'c305ReviewSave'),()=>rpc('review',{task:data.task.id,student:s.id,section:k,marks:marks.map(x=>x==='yes'),feedback:by(r,'c305Feedback').value}),back);};
}
function listHTML(tasks){return tasks.length?tasks.map((t,i)=>'<button class="navbtn c305-list" type="button" data-course305-task="'+i+'"><i>🎓</i><span>'+e(t.lesson_no+'. '+t.title)+'<small>'+e(t.group_name)+' · '+t.status.count+'/8'+(t.due_on?' · '+(t.due_on<today()&&!t.status.done?'Muddati o‘tgan: ':'Muddat: ')+e(t.due_on):'')+'</small>'+bar(t.status.count)+'</span><b>›</b></button>').join(''):'<p class="m">Hozircha ustoz kurs vazifasi yo‘q.</p>';}
function cacheRead(id,kind){try{return JSON.parse(localStorage.getItem(key(id,kind))||'null');}catch(_){return null;}}
function cacheWrite(id,kind,value){try{localStorage.setItem(key(id,kind),JSON.stringify(value));return true;}catch(_){return false;}}
async function cachedStudentList(){
 if(navigator.onLine)await w.DBCourse319?.flush().catch(()=>{});
 const account=uid();if(!account)throw Error('Email hisobiga kiring.');
 if(!navigator.onLine){const list=cacheRead('student','list');if(Array.isArray(list))return list;throw Error('Vazifalarni avval internet orqali oching.');}
 const tasks=await rpc('student_list');if(uid()===account)cacheWrite('student','list',tasks);return tasks;
}
function cacheDetail(d){
 if(!uid())return;cacheWrite(d.task.id,'detail',d);
 const list=cacheRead('student','list');if(Array.isArray(list))cacheWrite('student','list',list.map(x=>x.id===d.task.id?{...x,status:d.status}:x));
}
async function mountStudent(host,back){
 const id=uid();if(!host||!id)return;
 try{const tasks=await cachedStudentList();if(!host.isConnected||uid()!==id)return;host.innerHTML=tasks.length?'<div class="mc"><h3>Ustoz kurs vazifalari</h3>'+(!navigator.onLine?'<p class="m">Oflayn · saqlangan vazifalar</p>':'')+listHTML(tasks)+'</div>':'';host.querySelectorAll('[data-course305-task]').forEach(b=>b.onclick=()=>studentDetail(tasks[+b.dataset.course305Task].id,back));}catch(err){if(host.isConnected&&uid()===id)host.textContent='Kurs vazifalarini yuklab bo‘lmadi. Yangilashni bosing.';}
}
async function studentList(back){
 const r=page('Ustoz kurs vazifalari',back);if(!r.account){ready(r);return;}
 try{const tasks=await cachedStudentList();if(!live(r))return;if(!navigator.onLine)note(r,'Oflayn · oxirgi saqlangan vazifalar');content(r).innerHTML=listHTML(tasks);r.querySelectorAll('[data-course305-task]').forEach(b=>b.onclick=()=>studentDetail(tasks[+b.dataset.course305Task].id,()=>studentList(back)));}catch(err){note(r,err.message);content(r).textContent='';}
}
async function studentDetail(id,back){
 const r=page('Kurs vazifasi',back);if(!r.account){ready(r);return;}
 try{const online=navigator.onLine,d=online?await rpc('student_detail',{task:id}):cacheRead(id,'detail');if(!live(r))return;if(!d)throw Error('Vazifani avval internet orqali oching.');if(online)cacheDetail(d);else note(r,'Oflayn · saqlangan natijalar. Tokenlar internetga ulanganda hisoblanadi.');const t=d.task;
 content(r).innerHTML='<div class="mc c305-hero"><h3>'+e(t.title)+'</h3><p class="m">'+e(t.level)+' · '+t.lesson_no+'-dars'+(t.due_on?' · Muddat: '+e(t.due_on):'')+'</p><b>'+d.status.count+' / 8 topshiriq tasdiqlangan</b>'+bar(d.status.count)+(d.status.done?'<p class="db-task-good">✓ Dars yakunlandi!</p>':'')+'</div>'+Object.keys(C.names).map((k,i)=>'<button class="navbtn c305-list" type="button" data-part="'+k+'" '+(k==='final'&&!d.status.ready?'disabled':'')+'><i>'+icons[k]+'</i><span>'+(i+1)+'. '+e(C.names[k])+'<small>'+e(k==='final'&&!d.status.ready?'Avval 7 bo‘limni yakunlang':statusText(d,k))+' · '+(k==='words'?d.pack.words.length:C.counts[k])+' ta</small></span><b>'+(k==='final'&&!d.status.ready?'🔒':'›')+'</b></button>').join('');
 const again=()=>studentDetail(id,back);r.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{const k=b.dataset.part;if(k==='words')wordMenu(d,again);else if(k==='writing'||k==='speaking')manual(d,k,again);else quiz(d,k,again);});
 }catch(err){note(r,err.message);content(r).textContent='';}
}
function manual(d,k,back){
 if(k==='speaking'&&w.DBCourse319)return w.DBCourse319.speaking(d,back,{page,content,note,live,rpc,run});
 const r=page(C.names[k],back),rev=d.state.reviews?.[k],readonly=['pending','approved'].includes(rev?.status),id=d.task.id;
 const a=k==='writing'?draft(id,k,2,d.state.responses?.writing):[];
 content(r).innerHTML='<div class="mc">'+(rev?'<p><b>'+e(statusText(d,k))+'</b></p>':'')+(rev?.total?'<p><b>Natija: '+Math.round(rev.score*100/rev.total)+'%</b></p>':'')+(rev?.feedback?'<p class="m">'+escText(rev.feedback)+'</p>':'')+d.pack[k].map((q,i)=>'<div class="c305-review-row"><b>'+(i+1)+'. '+e(q)+'</b>'+(k==='writing'?'<textarea data-answer="'+i+'" maxlength="10000" '+(readonly?'readonly':'')+'>'+e(readonly?d.state.responses?.writing?.[i]:a[i])+'</textarea>':'<p class="m">Ustozga og‘zaki javob bering.</p>')+(rev?.marks?'<p>'+ (rev.marks[i]?'✓ Qabul qilingan':'↻ Qayta ishlang')+'</p>':'')+'</div>').join('')+(!readonly?btn('c305Submit',k==='writing'?'Tekshiruvga yuborish':'Ustoz bilan gaplashishga tayyorman',true):'')+'</div>';
 r.querySelectorAll('[data-answer]').forEach(el=>el.oninput=()=>{a[+el.dataset.answer]=el.value;saveDraft(id,k,a);});
 const b=by(r,'c305Submit');if(b)b.onclick=()=>{if(k==='writing'&&a.some(x=>!x.trim())){note(r,'Ikkala topshiriqni yozing.');return;}if(w.DBCourse319&&k==='writing'){b.disabled=true;w.DBCourse319.sendWriting(id,a.slice()).then(ok=>{if(ok){dropDraft(id,k);if(live(r))back();}else note(r,'Qurilmada saqlandi · internetga ulanishingiz bilan yuboriladi.');}).catch(err=>{note(r,err.message);b.disabled=false;});return;}run(r,b,()=>rpc('request_review',{task:id,section:k,answers:a}),()=>{dropDraft(id,k);back();});};
}
function wordMenu(d,back){
 const r=page('Wortschatz · '+d.pack.words.length+' ta',back),rev=d.state.reviews?.words,passed=d.state.passes||{},readOnly=['pending','approved'].includes(rev?.status),id=d.task.id;
 content(r).innerHTML='<div class="mc"><p>'+d.pack.words.length+' ta so‘z'+(d.extra_count?' · '+d.extra_count+' ta takroriy so‘z kiritildi':'')+'</p><p class="m">Kartochkalar va 6 ta mashqni bajaring. Ilova lug‘atni avtomatik tekshiradi; xato so‘zlar qayta takrorlanadi.</p>'+(rev?.feedback?'<p>'+escText(rev.feedback)+'</p>':'')+(rev?.marks?'<details><summary>Lug‘at natijasi</summary>'+d.pack.words.map((w,i)=>'<p>'+e(w.de)+' · '+(rev.marks[i]?'✓':'↻ Takrorlang')+'</p>').join('')+'</details>':'')+'</div>'+C.stages.map((name,i)=>'<button class="navbtn c305-list" data-stage="'+i+'" type="button" '+(i>0&&!passed['v'+(i-1)]&&!passed['v'+i]?'disabled':'')+'><i>'+(passed['v'+i]?'✓':'📘')+'</i><span>'+e(name)+'<small>'+e(passed['v'+i]?'Bajarilgan':i===0?'Erkin o‘rganish':'Mashq')+'</small></span><b>›</b></button>').join('')+'<div class="mc"><b>Lug‘at natijasi</b><p>'+e(C.stages.every((_,i)=>passed['v'+i])?'✓ Avtomatik yakunlandi':'7 bosqichni yakunlang')+'</p></div>';
 r.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>vocab(d,+b.dataset.stage,back));
 if(by(r,'c305WordReview'))by(r,'c305WordReview').onclick=()=>run(r,by(r,'c305WordReview'),()=>rpc('request_review',{task:id,section:'words'}),back);
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function vocab(d,stage,back){
 const k='v'+stage,words=d.pack.words,readonly=d.state.passes?.[k]||['pending','approved'].includes(d.state.reviews?.words?.status);
 const qs=words.map((v,i)=>{
 const other=words.filter(x=>C.norm(x.uz)!==C.norm(v.uz)),opts=[v.uz,...shuffle([...new Set(other.map(x=>x.uz))]).slice(0,3)];
 if(stage===0)return {q:v.de,card:v};
 if(stage===1)return {q:'Mosini tanlang: '+v.de,options:opts};
 if(stage===2)return {q:v.de+' — o‘zbekcha tarjimasini yozing.'};
 if(stage===3)return {q:v.uz+' — nemischasini artikli bilan yozing (agar ot bo‘lsa).'};
 if(stage===4)return C.article(v)?{q:v.de.replace(/^(der|die|das) /i,'___ ')+' — artikl'+(v.plural?' va ko‘plik (masalan: der / die Tische)':'')+' yozing.'}:{q:v.de+' — bu so‘zga ot artikli talab qilinmaydi.',skip:true};
 if(stage===5)return {q:'Tinglang va so‘zni yozing (artikli bilan, agar ot bo‘lsa).',audio:v.de};
 return {q:v.gap||('Nemischaga tarjima: '+v.translation),hint:v.gap?'Bo‘sh joyga mos shaklni yozing.':'Misol gapni to‘liq yozing.'};
 });
 renderQuestions(d,k,qs,C.stages[stage],back,readonly);
}
function quiz(d,k,back){const qs=d.pack[k];if(!qs)return;renderQuestions(d,k,qs,C.names[k],back,!!d.state.passes?.[k]);}
function renderQuestions(d,k,qs,title,back,readonly){
 const cards=k==='v0',id=d.task.id,account=uid(),goBack=()=>k.startsWith('v')?wordMenu(d,back):back();
 const r=page(title,goBack),opts=qs.map(q=>shuffle(q.options||[]));let result=cards?null:d.state.results?.[k],a=readonly?Array.from({length:qs.length},(_,i)=>String(d.state.responses?.[k]?.[i]??'')):draft(id,k,qs.length,d.state.responses?.[k]),i=0,flip=false,busy=false;
 const pendingKey=key(id,k+':pending'),resultKey=key(id,k+':result');
 const same=()=>uid()===account;
 function put(name,value){try{localStorage.setItem(name,JSON.stringify(value));return true;}catch(_){return false;}}
 function get(name){try{return JSON.parse(localStorage.getItem(name)||'null');}catch(_){return null;}}
 function remove(name){try{localStorage.removeItem(name);}catch(_){}}
 function persist(){if(!saveDraft(id,k,a))note(r,'Qurilmada saqlash imkoni bo‘lmadi.');}
 if(!cards&&result)put(resultKey,result);else if(!cards&&!navigator.onLine){const cached=get(resultKey);if(cached&&typeof cached.score==='number')result=cached;}
 const allAnswered=()=>a.every((x,j)=>!!x.trim()||qs[j].skip);
 function waitOnline(){if(typeof w.addEventListener==='function')w.addEventListener('online',()=>{if(live(r)&&!readonly&&!busy&&get(pendingKey))submitAuto();},{once:true});}
 async function submitAuto(){
  if(cards||readonly||busy||!live(r))return;
  const missing=a.findIndex((x,j)=>!x.trim()&&!qs[j].skip);
  if(missing>=0){i=missing;draw();note(r,'Barcha savollarga javob bering.');return;}
  persist();const submitted=a.slice(),queued={answers:submitted,attempts:result?.attempts||0};put(pendingKey,queued);
  if(!navigator.onLine){note(r,'Javoblar telefonda saqlandi. Internetga ulanganda avtomatik hisoblanadi.');waitOnline();return;}
  busy=true;draw();note(r,'Natija va tokenlar hisoblanmoqda…');
  try{
   const v=await rpc('submit',{task:id,section:k,answers:submitted});
   const next=v?.state?.results?.[k];if(!next||typeof next.score!=='number')throw Error('Natija serverdan olinmadi.');
   if(!same())return;
   d.state=v.state;d.status=v.status||C.status(v.state);result=next;readonly=v.state.passes?.[k]===true;cacheDetail(d);
   saveDraft(id,k,submitted);put(resultKey,result);remove(pendingKey);
   if(typeof sync==='function')Promise.resolve(sync()).catch(()=>{});
   if(live(r)){busy=false;if(!readonly){const wrong=result.correct?.findIndex((ok,j)=>!ok&&!qs[j].skip);if(wrong>=0)i=wrong;}draw();note(r,readonly?'✓ Natija saqlandi.':'Natija saqlandi. Kamida 70% to‘g‘ri javob kerak.');}
  }catch(err){if(live(r)){busy=false;draw();note(r,(err?.message||'Serverga ulanib bo‘lmadi.')+' Javoblar telefonda saqlandi.');if(!navigator.onLine)waitOnline();}}
  finally{busy=false;}
 }
 function draw(){
  if(!live(r))return;w.DBHoeren321?.stop();w.DBHoeren320?.stop();const q=qs[i],answered=a.filter((x,j)=>!!x.trim()||qs[j].skip).length,res=result;
  content(r).innerHTML='<div class="mc"><div class="mh"><b>'+(i+1)+' / '+qs.length+'</b><small>'+(cards?'Erkin o‘rganish':answered+' javob')+'</small></div><progress max="'+qs.length+'" value="'+(cards?i+1:answered)+'"></progress>'+
  (!cards?'<p class="m">Har to‘g‘ri javob: +2 🪙 · O‘tish: 70%</p>':'')+
  (res?'<p class="'+(readonly?'db-task-good':'m')+'">Oxirgi natija: '+res.score+'/'+res.total+(typeof res.tokens==='number'?' · +'+res.tokens+' 🪙':'')+(res.correct?.[i]?' · ✓':' · ↻')+'</p>':'')+
  (k==='reading'||(k==='final'&&q.category==='lesen')?'<details open><summary>Lesen matni</summary><p class="c305-reading">'+escText(d.pack.readingText)+'</p></details>':'')+
  (k==='listening'||q.audio?(w.DBHoeren320?'<div id="c320Hoeren"></div>':btn('c305Audio',k==='listening'?'🔊 '+q.source+'-audioni tinglash':'🔊 So‘zni tinglash')):'')+
  (q.card?'<button class="db-task-flip" type="button" id="c305Flip"><strong>'+e(flip?q.card.uz:q.card.de)+'</strong><small>'+e(flip?q.card.translation:[q.card.plural,q.card.example].filter(Boolean).join(' · '))+'</small><small>O‘girish uchun bosing</small></button>'+btn('c305CardAudio','🔊 Talaffuz'):'<p class="db-task-question">'+e(q.q)+'</p>'+(q.hint?'<p class="m">'+e(q.hint)+'</p>':'')+
  (q.skip?'<p class="m">Ushbu band avtomatik o‘tkaziladi.</p>':opts[i].length?opts[i].map((o,j)=>'<button type="button" class="db-task-choice" data-choice="'+j+'" aria-pressed="'+(a[i]===o)+'" '+(readonly||busy?'disabled':'')+'>'+e(o)+'</button>').join(''):'<textarea id="c305Answer" rows="3" maxlength="10000" '+(readonly||busy?'readonly':'')+'>'+e(a[i])+'</textarea>'))+
  '<div class="db-task-actions">'+btn('c305Prev','‹ Oldingi')+btn('c305Next',!cards&&!readonly&&i===qs.length-1?'Yakunlash':'Keyingi ›',true)+'</div></div><div class="mc"><div class="c305-jump">'+qs.map((_,j)=>'<button type="button" data-jump="'+j+'" class="'+(j===i?'current':!cards&&(a[j]||qs[j].skip)?'answered':'')+'">'+(j+1)+'</button>').join('')+'</div>'+
  (cards&&!readonly?btn('c305Grade','Hammasini o‘rgandim',true):readonly?(cards?'<p class="db-task-good">✓ Kartochkalar o‘rganilgan</p>':'<p class="db-task-good">✓ Bo‘lim yakunlangan</p>')+(!cards?btn('c305Continue','Davom etish',true):''):'')+'</div>';
  const move=j=>{if(busy)return;i=Math.max(0,Math.min(qs.length-1,j));flip=false;draw();};
  by(r,'c305Prev').disabled=busy||i===0;by(r,'c305Next').disabled=busy||(i===qs.length-1&&(cards||readonly));
  by(r,'c305Prev').onclick=()=>move(i-1);by(r,'c305Next').onclick=()=>!cards&&!readonly&&i===qs.length-1?submitAuto():move(i+1);
  r.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>move(+b.dataset.jump));
  r.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{if(busy||readonly)return;a[i]=opts[i][+b.dataset.choice];remove(pendingKey);persist();draw();if(!cards&&!result&&allAnswered())submitAuto();});
  const field=by(r,'c305Answer');if(field)field.oninput=()=>{if(busy||readonly)return;a[i]=field.value;remove(pendingKey);persist();};
  if(by(r,'c305Flip'))by(r,'c305Flip').onclick=()=>{if(busy)return;flip=!flip;draw();};
  if(by(r,'c305CardAudio'))by(r,'c305CardAudio').onclick=()=>{try{play(q.card.de);}catch(err){note(r,err.message);}};
  if(by(r,'c320Hoeren')){if(k==='listening'&&w.DBHoeren321)w.DBHoeren321.mount(by(r,'c320Hoeren'),id,q.source,()=>d.pack.audio[q.source-1]);else w.DBHoeren320.mount(by(r,'c320Hoeren'),()=>q.audio||d.pack.audio[q.source-1]);}
  if(by(r,'c305Audio'))by(r,'c305Audio').onclick=()=>{try{play(q.audio||d.pack.audio[q.source-1]);}catch(err){note(r,err.message);}};
  if(by(r,'c305Continue'))by(r,'c305Continue').onclick=goBack;
  const b=by(r,'c305Grade');if(b)b.onclick=()=>{if(b.disabled||busy)return;busy=true;run(r,b,()=>rpc('submit',{task:id,section:'v0',answers:qs.map(()=> 'seen')}),v=>{if(v?.state?.passes?.v0!==true)throw Error('Kartochkalar hali saqlanmadi. Qayta urinib ko‘ring.');dropDraft(id,k);const updated={...d,state:v.state,status:v.status||C.status(v.state)};cacheDetail(updated);wordMenu(updated,back);}).finally(()=>{busy=false;});};
 }
 draw();
 // Resume only an explicit prior completion, not an untouched old set of answers.
 if(!cards){const queued=get(pendingKey);if(readonly)remove(pendingKey);else if(queued&&Array.isArray(queued.answers)&&queued.answers.length===qs.length){
  if((result?.attempts||0)>queued.attempts&&JSON.stringify(d.state.responses?.[k])===JSON.stringify(queued.answers))remove(pendingKey);
  else{a=queued.answers.map(String);if(navigator.onLine)Promise.resolve().then(()=>submitAuto());else waitOnline();}
 }}
}

w.DBUstoz305={admin,teacher,studentList,mountStudent,rpc,editor,teacherDetail,teacherStudentDetail,openReview};
})(window);
