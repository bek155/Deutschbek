const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../course/ustoz305-core.js');
test('three graded stages plus free list; no old steps block completion',()=>{
 assert.deepEqual(C.stages,['Kartochka','Moslashtirish','Test']);
 const s={passes:{v0:true,v1:true,v2:true,grammar:true,exercises:true,reading:true,final:true},reviews:{writing:{status:'approved'},speaking:{status:'approved'}}};
 assert.equal(C.status(s).done,true);s.passes.v2=false;assert.equal(C.status(s).complete.words,false);
 for(let i=3;i<=6;i++)s.passes['v'+i]=true;assert.equal(C.status(s).ready,false);
});
test('matching and test retain compatible answer data with previous stages and 70 percent threshold',()=>{
 const w={de:'der Tisch',uz:'stol'};
 assert.equal(C.expected(w,1),'stol');assert.equal(C.expected(w,2),'stol');
 const qs=Array(10).fill({answer:'stol'});assert.equal(C.gradeSection(qs,Array(7).fill('stol').concat(Array(3).fill('x')),.7).passed,true);
});
test('learner menu shows list, cards, paired matching and choices only',()=>{
 const ui=fs.readFileSync('course/ustoz305.js','utf8'),sql=fs.readFileSync('supabase_course323.sql','utf8');
 assert.ok(ui.includes('So‘zlar ro‘yxati'));assert.ok(ui.includes('data-match-left'));assert.ok(ui.includes('data-match-right'));assert.ok(ui.includes('tarjimasini tanlang.'));
 assert.ok(!ui.includes('if(stage===5)'));assert.match(sql,/generate_series\(0,2\)/);assert.match(sql,/for v in 1\.\.2 loop/);assert.match(sql,/k not in \('v0','v1','v2','grammar'/);
 assert.match(sql,/course316_credit/);assert.ok(!sql.includes('delete from ustoz_private.course305_students'));
});
