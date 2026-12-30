/* Deutschbek 303: USTOZ workspace. All authorization is checked by server RPCs. */
(function(w){
 'use strict';
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uid=()=>typeof isCloud==='function'&&isCloud()?user.uid:null;
 const rpc=(action,data={})=>api('/rest/v1/rpc/ustoz_workspace','POST',{p_action:action,p_data:data});
 const btn=(id,text,cls='btn alt')=>'<button type="button" class="'+cls+'" id="'+id+'">'+e(text)+'</button>';
 const rootView=()=>document.getElementById('view');
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'});
 const msg=err=>err?.message||'Amalni bajarib bo‘lmadi.';
 const live=(root,id)=>root.isConnected&&uid()===id;
 const by=(root,id)=>root.querySelector('#'+id);
 const image=v=>/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v||'')?'<img class="ustoz-logo" alt="Markaz logotipi" src="'+e(v)+'">':'';
 function page(title,back){
   VK='ui';const root=document.createElement('section');root.className='db-task-page notranslate';root.translate=false;
   root.innerHTML=btn('ustozBack','‹ Orqaga')+'<h2>'+e(title)+'</h2><div data-ustoz-body><p class="m">Yuklanmoqda…</p></div><p data-error role="status" class="m"></p>';
   rootView().replaceChildren(root);by(root,'ustozBack').onclick=back;w.scrollTo(0,0);return root;
 }
 const body=root=>root.querySelector('[data-ustoz-body]');
 const status=(root,s)=>{if(root.isConnected)root.querySelector('[data-error]').textContent=s;};
 async function act(root,b,fn,after){
   b.disabled=true;status(root,'Saqlanmoqda…');
   try{const res=await fn();if(root.isConnected){status(root,'✓ Saqlandi');if(after)await after(res);}}
   catch(err){status(root,msg(err));}finally{if(b.isConnected)b.disabled=false;}
 }
 const groupsPage=()=>open('groups');
 function menu(id,title,desc,icon){return '<button type="button" class="navbtn c312-link" id="'+id+'"><i>'+icon+'</i><span>'+e(title)+'<small>'+e(desc)+'</small></span><b>›</b></button>';}
 async function open(mode='home'){
   const list=mode==='groups',id=uid(),root=page(list?'Guruhlar':'USTOZ',list?()=>open():profil);
   if(!id){body(root).innerHTML='<div class="mc">Guruhlar va USTOZ uchun email hisobiga kiring.</div>';return;}
   if(!navigator.onLine){body(root).innerHTML='<div class="mc">Markaz va guruhlarni boshqarish uchun internet kerak.</div>';return;}
   try{
     const data=await rpc('overview');if(!live(root,id))return;
     const centers=data.centers||[],groups=data.groups||[],invitations=data.invitations||[],memberships=data.memberships||[];
     const own=centers.find(c=>c.owner);
     if(!list){
       body(root).innerHTML=menu('ustozGroups','Guruhlar',(groups.length+memberships.length)+' ta guruh'+(invitations.length?' · '+invitations.length+' taklif':''),'👥');
       by(root,'ustozGroups').onclick=groupsPage;return;
     }
     const settings='<div class="mc"><div class="mh"><b>USTOZ tarifi</b><span class="pb plan-ustoz">'+(data.entitled?'Faol':centers.length?'Biriktirilgan ustoz':'Mavjud emas')+'</span></div>'+
       '<p class="m">'+(data.entitled?'Amal qilish muddati: '+e(new Date(data.valid_until).toLocaleDateString('uz-UZ')):'Markaz yaratish uchun bosh admin tarifni faollashtiradi. Biriktirilgan ustozlar markaz egasining tarifidan foydalanadi.')+'</p>'+
       (data.entitled?btn('ustozCenter',own?'Markazni tahrirlash':'+ Markaz yaratish','btn'):'')+'</div>';
     body(root).innerHTML=
       (invitations.length?'<div class="mc"><h3>Takliflar</h3>'+invitations.map((v,k)=>'<div class="ad-row"><b>'+e(v.center_name)+'</b><p class="m">'+(v.kind==='staff'?'Ustoz sifatida biriktirish':e(v.group_name)+' guruhiga taklif')+'</p><div class="db-task-actions"><button type="button" class="mini g" data-accept="'+k+'">Qabul qilish</button><button type="button" class="mini r" data-decline="'+k+'">Rad etish</button></div></div>').join('')+'</div>':'')+
       (memberships.length?'<div class="mc"><div class="mh"><b>O‘quvchi sifatida guruhlarim</b></div><p class="m">Ustoz sizni guruhga bevosita qo‘shishi mumkin. Xohlagan vaqtda guruhdan chiqishingiz mumkin.</p>'+memberships.map((v,k)=>'<div class="ad-row"><b>'+e(v.name)+'</b><p class="m">'+e(v.center_name)+'</p><button type="button" class="mini r" data-leave="'+k+'">Guruhdan chiqish</button></div>').join('')+btn('ustozStudentTasks','Mening vazifalarim')+'</div>':'')+
       centers.map((c,k)=>'<div class="mc"><div class="mh">'+image(c.logo)+'<b>'+e(c.name)+'</b><span class="m">'+(c.owner?'Rahbar':'Ustoz')+'</span></div><div class="db-task-actions"><button type="button" class="mini g" data-new-group="'+k+'">+ Yangi guruh</button>'+(c.owner?'<button type="button" class="mini" data-staff="'+k+'">Ustozlar</button>':'')+'</div>'+
       groups.filter(g=>g.center===c.id).map(g=>'<button type="button" class="navbtn" data-group="'+e(g.id)+'"><i>👥</i><span>'+e(g.name)+'<small>'+g.count+' o‘quvchi · '+e(g.teacher||'Ustoz')+'</small></span><b>›</b></button>').join('')+'</div>').join('')+
       (!centers.length&&!memberships.length&&!invitations.length?'<p class="m">Hozircha guruh yoki taklif yo‘q.</p>':'')+'<details class="mc"'+(!centers.length?' open':'')+'><summary>Markaz va tarif sozlamalari</summary>'+settings+'</details>';
     if(by(root,'ustozCenter'))by(root,'ustozCenter').onclick=()=>centerEdit(own);
     if(by(root,'ustozStudentTasks'))by(root,'ustozStudentTasks').onclick=w.DBTasks.student;
     root.querySelectorAll('[data-accept],[data-decline]').forEach(b=>b.onclick=()=>{const accept=b.hasAttribute('data-accept'),v=invitations[+(accept?b.dataset.accept:b.dataset.decline)];act(root,b,()=>rpc(accept?'accept':'decline',{invite:v.id}),groupsPage);});
     root.querySelectorAll('[data-leave]').forEach(b=>b.onclick=()=>{if(confirm('Guruhdan chiqasizmi?'))act(root,b,()=>rpc('leave_group',{group:memberships[+b.dataset.leave].id}),groupsPage);});
     root.querySelectorAll('[data-new-group]').forEach(b=>b.onclick=()=>newGroup(centers[+b.dataset.newGroup]));
     root.querySelectorAll('[data-staff]').forEach(b=>b.onclick=()=>staff(centers[+b.dataset.staff]));
     root.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{const g=groups.find(x=>x.id===b.dataset.group);group(g,centers.find(c=>c.id===g.center));});
   }catch(err){if(live(root,id))body(root).textContent=msg(err);}
 }
 function newGroup(c){
   const root=page('Yangi guruh',groupsPage);
   body(root).innerHTML='<div class="mc"><label>Guruh nomi<input id="ustozGroupName" maxlength="100" placeholder="Masalan, Asaka B1"></label>'+btn('ustozGroupSave','Guruh yaratish','btn')+'</div>';
   const name=by(root,'ustozGroupName'),save=by(root,'ustozGroupSave');
   save.onclick=()=>{if(!name.value.trim()){status(root,'Guruh nomini kiriting.');return;}act(root,save,()=>rpc('group_create',{center:c.id,name:name.value.trim()}),groupsPage);};
   name.onkeydown=ev=>{if(ev.key==='Enter'&&!save.disabled)save.click();};
 }
 function centerEdit(c){
   const root=page('O‘quv markazi',groupsPage);let logo=c?.logo||'';
   body(root).innerHTML='<div class="mc"><label>Markaz nomi<input id="ustozName" maxlength="100" value="'+e(c?.name||'')+'"></label><label>Logotip<input id="ustozLogo" type="file" accept="image/png,image/jpeg,image/webp"></label><div id="ustozLogoPreview">'+image(logo)+'</div>'+btn('ustozRemoveLogo','Logotipni olib tashlash')+btn('ustozSave','Saqlash','btn')+'</div>';
   const save=by(root,'ustozSave');by(root,'ustozRemoveLogo').onclick=()=>{logo='';by(root,'ustozLogoPreview').textContent='';};
   by(root,'ustozLogo').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;save.disabled=true;try{
     if(f.size>8*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('PNG, JPEG yoki WebP (8 MB gacha) tanlang.');
     const im=new Image(),url=URL.createObjectURL(f);try{await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url;});const scale=Math.min(1,320/Math.max(im.width,im.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);logo=canvas.toDataURL('image/webp',.75);if(logo.length>150000)throw Error('Logotip juda katta.');by(root,'ustozLogoPreview').innerHTML=image(logo);}finally{URL.revokeObjectURL(url);}
   }catch(err){status(root,msg(err));}finally{save.disabled=false;}};
   save.onclick=()=>{const name=by(root,'ustozName').value.trim();if(!name){status(root,'Markaz nomini kiriting.');return;}act(root,save,()=>rpc('center_save',{name,logo}),groupsPage);};
 }
 async function staff(c){
   const id=uid(),root=page(c.name+' · Ustozlar',groupsPage);
   try{const list=await rpc('staff_list',{center:c.id});if(!live(root,id))return;
     body(root).innerHTML='<div class="mc">'+list.map((v,i)=>'<div class="ad-row"><b>'+e(v.username||'Ustoz')+'</b> '+(v.id===c.id?'<span class="m">Rahbar</span>':'<button type="button" class="mini r" data-remove="'+i+'">Biriktirishni bekor qilish</button>')+'</div>').join('')+btn('ustozInviteStaff','+ Ustoz taklif qilish','btn')+'</div>';
     by(root,'ustozInviteStaff').onclick=()=>search(c,null,'staff',()=>staff(c));
     root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('Ustozni markazdan chiqarasizmi? Uning guruhlari rahbarga o‘tadi.'))act(root,b,()=>rpc('staff_remove',{center:c.id,user:list[+b.dataset.remove].id}),()=>staff(c));});
   }catch(err){if(live(root,id))body(root).textContent=msg(err);}
 }
 async function search(c,g,kind,back){
   const id=uid(),root=page(kind==='staff'?'Ustozni taklif qilish':'O‘quvchini guruhga qo‘shish',back);
   body(root).innerHTML='<div class="mc"><label>Username<input id="ustozSearch" placeholder="Kamida 2 ta belgi" autocomplete="off" maxlength="80"></label>'+btn('ustozSearchBtn','Qidirish','btn')+'<div id="ustozSearchResults"></div></div>';
   const input=by(root,'ustozSearch'),b=by(root,'ustozSearchBtn');let epoch=0;
   async function run(){const query=input.value.trim(),n=++epoch;if(query.length<2){status(root,'Kamida 2 ta belgi kiriting.');return;}try{
     const list=await rpc('search',{center:c.id,group:g?.id,query});if(!live(root,id)||epoch!==n)return;
     const el=by(root,'ustozSearchResults');el.innerHTML=list.length?list.map((u,i)=>'<div class="ad-row"><b>'+e(u.username||'Nomsiz')+'</b> <button type="button" class="mini g" data-invite="'+i+'">'+(kind==='student'?'Guruhga qo‘shish':'Taklif yuborish')+'</button></div>').join(''):'<p class="m">Topilmadi.</p>';
     el.querySelectorAll('[data-invite]').forEach(x=>{
       const u=list[+x.dataset.invite];
       const invite=()=>{if(!live(root,id)||!confirm((u.username||'Foydalanuvchi')+' uchun taklif yuborilsinmi?'))return;act(root,x,()=>rpc('invite',{center:c.id,group:g?.id,user:u.id,kind}),async r=>{x.textContent='Taklif yuborildi';const link=new URL(location.href);link.search='';link.hash='';link.searchParams.set('ustoz',r.id);const copy=document.createElement('button');copy.type='button';copy.className='mini';copy.textContent='Taklif havolasini nusxalash';copy.onclick=async()=>{try{await navigator.clipboard.writeText(link.href);toast('Havola nusxalandi.');}catch{prompt('Taklif havolasi',link.href);}};x.parentElement.append(copy);});};
       x.onclick=kind==='staff'?invite:()=>{if(!live(root,id)||!confirm((u.username||'O‘quvchi')+' '+g.name+' guruhiga qo‘shilsinmi?'))return;
         act(root,x,()=>api('/rest/v1/rpc/ustoz_member_add313','POST',{p_group:g.id,p_user:u.id}),r=>{
           if(!live(root,id))return;
           if(r.requires_invitation){status(root,'O‘quvchi oldin guruhdan chiqqan yoki taklifni rad etgan. Qayta qo‘shish uchun taklif yuboring.');x.textContent='Taklif yuborish';x.onclick=invite;return;}
           toast(r.already_member?'O‘quvchi allaqachon guruhda.':'O‘quvchi guruhga qo‘shildi.');back();
         });
       };
     });
   }catch(err){status(root,msg(err));}}
   b.onclick=run;input.onkeydown=ev=>{if(ev.key==='Enter')run();};
 }
 async function openGroup(groupId,back=groupsPage){
   const id=uid(),root=page('Guruh',back);
   try{const data=await rpc('overview');if(!live(root,id))return;
     const g=(data.groups||[]).find(x=>x.id===groupId),c=(data.centers||[]).find(x=>x.id===g?.center);
     if(!g||!c)throw Error('Guruh topilmadi yoki ruxsat yo‘q.');
     group(g,c,today(),'home',back);
   }catch(err){if(live(root,id))body(root).textContent=msg(err);}
 }
 async function group(g,c,day=today(),view='home',back=groupsPage){
   const home=()=>group(g,c,day,'home',back),students=()=>group(g,c,day,'students',back);
   const id=uid(),root=page(view==='home'?g.name:'O‘quvchilar',view==='home'?back:home);
   try{
     const [data,staffList]=await Promise.all([rpc('group_detail',{group:g.id,day}),view==='students'&&c.owner?rpc('staff_list',{center:c.id}):Promise.resolve([])]);
     if(!live(root,id))return;const members=data.members||[];
     if(view==='home'){
       body(root).innerHTML=menu('ustozStudents','O‘quvchilar',members.length+' nafar · guruh va davomat','👥')+
         menu('ustozLessons','Darslar va vazifalar','Vazifa berish va yuborilgan darslar','📚')+
         menu('ustozResults','Natijalar','Har bir o‘quvchining o‘zlashtirishi','📊');
       by(root,'ustozStudents').onclick=students;
       by(root,'ustozLessons').onclick=()=>w.DBCourse312.open({...g,taskHub:true},home,members,'assignments');
       by(root,'ustozResults').onclick=()=>w.DBCourse312.open({...g,taskHub:true},home,members,'learners');
       return;
     }
     body(root).innerHTML='<div class="mc"><div class="mh"><b>'+e(c.name)+'</b><span class="m">'+e(g.teacher||'Ustoz')+'</span></div><div class="sg"><div class="sc"><b>'+members.length+'</b><small>O‘quvchilar</small></div><div class="sc"><b>'+members.reduce((n,x)=>n+Number(x.completed||0),0)+'</b><small>Bajarilgan vazifalar</small></div></div>'+
       btn('ustozInvite','+ O‘quvchi qo‘shish')+btn('ustozRename','Guruh nomini tahrirlash')+
       (c.owner?'<label>Guruh ustozi<select id="ustozTeacher">'+staffList.map(u=>'<option value="'+e(u.id)+'" '+(u.id===g.teacher_id?'selected':'')+'>'+e(u.username||'Ustoz')+'</option>').join('')+'</select></label>'+btn('ustozTeacherSave','Ustozni biriktirish'):'')+'</div>'+
       '<div class="mc"><h3>Davomat va guruh reytingi</h3><label>Sana<input id="ustozDay" type="date" value="'+e(data.day)+'" max="'+today()+'"></label>'+
       (members.length?members.map((u,i)=>'<div class="ad-row"><div class="t"><b>'+ (i+1)+'. '+e(u.username||'O‘quvchi')+'</b><span>'+Number(u.completed)+' / '+Number(u.total)+' ✓</span></div><p class="m">Davomat: '+u.present+' / '+u.attendance_total+'</p><select data-attendance="'+i+'"><option value="">Belgilanmagan</option>'+[['present','Keldi'],['late','Kechikdi'],['absent','Kelmadi']].map(([k,v])=>'<option value="'+k+'" '+(u.attendance===k?'selected':'')+'>'+v+'</option>').join('')+'</select><button type="button" class="mini r" data-remove="'+i+'">Guruhdan chiqarish</button></div>').join(''):'<p class="m">O‘quvchilar hali qo‘shilmagan.</p>')+'</div>';
     by(root,'ustozInvite').onclick=()=>search(c,g,'student',students);
     by(root,'ustozRename').onclick=()=>{const name=prompt('Guruh nomi',g.name);if(name?.trim())act(root,by(root,'ustozRename'),()=>rpc('group_rename',{group:g.id,name:name.trim()}),groupsPage);};
     by(root,'ustozDay').onchange=ev=>{if(ev.target.value)group(g,c,ev.target.value,'students',back);};
     if(by(root,'ustozTeacherSave'))by(root,'ustozTeacherSave').onclick=()=>act(root,by(root,'ustozTeacherSave'),()=>rpc('group_teacher',{group:g.id,user:by(root,'ustozTeacher').value}),groupsPage);
     root.querySelectorAll('[data-attendance]').forEach(x=>x.onchange=()=>{if(!x.value){students();return;}act(root,x,()=>rpc('attendance',{group:g.id,user:members[+x.dataset.attendance].id,day:data.day,status:x.value}),students);});
     root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('O‘quvchi guruhdan chiqarilsinmi?'))act(root,b,()=>rpc('member_remove',{group:g.id,user:members[+b.dataset.remove].id}),students);});
   }catch(err){if(live(root,id))body(root).textContent=msg(err);}
 }
 function accountChanged(){
   const url=new URL(location.href);if(!uid()||!url.searchParams.has('ustoz'))return;
   url.searchParams.delete('ustoz');history.replaceState(history.state,'',url.href);setTimeout(()=>{if(uid())groupsPage();},300);
 }
 w.DBUstoz={open,openGroup,rpc,accountChanged};accountChanged();
})(window);
