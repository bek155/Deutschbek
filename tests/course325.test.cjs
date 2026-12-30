const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('course/ustoz305.js','utf8'),sql=fs.readFileSync('supabase_course325.sql','utf8');
test('success sound follows mute setting and never plays for wrong answer',async()=>{
 const body=src.slice(src.indexOf('function feedback('),src.indexOf(' function lockAnswer(',src.indexOf('function feedback(')));
 const heard=[],requests=[],ctx={VOICE:true,prepareSound(){},seq:0,attempt:1,marks:[null,null],persist(){},draw(){},busy:false,finished:false,w:{},qs:[{localAnswer:'kun'},{}],C:{norm:s=>s.toLowerCase()},navigator:{onLine:true},api:(path,method,data)=>{requests.push(data);return Promise.resolve(data.p_answer==='correct')},id:'task',k:'grammar',live:()=>true,r:{},a:['kun','correct'],correctSound:()=>heard.push(true)};
 vm.createContext(ctx);vm.runInContext(body+'\nthis.play=feedback;',ctx);
 ctx.play(0,'ayol');assert.equal(heard.length,0);ctx.play(0,'kun');assert.equal(heard.length,1);
 ctx.play(1,'wrong');await new Promise(setImmediate);assert.equal(heard.length,1);
 ctx.play(1,'correct');await new Promise(setImmediate);assert.equal(heard.length,2);
 ctx.VOICE=false;ctx.play(0,'kun');assert.equal(heard.length,2);assert.equal(requests.length,2);
});
test('matching signals only after correct match, legacy tasks reuse original success effect',()=>{
 const tasks=fs.readFileSync('course/tasks.js','utf8');assert.match(src,/if\(!correct\)\{[\s\S]*?return;\}correctSound\(\)/);
 assert.match(tasks,/if\(ok\)\{if\(typeof sfx==='function'\)sfx\(true\)/);
 assert.match(tasks,/if\(ok&&typeof sfx==='function'\)sfx\(true\)/);
});
test('server feedback is read-only and limited to assigned student and unlocked final',()=>{
 assert.match(sql,/auth.uid\(\)/);assert.match(sql,/user_id=a/);assert.match(sql,/t.cancelled/);assert.match(sql,/course305_status\(r.state\)->>'ready'/);
 assert.match(sql,/revoke all on function public.course325_check[\s\S]*?from public,anon,authenticated/);assert.doesNotMatch(sql,/\b(insert|update|delete)\s+(into|ustoz_private|from)\b/i);
});
test('cached answer hash produces success sound offline, wrong answer stays silent',async()=>{
 const crypto=require('node:crypto'),q='Wie heißt du?',expected='ich heiße max',hash=crypto.createHash('sha256').update(q+'\n'+expected).digest('hex');
 const body=src.slice(src.indexOf('function feedback('),src.indexOf(' function lockAnswer(',src.indexOf('function feedback(')));
 const heard=[],ctx={VOICE:true,prepareSound(){},seq:0,attempt:1,marks:[null,null],persist(){},draw(){},busy:false,finished:false,w:{},qs:[{q,feedbackHash:hash}],C:{norm:s=>s.toLowerCase()},navigator:{onLine:false},api:()=>{throw Error('offline network call')},w:{crypto:crypto.webcrypto,TextEncoder},Uint8Array,id:'task',k:'grammar',live:()=>true,r:{},a:['bad'],correctSound:()=>heard.push(true)};
 vm.createContext(ctx);vm.runInContext(body+'\nthis.play=feedback;',ctx);ctx.play(0,'bad');await new Promise(r=>setTimeout(r,35));assert.equal(heard.length,0);
 ctx.a[0]='Ich heiße Max';ctx.play(0,'Ich heiße Max');await new Promise(r=>setTimeout(r,35));assert.equal(heard.length,1);
 const migration=fs.readFileSync('supabase_course325_offline.sql','utf8');assert.match(migration,/value-'answer'/);assert.match(migration,/feedbackHash.*sha256/);
});
