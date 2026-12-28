const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../course/task-core.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('seven main sections, four practice categories and writing prompt',()=>{
 const {data:d,errors}=C.parse(C.template);assert.deepEqual(errors,[]);assert.equal(C.available(d).length,7);assert.deepEqual(Object.keys(C.practiceGroups(d)),['build','correct','transform','writing']);
 for(const a of Object.values(C.practiceGroups(d)))assert.ok(a.length);const q=d.exercises[1];assert.equal(q.q.split(' / ').length,8);assert.equal(q.alternatives.length,2);assert.equal(C.correct(q,'Gestern habe ich schnell einen wichtigen Auftrag erledigt'),true);assert.equal(C.correct(q,'Ich haben gestern schnell einen wichtigen Auftrag erledigen'),false);assert.ok(q.hint&&q.topic&&q.explanation);
 assert.ok(C.parse('[GAP TUZISH]\nich / habe').errors.length>=1);assert.equal(C.parse('[SCHREIBEN]\nTopshiriq | Mezon\nSchreiben Sie drei Sätze. | Wortschatz').data.writing.length,1);
});
test('writing approval is required and current position identifies the subgroup',()=>{
 const d=C.parse('[GAP TUZISH]\n  ich / haben / Hund | Ich habe einen Hund. | Muqobil: Einen Hund habe ich.\n[SCHREIBEN]\nZwei Sätze schreiben').data;
 const p={exercises:{0:'Einen Hund habe ich'}};assert.equal(C.summarize(d,p).done,false);assert.equal(C.summarize(d,{...p,writingApproved:[0]}).done,true);assert.equal(C.summarize(d,{...p,writingApproved:[9]}).done,false);
 assert.match(C.currentLabel(d,{...p,current:{section:'exercises',group:'writing',index:0}}),/Schreiben · 1\/1/);
 const legacy=C.parse('[MASHQLAR]\nIch ___ früh auf. | stehe').data;delete legacy.writing;assert.equal(C.summarize(legacy,{exercises:{0:'stehe'}}).done,true);
});
test('spaced retry: incorrect items return today, then 1, 3, 7 days, then retire',()=>{
 const d=C.parse(C.template).data;const day=86400000,t=100000000;let r=C.recordPractice(null,false,t);assert.equal(r.wrong,1);assert.deepEqual(C.reviewDue(d,{review:{1:r}},t),[1]);
 r=C.recordPractice(r,true,t);assert.equal(r.due,t+day);assert.deepEqual(C.reviewDue(d,{review:{1:r}},t),[]);assert.deepEqual(C.recordPractice(r,true,t),r);
 r=C.recordPractice(r,true,r.due);assert.equal(r.due,t+4*day);r=C.recordPractice(r,true,r.due);assert.equal(r.due,t+11*day);r=C.recordPractice(r,true,r.due);assert.equal(r.due,null);assert.deepEqual(C.reviewDue(d,{review:{1:r}},t+12*day),[]);assert.equal(C.wrongTopics(d,{review:{1:r}})[0][0],'Perfekt va Akkusativ');
});
test('server-only writing approval, admin permission, notifications and version',()=>{
 const sql=read('supabase_tasks_v300.sql'),ui=read('course/tasks.js');assert.match(sql,/enable row level security/i);assert.match(sql,/grant select on public.db_task_writing to authenticated/i);assert.match(sql,/auth.uid\(\) is null or not public.chat_is_admin\(\)/);assert.match(sql,/writing_approved=coalesce/i);assert.match(sql,/writing_submitted/);assert.match(sql,/writing_reviewed/);assert.match(ui,/p_revision:r.revision/);assert.match(ui,/writingApproved:latest.writing_approved/);const version=Number(/var APP_VERSION = (\d+);/.exec(read('index.html'))[1]);assert.ok(version>=300);assert.ok(read('sw.js').includes('const VERSION = "'+version+'"'));
});
