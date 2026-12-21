/* Deutschbek Arena v276. Local practice never changes tokens or online ratings. */
(function(){
'use strict';
const root=()=>document.getElementById('view'), active=()=>!!user&&document.getElementById('t5').getAttribute('aria-current')==='true';
const E=esc, norm=x=>String(x??'').trim().toLocaleLowerCase('de').replace(/[’ʻ‘ʼ]/g,"'").replace(/\s+/g,' ');
const shuffle=a=>asakaShuffle(a), unique=(a,key)=>Array.from(new Map(a.map(x=>[key(x),x])).values());
const modes=[['test','📝','Test'],['reverse','🔄','Teskari tarjima'],['match','🧩','Moslashtirish'],['audio','🎧','Tinglab topish'],['write','✍️','Mustaqil yozish'],['article','📚','Artikllar'],['grammar','📖','Grammatika / bo‘sh joy'],['speed','⚡','Tezkor lug‘at']];
let cfg={level:'Asaka',chapter:1,selected:[],count:20,seconds:15}, timer, run, onlineTimer, room, busy=false, generation=0;
let c1Load, asakaMap, realtimeSocket, realtimeHeartbeat, realtimeRetry, realtimeUp=false, onlineDraft=null;
const key=()=> 'arena:v273:'+dictAccount();
function data(){const d=store.get(key())||{history:[],mistakes:{}};d.grammarMistakes=d.grammarMistakes||{};return d}
function save(d){store.set(key(),d)}
function clear(){clearInterval(timer);clearTimeout(onlineTimer);generation++;closeRealtime();run=null;busy=false;onlineDraft=null;stopPronunciation()}
window.arenaStop=clear;
function page(h){root().innerHTML='<section class="arena">'+h+'</section>';window.scrollTo(0,0)}
const btn=(id,label,alt=false)=>'<button type="button" class="btn '+(alt?'alt':'')+'" id="'+id+'">'+E(label)+'</button>';
const by=id=>document.getElementById(id);
const bind=(id,f)=>{if(by(id))by(id).onclick=f};
const back=()=>'<button type="button" class="back" id="arenaBack">‹ Arena</button>';
const title=(t)=>back()+'<h2>'+E(t)+'</h2>';
function lessons(){
 if(cfg.level==='Asaka'){asakaMap=asakaMap||asakaAllWords();return asakaGroups(cfg.chapter).map((x,i)=>({id:x.id,title:x.title,words:(x.words||[]).concat((x.review||[]).map(w=>asakaMap.get(w)).filter(Boolean)),questions:[],topic:i}));}
 const a=cfg.level==='C1'?(typeof c1Collection!=='undefined'&&c1Collection||[]):getMergedLessons(cfg.level);
 return a.map((x,i)=>x&&!isLocked(cfg.level,i)?{id:String(i),title:x.title,words:(x.words||[]).concat(x.must||[]),questions:[x.questions,x.ex,x.quiz].flatMap(q=>Array.isArray(q)?q:[]),topic:i}:null).filter(Boolean);
}
function selectedLessons(){return lessons().filter(x=>!cfg.selected.length||cfg.selected.includes(x.id))}
function words(){return unique(selectedLessons().flatMap(x=>x.words.map(w=>({de:w[0],uz:w[1],phon:w[2]||'',level:cfg.level}))).filter(w=>typeof w.de==='string'&&typeof w.uz==='string'&&w.de.trim()&&w.uz.trim()),w=>norm(w.de))}
function rank(n){return n>=5000?'Afsona':n>=2000?'Olmos':n>=1000?'Oltin':n>=500?'Kumush':'Bronza'}
function formSelect(id,options,val){return '<select id="'+id+'">'+options.map(([v,t])=>'<option value="'+E(v)+'" '+(String(v)===String(val)?'selected':'')+'>'+E(t)+'</option>').join('')+'</select>'}
function menu(){
 clear(); room=null;
 if(!active())return;
 let a=lessons(), w=words(),d=data(),best=Math.max(0,...d.history.map(x=>x.score||0));
 page('<div class="ar-hero"><div class="ar-kicker">DEUTSCHBEK</div><h2>⚔️ Arena</h2><p>Bilimingizni sinang va bellashing.</p><div class="ar-stats"><span>Shaxsiy rekord <b>'+best+'</b></span><span>Xatolar <b>'+(Object.keys(d.mistakes).length+Object.keys(d.grammarMistakes).length)+'</b></span></div></div>'+
 '<div class="card"><h3>Kursni tanlang</h3><div class="ar-levels">'+['A1','A2','B1','B2','C1','Asaka'].map(l=>'<button class="ar-choice '+(cfg.level===l?'sel':'')+'" data-ar-level="'+l+'">'+l+(l==='Asaka'?' kurs':'')+'</button>').join('')+'</div>'+
 (cfg.level==='Asaka'?'<label>Kapitel '+formSelect('arChapter',Array.from({length:8},(_,i)=>[i+1,'Kapitel '+(i+1)]),cfg.chapter)+'</label>':'')+
 '<details><summary>Mashqlar va darslar · '+(cfg.selected.length||'Barchasi')+'</summary><div class="ar-ex"><button class="back" id="arAll">Barchasini tanlash</button>'+a.map(x=>'<label><input type="checkbox" data-ar-ex="'+E(x.id)+'" '+(cfg.selected.includes(x.id)?'checked':'')+'> '+E(x.id)+' · '+E(x.title||'')+' ('+x.words.length+')</label>').join('')+'</div></details>'+
 '<p class="m">'+w.length+' ta takrorsiz so‘z · '+a.length+' ta ochiq dars/mashq</p><div class="ar-settings"><label>Savollar '+formSelect('arCount',[10,15,20,30,50].map(x=>[x,x]),cfg.count)+'</label><label>Vaqt '+formSelect('arSeconds',[10,15,20,30].map(x=>[x,x+' s']),cfg.seconds)+'</label></div>'+(!a.length?'<p class="m">Ochiq dars mavjud emas yoki yuklanmoqda.</p>':'')+'</div>'+
 (isCloud()?btn('arResume','↻ Faol turnirga qaytish',true):'')+'<h3>👤 Yakka tartibda</h3><div class="ar-grid">'+modes.map(m=>'<button class="ar-tile" data-ar-mode="'+m[0]+'"><i>'+m[1]+'</i><b>'+m[2]+'</b></button>').join('')+'</div><h3>👥 Jamoaviy</h3><div class="ar-grid">'+[['online','🏆','Onlayn turnir'],['race','🏁','Jamoaviy poyga'],['duel','⚔️','1 ga 1 jang'],['events','📅','Kunlik va haftalik']].map(m=>'<button class="ar-tile" data-ar-action="'+m[0]+'"><i>'+m[1]+'</i><b>'+m[2]+'</b></button>').join('')+'</div><h3>Natijalar</h3><div class="ar-grid">'+[['ranking','📊','Reyting'],['history','📜','Natijalar tarixi'],['mistakes','🔁','Xatolarim'],['achievements','🏅','Unvonlar']].map(m=>'<button class="ar-tile" data-ar-action="'+m[0]+'"><i>'+m[1]+'</i><b>'+m[2]+'</b></button>').join('')+'</div><p class="m">Mahalliy mashq ballari onlayn reyting va tokenlarga qo‘shilmaydi.</p>');
 root().querySelectorAll('[data-ar-level]').forEach(b=>b.onclick=()=>{cfg.level=b.dataset.arLevel;cfg.selected=[];menu();if(cfg.level==='C1'&&!(typeof c1Collection!=='undefined'&&c1Collection)){if(!c1Load)c1Load=fetch('./course/c1-lesen.json?v=253').then(r=>{if(!r.ok)throw Error('C1');return r.json()}).then(a=>{if(!Array.isArray(a)||a.length!==70)throw Error('C1');window.c1Collection=a}).finally(()=>c1Load=null);c1Load.then(()=>{if(active()&&cfg.level==='C1'&&by('arCount'))menu()}).catch(()=>toast('C1 yuklanmadi. Internetni tekshiring.'))}});
 if(by('arChapter'))by('arChapter').onchange=e=>{cfg.chapter=+e.target.value;cfg.selected=[];menu()};
 by('arCount').onchange=e=>cfg.count=+e.target.value;by('arSeconds').onchange=e=>cfg.seconds=+e.target.value;
 root().querySelectorAll('[data-ar-ex]').forEach(b=>b.onchange=()=>{cfg.selected=Array.from(root().querySelectorAll('[data-ar-ex]:checked')).map(x=>x.dataset.arEx);menu();root().querySelector('details').open=true});bind('arAll',()=>{cfg.selected=[];menu()});
 bind('arResume',resumeOnline);
 root().querySelectorAll('[data-ar-mode]').forEach(b=>b.onclick=()=>start(b.dataset.arMode));
 root().querySelectorAll('[data-ar-action]').forEach(b=>b.onclick=()=>({race:raceSetup,online:()=>onlineSetup(false),duel:()=>onlineSetup(true),events:events,ranking:ranking,history:history,mistakes:mistakes,achievements:achievements}[b.dataset.arAction])());
}
function bank(mode,pool=words()){
 if(mode==='grammar')return unique(selectedLessons().flatMap(x=>x.questions).map(q=>{
  const prompt=Array.isArray(q)?q[0]:q?.q;
  const raw=Array.isArray(q)?(Array.isArray(q[1])?q[1]:q.slice(1)):q?.o;
  if(typeof prompt!=='string'||!prompt.trim()||!Array.isArray(raw)||typeof raw[0]!=='string'||!raw[0].trim())return null;
  const choices=unique(raw.filter(o=>typeof o==='string'&&o.trim()),norm);
  return choices.length>=2?{prompt,answer:raw[0],options:shuffle(choices),mode}:null;
 }).filter(Boolean),q=>norm(q.prompt));
 let list=mode==='article'?pool.filter(w=>/^(der|die|das)\s/i.test(w.de)):pool;
 return shuffle(list).map(w=>{
 let kind=mode==='speed'||mode==='match'?'test':mode, reverse=kind==='reverse'||kind==='write',article=kind==='article';
 let answer=article?w.de.split(' ')[0].toLowerCase():reverse?w.de:w.uz;
 let options=article?['der','die','das']:kind==='write'?[]:shuffle([answer,...shuffle(unique(pool.filter(v=>norm(v.de)!==norm(w.de)).map(v=>reverse?v.de:v.uz).filter(v=>norm(v)!==norm(answer)),norm)).slice(0,3)]);
 return {word:w,prompt:article?w.de.replace(/^\S+\s/,''):reverse?w.uz:kind==='audio'?'Audioni tinglang':w.de,answer,options,mode:kind};
 }).filter(q=>q.mode==='write'||q.options.length>=2);
}
function points(correct,ms,seconds){return correct&&ms<seconds*1000?Math.max(1,Math.round(50*(1-ms/(seconds*1000)))):0}
function start(mode,pool){if(mode==='match')return matching(pool||words());return startQuestions(mode,bank(mode,pool))}
function startQuestions(mode,q){if(!q.length){toast('Bu tanlovda savollar yetarli emas.');return}if(q.length<cfg.count&&!confirm('Faqat '+q.length+' ta savol mavjud. Davom etamizmi?'))return;clear();run={mode,qs:q.slice(0,cfg.count),i:0,score:0,correct:0,ms:0,wrong:[],account:key(),seconds:mode==='speed'?10:cfg.seconds};question()}
function question(){
 if(!active()||!run||run.account!==key())return clear();
 const r=run;if(r.i>=r.qs.length)return finish();const q=r.qs[r.i],start=performance.now();let answered=false;
 page(title('⚔️ Yakka mashq')+'<div class="ar-stats"><span>Savol '+(r.i+1)+' / '+r.qs.length+'</span><b>'+r.score+' ball</b></div><progress id="arTime" max="'+r.seconds*1000+'" value="'+r.seconds*1000+'"></progress><p id="arClock" class="m" aria-live="off">'+r.seconds+' s</p><div class="card ar-question"><h2>'+E(q.prompt)+'</h2>'+(q.word&&q.word.phon&&q.mode==='test'?'<em class="asaka-pron">'+E(q.word.phon)+'</em>':'')+(q.word&&['test','audio'].includes(q.mode)?btn('arAudio','🔊 Eshitish',true):'')+'</div>'+
 (q.mode==='write'?'<form id="arWrite"><input id="arInput" autocomplete="off" required placeholder="Nemischa yozing"><button class="btn" type="submit">Javob berish</button></form>':q.options.map((o,i)=>'<button type="button" class="btn alt ar-answer" data-answer="'+i+'">'+E(o)+'</button>').join(''))+'<div id="arFeedback" aria-live="polite"></div>');
 bind('arenaBack',menu);bind('arAudio',()=>asakaSpeak(q.word.de));
 function answer(v){if(answered||run!==r)return;answered=true;clearInterval(timer);const ms=Math.min(r.seconds*1000,performance.now()-start),good=norm(v)===norm(q.answer)&&ms<r.seconds*1000,p=points(good,ms,r.seconds);r.score+=p;r.ms+=ms;if(good)r.correct++;else r.wrong.push(q);
 root().querySelectorAll('.ar-answer,#arInput,#arWrite button').forEach(b=>b.disabled=true);
 by('arFeedback').innerHTML='<div class="card"><b>'+(good?'✓ To‘g‘ri! +'+p+' ball':'✗ To‘g‘ri javob: '+E(q.answer))+'</b>'+btn('arNext','Keyingi')+'</div>';bind('arNext',()=>{r.i++;question()})}
 root().querySelectorAll('.ar-answer').forEach(b=>b.onclick=()=>answer(q.options[+b.dataset.answer]));
 if(by('arWrite'))by('arWrite').onsubmit=e=>{e.preventDefault();answer(by('arInput').value)};
 timer=setInterval(()=>{if(!active()||run!==r||!by('arTime'))return clear();let left=Math.max(0,r.seconds*1000-(performance.now()-start));by('arTime').value=left;by('arClock').textContent=Math.ceil(left/1000)+' s';if(!left)answer('')},100);
}
function finish(){const r=run;clearInterval(timer);if(!r||r.account!==key())return menu();const d=data();d.history.unshift({date:Date.now(),mode:r.mode,score:r.score,correct:r.correct,total:r.qs.length,ms:r.ms});d.history=d.history.slice(0,100);r.qs.forEach(q=>{if(q.word&&!r.wrong.includes(q)&&d.mistakes[norm(q.word.de)]){let m=d.mistakes[norm(q.word.de)];m.stage=(m.stage||0)+1;if(m.stage>=3)delete d.mistakes[norm(q.word.de)];else m.due=Date.now()+86400000*m.stage}});r.wrong.forEach(q=>{if(q.word)d.mistakes[norm(q.word.de)]={...q.word,due:Date.now(),stage:0};else if(q.mode==='grammar')d.grammarMistakes[norm(q.prompt)]={...q,due:Date.now(),stage:0}});r.qs.forEach(q=>{if(q.mode==='grammar'&&!r.wrong.includes(q)){const k=norm(q.prompt),m=d.grammarMistakes[k];if(m){m.stage=(m.stage||0)+1;if(m.stage>=3)delete d.grammarMistakes[k];else m.due=Date.now()+86400000*m.stage}}});save(d);run=null;
 page(title('🏆 Natija')+'<div class="ar-hero"><h2>'+r.score+' ball</h2><p>'+r.correct+' / '+r.qs.length+' to‘g‘ri · '+(r.ms/r.qs.length/1000).toFixed(1)+' s o‘rtacha</p></div><h3>Xatolar</h3>'+r.wrong.map(q=>'<div class="card">'+E(q.word?.de||q.prompt)+' — '+E(q.answer)+'</div>').join('')+btn('arAgain','Qayta mashq'));bind('arenaBack',menu);bind('arAgain',()=>start(r.mode))}
function history(){clear();page(title('📜 Mahalliy tarix')+(data().history.map(x=>'<div class="card"><b>'+E(new Date(x.date).toLocaleString('uz-UZ'))+'</b><p>'+E(x.mode)+' · '+x.score+' ball · '+x.correct+'/'+x.total+'</p></div>').join('')||'<p>Hali natija yo‘q.</p>')+btn('arOnlineHistory','Onlayn tarix',true));bind('arenaBack',menu);bind('arOnlineHistory',onlineHistory)}
function mistakes(){clear();let d=data(),m=Object.values(d.mistakes),g=Object.values(d.grammarMistakes),due=m.filter(x=>x.due<=Date.now()),gdue=g.filter(x=>x.due<=Date.now());page(title('🔁 Xatolarim')+'<p>'+m.length+' ta so‘z · '+due.length+' ta takrorlash vaqti kelgan</p>'+m.map(w=>'<div class="card"><b>'+E(w.de)+'</b><p>'+E(w.uz)+'</p></div>').join('')+(m.length?btn('arReview','So‘zlarni takrorlash'):'')+'<h3>Grammatika xatolari · '+g.length+'</h3>'+g.map(q=>'<div class="card"><b>'+E(q.prompt)+'</b><p>'+E(q.answer)+'</p></div>').join('')+(g.length?btn('arGrammarReview','Grammatikani takrorlash'):'')+(isCloud()?btn('arOnlineMistakes','Onlayn turnirlardagi xatolar',true):''));bind('arenaBack',menu);bind('arReview',()=>start('test',due.length?due:m));bind('arGrammarReview',()=>startQuestions('grammar',shuffle(gdue.length?gdue:g).map(q=>({...q,options:shuffle(q.options)}))));bind('arOnlineMistakes',onlineMistakes)}

function achievements(){clear();page(title('🏅 Arena unvonlari')+[['Bronza','0–499'],['Kumush','500–999'],['Oltin','1000–1999'],['Olmos','2000–4999'],['Afsona','5000+']].map(x=>'<div class="card"><b>'+x[0]+'</b><p>'+x[1]+' onlayn Arena balli</p></div>').join('')+btn('arRating','Reyting'));bind('arenaBack',menu);bind('arRating',ranking)}

function matching(pool){
 let list=shuffle(unique(unique(pool,w=>norm(w.de)),w=>norm(w.uz))).slice(0,cfg.count);
 if(list.length<2){toast('Kamida 2 ta so‘z kerak.');return}
 if(list.length<cfg.count&&!confirm('Faqat '+list.length+' ta juftlik mavjud. Davom etamizmi?'))return;
 clear();let offset=0,score=0,wrong=[],correct=0,started=Date.now(),account=key(),chosen=null;
 function show(){
 let set=list.slice(offset,offset+Math.min(5,list.length-offset)), done=new Set(), order=shuffle(set.map((_,i)=>i));chosen=null;
 page(title('🧩 Moslashtirish')+'<p>'+offset+' / '+list.length+' · '+score+' ball</p><div class="ar-race"><div>'+set.map((w,i)=>'<button class="btn alt ar-mde" data-i="'+i+'">'+E(w.de)+'</button>').join('')+'</div><div>'+order.map(i=>'<button class="btn alt ar-muz" data-i="'+i+'">'+E(set[i].uz)+'</button>').join('')+'</div></div><p id="arMatchFeedback" role="status"></p>');
 bind('arenaBack',menu);
 root().querySelectorAll('.ar-mde').forEach(b=>b.onclick=()=>{chosen=+b.dataset.i;root().querySelectorAll('.ar-mde').forEach(z=>z.classList.toggle('sel',z===b))});
 root().querySelectorAll('.ar-muz').forEach(b=>b.onclick=()=>{if(chosen===null||done.has(chosen))return;let i=chosen;chosen=null;root().querySelectorAll('.ar-mde').forEach(z=>z.classList.remove('sel'));if(+b.dataset.i!==i){wrong.push(set[i]);by('arMatchFeedback').textContent='Qayta urinib ko‘ring';return}done.add(i);score+=50;if(!wrong.includes(set[i]))correct++;b.disabled=true;root().querySelector('.ar-mde[data-i="'+i+'"]').disabled=true;by('arMatchFeedback').textContent='✓ To‘g‘ri';if(done.size===set.length){offset+=set.length;if(offset<list.length)show();else{if(key()!==account)return menu();let d=data();d.history.unshift({date:Date.now(),mode:'match',score,correct,total:list.length,ms:Date.now()-started});d.history=d.history.slice(0,100);wrong.forEach(w=>d.mistakes[norm(w.de)]={...w,due:Date.now(),stage:0});save(d);page(title('🏆 Moslashtirish natijasi')+'<div class="ar-hero"><h2>'+score+' ball</h2><p>'+correct+' / '+list.length+' birinchi urinishda</p></div>'+btn('arAgain','Qayta mashq'));bind('arenaBack',menu);bind('arAgain',()=>matching(pool))}}});
 }show()
}

function raceSetup(){clear();page(title('🏁 Bir ekranda poyga')+'<div class="card"><label>O‘yinchilar '+formSelect('arPlayers',[[2,2],[3,3],[4,4]],2)+'</label><label>Davomiylik '+formSelect('arMinutes',[[3,'3 daqiqa'],[5,'5 daqiqa'],[6,'6 daqiqa']],3)+'</label></div>'+btn('arRaceStart','Boshlash'));bind('arenaBack',menu);bind('arRaceStart',()=>race(+by('arPlayers').value,+by('arMinutes').value))}
function race(n,min){const q=bank('test');if(q.length<n){toast('So‘zlar yetarli emas.');return}clear();const ps=Array.from({length:n},(_,i)=>({i,score:0,pos:0,qs:shuffle(q)})),end=Date.now()+min*60000;
 page(title('🏁 Jamoaviy poyga')+'<h3 id="arRaceClock"></h3><div class="ar-race">'+ps.map((p,i)=>'<div class="card ar-player" id="arP'+i+'"></div>').join('')+'</div>');bind('arenaBack',menu);
 function render(p){const el=by('arP'+p.i),x=p.qs[p.pos];if(!el)return;el.innerHTML='<b>'+(p.i+1)+'-o‘yinchi · '+p.score+' ball</b>'+(x?'<h3>'+E(x.prompt)+'</h3>'+x.options.map((o,i)=>'<button class="btn alt" data-i="'+i+'">'+E(o)+'</button>').join(''):'<p>Bank tugadi.</p>');el.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(Date.now()>=end)return;if(norm(x.options[+b.dataset.i])===norm(x.answer))p.score+=50;p.pos++;render(p);if(ps.every(z=>z.pos>=z.qs.length))done()})}
 function done(){clearInterval(timer);page(title('🏆 Poyga natijasi')+ps.slice().sort((a,b)=>b.score-a.score).map((p,i)=>'<div class="card"><b>'+['🥇','🥈','🥉','4.'][i]+' '+(p.i+1)+'-o‘yinchi</b> · '+p.score+' ball</div>').join('')+'<p class="m">Mahalliy o‘yin, umumiy reytingga ta’sir qilmaydi.</p>');bind('arenaBack',menu)}
 ps.forEach(render);function tick(){if(!active()||!by('arRaceClock'))return clear();let s=Math.max(0,Math.ceil((end-Date.now())/1000));by('arRaceClock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(!s)done()}timer=setInterval(tick,250);tick()
}
// Online: server-authoritative RPC, Realtime signal subscription and polling fallback.
function rpc(name,args={}){return api('/rest/v1/rpc/arena_'+name,'POST',args)}
function error(e){return /PGRST202|schema cache|Could not find|does not exist/i.test(String(e?.message||e))?'Arena serveri yangilanmoqda. Birozdan so‘ng qayta urinib ko‘ring.':String(e?.message||'Internet yoki server xatosi.')}
function need(){if(!isCloud()){page(title('Onlayn Arena')+'<div class="card">Onlayn ishtirok uchun elektron pochta orqali hisobingizga kiring.</div>');bind('arenaBack',menu);return false}return true}
const onlineModes=[['mixed','Aralash savollar'],['test','Nemischa → o‘zbekcha'],['reverse','O‘zbekcha → nemischa'],['audio','Tinglab topish'],['write','Mustaqil yozish'],['article','Artikllar'],['cloze','Bo‘sh joyni to‘ldirish'],['match','Juftliklarni moslashtirish'],['grammar','Grammatika / dars savollari']];
async function resumeOnline(){clear();if(!need())return;const token=generation;try{let r=await rpc('resume');if(!active()||generation!==token)return;if(r&&r.id){room=r;watch()}else{toast('Faol xona mavjud emas.');onlineSetup(false)}}catch(e){if(active()&&generation===token)toast(error(e))}}
function onlineSetup(duel){clear();if(!need())return;page(title(duel?'⚔️ 1 ga 1 jang':'🏆 Onlayn turnir')+'<div class="card"><p>'+E(cfg.level)+' · '+(cfg.level==='Asaka'?'Kapitel '+cfg.chapter:'ochiq darslar')+' · '+cfg.count+' savol · '+cfg.seconds+' s</p><label>Savol turi '+formSelect('arMode',onlineModes,'mixed')+'</label><label>Ishtirokchilar '+formSelect('arCapacity',(duel?[2]:[2,5,10,20,50]).map(x=>[x,x]),duel?2:10)+'</label><label>Xona '+formSelect('arPrivacy',[['private','Yopiq'],['public','Ochiq']],'private')+'</label>'+btn('arCreate','Xona yaratish')+'</div><div class="card"><label>Xona kodi <input id="arCode" maxlength="32" placeholder="Xona kodi"></label>'+btn('arJoin','Qo‘shilish')+'</div>'+btn('arOpen','Ochiq xonalar',true)+btn('arResume','↻ Faol turnirga qaytish',true)+'<p id="arStatus" class="m" role="status"></p><div id="arRooms"></div>');bind('arenaBack',menu);bind('arResume',resumeOnline);
 const token=generation;async function action(fn){if(busy)return;busy=true;try{let r=await fn();if(active()&&generation===token){room=r;watch()}}catch(e){if(by('arStatus'))by('arStatus').textContent=error(e)}finally{busy=false}}
 bind('arCreate',()=>action(()=>rpc('create_v2',{p_level:cfg.level,p_chapter:cfg.level==='Asaka'?cfg.chapter:0,p_topics:selectedLessons().map(x=>x.id),p_count:cfg.count,p_seconds:cfg.seconds,p_capacity:+by('arCapacity').value,p_public:by('arPrivacy').value==='public',p_mode:by('arMode').value})));
 bind('arJoin',()=>action(()=>rpc('join',{p_code:by('arCode').value.trim().toLowerCase()})));
 bind('arOpen',async()=>{try{let rows=await rpc('list');if(!by('arRooms')||generation!==token)return;by('arRooms').innerHTML=rows.map((x,i)=>'<button class="btn alt" data-room="'+i+'">'+E(x.level)+' · '+x.members+'/'+x.capacity+' · '+E(x.mode||'test')+(x.event_at?' · '+E(new Date(x.event_at).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'})):'')+'</button>').join('')||'<p>Ochiq xona yo‘q.</p>';by('arRooms').querySelectorAll('button').forEach(b=>b.onclick=()=>action(()=>rpc('join',{p_code:rows[+b.dataset.room].code}))) }catch(e){if(by('arStatus'))by('arStatus').textContent=error(e)}});
 const invite=new URL(location.href).searchParams.get('arena');if(invite)by('arCode').value=invite;
}
function closeRealtime(){clearInterval(realtimeHeartbeat);clearTimeout(realtimeRetry);realtimeUp=false;if(realtimeSocket){let ws=realtimeSocket;realtimeSocket=null;try{ws.close()}catch(e){}}}
function realtime(id,token,onSignal){
 const valid=()=>active()&&generation===token&&room;
 function reconnect(){if(valid())realtimeRetry=setTimeout(connect,3000)}
 async function connect(){if(!valid()||typeof WebSocket==='undefined')return;try{
  const jwt=await sbToken();if(!valid())return;
  const url=new URL(SB_URL);url.protocol='wss:';url.pathname='/realtime/v1/websocket';url.search=new URLSearchParams({apikey:SB_KEY,vsn:'1.0.0'}).toString();
  const ws=new WebSocket(url.href);realtimeSocket=ws;let seq=0,topic='realtime:arena-'+id,joinRef='1',lastJwt=jwt;
  function emit(t,event,payload,join){if(ws.readyState===1)ws.send(JSON.stringify({topic:t,event,payload,ref:String(++seq),join_ref:join}))}
  ws.onopen=()=>{if(!valid()){ws.close();return}emit(topic,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[{event:'*',schema:'public',table:'arena_signal',filter:'room=eq.'+id}],private:false},access_token:jwt},joinRef);
   realtimeHeartbeat=setInterval(async()=>{if(!valid()||ws!==realtimeSocket)return;emit('phoenix','heartbeat',{},null);try{const t=await sbToken();if(valid()&&ws===realtimeSocket&&t!==lastJwt){lastJwt=t;emit(topic,'access_token',{access_token:t},joinRef)}}catch(e){ws.close()}},20000);
  };
  ws.onmessage=e=>{if(!valid()||ws!==realtimeSocket)return;try{const m=JSON.parse(e.data);if(m.topic!==topic)return;
   if(m.event==='phx_reply'&&m.ref===joinRef){realtimeUp=m.payload?.status==='ok';if(!realtimeUp)ws.close();else onSignal()}
   if(m.event==='postgres_changes')onSignal();
   if(m.event==='phx_error'||m.event==='phx_close')ws.close();
  }catch(e){}};
  ws.onerror=()=>{try{ws.close()}catch(e){}};
  ws.onclose=()=>{if(ws!==realtimeSocket)return;realtimeSocket=null;clearInterval(realtimeHeartbeat);realtimeUp=false;reconnect()};
 }catch(e){reconnect()}}
 connect();
}
let lastRender='';
function watch(){const id=room.id||room,token=++generation;lastRender='';onlineDraft=null;let inflight=false,pending=false,done=false;
 function valid(){return active()&&generation===token&&!done}
 async function tick(){if(!valid())return;if(inflight){pending=true;return}clearTimeout(onlineTimer);inflight=true;let state;try{state=await rpc('state',{p_room:id});if(!valid())return;renderOnline(state,id,token,tick);if(['finished','cancelled'].includes(state.status)){done=true;closeRealtime();return}}
 catch(e){if(valid()){let el=by('arNet');if(el)el.textContent=error(e);else{page(title('Onlayn Arena')+'<p id="arNet">'+E(error(e))+'</p>');bind('arenaBack',menu)}}}
 finally{inflight=false;if(valid()){let quick=pending;pending=false;onlineTimer=setTimeout(tick,quick?0:(state?.status==='lobby'&&realtimeUp?3000:1000))}}}
 realtime(id,token,()=>{if(valid())tick()});tick()
}
function renderOnline(s,id,token,refresh){
 const questionKey=id+':'+s.index;
 if(onlineDraft?.key!==questionKey)onlineDraft={key:questionKey,text:'',choices:[]};
 const clockText=s.index<0?'Tayyorlaning · '+Math.max(0,Math.ceil(s.remaining_ms/1000))+' s':Math.max(0,Math.ceil(s.remaining_ms/1000))+' s';
 const netText=realtimeUp?'● Realtime ulangan':'↻ Server bilan sinxronlash';
 const signature=JSON.stringify([s.status,s.index,s.members,s.answered,s.question,s.results,s.host,s.event_at]);
 if(signature===lastRender){if(by('arServerClock'))by('arServerClock').textContent=clockText;if(by('arNet'))by('arNet').textContent=netText;return}lastRender=signature;
 const members=(s.members||[]).map((m,i)=>'<div class="ar-line"><span>'+(i+1)+'. '+E(m.name)+'</span><b>'+m.score+' ball</b></div>').join('');
 let h=title('🏆 Onlayn Arena')+'<p id="arNet" role="status" class="m">'+netText+'</p>';
 if(s.status==='lobby')h+='<div class="ar-hero"><p>Xona kodi</p><h2>'+E(s.code)+'</h2>'+btn('arShare','Taklif havolasini nusxalash')+'</div><h3>Ishtirokchilar</h3>'+members+(s.event_at?'<div class="card"><b>Rejalashtirilgan musobaqa</b><p>'+E(new Date(s.event_at).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'}))+' · Toshkent vaqti</p><p>Kamida 2 kishi bo‘lsa, server avtomatik boshlaydi.</p></div>':s.host?btn('arLaunch','Musobaqani boshlash'):'<p>Xona egasi boshlashini kuting.</p>');
 else if(s.status==='finished')h+='<h2>🏆 Yakuniy natija</h2><div class="ar-grid">'+(s.results||[]).slice(0,3).map((x,i)=>'<div class="card"><h3>'+['🥇','🥈','🥉'][i]+' '+E(x.name)+'</h3><b>'+x.score+' ball</b></div>').join('')+'</div>'+members+'<div class="card">'+(s.results||[]).map(x=>'<p>'+E(x.name)+' · '+x.correct+' to‘g‘ri · '+x.wrong+' xato · '+(x.avg_ms/1000).toFixed(1)+' s</p>').join('')+'</div><h3>Xato javoblar</h3>'+(s.mistakes||[]).map(x=>'<div class="card">'+E(x.prompt)+' — '+E(x.answer)+'</div>').join('');
 else if(s.status==='cancelled')h+='<p>Xona bekor qilindi (ishtirokchilar yetarli emas yoki xona muddati tugadi).</p>';
 else {
  const q=s.question;h+='<div class="ar-stats"><b>Savol '+Math.max(0,s.index+1)+' / '+s.count+'</b><b id="arServerClock">'+clockText+'</b></div><div class="card ar-question"><p class="m">'+E(onlineModes.find(x=>x[0]===q?.kind)?.[1]||'')+'</p><h2>'+E(q?.prompt||'Tayyorlaning')+'</h2>'+(q?.audio?btn('arOnlineAudio','🔊 Audioni tinglash',true):'')+'</div>';
  if(s.answered)h+='<p>Javob qabul qilindi. Keyingi savolni kuting.</p>';
  else if(q?.kind==='write')h+='<form id="arOnlineForm"><input id="arOnlineText" maxlength="500" required autocomplete="off" placeholder="Nemischa so‘zni yozing" value="'+E(onlineDraft.text)+'"><button class="btn" type="submit">Javob berish</button></form>';
  else if(q?.kind==='match')h+='<form id="arOnlineForm">'+(q.pairs||[]).map((w,i)=>'<label>'+E(w)+formSelect('arPair'+i,[['','Tarjimani tanlang'],...q.options.map((o,j)=>[String(j),o])],onlineDraft.choices[i]??'')+'</label>').join('')+'<button class="btn" type="submit">Javob berish</button></form>';
  else h+=(q?.options||[]).map((o,i)=>'<button class="btn alt ar-online-answer" data-i="'+i+'">'+E(o)+'</button>').join('');
  h+='<h3>Jonli reyting</h3>'+members;
 }
 page(h+btn('arLeave',s.status==='finished'||s.status==='cancelled'?'Arena bosh sahifasi':'Xonadan chiqish',true));bind('arenaBack',menu);
 async function send(name,args){if(busy)return;busy=true;try{await rpc(name,args);if(active()&&generation===token){lastRender='';refresh()}}catch(e){if(active()&&generation===token&&by('arNet'))by('arNet').textContent=error(e)}finally{busy=false}}
 bind('arLaunch',()=>send('start',{p_room:id}));bind('arShare',async()=>{let u=new URL(location.href);u.searchParams.set('arena',s.code);try{await navigator.clipboard.writeText(u.href);toast('Havola nusxalandi')}catch(e){prompt('Taklif havolasi',u.href)}});
 bind('arLeave',async()=>{if(s.status==='lobby'||s.status==='running'){try{await rpc('leave',{p_room:id})}catch(e){if(by('arNet'))by('arNet').textContent=error(e);return}}menu()});
 bind('arOnlineAudio',()=>asakaSpeak(s.question.audio));
 if(by('arOnlineText'))by('arOnlineText').oninput=e=>onlineDraft.text=e.target.value;
 (s.question?.pairs||[]).forEach((w,i)=>{if(by('arPair'+i))by('arPair'+i).onchange=e=>onlineDraft.choices[i]=e.target.value});
 if(by('arOnlineForm'))by('arOnlineForm').onsubmit=e=>{e.preventDefault();let response=onlineDraft.text;if(s.question?.kind==='match'){const c=s.question.pairs.map((_,i)=>by('arPair'+i).value);if(c.some(x=>x==='')||new Set(c).size!==c.length){toast('Har bir so‘zga alohida tarjima tanlang.');return}response=c.join(',')}send('answer_text',{p_room:id,p_index:s.index,p_response:response})};
 root().querySelectorAll('.ar-online-answer').forEach(b=>b.onclick=()=>send('answer',{p_room:id,p_index:s.index,p_answer:+b.dataset.i}));
}
async function onlineMistakes(){clear();if(!need())return;const token=generation;page(title('🔁 Onlayn xatolar')+'<p id="arStatus">Yuklanmoqda…</p><div id="arMistakeRows"></div>');bind('arenaBack',mistakes);
 try{const rows=await rpc('mistakes');if(!active()||generation!==token)return;const pool=unique(rows.flatMap(x=>x.source_words||[]).filter(w=>w.de&&w.uz),w=>norm(w.de));by('arStatus').textContent=rows.length?rows.length+' ta oxirgi xato · '+pool.length+' ta takrorlanadigan so‘z':'Hali onlayn xato yo‘q.';
 by('arMistakeRows').innerHTML=(pool.length?btn('arReviewOnline','Xato so‘zlarni takrorlash'):'')+rows.map(x=>'<div class="card"><b>'+E(x.prompt)+'</b><p>'+E(x.answer||'')+'</p></div>').join('');
 bind('arReviewOnline',()=>start('test',pool));
 }catch(e){if(by('arStatus'))by('arStatus').textContent=error(e)}
}
function ranking(){clear();if(!need())return;page(title('📊 Onlayn reyting')+formSelect('arPeriod',[['all','Umumiy'],['day','Kunlik'],['week','Haftalik'],['month','Oylik']],'all')+'<div id="arRank"></div>');bind('arenaBack',menu);async function load(){const p=by('arPeriod').value;try{let rows=await rpc('ranking',{p_period:p});if(by('arRank')&&by('arPeriod').value===p)by('arRank').innerHTML=rows.map((x,i)=>'<div class="card"><b>'+(i+1)+'. '+E(x.name)+'</b> · '+x.score+' ball · '+rank(x.score)+'</div>').join('')||'<p>Hali reyting yo‘q.</p>'}catch(e){if(by('arRank'))by('arRank').textContent=error(e)}}by('arPeriod').onchange=load;load()}
function onlineHistory(){clear();if(!need())return;page(title('📜 Onlayn tarix')+'<div id="arOnlineHist">Yuklanmoqda…</div>');bind('arenaBack',menu);rpc('history').then(a=>{if(by('arOnlineHist'))by('arOnlineHist').innerHTML=a.map(x=>'<div class="card">'+E(x.level)+' · '+E(new Date(x.finished_at).toLocaleString('uz-UZ'))+' · '+x.score+' ball</div>').join('')||'<p>Hali natija yo‘q.</p>'}).catch(e=>{if(by('arOnlineHist'))by('arOnlineHist').textContent=error(e)})}
function events(){clear();if(!need())return;page(title('📅 Kunlik va haftalik')+'<div class="card"><h3>🌅 Kunlik turnir</h3><p>Har kuni Toshkent vaqti bilan 19:00 · Asaka Kapitel 1 · 20 savol · 15 s</p>'+btn('arDaily','Kunlik turnirga yozilish')+'</div><div class="card"><h3>🏆 Haftalik turnir</h3><p>Har yakshanba Toshkent vaqti bilan 20:00 · Asaka Kapitel 1 · 30 savol · 15 s</p>'+btn('arWeekly','Haftalik turnirga yozilish')+'</div><p class="m">Kamida 2 ishtirokchi. Xona belgilangan vaqtda avtomatik boshlanadi.</p><p id="arStatus" role="status"></p>'+btn('arEventRank','Reytingni ko‘rish',true));bind('arenaBack',menu);bind('arEventRank',ranking);const token=generation;async function join(kind){if(busy)return;busy=true;try{let r=await rpc('event',{p_kind:kind});if(active()&&generation===token){room=r;watch()}}catch(e){if(by('arStatus'))by('arStatus').textContent=error(e)}finally{busy=false}}bind('arDaily',()=>join('daily'));bind('arWeekly',()=>join('weekly'))}
window.arenaHome=menu;window.arenaInvite=()=>{if(user&&new URL(location.href).searchParams.has('arena')){setTab(5);onlineSetup(false);return true}return false};
if(user)window.arenaInvite();
})();