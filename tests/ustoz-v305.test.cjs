const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const C=require('../course/ustoz305-core.js');global.DBUstoz305Core=C;require('../course/ustoz305-content.js');const sample=()=>global.DBUstoz305Content.sample();
test('eight-part sample has all counts and exactly 20 balanced final questions',()=>{
 const p=sample();assert.deepEqual(C.validate(p),[]);assert.deepEqual(C.validate(C.parse(C.format(p))),[]);assert.equal(p.words.length,30);assert.equal(p.audio.length,2);
 for(const [cat,n] of Object.entries({wort:5,grammatik:5,satzbau:4,korrektur:3,lesen:3}))assert.equal(p.final.filter(q=>q.category===cat).length,n);
 assert.deepEqual(C.validate({...p,final:p.final.slice(0,19)}).length>0,true);
});
test('student cannot open final before manual approvals and all required steps',()=>{
 const passes={grammar:true,exercises:true,reading:true,listening:true,final:true};for(let i=0;i<7;i++)passes['v'+i]=true;
 const s={passes,reviews:{words:{status:'approved'},writing:{status:'approved'},speaking:{status:'pending'}}};
 assert.equal(C.status(s).ready,false);s.reviews.speaking.status='approved';assert.equal(C.status(s).ready,true);assert.equal(C.status(s).done,true);
 s.passes.v2=false;assert.equal(C.status(s).done,false);
});
test('14/20 passes, 13/20 fails and fully completed practice is required',()=>{
 const questions=sample().final;const a=questions.map((q,i)=>i<14?q.answer:'incorrect');assert.equal(C.gradeSection(questions,a,.7).passed,true);a[13]='wrong';assert.equal(C.gradeSection(questions,a,.7).passed,false);assert.equal(C.gradeSection(questions,a).passed,false);
 a[19]='';assert.equal(C.gradeSection(questions,a,.7).passed,false);
});
test('vocabulary includes actual written, audio, article and context answers',()=>{
 const word=sample().words[0];assert.equal(C.expected(word,3),'der Apfel');assert.equal(C.expected(word,4),'der / die Äpfel');assert.equal(C.expected(word,5),'der Apfel');assert.equal(C.expected(word,6),'einen Apfel');
});
test('A1 all 50 lesson drafts meet structural constraints, including format round trip',()=>{
 const raw=JSON.parse(read('index.html').match(/<script[^>]*id="a1Course"[^>]*>([\s\S]*?)<\/script>/)[1]);const ctx={window:{}};vm.runInNewContext(read('course/a1-v297-data.js'),ctx);
 const meta=JSON.parse(read('course/cards-v292/A1.json'));const lookup=w=>meta[JSON.stringify(w.slice(0,2).map(x=>x.trim().normalize('NFC').toLowerCase()))];
 for(const [i,l] of raw.entries())assert.deepEqual(C.validate(C.parse(C.format(C.makeDraft(l,ctx.window.A1_V297_DATA[i],lookup)))),[],l.title);
});
test('existing app integration and scoped server checks',()=>{
 const html=read('index.html'),sw=read('sw.js'),sql=read('supabase_ustoz_v305.sql');const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=305);assert.ok(sw.includes('const VERSION = "'+version+'"'));
 for(const f of ['ustoz305-core.js','ustoz305-content.js','ustoz305.js']){assert.ok(html.includes(f+'?v='+version));assert.ok(sw.includes(f+'?v='+version));}
 assert.match(read('course/tasks.js'),/DBUstoz305\?\.mountStudent/);assert.match(read('course/ustoz.js'),/DBCourse312\.open/);assert.match(read('course/ustoz305.js'),/teacherStudentDetail/);
 assert.match(sql,/manage_group\(a,t.group_id\)/);assert.match(sql,/auth.uid\(\)/);assert.match(sql,/for update/);assert.match(sql,/when k='final' then 14/);
 assert.doesNotMatch(sql,/revoke all on all functions/);assert.match(sql,/enable row level security/);assert.match(html,/admin_adjust_tokens/);
});
