const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../course/task-core.js');
test('single file yields all seven study sections',()=>{
 const p=C.parse(C.template);assert.deepEqual(p.errors,[]);assert.equal(C.available(p.data).length,7);
 assert.equal(p.data.words[1].plural,'die Frühstücke');
 assert.equal(p.data.exercises[0].answer,'stehe');
 assert.equal(p.data.tests[0].options.length,3);
});
test('vocabulary only automatically produces writing and tests with valid answers',()=>{
 const p=C.parse('die Hoffnung — umid\ndie Freiheit — erkinlik\ndas Ziel — maqsad\ndie Geduld — sabr\ndas Wissen — bilim');
 assert.equal(p.data.words.length,5);assert.equal(p.data.tests.length,5);assert.equal(p.data.exercises.length,5);
 p.data.tests.forEach((q,i)=>{assert.ok(C.options(q,i).includes(q.answer));assert.equal(new Set(q.options).size,4);});
 assert.equal(C.parse('die Hoffnung — umid').data.tests[0].options.length,0);
});
test('questions, malformed input and CSV',()=>{
 assert.equal(C.parse('[TESTLAR]\nS: Was?\nT: Ja\nX: Nein').data.tests[0].answer,'Ja');
 assert.ok(C.parse('[MASHQLAR]\nIch bin').errors.length);
 assert.equal(C.csvText('MAVZU: X\n[SO\'ZLAR]\n"das Haus","uy"').split('\n')[2],'das Haus | uy');
 assert.equal(C.parse('[SO\'ZLAR]\ndas Haus | uy\ndas Haus | uy').data.words.length,1);
});
test('progress and scoring, merged across sessions',()=>{
 const d=C.parse(C.template).data;
 const a=C.merge({}, {words:[0,1],cards:[0],read:{theory:true}});
 const b=C.merge(a,{words:[2],cards:[1,2],match:[0,1,2],grammar_tests:{0:'stehe'},exercises:Object.fromEntries(d.exercises.map((q,i)=>[i,q.answer])),tests:{0:'o‘rnidan turmoq'},note:'Izoh'});
 b.writingApproved=d.writing.map((_,i)=>i);assert.equal(C.summarize(d,b).percent,100);assert.equal(C.summarize(d,b).done,true);
 assert.equal(C.summarize(d,C.merge(b,{tests:{0:'uxlash'}})).done,false);
 assert.equal(C.summarize(d,{words:[0,0,99]}).parts.words.done,1);
});
test('version, scripts, nav, Android shell and SQL boundaries',()=>{
 const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),sql=fs.readFileSync(path.join(root,'supabase_tasks_v298.sql'),'utf8');
 const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=298);assert.ok(sw.includes('const VERSION = "'+version+'"'));
 for(const f of ['task-core.js','task-import.js','tasks.js','tasks.css']){assert.ok(html.includes(f+'?v='+version));assert.ok(sw.includes(f+'?v='+version));}
 assert.match(html,/id="t6"/);assert.match(html,/id="dbTaskAdminOpen"/);
 assert.match(sql,/security invoker/i);assert.match(sql,/enable row level security/);assert.match(sql,/grant insert\(task_id,user_id\),update\(progress\)/i);
});
