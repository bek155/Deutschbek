const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../course/task-core.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('v299 seven ordered steps and separate 80% grammar/final tests',()=>{
 const d=C.parse(C.template).data;
 assert.deepEqual(C.available(d),['theory','grammar_tests','words','cards','match','exercises','tests']);
 const base={words:[0,1,2],cards:[0,1,2],match:[0,1,2],read:{theory:true},exercises:Object.fromEntries(d.exercises.map((q,i)=>[i,q.answer])),tests:{0:'oʻrnidan turmoq'}};
 assert.equal(C.summarize(d,base).done,false);
 const full=C.merge(base,{grammar_tests:{0:'stehe'},current:{section:'grammar_tests',index:0}});
 full.writingApproved=d.writing.map((_,i)=>i);assert.equal(C.summarize(d,full).done,true);assert.equal(C.currentLabel(d,full),'Tugallangan');
 assert.match(C.currentLabel(d,{current:{section:'match',index:1}}),/Sherigini top · 2\/3/);
 assert.equal(C.correct({answer:'do‘st'},"do'st"),true);
 assert.equal(d.grammar_tests[0].explanation,'Ich bilan stehe ishlatiladi.');
});
test('matching groups cover every word once and never have ambiguous translations',()=>{
 const words=Array.from({length:30},(_,i)=>({de:'W'+i,uz:'U'+(i%6)}));const groups=C.matchGroups(words);
 assert.equal(new Set(groups.flat()).size,30);for(const g of groups){assert.ok(g.length<=5);assert.equal(new Set(g.map(i=>words[i].uz)).size,g.length)}
 const old=C.parse(C.template).data;old.schema=1;assert.ok(!C.available(old).includes('match'));
});
test('server rewards, restricted RPCs, app and notification integration',()=>{
 const sql=read('supabase_tasks_v299.sql'),ui=read('course/tasks.js'),sw=read('sw.js'),html=read('index.html');
 const v=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(v>=299);assert.ok(sw.includes('const VERSION = "'+v+'"'));
 assert.match(ui,/p_answer:a\.answer/);assert.doesNotMatch(ui,/p_delta:/);assert.match(sql,/primary key\s*\(task_id,user_id,section,item_index,correct\)/i);
 assert.match(sw,/addEventListener\(['"]push['"]/);assert.match(sw,/notificationclick/);assert.ok(html.includes('task-notifications.js?v='+v));
 assert.match(read('course/task-notifications.js'),/requestPermission/);assert.match(read('supabase_task_push_cron_v299.sql'),/cron\.schedule/);
 assert.ok(fs.statSync(path.join(__dirname,'../course/Akkusativ-v299.docx')).size>10000);
});
