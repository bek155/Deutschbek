const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../course/ustoz305-core.js');global.DBUstoz305Core=C;require('../course/ustoz305-content.js');
const D=global.DBUstoz305Content;
const headings={words:"SO'ZLAR",grammar:'GRAMMATIK TEST',exercises:'MASHQLAR',readingText:'LESEN MATNI',reading:'LESEN SAVOLLARI',audio1:'HÖREN 1',audio2:'HÖREN 2',listening:'HÖREN SAVOLLARI',writing:'SCHREIBEN',speaking:'SPRECHEN',final:'YAKUNIY TEST'};
const headers={words:'Nemischa | Tarjima | Ko‘plik / shakli | Misol gap | Gap tarjimasi | Bo‘sh joyli gap | Gap javobi',grammar:'Savol | To‘g‘ri javob | Xato 1 | Xato 2',exercises:'Savol | To‘g‘ri javob',reading:'Savol | To‘g‘ri javob | Xato 1 | Xato 2',listening:'Audio | Savol | To‘g‘ri javob | Xato 1 | Xato 2',final:'Tur | Savol | To‘g‘ri javob | Xato 1 | Xato 2'};
const docText=p=>'MAVZU: W-Fragen – So‘roq so‘zlar (A1)\n\n'+Object.keys(headings).map(k=>'['+headings[k]+']\n'+(headers[k]?headers[k]+'\n':'')+C.format(p)[k]).join('\n\n');
test('Word table extraction imports all eight sections, including empty plural cells and two-column exercises',()=>{
 const p=D.wfragen(),parsed=C.importText(docText(p));assert.equal(parsed.level,'A1');assert.match(parsed.title,/W-Fragen/);
 const pack=C.parse(parsed.form);assert.deepEqual(C.validate(pack),[]);assert.deepEqual(pack,p);assert.equal(pack.words.length,30);assert.equal(pack.final.length,20);
});
test('legacy or incomplete template cannot silently import as eight-section assignment',()=>{
 assert.throws(()=>C.importText('[SO\'ZLAR]\nwer | kim'),/to‘liq emas/);assert.throws(()=>C.importText('[UNKNOWN]'),/Noma’lum/);
});
test('only admin sees direct assignment entry, explicit selection is required and group route survives',()=>{
 const tasks=fs.readFileSync('course/tasks.js','utf8'),ui=fs.readFileSync('course/ustoz305.js','utf8'),sql=fs.readFileSync('supabase_admin_course_v309.sql','utf8');
 assert.match(tasks,/if\(!scope\)\$id\('dbTaskAdminCourse305'\)\.onclick/);
 assert.match(ui,/if\(typeof isAdmin!=='function'\|\|!isAdmin\(\)\)/);assert.match(ui,/group\.admin\?'Admin/);assert.match(ui,/id:null,name:'Admin',admin:true/);
 assert.match(sql,/gid is null and not public.chat_is_admin\(\)/);assert.match(sql,/t.group_id is null and not public.chat_is_admin\(\)/);
 assert.match(sql,/t.group_id is not null and not exists/);assert.match(sql,/where task_id=tid and user_id=a for update/);assert.match(sql,/admin_course305_words enable row level security/);
 assert.match(sql,/from ustoz_private.course305_words where group_id=t.group_id/);
});
