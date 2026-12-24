/* Deutschbek — C1 Historische Geschichten. Independent educational reading drafts. */
(function(){
  'use strict';
  const BASE='./course/c1-history/';
  const VERSION='1';
  let catalog=null,catalogPending=null,cache=new Map(),pending=new Map();
  let filter='',query='',readingId=null,generation=0,ttsId=0,observer=null;
  const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el=id=>document.getElementById(id);
  const view=()=>el('view');
  const key=()=> 'c1-history:v1:'+JSON.stringify([window.user&&window.user.type||'guest',window.user&&(window.user.uid||window.user.email||window.user.name)||'guest']);
  function progress(){
    try{const value=JSON.parse(localStorage.getItem(key())||'[]');return new Set(Array.isArray(value)?value.filter(n=>Number.isInteger(n)&&n>=1&&n<=70):[]);}
    catch(e){return new Set();}
  }
  function toggleDone(id){
    const done=progress();if(done.has(id))done.delete(id);else done.add(id);
    try{localStorage.setItem(key(),JSON.stringify([...done]));return done.has(id);}catch(e){if(typeof toast==='function')toast('Natijani qurilmada saqlab bo‘lmadi.');return progress().has(id);}
  }
  function stop(){
    ttsId++;
    if(observer){observer.disconnect();observer=null;}
    if(window.speechSynthesis)try{speechSynthesis.cancel();}catch(e){}
  }
  function reset(){
    generation++;
    if(typeof exStop==='function')exStop();
    stop();
    if(window.EX)EX.variantCleanup=stop;
    return generation;
  }
  async function fetchPack(name){
    const r=await fetch(BASE+name+'.json?v='+VERSION);
    if(!r.ok)throw Error('HTTP '+r.status);
    return r.json();
  }
  function getCatalog(){
    if(catalog)return Promise.resolve(catalog);
    if(!catalogPending) catalogPending=fetchPack('index').then(data=>{
      if(!Array.isArray(data)||data.length!==70||new Set(data.map(x=>x.id)).size!==70||!data.every(x=>x.id>=1&&x.id<=70&&x.pack>=1&&x.pack<=7&&x.length>=700&&x.length<=900))throw Error('Invalid catalog');
      catalog=data;return catalog;
    }).finally(()=>{catalogPending=null;});
    return catalogPending;
  }
  function getGroup(pack){
    if(cache.has(pack))return Promise.resolve(cache.get(pack));
    if(!pending.has(pack))pending.set(pack,fetchPack('group-'+pack).then(items=>{
      const expected=catalog.filter(x=>x.pack===pack).length;
      if(!Array.isArray(items)||items.length!==expected||!items.every(t=>catalog.some(m=>m.id===t.id&&m.pack===pack)&&Array.isArray(t.paras)&&t.paras.length&&Array.isArray(t.words)&&t.words.length===30&&Array.isArray(t.questions)&&t.questions.length===10&&Array.isArray(t.grammar)&&t.grammar.length===2))throw Error('Incomplete history pack');
      const result=new Map(items.map(t=>[t.id,t]));if(result.size!==expected)throw Error('Duplicate history ID');cache.set(pack,result);return result;
    }).finally(()=>pending.delete(pack)));
    return pending.get(pack);
  }
  function back(label,fn){
    const b=el('historyBack');b.textContent='‹ '+label;b.onclick=fn;
  }
  function page(title,subtitle){
    view().innerHTML='<div class="history-screen"><button class="back" id="historyBack" type="button"></button><h2 lang="de">'+escH(title)+'</h2><p class="m">'+escH(subtitle)+'</p><div id="historyBody"></div></div>';
  }
  function errorBox(message,retry){
    const body=el('historyBody');if(!body)return;
    body.innerHTML='<p role="alert" class="card">'+escH(message)+'</p><button class="btn alt" type="button" id="historyRetry">Qayta yuklash</button>';
    el('historyRetry').onclick=retry;
  }
  async function home(){
    const token=reset();readingId=null;
    page('Historische Geschichten','Tarixiy o‘qish · C1 · 70 ta mavzu');
    back('C1',window.c1Home||c1Home);
    const body=el('historyBody');body.innerHTML='<p role="status">Mavzular yuklanmoqda…</p>';
    try{
      const all=await getCatalog();
      if(generation!==token||!body.isConnected)return;
      const groups=[...new Set(all.map(x=>x.group))];
      if(filter&&!groups.includes(filter))filter='';
      body.innerHTML='<div class="card history-catalog"><div class="history-progress"><b id="historyDoneCount"></b><progress id="historyProgress" max="70" value="0"></progress></div><label for="historySearch">Mavzuni qidirish</label><input type="search" id="historySearch" placeholder="Samarqand, Rom, Revolution…" autocomplete="off"><label for="historyFilter">Davr / yo‘nalish</label><select id="historyFilter"><option value="">Barcha davrlar</option>'+groups.map(g=>'<option value="'+escH(g)+'">'+escH(g)+' ('+all.filter(x=>x.group===g).length+')</option>').join('')+'</select></div><div id="historyList" aria-live="polite"></div>';
      el('historySearch').value=query;el('historyFilter').value=filter;
      el('historySearch').oninput=e=>{query=e.target.value;drawList();};
      el('historyFilter').onchange=e=>{filter=e.target.value;drawList();};
      drawList();
    }catch(e){if(generation===token&&body.isConnected)errorBox('Tarixiy mavzular yuklanmadi. Birinchi marta internet kerak bo‘lishi mumkin.',home);}
    if(token===generation&&body.isConnected)window.scrollTo(0,0);
  }
  function drawList(){
    const list=el('historyList');if(!list)return;
    const done=progress(),needle=query.normalize('NFKD').toLowerCase().replace(/\p{Diacritic}/gu,'').trim();
    const normalized=s=>s.normalize('NFKD').toLowerCase().replace(/\p{Diacritic}/gu,'');
    const found=catalog.filter(t=>(!filter||t.group===filter)&&(!needle||normalized(t.title+' '+t.uz+' '+t.period+' '+t.id).includes(needle)));
    el('historyDoneCount').textContent=done.size+' / 70 o‘qilgan';el('historyProgress').value=done.size;
    const groups=[...new Set(found.map(x=>x.group))];
    list.innerHTML=groups.map(g=>'<section class="asaka-group"><h3 lang="de">'+escH(g)+'</h3>'+found.filter(t=>t.group===g).map(t=>'<button type="button" class="lv history-topic" data-history-id="'+t.id+'"><i>'+t.id+'</i><div><span lang="de">'+escH(t.title)+'</span><small>'+escH(t.uz)+' · '+t.length+' so‘z'+(done.has(t.id)?' · ✓':'')+'</small></div></button>').join('')+'</section>').join('')||'<p class="m">Mavzu topilmadi.</p>';
    list.querySelectorAll('[data-history-id]').forEach(b=>b.onclick=()=>open(Number(b.dataset.historyId)));
  }
  async function open(id){
    const token=reset();readingId=id;
    const m=catalog&&catalog.find(t=>t.id===id);
    if(!m)return home();
    page(m.title,m.uz+' · '+m.period+' · '+m.length+' so‘z');
    back('Historische Geschichten',home);
    const body=el('historyBody');body.innerHTML='<p role="status">Matn yuklanmoqda…</p>';
    window.scrollTo(0,0);
    try{
      const group=await getGroup(m.pack),t=group.get(id);
      if(token!==generation||!body.isConnected||readingId!==id)return;
      if(!t)throw Error('Not found');
      render(t,body);
    }catch(e){if(token===generation&&body.isConnected)errorBox('Matn yuklanmadi. Internet orqali qayta urinib ko‘ring.',()=>open(id));}
  }
  function render(t,body){
    const done=progress().has(t.id);
    body.innerHTML='<div class="history-player card"><button type="button" class="btn alt" id="historyListen">🔊 Matnni tinglash</button><button type="button" class="btn alt" id="historyStop" disabled>■ To‘xtatish</button><p class="m" role="status" id="historyAudioStatus">Nemischa qurilma ovozi ishlatiladi.</p></div>'+
      '<article class="history-reading" lang="de">'+t.paras.map((p,i)=>'<p class="art" id="historyP'+i+'">'+escH(p)+'</p>').join('')+'</article>'+
      '<button class="btn" id="historyMark" aria-pressed="'+done+'">'+(done?'✓ O‘qildi (bekor qilish)':'✓ O‘qib bo‘ldim')+'</button>'+
      '<button class="btn alt" id="historyCards">🃏 So‘z kartochkalari · 30 ta</button><section class="card history-details"><details><summary>Wortschatz · 30 ta so‘z</summary><div class="history-words">'+t.words.map(([de,uz],i)=>'<div class="history-word"><div><b lang="de">'+escH(de)+'</b><small>'+escH(uz)+'</small></div><button class="btn alt" type="button" data-word="'+i+'" aria-label="Tinglash: '+escH(de)+'">🔊</button></div>').join('')+'</div></details></section>'+
      '<section class="card history-details"><details><summary>Leseverstehen · 10 ta savol</summary><p class="m">Javobni o‘ylab ko‘ring, so‘ng namunaviy javobni oching.</p>'+t.questions.map((q,i)=>'<details class="history-question"><summary lang="de">'+(i+1)+'. '+escH(q.q)+'</summary><p lang="de">'+escH(q.a)+'</p></details>').join('')+'</details></section>'+
      '<section class="card history-details"><details><summary>Grammatik · 2 ta tahlil</summary>'+t.grammar.map(g=>'<h4 lang="de">'+escH(g.title)+'</h4><p>'+escH(g.note)+'</p><p lang="de" class="art">'+escH(g.example)+'</p>').join('')+'</details></section>'+
      '<section class="card history-details"><details><summary>Schreiben</summary><p lang="de">'+escH(t.schreiben)+'</p></details></section>'+
      '<section class="card history-details"><details><summary>Sprechen</summary><p lang="de">'+escH(t.sprechen)+'</p></details></section>'+
      '<section class="card history-details"><details><summary>Quellen · Qo‘shimcha o‘qish</summary><p class="m">Mavzuni chuqurlashtirish uchun manbalar. Har bir fakt uchun alohida havola emas.</p><ul>'+t.sources.filter(s=>/^https:\/\//.test(s.url)).map(s=>'<li><a href="'+escH(s.url)+'" target="_blank" rel="noopener noreferrer">'+escH(s.label)+'</a></li>').join('')+'</ul></details></section>'+
      '<div class="history-nav">'+(t.id>1?'<button class="btn alt" id="historyPrev">‹ Oldingi</button>':'')+(t.id<70?'<button class="btn alt" id="historyNext">Keyingi ›</button>':'')+'</div>';
    el('historyMark').onclick=()=>{const value=toggleDone(t.id);el('historyMark').setAttribute('aria-pressed',String(value));el('historyMark').textContent=value?'✓ O‘qildi (bekor qilish)':'✓ O‘qib bo‘ldim';};
    el('historyListen').onclick=()=>speak(t.paras,true);
    el('historyCards').onclick=()=>flashHistory(t,{queue:t.words.map((_,i)=>i),known:0},false);
    el('historyStop').onclick=()=>{stop();setAudio(false,'Tinglash to‘xtatildi.');};
    body.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>speak([t.words[Number(b.dataset.word)][0]],false));
    if(el('historyPrev'))el('historyPrev').onclick=()=>open(t.id-1);
    if(el('historyNext'))el('historyNext').onclick=()=>open(t.id+1);
  }
  function flashHistory(t,deck,flipped){
    stop();
    page(t.title,'C1 · Wortschatz · '+deck.known+' / '+t.words.length+' yodlangan');
    back('Matn',()=>open(t.id));const body=el('historyBody');
    if(!deck.queue.length){
      body.innerHTML='<section class="card"><h3>🎉 Barcha so‘zlar takrorlandi</h3><p>Yodlangan: '+deck.known+'</p></section><button class="btn alt" id="historyRestart">Qayta boshlash</button>';
      el('historyRestart').onclick=()=>flashHistory(t,{queue:t.words.map((_,i)=>i),known:0},false);return;
    }
    const row=t.words[deck.queue[0]];
    body.innerHTML='<p class="m">Qoldi: '+deck.queue.length+' · Tokensiz mashq</p><button class="card fc" id="historyFlip" style="width:100%;min-height:250px"><span class="db-card-face" id="historyCardFace"></span></button>'+
      DBCards.buttons('historyWordAudio','historySentenceAudio')+
      '<div class="db-card-audio"><button class="btn alt" id="historyHard">✗ Qiyin ekan</button><button class="btn" id="historyKnown">✓ Bilaman</button></div>';
    DBCards.attach({host:'historyCardFace',wordButton:'historyWordAudio',sentenceButton:'historySentenceAudio',level:'C1',row:row,flipped:flipped,play:window.speak});
    el('historyFlip').onclick=()=>flashHistory(t,deck,!flipped);
    el('historyKnown').onclick=()=>{deck.queue.shift();deck.known++;flashHistory(t,deck,false)};
    el('historyHard').onclick=()=>{const n=deck.queue.shift();deck.queue.splice(Math.min(5,deck.queue.length),0,n);flashHistory(t,deck,false)};
  }
  function setAudio(playing,message){
    const s=el('historyAudioStatus'),start=el('historyListen'),end=el('historyStop');
    if(s)s.textContent=message;
    if(start){start.textContent=playing?'🔊 Qaytadan tinglash':'🔊 Matnni tinglash';}
    if(end)end.disabled=!playing;
  }
  function speak(parts,whole){
    stop();
    const status=el('historyAudioStatus');if(!status)return;
    if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){setAudio(false,'Qurilma ovozli o‘qishni qo‘llamaydi.');return;}
    const voices=speechSynthesis.getVoices().filter(v=>/^de([_-]|$)/i.test(v.lang));
    voices.sort((a,b)=>Number(b.lang==='de-DE')-Number(a.lang==='de-DE'));
    if(!voices.length){setAudio(false,'Nemischa ovoz topilmadi. Telefon yoki brauzer sozlamalarida nemischa matnni ovozga aylantirish (TTS) tilini yoqing va qayta urining.');return;}
    // Keep utterances short to avoid common long-utterance failures on mobile Chrome.
    const chunks=parts.flatMap(p=>p.match(/[^.!?]+[.!?]+(?:["“”’])?|[^.!?]+$/g)||[p]).map(x=>x.trim()).filter(Boolean);
    const run=++ttsId;let index=0;
    setAudio(true,whole?'Matn o‘qilmoqda…':'So‘z o‘qilmoqda…');
    if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!status.isConnected)stop();});observer.observe(view(),{childList:true,subtree:true});}
    const next=()=>{
      if(run!==ttsId||!status.isConnected)return;
      if(index>=chunks.length){stop();setAudio(false,'Tinglash yakunlandi.');return;}
      const u=new SpeechSynthesisUtterance(chunks[index++]);u.voice=voices[0];u.lang=voices[0].lang;u.rate=.92;
      u.onend=()=>{if(run===ttsId)next();};
      u.onerror=()=>{if(run!==ttsId)return;stop();setAudio(false,'Ovoz ijro etilmadi. Qurilmadagi nemischa ovozni tekshiring.');};
      try{speechSynthesis.speak(u);}catch(e){stop();setAudio(false,'Ovoz ijro etilmadi.');}
    };
    next();
  }
  window.c1HistoryHome=home;
})();
