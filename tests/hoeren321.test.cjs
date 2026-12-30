const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('course/hoeren321.js','utf8'),sql=fs.readFileSync('supabase_course321.sql','utf8'),w={btoa,atob};
vm.runInNewContext(src,{window:w,Blob,Uint8Array});
const c=w.DBHoeren321;
test('accepts actual MP3 signature and rejects missing, non-MP3 and oversized files',()=>{
 assert.equal(c.validMp3(Uint8Array.from([73,68,51,4])),true);assert.equal(c.validMp3(Uint8Array.from([255,251,0,0])),true);
 assert.equal(c.validMp3(Uint8Array.from([1,2,3,4])),false);assert.equal(c.validMp3(new Uint8Array(2)),false);assert.equal(c.validMp3(new Uint8Array(2097153)),false);
});
test('audio bytes round trip without alteration, malformed input is rejected',async()=>{
 const bytes=Uint8Array.from([73,68,51,4,0,0,2,5,9,255]);const b64=await c.encode(new Blob([bytes],{type:'audio/mpeg'}));const blob=c.decode(b64);
 assert.equal(blob.type,'audio/mpeg');assert.deepEqual(new Uint8Array(await blob.arrayBuffer()),bytes);await assert.rejects(c.encode(new Blob(['text'])),/MP3/);
 assert.throws(()=>c.decode(btoa('text')),/MP3/);
});
test('private storage restricts write to scoped teacher and read to actual recipient',()=>{
 assert.match(sql,/enable row level security/);assert.match(sql,/revoke all on ustoz_private.course321_listening from public,anon,authenticated/);
 assert.match(sql,/manage_group\(a,t.group_id\)/);assert.match(sql,/s.task_id=p_task and s.user_id=a/);assert.match(sql,/if not teacher then raise insufficient_privilege/);
 assert.match(sql,/t.cancelled/);assert.match(sql,/revision=gen_random_uuid\(\)/);
});
test('version integrates teacher upload, student MP3 and account offline cache',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),course=fs.readFileSync('course/ustoz305.js','utf8');
 for(const s of [html,sw])assert.match(s,/hoeren321\.js\?v=321/);assert.match(course,/teacher:true/);assert.match(course,/DBHoeren321\.mount\(by\(r,'c320Hoeren'\),id,q.source/);
 assert.match(src,/a\+'\|'\+id\+'\|'\+slot/);assert.match(src,/indexedDB/);assert.match(src,/cached\?\.revision!==meta.revision/);
});
