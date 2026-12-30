const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const C=require('../course/ustoz305-core.js');
test('v319 vocabulary automatically completes, final still requires writing and speaking',()=>{
 const passes=Object.fromEntries(Array.from({length:7},(_,i)=>['v'+i,true]));Object.assign(passes,{grammar:true,exercises:true,reading:true,listening:true});
 const s={passes,reviews:{writing:{status:'approved'},speaking:{status:'pending'}}};assert.equal(C.status(s).complete.words,true);assert.equal(C.status(s).ready,false);s.reviews.speaking.status='approved';assert.equal(C.status(s).ready,true);
 passes.v2=false;assert.equal(C.status(s).ready,false);
});
test('version and offline module use 319, no AI endpoint',()=>{
 const version=Number(/APP_VERSION = (\d+)/.exec(read('index.html'))[1]);assert.ok(version>=319);assert.ok(read('sw.js').includes('VERSION = "'+version+'"'));
 for(const f of ['index.html','sw.js'])assert.ok(read(f).includes('course319.js?v='+version));
 const m=read('course/course319.js');assert.match(m,/MediaRecorder/);assert.match(m,/indexedDB/);assert.match(m,/request_review/);assert.doesNotMatch(m,/api\.openai\.com|speechRecognition|webkitSpeechRecognition|generativelanguage/);
 const w={addEventListener(){}};vm.runInNewContext(m,{window:w});assert.equal(typeof w.DBCourse319.speaking,'function');assert.equal(typeof w.DBCourse319.reviewWriting,'function');
});
test('server grants voice only to authenticated, validates limits and rubric',()=>{
 const sql=read('supabase_course319.sql');assert.match(sql,/enable row level security/);assert.match(sql,/revoke all on ustoz_private.course319_audio from public,anon,authenticated/);assert.match(sql,/manage_group\(a,t.group_id\)/);assert.match(sql,/score>=140/);assert.match(sql,/0 and 40/);assert.match(sql,/0 and 30/);assert.match(sql,/0 and 20/);assert.match(sql,/0 and 10/);assert.match(sql,/first_score/);assert.match(sql,/best_score/);
});
test('role panes are distinct and teacher visibility comes from scoped overview',()=>{
 const s=read('course/tasks.js');for(const k of ['dbTaskStudentPane','dbTaskManagement','dbTaskRoleTabs'])assert.ok(s.includes(k));
 assert.match(s,/rpc\('overview'\)/);assert.match(s,/manager\.hidden=!allowed\|\|side!==/);
});
