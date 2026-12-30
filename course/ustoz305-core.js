/* Original course assignments: seven required parts, teacher-owned authoring. */
(function(root,factory){const c=factory();if(typeof module==='object'&&module.exports)module.exports=c;else root.DBUstoz305Core=c;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const names={words:'Wortschatz',grammar:'Grammatik',exercises:'Übungen',reading:'Lesen',writing:'Schreiben',speaking:'Sprechen',final:'Abschlusstest'};
const stages=['Kartochka','Moslashtirish','Test'];
const counts={words:30,grammar:20,exercises:20,reading:10,writing:2,speaking:5,final:20};
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[‘’ʻʼ`]/g,"'").trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim();
const unique=(a,key)=>a.filter((x,i)=>a.findIndex(y=>key(y)===key(x))===i);
const Q=(q,answer,options=[],category='',source=0)=>({q,answer,options:unique([answer,...options].filter(Boolean),norm).length>1?unique([answer,...options].filter(Boolean),norm):[],category,source});
const parts=s=>s.split('|').map(x=>x.trim());
const lines=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
function parse(form){
 const p={words:lines(form.words).map(l=>{const [de,uz,plural='',example='',translation='',gap='',gapAnswer='']=parts(l);return {de,uz,plural,example,translation,gap,gapAnswer};}),
 readingText:String(form.readingText||'').trim(),audio:[],listening:[],writing:lines(form.writing),speaking:lines(form.speaking)};
 for(const k of ['grammar','exercises','reading','final'])p[k]=lines(form[k]).map(l=>{let a=parts(l),category='',source=0;if(k==='final')category=a.shift();if(k==='listening')source=Number(a.shift());return Q(a[0]||'',a[1]||'',a.slice(2),category,source);});
 return p;
}
// The complete eight-section Word/TXT template is distinct from legacy task imports.
function importText(text){
 const sections={"so'zlar":"words","sozlar":"words","wortschatz":"words","grammatik test":"grammar","grammatik":"grammar","mashqlar":"exercises","übungen":"exercises","lesen matni":"readingText","lesen savollari":"reading","hören 1":"audio1","hören 2":"audio2","hören savollari":"listening","schreiben":"writing","sprechen":"speaking","yakuniy test":"final","abschlusstest":"final"};
 const all=[...new Set(Object.values(sections))],out=Object.fromEntries(all.map(k=>[k,[]]));let current='',title='',level='';
 const keys=new Set();
 for(const raw of String(text||'').split(/\r?\n/)){
  const l=raw.trim();if(!l)continue;
  const t=/^MAVZU\s*:\s*(.+)$/i.exec(l);
  if(t&&!current){title=t[1].trim();level=/\b(A1|A2|B1|B2|C1)\b/i.exec(title)?.[1]?.toUpperCase()||'';continue;}
  const h=/^\[([^\]]+)\]$/.exec(l);
  if(h){current=sections[norm(h[1])];if(!current)throw Error('Noma’lum bo‘lim: '+h[1]);if(keys.has(current))throw Error('Bo‘lim takrorlangan: '+h[1]);keys.add(current);continue;}
  if(!current)continue;
  const [a,b]=parts(l).map(norm);
  if((current==='words'&&a==='nemischa'&&(b==='tarjima'||b==="o'zbekcha"))||(['grammar','exercises','reading'].includes(current)&&a==='savol'&&b==="to'g'ri javob")||(current==='listening'&&a==='audio'&&b==='savol')||(current==='final'&&a==='tur'&&b==='savol'))continue;
  out[current].push(l);
 }
 const required=all.filter(k=>!['audio1','audio2','listening'].includes(k));if(required.some(k=>!keys.has(k)))throw Error('7 bo‘limli faylning sarlavhalari to‘liq emas: '+required.filter(k=>!keys.has(k)).join(', '));
 return {form:Object.fromEntries(all.map(k=>[k,out[k].join('\n')])),title,level};
}
function format(p){
 const f={words:p.words.map(w=>[w.de,w.uz,w.plural,w.example,w.translation,w.gap,w.gapAnswer].join(' | ')).join('\n'),readingText:p.readingText,writing:p.writing.join('\n'),speaking:p.speaking.join('\n')};
 for(const k of ['grammar','exercises','reading','final'])f[k]=p[k].map(q=>[...(k==='final'?[q.category]:k==='listening'?[q.source]:[]),q.q,q.answer,...q.options.filter(v=>norm(v)!==norm(q.answer))].join(' | ')).join('\n');return f;
}
function validate(p){
 const err=[];for(const [k,n] of Object.entries(counts)){if(!Array.isArray(p[k])||p[k].length!==n)err.push(names[k]+': '+n+' ta kerak ('+(p[k]?.length||0)+' ta bor).');}
 if(p.words.some(w=>!w.de||!w.uz||!w.example||!w.translation||!!w.gap!==!!w.gapAnswer))err.push('Har bir so‘z uchun tarjima, misol gap va uning tarjimasi kerak; bo‘sh joy va javob juft bo‘lsin.');
 if(unique(p.words,w=>norm(w.de)+'|'+norm(w.uz)).length!==p.words.length)err.push('Takroriy lug‘at bor.');
 if(!p.readingText)err.push('Lesen matni kerak.');
 for(const k of ['grammar','exercises','reading','final']){
  if(p[k].some(q=>!q.q||!q.answer||q.q.length>1000||q.answer.length>1000)||unique(p[k],q=>norm(q.q)+(k==='listening'?q.source:'')).length!==p[k].length)err.push(names[k]+': savollar noyob va javobli bo‘lishi kerak.');
 }
 const cat={wort:5,grammatik:5,satzbau:4,korrektur:3,lesen:3};
 if(p.final.some(q=>q.options.length<2||!Object.hasOwn(cat,q.category))||Object.entries(cat).some(([k,n])=>p.final.filter(q=>q.category===k).length!==n))err.push('Yakuniy test: 5 wort, 5 grammatik, 4 satzbau, 3 korrektur, 3 lesen; har birida kamida 2 variant.');
 return err;
}
const article=w=>/^(der|die|das)\s/i.exec(w.de)?.[1]||'';
function expected(w,stage){return ['seen',w.uz,w.uz,w.de,article(w)?[article(w),w.plural].filter(Boolean).join(' / '):'',w.de,w.gapAnswer||w.example][stage];}
function gradeSection(qs,answers,threshold=1){
 const good=qs.map((q,i)=>!!norm(answers[i])&&norm(answers[i])===norm(q.answer));const score=good.filter(Boolean).length;
 return {correct:good,score,total:qs.length,passed:answers.length===qs.length&&answers.every(v=>String(v||'').trim())&&score>=Math.ceil(qs.length*threshold)};
}
function status(state={}){
 const pass=state.passes||{},reviews=state.reviews||{};
 const complete=Object.fromEntries(Object.keys(names).map(k=>[k,k==='words'?stages.every((_,i)=>pass['v'+i]===true):k==='writing'||k==='speaking'?reviews[k]?.status==='approved':pass[k]===true]));
 const ready=Object.keys(names).filter(k=>k!=='final').every(k=>complete[k]);return {complete,ready,done:ready&&complete.final,count:Object.values(complete).filter(Boolean).length};
}
function makeDraft(raw,extra,meta,level='A1'){
 const rawWords=unique([...raw.words,...raw.must],w=>norm(w[0])+'|'+norm(w[1])).slice(0,30);
 const words=rawWords.map(w=>{const m=meta(w)||[],ex=m[2]||'',tr=m[3]||'';return {de:w[0],uz:w[1],plural:m[0]==='noun'?m[1]||'':'',example:ex,translation:tr,gap:'',gapAnswer:''};});
 const examples=unique([...(raw.examples||[]),...(raw.dialogue||[])],x=>x[0]);
 const readText=extra?.reading||raw.passages?.map(r=>r[1]).join(' ')||examples.map(r=>r[0]).join(' ');
 const sentences=readText.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[];
 const moreExamples=sentences.map(x=>[x.trim(),'','']).filter(x=>x[0].split(/\s+/).length>=3);
 const base=(raw.questions||[]).map(r=>Q(r[0],r[1],r.slice(2)));
 const gap=(s,context='')=>{const a=s.match(/[\p{L}äöüß]+/gu)||[];return a.filter(v=>v.length>=2).slice(0,6).map(v=>Q(s.replace(new RegExp('(^|[^\\p{L}])'+v+'(?=[^\\p{L}]|$)','u'),(_,b)=>b+'___')+(context?' — '+context:''),v));};
 const grammar=unique([...base,...[...examples,...moreExamples].flatMap(r=>gap(r[0],r[2]))],q=>norm(q.q)).slice(0,20);
 const order=s=>{const t=s.match(/[^\s]+/g)||[];return t.length>=3?Q('So‘zlarni tartiblang: '+t.slice(1).concat(t[0]).join(' '),s):null;};
 const orderQs=unique([...examples,...moreExamples].map(r=>order(r[0])).filter(Boolean),q=>q.q);
 const fixes=unique([...examples,...moreExamples].filter(r=>r[0].split(/\s+/).length>=3).map(r=>{const a=r[0].split(/\s+/);return Q('Xatoni tuzating: '+[a[1],a[0],...a.slice(2)].join(' '),r[0]);}),q=>q.q);
 const translations=unique([...examples.filter(r=>r[2]).map(r=>Q('Nemischaga tarjima: '+r[2],r[0])),...words.filter(w=>w.example&&w.translation).map(w=>Q('Nemischaga tarjima: '+w.translation,w.example))],q=>q.q);
 const fill=unique([...examples,...moreExamples].flatMap(r=>gap(r[0],r[2])).map(q=>({...q,q:'Bo‘sh joyni to‘ldiring: '+q.q})),q=>q.q);
 const exercise=unique([...orderQs.slice(0,5),...fixes.slice(0,5),...fill.slice(0,5),...translations.slice(0,5),...orderQs,...fixes,...fill,...translations],q=>norm(q.q)).slice(0,20);
 const reading=unique([...(extra?.readingQuestions||[]).map(r=>Q(r[0],r[1],r.slice(2))),...sentences.flatMap(s=>gap(s.trim()))],q=>norm(q.q)).slice(0,10);
 const audio=[extra?.listening||examples.slice(0,Math.ceil(examples.length/2)).map(r=>r[0]).concat(moreExamples.slice(0,2).map(r=>r[0])).join(' '), extra?.listening2||examples.slice(Math.ceil(examples.length/2)).map(r=>r[0]).concat(moreExamples.slice(2,4).map(r=>r[0])).join(' ')];
 const listening=audio.flatMap((txt,i)=>{const snippets=(txt.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[]).map(s=>s.trim());const initial=i===0?(extra?.listeningQuestions||[]).map(r=>Q(r[0],r[1],r.slice(2),'',1)):[];const q=snippets.map((s,j)=>Q((j+1)+'-gapni tinglab yozing.',s,[],'',i+1));const cloze=snippets.flatMap((s,j)=>gap(s).map(v=>Q((j+1)+'-gap: '+v.q,v.answer,[],'',i+1)));return unique([...initial,...q,...cloze],x=>x.q).slice(0,5);});
 const choiceFor=(q,category)=>{const sameText=(category==='lesen'?readText:examples.map(x=>x[0]).join(' ')).match(/[\p{L}]+/gu)||[];const choices=unique(sameText.filter(x=>norm(x)!==norm(q.answer)&&x.length>=2),norm).slice(0,3);return Q(q.q,q.answer,q.options.length>1?q.options:choices,category);};
 const wordqs=words.slice(0,5).map((w,i)=>Q('„'+w.de+'“ — tarjimasi?',w.uz,words.slice(i+5,i+8).map(v=>v.uz),'wort'));
 const gramm=base.concat(grammar.filter(q=>!base.includes(q))).slice(0,5).map(q=>choiceFor(q,'grammatik'));
 const orderFinal=unique([...orderQs,...sentences.map(s=>order(s.trim())).filter(Boolean)],q=>q.q).slice(0,4).map(q=>{const t=q.answer.split(' ');return Q(q.q,q.answer,[t.slice(1).concat(t[0]).join(' '),t.slice().reverse().join(' ')],'satzbau');});
 const correct=unique([...examples,...moreExamples],r=>r[0]).filter(r=>r[0].split(' ').length>=3).slice(0,3).map(r=>{const a=r[0].split(' '),wrong=[a[1],a[0],...a.slice(2)].join(' ');return Q('To‘g‘ri gapni tanlang: '+wrong,r[0],[wrong,a.slice().reverse().join(' ')],'korrektur');});
 const final=[...wordqs,...gramm,...orderFinal,...correct,...reading.slice(0,3).map(q=>choiceFor(q,'lesen'))].map(q=>({...q,q:({wort:'Lug‘at',grammatik:'Grammatik',satzbau:'Satzbau',korrektur:'Korrektur',lesen:'Lesen'}[q.category])+': '+q.q}));
 return {words,grammar,exercises:exercise,readingText:readText,reading,audio,listening,writing:[extra?.writing||raw.goal+' Mavzu bo‘yicha 5–8 gap yozing.','Mavzuga oid mustaqil dialog yoki xabar yozing; kamida 5 yangi so‘z ishlating.'],speaking:[...(extra?.speaking||[]), 'Mavzuga oid 5 gap ayting.','Sherigingizga 3 savol bering va javoblarni tinglang.','Mavzuga oid shaxsiy misol keltiring.','Yangi so‘zlardan 3 tasini gapda ishlating.','Mavzuni o‘z so‘zingiz bilan tushuntiring.'].slice(0,5),final};
}
function chapterRaw(content,n){
 const ls=content.lessons||[],gr=content.grammar||[],first=ls[0];if(!first)return null;
 const all=ls.flatMap(l=>l.words||[]),passages=ls.slice(0,2).map(l=>[l.title,l.text,l.translation]);
 const questions=gr.flatMap(g=>(g.questions||[]).map(r=>r.slice(0,5)));
 return {title:'Kapitel '+n+' · '+first.title,goal:first.uz||first.title,words:all,must:[],questions,examples:[],passages,
 extra:{reading:first.text,listening:ls[1]?.text||first.text,listening2:ls[2]?.text||first.text,writing:content.essays?.[0]?.[2]||'Verfassen Sie eine begründete Stellungnahme zum Thema (150–200 Wörter).',speaking:['Fassen Sie den zentralen Gedanken zusammen.','Nehmen Sie begründet Stellung.','Formulieren Sie ein Gegenargument.','Nennen Sie ein konkretes Beispiel.','Ziehen Sie ein differenziertes Fazit.']}};
}
// Matching is visualized from the dictionary, never from a previously submitted wrong answer.
function matchDraft(qs,saved,readonly=false,size=5){
 const signature=JSON.stringify(qs.map(q=>[q.q,q.translation]));
 const valid=saved?.signature===signature&&Array.isArray(saved.first)&&Array.isArray(saved.matched)&&saved.first.length===qs.length&&saved.matched.length===qs.length;
 const first=qs.map((q,i)=>{if(readonly)return q.translation;if(!valid)return '';const value=saved.first[i];const start=Math.floor(i/size)*size;return typeof value==='string'&&qs.slice(start,start+size).some(x=>norm(x.translation)===norm(value))?value:'';});
 const matched=qs.map((q,i)=>readonly||!!(valid&&saved.matched[i]===true&&first[i]));
 return {signature,first,matched};
}
function matchChoose(qs,state,index,value,size=5){
 if(!Number.isInteger(index)||index<0||index>=qs.length||state.matched[index])return false;
 const start=Math.floor(index/size)*size;
 if(!qs.slice(start,start+size).some(q=>norm(q.translation)===norm(value)))return false;
 if(!state.first[index])state.first[index]=value;
 if(norm(qs[index].translation)!==norm(value))return false;
 state.matched[index]=true;return true;
}
return {matchDraft,matchChoose,names,stages,counts,norm,parse,importText,format,validate,expected,article,status,gradeSection,makeDraft,chapterRaw,Q};
});
