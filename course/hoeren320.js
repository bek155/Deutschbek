/* Deutschbek 320: text-to-speech using the device's German speech engine, no AI API. */
(function(w){
'use strict';
const KEY='deutschbek-hoeren-device-voice', RATE='deutschbek-hoeren-rate';
const voiceId=v=>v.voiceURI||v.name;
const read=(k,f)=>{try{return w.localStorage.getItem(k)||f;}catch{return f;}};
const save=(k,v)=>{try{w.localStorage.setItem(k,v);}catch{}};
const validRate=x=>[.75,1,1.25].includes(Number(x))?Number(x):1;
function voices(){
 try{return Array.from(w.speechSynthesis?.getVoices()||[]).filter(v=>/^de(?:[-_]|$)/i.test(v.lang)&&v.localService!==false);}
 catch{return [];}
}
function choose(vs,id){return vs.find(v=>voiceId(v)===id)||vs.find(v=>v.default)||vs.find(v=>/^de[-_]DE$/i.test(v.lang))||vs[0];}
function chunks(t){
 const parts=String(t??'').trim().split(/\s+/),out=[];let line='';
 for(const part of parts){
  if(!part)continue;
  if(line&&line.length+part.length+1>160){out.push(line);line='';}
  if(part.length>160){if(line){out.push(line);line='';}for(let i=0;i<part.length;i+=160)out.push(part.slice(i,i+160));continue;}
  line+=(line?' ':'')+part;
  if(/[.!?]["»”']?$/.test(part)){out.push(line);line='';}
 }
 if(line)out.push(line);return out;
}
function native(){try{const p=w.Capacitor?.Plugins?.DeutschbekSpeech;return p&&typeof p.speak==='function'&&typeof p.stop==='function'?p:null;}catch{return null;}}
let generation=0,timer=null,held=null,nativeActive=null,notify=null;
function stop(){
 generation++;w.clearTimeout(timer);timer=null;held=null;
 try{w.speechSynthesis?.cancel();}catch{}
 if(nativeActive){try{Promise.resolve(nativeActive.stop()).catch(()=>{});}catch{}nativeActive=null;}
 if(notify){const fn=notify;notify=null;fn('To‘xtatildi.',false);}
}
function play(text,{rate=1,voice='',status=()=>{},live=()=>true}={}){
 stop();const list=chunks(text),run=generation;notify=status;
 const report=(message,playing)=>{if(run===generation&&live())status(message,playing);};
 const end=message=>{if(run!==generation)return;w.clearTimeout(timer);timer=null;held=null;notify=null;report(message,false);};
 if(!list.length){end('O‘qiladigan matn yo‘q.');return;}
 const selected=choose(voices(),voice),s=w.speechSynthesis,U=w.SpeechSynthesisUtterance,p=native();
 const help='Nemischa ovoz ijro etilmadi. Telefon sozlamalarida Matnni ovozlashtirish (TTS) → Nemis tili ovozini yuklang; media ovozini tekshiring.';
 let index=0,started=false;
 function nativePlay(){
  if(!p||run!==generation){end(help);return;}
  nativeActive=p;report('Telefonning nemischa ovoz tizimiga yuborilmoqda…',true);
  (async()=>{try{for(let i=0;i<list.length;i++){if(run!==generation||!live())return;await p.speak({text:list[i],queue:i>0,rate:validRate(rate),lang:'de-DE'});}
   if(run===generation)report('Qurilma ovoz navbatiga qo‘yildi. To‘xtatish mumkin.',true);
  }catch{if(run===generation){try{await p.stop();}catch{}nativeActive=null;end(help);}}})();
 }
 if(!s||!U||(!selected&&p)){nativePlay();return;}
 // Explicitly listed network voices are never selected. Some Android browsers do not enumerate voices;
 // in that case the OS German default is requested by language.
 try{const all=Array.from(s.getVoices()||[]);if(all.length&&!selected){end('Qurilmada mahalliy nemischa ovoz yo‘q. Telefon TTS sozlamasidan nemischa ovozni o‘rnating.');return;}}catch{}
 report('Ovoz tayyorlanmoqda…',true);
 function fail(){
  if(run!==generation)return;w.clearTimeout(timer);timer=null;
  held=null;try{s.cancel();}catch{}
  if(!started&&p){nativePlay();return;}end(help);
 }
 function next(){
  if(run!==generation||!live())return;
  if(index>=list.length){end('Tinglash yakunlandi.');return;}
  const u=new U(list[index++]);held=u;u.lang=selected?.lang||'de-DE';u.rate=validRate(rate);
  if(selected)u.voice=selected;
  const current=()=>run===generation&&held===u&&live();
  u.onstart=()=>{if(!current())return;started=true;w.clearTimeout(timer);report('O‘qilmoqda… '+index+'/'+list.length,true);timer=w.setTimeout(fail,45000);};
  u.onend=()=>{if(!current())return;w.clearTimeout(timer);held=null;next();};
  u.onerror=()=>{if(current())fail();};
  timer=w.setTimeout(fail,9000);
  try{s.resume?.();s.speak(u);}catch{fail();}
 }
 next();
}
function mount(host,getText){
 if(!host)return;
 const doc=host.ownerDocument||w.document,make=(tag,text)=>{const x=doc.createElement(tag);if(text)x.textContent=text;return x;};
 const row=make('div'),playBtn=make('button','🔊 Matnni tinglash'),stopBtn=make('button','■ To‘xtatish'),message=make('p'),options=make('details'),summary=make('summary','Ovoz sozlamalari'),voice=make('select'),speed=make('select');
 row.className='db-task-actions';playBtn.type=stopBtn.type='button';playBtn.className='btn';stopBtn.className='btn alt';stopBtn.disabled=true;message.className='m';message.setAttribute('role','status');
 voice.setAttribute('aria-label','Nemischa ovoz');speed.setAttribute('aria-label','O‘qish tezligi');
 function refresh(){const saved=read(KEY,'');voice.replaceChildren();const d=make('option','Telefonning nemischa ovozi');d.value='';voice.append(d);for(const v of voices()){const o=make('option',v.name);o.value=voiceId(v);voice.append(o);}voice.value=voices().some(v=>voiceId(v)===saved)?saved:'';}
 refresh();for(const n of [.75,1,1.25]){const o=make('option',n+'×');o.value=String(n);speed.append(o);}speed.value=String(validRate(read(RATE,'1')));
 voice.onchange=()=>save(KEY,voice.value);speed.onchange=()=>save(RATE,speed.value);
 row.append(playBtn,stopBtn);options.append(summary,voice,speed);host.replaceChildren(row,message,options);
 const update=(str,playing)=>{if(!host.isConnected)return;message.textContent=str;stopBtn.disabled=!playing;playBtn.textContent=playing?'🔊 Qayta tinglash':'🔊 Matnni tinglash';};
 playBtn.onclick=()=>{w.DBHoeren321?.stop();refresh();play(getText(),{rate:Number(speed.value),voice:voice.value,status:update,live:()=>host.isConnected});};
 stopBtn.onclick=()=>stop();
 if(typeof w.MutationObserver==='function'){
  w.speechSynthesis?.addEventListener?.('voiceschanged',refresh);
  const observer=new w.MutationObserver(()=>{if(!host.isConnected){observer.disconnect();w.speechSynthesis?.removeEventListener?.('voiceschanged',refresh);if(notify===update)stop();}});
  observer.observe(doc.getElementById('view')||doc.body,{childList:true,subtree:true});
 }
}
w.DBHoeren320={mount,play,stop,chunks,choose,voices};
})(window);
