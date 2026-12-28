/* Deutschbek targeted assignments: pure, deterministic parser and progress model. */
(function(root,factory){
 const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api; else root.DBTaskCore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const norm=s=>String(s??'').normalize('NFC').replace(/[‘’ʻʼ`]/g,"'").trim().replace(/\s+/g,' ').toLocaleLowerCase('de-DE');
 const practiceTitles={build:'Gap tuzish',correct:'Xatolarni tuzatish',transform:'Gapni o‘zgartirish',writing:'Schreiben'};
 const clean=s=>String(s??'').replace(/\u0000/g,'').trim();
 const template=`MAVZU: Alltag – Kundalik hayot
[DARS]
Ich stehe jeden Morgen um sieben Uhr auf.
Har kuni ertalab soat yettida turaman.
Ajraladigan fe’l: Ich stehe um sieben Uhr auf.
Ich gehe zur Arbeit. — Men ishga boraman.
[GRAMMATIK TEST]
Ich ___ um sieben Uhr auf. | stehe | steht | stehen | Izoh: Ich bilan stehe ishlatiladi.
[SO'ZLAR]
aufstehen | o‘rnidan turmoq | | Ich stehe früh auf. | Men erta turaman.
das Frühstück | nonushta | die Frühstücke | Wir essen Frühstück. | Biz nonushta qilamiz.
die Arbeit | ish
[MASHQLAR]
Ich ___ um sieben Uhr auf. | stehe
[GAP TUZISH]
ich / gestern / haben / ein / wichtig / Auftrag / schnell / erledigen | Ich habe gestern schnell einen wichtigen Auftrag erledigt. | Muqobil: Gestern habe ich schnell einen wichtigen Auftrag erledigt. ;; Ich habe gestern einen wichtigen Auftrag schnell erledigt. | Yordam: haben + Partizip II; maskulin Akkusativ | Izoh: haben tuslanadi, erledigt gap oxirida turadi. | Mavzu: Perfekt va Akkusativ
Men kitobni o‘qiyapman. | Ich lese das Buch. | Mavzu: Tarjima
[XATOLARNI TUZATISH]
Ich haben gestern ein Hund gesehen. | Ich habe gestern einen Hund gesehen. | Izoh: ich habe va einen Hund. | Mavzu: Perfekt va Akkusativ
Er lesen der Zeitung. | Er liest die Zeitung. | Izoh: lesen fe’li er bilan liest; Zeitung feminin. | Mavzu: Präsens va artikl
[GAPNI O‘ZGARTIRISH]
Ich kaufe einen Apfel. → Perfekt | Ich habe einen Apfel gekauft. | Mavzu: Perfekt
Ich habe einen Hund. → Negation | Ich habe keinen Hund. | Mavzu: Negation
Du liest ein Buch. → Frage | Liest du ein Buch? | Mavzu: Savol gapi
Ich besuche meinen Bruder. → Olmosh | Ich besuche ihn. | Mavzu: Akkusativ olmoshlari
[SCHREIBEN]
Kecha nima qilganingiz haqida 4–6 ta gap yozing. Kamida ikkita Akkusativ obyekt va Perfekt shaklini ishlating. | 4–6 ta gap; Perfekt, Akkusativ, so‘z tartibi, imlo
Do‘stingizga qisqa xabar yozing: bugun nima olmoqchisiz va nima uchun? | 3–5 ta gap; Akkusativ, modal fe’l
Odatdagi kuningizni tasvirlang va uchta ish-harakatni misol keltiring. | 5–7 ta gap; Präsens, fe’l tuslanishi, so‘z tartibi
[YAKUNIY TEST]
Was bedeutet „aufstehen“? | o‘rnidan turmoq | uxlash | ishlamoq
`;
 const titles={theory:'Mavzuni tushuntirish',grammar:'Grammatika',phrases:'Zarur gaplar',grammar_tests:'Grammatik test',words:'Yangi so‘zlar',cards:'Kartochkalar',match:'Sherigini top',exercises:'Samarali mashqlar',tests:'Yakuniy test'};
 function section(s){
   let k=norm(s).replace(/[‘’ʻʼ'\x60]/g,"").replace(/^\s*\d+[.)]\s*/,'').replace(/^\[|\]$/g,'').replace(/:$/,'').trim();
   return ({'dars':'theory','dars matni':'theory','nazariy dars':'theory','nazariya':'theory','matn':'theory','theory':'theory','sozlar':'words','yangi sozlar':'words','lugat':'words','words':'words','kartochkalar':'words','grammatika':'grammar','grammar':'grammar','zarur gaplar':'phrases','gaplar':'phrases','phrases':'phrases','mashqlar':'exercises','amaliy mashqlar':'exercises','samarali mashqlar':'exercises','exercises':'exercises','gap tuzish':'build','satzbau':'build','xatolarni tuzatish':'correct','gaplarni togrilash':'correct','fehlerkorrektur':'correct','gapni ozgartirish':'transform','satzumformung':'transform','schreiben':'writing','yozma ish':'writing','grammatik test':'grammar_tests','grammatika testi':'grammar_tests','grammar test':'grammar_tests','yakuniy test':'tests','yakuniy testlar':'tests','test':'tests','testlar':'tests','savollar':'tests','tests':'tests'})[k]||null;
 }
 function blank(){return {schema:2,theory:[],words:[],grammar:[],phrases:[],grammar_tests:[],exercises:[],writing:[],tests:[]};}
 function parts(line){return (line.includes('|')?line.split('|'):line.includes('\t')?line.split('\t'):line.split(/\s+[—–]\s+/)).map(clean)}
 function validQuestion(q,correct,wrong){
   const c=clean(correct);const explanation=wrong.find(v=>/^izoh\s*:/i.test(v));const choices=[c,...wrong.filter(v=>!/^izoh\s*:/i.test(v)).map(clean)].filter(Boolean);
   const unique=choices.filter((v,i)=>choices.findIndex(x=>norm(x)===norm(v))===i);
   return clean(q)&&c?{q:clean(q),answer:c,options:unique.length>1?unique:[],explanation:explanation?clean(explanation.replace(/^izoh\s*:/i,'')):''}:null;
 }
 function parse(source, name=''){
   const data=blank(), errors=[], warnings=[]; let title=clean(name), mode=null, pending=null;
   const lines=String(source??'').replace(/^\uFEFF/,'').split(/\r?\n/);
   if(lines.length>5000||String(source).length>300000)return {title,data,errors:['Fayl matni juda katta (300 000 belgi yoki 5 000 qator). Uni bo‘lib yuboring.'],warnings};
   function flush(){
     if(!pending)return;
     const question=validQuestion(pending.q,pending.answer,pending.wrong);
     if(question)data[pending.mode].push(question);else errors.push(pending.line+'-qator: savol va to‘g‘ri javob kerak.');
     pending=null;
   }
   lines.forEach((raw,i)=>{
     let l=clean(raw); if(!l)return;
     const tm=/^(?:MAVZU|TITLE|MAVZU NOMI)\s*:\s*(.+)$/i.exec(l);
     if(tm){flush();title=clean(tm[1]);return;}
     const h=section(l); if(h){flush();mode=h;return;}
     const n=i+1;
     if(mode==='writing'){
       const p=parts(l);
       if(/^(savol|topshiriq|mavzu|prompt)$/i.test(p[0])&&/mezon|criteria|izoh/i.test(p[1]||''))return;
       if(p[0].length>3000||p[1]?.length>2000){errors.push(n+'-qator: Schreiben topshirig‘i juda uzun.');return;}
       if(p[0])data.writing.push({q:p[0],criteria:p.slice(1).filter(Boolean).join(' · ')});return;
     }
     if(['build','correct','transform'].includes(mode)){
       const p=parts(l);
       if(/^(savol|topshiriq|mashq|question)$/i.test(p[0])&&/javob|answer/i.test(p[1]||''))return;
       if(!p[0]||!p[1]){errors.push(n+'-qator: Mashq | To‘g‘ri javob (muqobil javoblar ixtiyoriy) kerak.');return;}
       const q={q:p[0],answer:p[1],kind:mode,options:[],alternatives:[],explanation:'',hint:'',topic:''};
       for(const v of p.slice(2)){
         const m=/^(muqobil|izoh|yordam|mavzu)\s*:\s*(.*)$/i.exec(v);if(!m){if(v)errors.push(n+'-qator: Muqobil:, Izoh:, Yordam: yoki Mavzu: belgisi kerak.');continue;}
         const k=m[1].toLowerCase(),value=clean(m[2]);if(k==='muqobil')q.alternatives.push(...value.split(';;').map(clean).filter(Boolean));else q[{izoh:'explanation',yordam:'hint',mavzu:'topic'}[k]]=value;
       }
       if(q.alternatives.length>20||[q.answer,...q.alternatives].some(v=>v.length>2000)){errors.push(n+'-qator: Javoblar juda uzun yoki muqobil variantlar 20 tadan ko‘p.');return;}
       data.exercises.push(q);return;
     }
     if(mode==='tests'||mode==='grammar_tests'||mode==='exercises'){
       let m=/^(S|SAVOL|Q)\s*:\s*(.+)$/i.exec(l);
       if(m){flush();pending={q:m[2],answer:'',wrong:[],mode,line:n};return;}
       m=/^(T|J|JAVOB|TO.G.RI JAVOB|A)\s*:\s*(.+)$/i.exec(l);
       if(m&&pending){pending.answer=m[2];return;}
       m=/^(X|NOTO.G.RI JAVOB)\s*:\s*(.+)$/i.exec(l);
       if(m&&pending){pending.wrong.push(m[2]);return;}
       flush();
       const p=parts(l);
       if(/^(savol|question|mashq)$/i.test(p[0])&&/javob|answer/i.test(p[1]||''))return;
       if(p.length<2||!p[1]){errors.push(n+'-qator: Savol | To‘g‘ri javob | Xato javoblar shaklida yozing.');return;}
       const q=validQuestion(p[0],p[1],p.slice(2)); if(q)data[mode].push(q);
       return;
     }
     const p=parts(l);
     if(mode==='words'||(!mode&&p.length>=2)){
       if(/^(nemischa|deutsch|so.z|word)$/i.test(p[0])&&/tarjima|uzbek|o.zbek|translation/i.test(p[1]||''))return;
       if(!p[0]||!p[1]){errors.push(n+'-qator: so‘z va tarjima kerak.');return;}
       data.words.push({de:p[0],uz:p[1],plural:p[2]||'',example:p[3]||'',translation:p[4]||''});return;
     }
     if(mode==='phrases'){
       if(!p[0]||!p[1]){errors.push(n+'-qator: gap va tarjima kerak.');return;}
       data.phrases.push({de:p[0],uz:p[1]});return;
     }
     if(!mode)mode='theory';
     data[mode].push(l);
   });
   flush();
   data.words=data.words.filter((w,i,a)=>a.findIndex(x=>norm(x.de)===norm(w.de)&&norm(x.uz)===norm(w.uz))===i);
   if(!Object.values(data).some(a=>Array.isArray(a)&&a.length))errors.push('Hech qanday material topilmadi.');
   if(data.words.length&&!data.tests.length){
     data.tests=autoQuestions(data.words);warnings.push('So‘zlardan avtomatik test yaratildi.');
   }
   if(data.words.length&&!data.exercises.length&&!data.writing.length){
     data.exercises=data.words.map(w=>({q:w.uz+' — nemischa yozing',answer:w.de,options:[]}));warnings.push('So‘zlardan yozma mashqlar yaratildi.');
   }
   if(data.writing.length>20)errors.push('Schreiben uchun ko‘pi bilan 20 ta topshiriq.');
   if(!data.words.length)warnings.push('Lug‘at yo‘q: kartochkalar bo‘limi ko‘rsatilmaydi.');
   if(Object.values(data).some(a=>Array.isArray(a)&&a.length>500))errors.push('Har bir bo‘lim uchun ko‘pi bilan 500 ta birlik.');
   return {title,data,errors,warnings};
 }
 function autoQuestions(words){
   return words.map((w,i)=>{
     const pool=words.filter(v=>norm(v.uz)!==norm(w.uz)), wrong=[];
     for(let j=0;j<pool.length&&wrong.length<3;j++){
       const v=pool[(i+j)%pool.length].uz;
       if(!wrong.some(x=>norm(x)===norm(v)))wrong.push(v);
     }
     return validQuestion(w.de+' — tarjimasini toping',w.uz,wrong);
   });
 }
 function available(d){return Object.keys(titles).filter(k=>k==='match'?d.schema===2&&d.words?.length:k==='cards'?d.words?.length:k==='exercises'?(d.exercises?.length||d.writing?.length):d[k]?.length);}
 function sentenceNorm(v){return norm(v).replace(/[.!?]+$/,'').trim();}
 function correct(q,answer){if(!q||!norm(answer))return false;const f=q.kind?sentenceNorm:norm;return [q.answer,...(Array.isArray(q.alternatives)?q.alternatives:[])].some(v=>f(v)===f(answer));}
 function practiceGroups(d){const g={build:[],correct:[],transform:[],writing:[]};(d.exercises||[]).forEach((q,i)=>g[Object.hasOwn(g,q.kind)&&q.kind!=='writing'?q.kind:'build'].push(i));(d.writing||[]).forEach((q,i)=>g.writing.push(i));return g;}
 function reviewDue(d,p={},now=Date.now()){return Object.entries(p.review||{}).filter(([i,v])=>Number.isInteger(+i)&&!!d.exercises?.[+i]&&v&&Number.isFinite(v.due)&&v.due<=now).map(([i])=>+i);}
 function recordPractice(old,ok,now=Date.now()){
   const r=old&&typeof old==='object'?old:null;
   if(!ok)return {wrong:Math.min(999,Math.max(0,Number(r?.wrong)||0)+1),step:0,due:now};
   if(!r||r.due===null)return r;
   if(r.due>now)return r;
   const step=Math.max(0,Number(r.step)||0)+1;return {wrong:Math.max(0,Number(r.wrong)||0),step,due:step<=3?now+[0,1,3,7][step]*86400000:null};
 }
 function wrongTopics(d,p={}){const counts={};for(const [i,v] of Object.entries(p.review||{})){const q=d.exercises?.[+i];if(!q||!(v?.wrong>0))continue;const k=q.topic||practiceTitles[q.kind]||practiceTitles.build;counts[k]=(counts[k]||0)+v.wrong;}return Object.entries(counts).sort((a,b)=>b[1]-a[1]);}

 function percent(num,total){return total?Math.round(100*num/total):0;}
 function summarize(d,p={}){
   let completed=0,total=0;const parts={};
   for(const k of available(d)){
     let n=0,c=0;
     if(k==='words'||k==='cards'||k==='match'){n=d.words.length;c=new Set((Array.isArray(p[k])?p[k]:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<n)).size;}
     else if(k==='exercises'){n=(d.exercises||[]).length+(d.writing||[]).length;c=(d.exercises||[]).filter((q,i)=>correct(q,p.exercises?.[i])).length+new Set((Array.isArray(p.writingApproved)?p.writingApproved:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<(d.writing||[]).length)).size;}
     else if(k==='tests'||k==='grammar_tests'){n=d[k].length;c=d[k].filter((q,i)=>correct(q,p[k]?.[i])).length;}
     else {n=1;c=p.read?.[k]===true?1:0;}
     parts[k]={done:c,total:n,percent:percent(c,n)}; total+=n;completed+=c;
   }
   const test=parts.tests;
   // Practice required for every section; 80% test threshold, exercise corrections required.
   const done=total>0&&Object.entries(parts).every(([k,v])=>(k==='tests'||k==='grammar_tests')?v.done>=Math.ceil(v.total*.8):v.done===v.total);
   return {parts,done,total,completed,percent:done?100:Math.min(99,percent(completed,total)),testScore:test?test.percent:null,grammarScore:parts.grammar_tests?.percent??null};
 }
 function merge(a={},b={}){
   const p={read:{...(a.read||{}),...(b.read||{})},words:[...new Set([...(Array.isArray(a.words)?a.words:[]),...(Array.isArray(b.words)?b.words:[])])],cards:[...new Set([...(Array.isArray(a.cards)?a.cards:[]),...(Array.isArray(b.cards)?b.cards:[])])],match:[...new Set([...(Array.isArray(a.match)?a.match:[]),...(Array.isArray(b.match)?b.match:[])])],grammar_tests:{...(a.grammar_tests||{}),...(b.grammar_tests||{})},exercises:{...(a.exercises||{}),...(b.exercises||{})},review:{...(a.review||{}),...(b.review||{})},tests:{...(a.tests||{}),...(b.tests||{})}};
   if(b.current&&typeof b.current==='object')p.current=b.current;else if(a.current&&typeof a.current==='object')p.current=a.current;
   if(typeof b.note==='string'||typeof a.note==='string')p.note=typeof b.note==='string'?b.note:a.note;
   return p;
 }
 // Stable order with the correct choice never systematically first.
 function options(q,i){const a=(q.options||[]).slice();if(a.length<2)return [];const shift=(i+1)%a.length;return a.slice(shift).concat(a.slice(0,shift));}
 // Excel CSV quoted cells; rows become the same readable text format.
 function csvText(s){
   const delimiter=(String(s).split(/\r?\n/)[0].includes(';')?';':',');
   let out=[],row=[],cell='',quoted=false;
   for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===delimiter){row.push(cell);cell='';}else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));out.push(row.join(' | ').replace(/(?:\s*\|\s*)+$/,''));row=[];cell='';}else cell+=c;}
   if(quoted)throw Error('CSV faylda qo‘shtirnoq yopilmagan.');
   row.push(cell.replace(/\r$/,''));out.push(row.join(' | ').replace(/(?:\s*\|\s*)+$/,''));
   return out.join('\n');
 }
 function matchGroups(words,size=5){
   const groups=[];
   words.forEach((w,i)=>{let g=groups.find(v=>v.length<size&&!v.some(j=>norm(words[j].uz)===norm(w.uz)));
     if(!g){g=[];groups.push(g);}g.push(i);
   });return groups;
 }
 function currentLabel(d,p){
   const s=summarize(d,p),cur=p?.current;
   if(s.done)return 'Tugallangan';
   if(!cur&&!s.completed)return 'Boshlanmagan';
   let k=cur?.section;if(!s.parts[k])k=available(d).find(x=>s.parts[x].done<s.parts[x].total);
   if(!k)return 'Boshlanmagan';
   const i=Number.isInteger(cur?.index)&&cur.section===k?Math.min(s.parts[k].total,cur.index+1):s.parts[k].done;
   if(k==='exercises'&&cur?.group&&practiceTitles[cur.group]){const g=practiceGroups(d)[cur.group];const pos=g.indexOf(cur.index);if(pos>=0)return titles[k]+' › '+practiceTitles[cur.group]+' · '+(pos+1)+'/'+g.length;}
   return titles[k]+' · '+Math.max(0,i)+'/'+s.parts[k].total;
 }
 return {template,titles,practiceTitles,practiceGroups,reviewDue,recordPractice,wrongTopics,parse,summarize,merge,correct,options,available,section,csvText,matchGroups,currentLabel};
});
