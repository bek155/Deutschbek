/* Deutschbek v292 — shared two-sided vocabulary cards.
   Course vocabulary & progress identifiers remain untouched. Data packs are loaded per level. */
(function(root){
  'use strict';
  const levels=['A1','A2','B1','B2','C1','Asaka'];
  const packs=new Map(), pending=new Map();
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function level(l){return levels.includes(l)?l:'A1'}
  function norm(s){return String(s??'').trim().normalize('NFC').toLowerCase()}
  function key(de,uz){return JSON.stringify([norm(de),norm(uz)])}
  function lookup(l,w){
    const p=packs.get(level(l));if(p&&Object.prototype.hasOwnProperty.call(p,key(w[0],w[1])))return p[key(w[0],w[1])];
    return null;
  }
  function ensure(l){
    l=level(l);if(packs.has(l))return Promise.resolve(packs.get(l));
    if(!pending.has(l))pending.set(l,fetch('./course/cards-v292/'+l+'.json?v=292')
      .then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})
      .then(p=>{if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid card pack');packs.set(l,p);return p})
      .finally(()=>pending.delete(l)));
    return pending.get(l);
  }
  function fallback(w){
    const d=norm(w[0]),k=key(w[0],w[1]);
    const picture=typeof DICT_PICTURE_DATA!=='undefined'&&DICT_PICTURE_DATA.find(v=>key(v[0],v[1])===k);
    if(picture)return [picture[3]?'noun':'',picture[3]||'',picture[6]||'',picture[7]||'','curated',''];
    let row=typeof DICT_LEX_DATA!=='undefined'&&Object.prototype.hasOwnProperty.call(DICT_LEX_DATA,k)?DICT_LEX_DATA[k]:null;
    let pl=typeof DICT_PLURAL_DATA!=='undefined'&&Object.prototype.hasOwnProperty.call(DICT_PLURAL_DATA,d)?DICT_PLURAL_DATA[d]:'';
    return [pl?'noun':'',pl,row&&row[0]||w[3]||'',row&&row[1]||'','legacy',''];
  }
  function formHTML(m){
    if(!m[1])return '';
    // Labels are language neutral; all Uzbek definitions remain on the back.
    if(m[0]==='verb'){
      const parts=m[1].split(' · ');
      return '<span class="db-card-forms">'+parts.map(x=>'<span lang="de">'+escape(x)+'</span>').join('')+'</span>';
    }
    // Uzbek metadata (e.g. "odatda birlikda") is grammatical usage, not meaning.
    const s=String(m[1]).replace(/Odatda birlikda(?: \(lug‘atda ko‘plik berilmagan\))?/g,'meist Singular')
      .replace(/Ko‘plik shakli yo‘q/g,'kein Plural').replace(/Biologik turkum nomi · birlik/g,'Gattungsname · Singular').replace(/Bu shakl ko‘plikda/g,'Plural').replace(/faqat ko‘plik/g,'nur Plural').replace(/odatda ko‘plik/g,'meist Plural')
      .replace(/Otlashtirilgan fe’l · birlik/g,'substantivierter Infinitiv · Singular')
      .replace(/birlik:/g,'Singular:').replace(/ko‘plik/g,'Plural').replace(/suv turlari/g,'Wasserarten')
      .replace(/raqs turlari/g,'Tanzarten');
    return '<span class="db-card-forms"><span lang="de">Plural / Form: '+escape(s)+'</span></span>';
  }
  function face(w,flipped,m){
    m=m||fallback(w);
    const word=m[5]||w[0],example=m[2],translation=m[3];
    if(flipped){
      return '<span class="db-card-term db-card-meaning">'+escape(m[6]||w[1])+'</span>'+
        (!m[5]&&w[2]&&/[A-Za-zÀ-ÿ]/.test(w[2])?'<span class="db-card-pron">['+escape(w[2])+']</span>':'')+
        (example?'<span class="db-card-example"><span class="db-card-caption">'+(m[4]==='study'?'O‘rganish gapining tarjimasi':'Gapning tarjimasi')+'</span><span>'+escape(translation||'Tarjima hali kiritilmagan')+'</span></span>':'')+
        '<span class="db-card-hint">Nemischa tomoniga qaytish uchun bosing</span>';
    }
    return '<span class="db-card-term" lang="de">'+escape(word)+'</span>'+formHTML(m)+
      (example?'<span class="db-card-example"><span class="db-card-caption">'+(m[4]==='study'?'Lernsatz · so‘zni eslab qolish':'Beispielsatz')+'</span><span lang="de">'+escape(example)+'</span></span>':'')+
      '<span class="db-card-hint">Tarjimasini ko‘rish uchun bosing</span>';
  }
  function attach(opts){
    const host=document.getElementById(opts.host),wordButton=document.getElementById(opts.wordButton),sentenceButton=document.getElementById(opts.sentenceButton);
    if(!host)return;
    const w=opts.row,m0=lookup(opts.level,w),initial=m0||fallback(w);
    let current=initial;
    function render(m){
      if(!host.isConnected)return;
      current=m;host.innerHTML=face(w,opts.flipped,m);
      if(sentenceButton&&sentenceButton.isConnected)sentenceButton.disabled=!m[2];
    }
    if(wordButton)wordButton.onclick=e=>{
      e.stopPropagation();const de=current[5]||w[0];
      if(opts.playWord&&de===w[0])opts.playWord(de);else (opts.play||root.speak)?.(de,false,true);
    };
    if(sentenceButton)sentenceButton.onclick=e=>{
      e.stopPropagation();
      if(current[2])(opts.play||root.speak)?.(current[2],false,true);
    };
    render(initial);
    if(!m0){
      ensure(opts.level).then(()=>render(lookup(opts.level,w)||initial)).catch(()=>{
        if(host.isConnected&&!initial[2])host.insertAdjacentHTML('beforeend','<span class="db-card-hint">Lug‘at fayli yuklanmadi. Internetga ulang va qayta oching.</span>');
      });
    }
  }
  const css='.db-card-face{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:center}.db-card-term{display:block;font-size:clamp(22px,6vw,30px);font-weight:800;line-height:1.25}.db-card-meaning{color:var(--ac)}.db-card-forms{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;font-size:14px;font-weight:600;line-height:1.45}.db-card-forms>span{display:block;border:1px solid var(--line);border-radius:9px;padding:5px 9px}.db-card-example{display:flex;flex-direction:column;gap:6px;align-items:center;max-width:100%;width:100%;border-top:1px solid var(--line);padding-top:12px;font-weight:500;font-size:17px;line-height:1.55}.db-card-caption,.db-card-hint,.db-card-pron{font-size:12px;font-weight:500;color:var(--mute);line-height:1.4}.db-card-pron{font-size:15px}.db-card-audio{display:flex;gap:8px;margin:8px 0}.db-card-audio .btn{flex:1;margin:0;padding:10px;font-size:14px;min-width:0}';
  if(typeof document!=='undefined'){const style=document.createElement('style');style.textContent=css;document.head.appendChild(style)}
  function buttons(wordId,sentenceId){
    return '<div class="db-card-audio"><button type="button" class="btn alt" id="'+escape(wordId)+'">🔊 So‘z</button><button type="button" class="btn alt" id="'+escape(sentenceId)+'">🔊 Gap</button></div>';
  }
  root.DBCards=Object.freeze({ensure,lookup,key,face,attach,buttons,levels});
})(typeof window!=='undefined'?window:globalThis);
