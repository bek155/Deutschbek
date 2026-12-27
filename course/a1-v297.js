// Original Deutschbek A1 practice. IDs and existing course progress are stable.
(function () {
  'use strict';
  const DATA = window.A1_V297_DATA;
  const unique = (rows, key) => {
    const seen = new Set();
    return rows.filter(r => { const k = key(r); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  function attach(raw, lesson, index) {
    const d = DATA[index];
    if (!d || d.id !== index + 1) throw new Error('Missing A1 practice ' + (index + 1));
    const vocab = unique(raw.words.concat(raw.must), r => r[0]).slice(0, 20);
    const phrases = unique(raw.examples.concat(raw.dialogue).map(r => [r[0],r[2]]).concat(d.phrases), r => r[0]);
    lesson.a1v297 = Object.assign({}, d, {vocab, phrases, dialogue:raw.dialogue});
    return lesson;
  }
  function finalPool(t) {
    const d = t.a1v297;
    const valid = x => x && x.q && x.o && x.o.length >= 2 && x.o.every(Boolean);
    const questions = unique(t.ex.filter(valid).map(x=>Object.assign({},x,{o:[...new Set(x.o)]})).filter(valid), x=>x.q);
    const reading = d.readingQuestions.map(r=>({q:'O‘qish matni: '+r[0],o:r.slice(1)}));
    const words = unique(d.vocab.concat(t.must), r=>r[0]);
    const wordQs = words.map((r,i)=>({q:'„'+r[0]+'“ — ma’nosi?',sq:r[0],
      o:[r[1],...unique(words.slice(i+1).concat(words.slice(0,i)).filter(x=>x[1]!==r[1]),x=>x[1]).slice(0,3).map(x=>x[1])]}));
    return unique(questions.slice(0,12).concat(reading,wordQs,questions.slice(12)),x=>x.q).filter(valid).slice(0,30);
  }
  const e = s => esc(s);
  const view = () => document.querySelector('#view');
  const by = id => document.getElementById(id);
  const btn = (id,label,alt=true) => '<button type="button" class="btn'+(alt?' alt':'')+'" id="'+id+'">'+e(label)+'</button>';
  const mark = (id,i,k) => {store.set(lessonProgressKey('done',id,i,k),1);sync();};
  const done = (id,i,k) => store.get(lessonProgressKey('done',id,i,k))!=null;
  let nativeActive=false;
  function stop() {
    try{window.speechSynthesis?.cancel();}catch(_){}
    if(nativeActive){try{Promise.resolve(window.Capacitor?.Plugins?.DeutschbekSpeech?.stop()).catch(()=>{});}catch(_){}}
    nativeActive=false;
  }
  function voice(text) {
    stop();
    const status=by('a1voice');
    const say=s=>{if(status&&status.isConnected)status.textContent=s;};
    const failed=()=>say('Nemischa ovoz ijro etilmadi. Telefon TTS sozlamalaridan oflayn nemischa ovozni yuklab oling.');
    try{
      const synth=window.speechSynthesis, voices=Array.from(synth?.getVoices()||[]).filter(v=>/^de([-_]|$)/i.test(v.lang));
      const offline=navigator.onLine===false, available=offline?voices.filter(v=>v.localService):voices;
      let preferred='';try{preferred=localStorage.getItem('c1-history:device-voice')||'';}catch(_){}
      const chosen=available.find(v=>(v.voiceURI||v.name)===preferred)||available.find(v=>v.default)||available.find(v=>/^de[-_]DE$/i.test(v.lang))||available[0];
      const plugin=window.Capacitor?.Plugins?.DeutschbekSpeech;
      if((!synth||!chosen)&&plugin?.speak){
        nativeActive=true;say('Qurilma ovozi ijro navbatiga qo‘yildi.');
        Promise.resolve(plugin.speak({text,queue:false})).catch(failed);return;
      }
      if(!synth||!window.SpeechSynthesisUtterance||!chosen){ 
        if(window.AndroidBridge&&typeof window.AndroidBridge.speakDe==='function'){window.AndroidBridge.speakDe(text);say('Qurilma ovozi ishga tushirildi.');return;}
        failed();return;
      }
      const u=new SpeechSynthesisUtterance(text);u.lang=chosen.lang;u.voice=chosen;u.rate=.9;
      u.onend=()=>say('Tinglash yakunlandi.');u.onerror=event=>{if(event.error!=='canceled'&&event.error!=='interrupted')failed();};
      say('O‘qilmoqda: '+chosen.name);synth.speak(u);
    }catch(_){failed();}
  }
  function page(id,i,t,title,html) {
    stop();
    view().innerHTML='<button type="button" class="back" id="a1back">‹ '+(i+1)+'-dars</button><h2>'+e(title)+'</h2><p class="m">'+e(t.title)+'</p>'+html;
    by('a1back').onclick=()=>menu(id,i,t);window.scrollTo(0,0);
  }
  function menu(id,i,t) {
    stop();
    if(isLocked(id,i)){level(id);return;}
    const d=t.a1v297;
    const sections=[
      ['📖 1. Nazariya va grammatika','r',()=>doc(id,i,t)],
      ['🔤 2. Lug‘at · '+d.vocab.length+' ta asosiy birlik','w',()=>vocab(id,i,t)],
      ['💬 3. Zarur gaplar · '+d.phrases.length+' ta','z',()=>phrases(id,i,t)],
      ['🎧 4. Hören · tinglab tushunish','h',()=>listening(id,i,t)],
      ['🗣️ 5. Sprechen · gapirish','s',()=>speaking(id,i,t)],
      ['✍️ 6. Lesen, Schreiben va uy vazifasi','rw',()=>reading(id,i,t)],
      ['🏆 7. Umumiy test · 30 savol','f',()=>finalIntro(id,i,t)]
    ];
    const count=sections.filter(a=>done(id,i,a[1])).length;
    view().innerHTML='<button class="back" id="a1back">‹ A1 mavzulari</button><h2>'+(i+1)+'-dars: '+e(t.title)+'</h2><p class="m">'+e(t.lesson)+'</p><div class="card"><b>'+count+' / 7 bo‘lim bajarilgan</b><progress max="7" value="'+count+'" style="display:block;width:100%;margin-top:10px"></progress><p class="m">Matn va mashqlar oflayn. Ovoz uchun qurilmadagi nemischa TTS kerak.</p></div>'+
      sections.map((a,k)=>btn('a1section'+k,a[0]+(done(id,i,a[1])?' ✓':''),k!==0)).join('');
    by('a1back').onclick=()=>level(id);
    sections.forEach((a,k)=>by('a1section'+k).onclick=a[2]);
    mountOfflinePronunciation(view(),[t]);
    window.scrollTo(0,0);
  }
  function vocab(id,i,t) {
    const v=Object.assign({},t,{words:t.a1v297.vocab,onBack:()=>vocab(id,i,t)});
    page(id,i,t,'🔤 Lug‘at','<p class="m">Avval so‘zlarni artikli bilan yodlang. Otlarning ko‘plik shakllari va misollarini mavjud kartochkalardan tekshiring. Keyin kartochka va testlar bilan takrorlang.</p>'+
      btn('a1words','Asosiy lug‘at · '+v.words.length+' ta'+(done(id,i,'w')?' ✓':''),false)+btn('a1wt','Asosiy lug‘at testi'+(done(id,i,'wt')?' ✓':''))+
      btn('a1must','Majburiy lug‘at · '+t.must.length+' ta'+(done(id,i,'m')?' ✓':''))+btn('a1mt','Majburiy lug‘at testi'+(done(id,i,'mt')?' ✓':'')));
    by('a1words').onclick=()=>wview(id,i,v,'words','Mavzudagi so‘zlar','w');
    by('a1wt').onclick=()=>wtest(id,i,v,'words','wt');
    by('a1must').onclick=()=>wview(id,i,v,'must','Majburiy so‘zlar','m');
    by('a1mt').onclick=()=>wtest(id,i,v,'must','mt');
  }
  function voiceStatus(){return '<p class="m" id="a1voice" aria-live="polite">Ovoz qurilma ovoz xizmatidan foydalanadi.</p>';}
  function phrases(id,i,t) {
    const rows=t.a1v297.phrases;
    page(id,i,t,'💬 Zarur gaplar','<p class="m">Har bir gapni eshiting, tarjimasini yoping va ovoz chiqarib 3 marta takrorlang.</p>'+voiceStatus()+
      rows.map((r,k)=>'<div class="card"><b lang="de">'+e(r[0])+'</b>'+btn('a1p'+k,'🔊 Eshitish')+'<details><summary>Tarjimasi</summary><p>'+e(r[1])+'</p></details></div>').join('')+
      btn('a1complete','Takrorladim · belgilash',false));
    rows.forEach((r,k)=>by('a1p'+k).onclick=()=>voice(r[0]));
    by('a1complete').onclick=()=>{mark(id,i,'z');menu(id,i,t);};
  }
  function questions(rows,prefix){
    return rows.map((r,i)=>{
      const options=r.slice(1), shift=(i+1)%options.length;
      return '<fieldset class="card"><legend>'+e((i+1)+'. '+r[0])+'</legend>'+
      options.slice(shift).concat(options.slice(0,shift)).map((v,j)=>'<label style="display:block;padding:8px"><input type="radio" name="'+prefix+i+'" value="'+((j+shift)%options.length)+'"> '+e(v)+'</label>').join('')+'</fieldset>';
    }).join('');
  }
  function score(rows,prefix){
    const ans=rows.map((r,i)=>view().querySelector('input[name="'+prefix+i+'"]:checked'));
    if(ans.some(x=>!x))return null;
    return ans.filter(x=>x.value==='0').length;
  }
  function feedback(rows,n){
    return n+' / '+rows.length+' to‘g‘ri. '+(n===rows.length?'Ajoyib!':'Qayta mashq qiling. To‘g‘ri javoblarni quyida tekshiring.');
  }
  function keyAnswers(rows){return '<details class="card"><summary>To‘g‘ri javoblar</summary>'+rows.map((r,i)=>'<p>'+e((i+1)+'. '+r[1])+'</p>').join('')+'</details>';}
  function listening(id,i,t) {
    const d=t.a1v297, q=d.listeningQuestions;
    page(id,i,t,'🎧 Hören','<p class="m">Matnni ikki marta tinglang, so‘ng 3 savolga javob bering. Matnni faqat tekshiruvdan keyin oching.</p>'+
      btn('a1play','🔊 Tinglash',false)+btn('a1stop','⏹ To‘xtatish')+voiceStatus()+questions(q,'a1h')+
      btn('a1check','Javoblarni tekshirish',false)+'<p id="a1result" aria-live="polite"></p><div id="a1answers"></div>'+
      '<details class="card"><summary>Transkript (ovoz ishlamasa yoki tekshiruv uchun)</summary><p lang="de">'+e(d.listening)+'</p></details>');
    by('a1play').onclick=()=>voice(d.listening);by('a1stop').onclick=stop;
    by('a1check').onclick=()=>{const n=score(q,'a1h');if(n===null){toast('Barcha savollarga javob bering.');return;}
      by('a1result').textContent=feedback(q,n);by('a1answers').innerHTML=keyAnswers(q);
      if(n>=2)mark(id,i,'h');
    };
  }
  function speaking(id,i,t) {
    const d=t.a1v297;
    page(id,i,t,'🗣️ Sprechen','<p class="m">30–60 soniya davomida ovoz chiqarib gapiring. Quyidagi 3 topshiriqni mustaqil bajaring. Bu o‘z-o‘zini baholash, avtomatik talaffuz bahosi emas.</p>'+
      d.speaking.map((r,k)=>'<div class="card"><b>'+e((k+1)+'. '+r)+'</b></div>').join('')+
      '<h3>Namunaviy dialog</h3>'+voiceStatus()+d.dialogue.map((r,k)=>'<div class="card"><b lang="de">'+e(r[0])+'</b><p>'+e(r[2])+'</p>'+btn('a1dialog'+k,'🔊 Eshitish')+'</div>').join('')+
      '<div class="card"><label><input type="checkbox" id="a1spoken"> Uch topshiriqni ovoz chiqarib bajardim va namuna bilan solishtirdim.</label></div>'+btn('a1complete','Bajardim',false));
    d.dialogue.forEach((r,k)=>by('a1dialog'+k).onclick=()=>voice(r[0]));
    by('a1complete').onclick=()=>{if(!by('a1spoken').checked){toast('Avval uchala mashqni bajaring.');return;}mark(id,i,'s');menu(id,i,t);};
  }
  function writingKey(i){
    const owner=user&&(user.type==='cloud'?user.uid:'guest:'+user.name);
    return 'a1-writing-draft:'+encodeURIComponent(owner||'guest')+':'+i;
  }
  function reading(id,i,t) {
    const d=t.a1v297,q=d.readingQuestions,key=writingKey(i);
    page(id,i,t,'✍️ Lesen, Schreiben va uy vazifasi','<h3>1. Lesen</h3><div class="card"><p lang="de" class="dp">'+e(d.reading)+'</p>'+btn('a1read','🔊 Matnni eshitish')+voiceStatus()+'<details><summary>O‘zbekcha tarjima</summary><p>'+e(d.translation)+'</p></details></div>'+
      questions(q,'a1r')+'<h3>2. Schreiben</h3><div class="card"><p>'+e(d.writing)+'</p><textarea id="a1draft" rows="6" maxlength="4000" style="box-sizing:border-box;width:100%" placeholder="Nemischa javobingiz…"></textarea><p class="m">Matn faqat shu qurilmada saqlanadi.</p><details><summary>Namunaviy javob</summary><p lang="de">'+e(d.model)+'</p></details><label><input type="checkbox" id="a1review"> Javobimni namuna bilan tekshirdim.</label></div>'+
      '<h3>3. Uy vazifasi</h3><div class="card"><p>'+e('Nazariyani takrorlang; asosiy '+d.vocab.length+' ta lug‘at birligi va '+d.phrases.length+' ta zarur gapni yodlang. Yozma topshiriqni yakunlang va 3 ta gapirish mashqini ovoz chiqarib bajaring. Ertasi kuni testni qayta topshiring.')+'</p></div>'+
      btn('a1check','Topshiriqni tekshirish',false)+'<p id="a1result" aria-live="polite"></p><div id="a1answers"></div>');
    by('a1read').onclick=()=>voice(d.reading);
    const field=by('a1draft');field.value=store.get(key)||'';field.oninput=()=>store.set(key,field.value);
    by('a1check').onclick=()=>{
      const n=score(q,'a1r');if(n===null){toast('Ikkala o‘qish savoliga javob bering.');return;}
      by('a1result').textContent=feedback(q,n);by('a1answers').innerHTML=keyAnswers(q);
      if(n===q.length&&field.value.trim()&&by('a1review').checked){mark(id,i,'rw');toast('Bo‘lim bajarildi.');}
      else if(n===q.length)toast('Yozma javobni kiriting va namuna bilan solishtiring.');
    };
  }
  window.A1V297={attach,finalPool,menu};
})();
