const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../course/ustoz305-core.js');global.DBUstoz305Core=C;require('../course/ustoz305-content.js');
test('old and new assignments have seven sections, listening cannot block final',()=>{
 const passes=Object.fromEntries(Array.from({length:7},(_,i)=>['v'+i,true]));Object.assign(passes,{grammar:true,exercises:true,reading:true,listening:false});
 const s={passes,reviews:{writing:{status:'approved'},speaking:{status:'approved'}}};
 assert.equal(Object.keys(C.names).length,7);assert.equal(C.status(s).count,6);assert.equal(C.status(s).ready,true);
 passes.final=true;assert.equal(C.status(s).done,true);passes.listening=true;assert.equal(C.status(s).count,7);
 s.reviews.writing.status='pending';assert.equal(C.status(s).ready,false);
});
test('new assignment can be created without audio, old formats import and preserve other content',()=>{
 const p=global.DBUstoz305Content.sample();const f=C.format(p),next=C.parse(f);
 assert.equal(next.audio.length,0);assert.equal(next.listening.length,0);assert.deepEqual(C.validate(next),[]);
 const headings={words:"SO'ZLAR",grammar:'GRAMMATIK TEST',exercises:'MASHQLAR',readingText:'LESEN MATNI',reading:'LESEN SAVOLLARI',writing:'SCHREIBEN',speaking:'SPRECHEN',final:'YAKUNIY TEST'};
 const text=Object.entries(headings).map(([key,title])=>'['+title+']\n'+f[key]).join('\n\n');
 assert.deepEqual(C.validate(C.parse(C.importText(text).form)),[]);
 assert.deepEqual(C.validate(C.parse(C.importText(text+'\n[HÖREN 1]\nHallo.\n[HÖREN 2]\nGuten Tag.\n[HÖREN SAVOLLARI]\n1 | Q | A').form)),[]);
});
test('no audio-only vocabulary stage, no Hören in task editor, server scales percentages by seven',()=>{
 const ui=fs.readFileSync('course/ustoz305.js','utf8'),sql=fs.readFileSync('supabase_course322.sql','utf8');
 assert.ok(!C.stages.includes('Eshitib yozish'));assert.ok(!ui.includes('if(stage===5)'));assert.ok(!ui.includes('Hören —'));
 assert.match(sql,/ready and n=7/);assert.match(sql,/\*100\/7/);assert.ok(!sql.includes("('listening',10)"));
 assert.ok(Number(/APP_VERSION = (\d+)/.exec(fs.readFileSync('index.html','utf8'))[1])>=322);
});
