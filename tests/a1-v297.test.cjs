const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
const raw=JSON.parse(html.match(/<script id="a1Course" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const window={},ctx=vm.createContext({window});
vm.runInContext(fs.readFileSync('course/a1-v297-data.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('course/a1-v297.js','utf8'),ctx);
const {attach,finalPool}=window.A1V297;
function lesson(r,i){
  const questions=r.questions.map(x=>({q:x[0],o:x.slice(1)}));
  r.examples.forEach((x,j)=>questions.push({q:'„'+x[0]+'“ — o‘zbekcha ma’nosi?',sq:x[0],o:[x[2],...r.examples.filter((_,k)=>j!==k).map(y=>y[2])]}));
  return attach(r,{title:r.title,ex:questions,words:r.words,must:r.must},i);
}
test('50 stable lessons with original course, original practice, at least 10 phrases and all four skills',()=>{
  assert.equal(raw.length,50);
  assert.equal(window.A1_V297_DATA.length,50);
  assert.equal(new Set(window.A1_V297_DATA.map(x=>x.reading)).size,50);
  assert.equal(new Set(window.A1_V297_DATA.map(x=>x.listening)).size,50);
  // Snapshot of existing ordered titles: prevents accidentally moving user results.
  assert.equal(crypto.createHash('sha256').update(raw.map(r=>r.title).join('\n')).digest('hex'), '29e9b2267060ed8804fdb49bd8b8361fcad0e51662fe7fc011826e53f2cb3d88');
  raw.forEach((r,i)=>{
    let t=lesson(r,i),d=t.a1v297;
    assert.equal(d.id,i+1);
    assert.equal(t.title,r.title);
    assert.equal(t.must,r.must);
    assert.ok(r.grammar.length>=3&&r.examples.length>=4&&r.pitfalls.length>=2);
    assert.equal(d.vocab.length,20,'vocabulary '+(i+1));
    assert.ok(d.phrases.length>=10,'phrases '+(i+1)+': '+d.phrases.length);
    assert.ok(d.phrases.every(x=>x.length===2&&x.every(Boolean)));
    assert.ok(d.reading.split(/\s+/).length>=36,'reading '+(i+1));
    assert.ok(d.translation&&d.listening.split(/\s+/).length>=12);
    assert.equal(d.speaking.length,3);
    assert.ok(d.writing&&d.model);
    assert.equal(d.listeningQuestions.length,3);assert.equal(d.readingQuestions.length,2);
    for(const q of d.listeningQuestions.concat(d.readingQuestions)){
      assert.equal(q.length,4);assert.equal(new Set(q).size,4);assert.ok(q.every(Boolean));
    }
    const final=finalPool(t);
    assert.equal(final.length,30,'final '+(i+1)+': '+final.length);
    assert.equal(new Set(final.map(x=>x.q)).size,30);
    assert.equal(final.filter(x=>x.q.startsWith('O‘qish matni:')).length,2);
    for(const q of final){assert.ok(q.o.length>=2);assert.equal(new Set(q.o).size,q.o.length);}
  });
});
test('A1 integrations do not change older keys, access rules, or wallet rewards',()=>{
  assert.match(html,/COURSE_PROGRESS_VERSIONS=\{A1:'a1v2'/);
  assert.match(html,/A1V297\.attach\(raw,t,i\)/);
  assert.match(html,/A1V297\.menu\(id,i,t\)/);
  assert.match(html,/A1V297\.finalPool\(t\)/);
  assert.match(html,/reading:t\.a1v297\?\[t\.a1v297\.reading\]/);
  assert.match(html,/var draft=store.get\(quizDraftKey\(id,i,"f"\)\)/);
  const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=297);
  assert.ok(sw.includes('const VERSION = "'+version+'";'));
  for(const path of ['a1-v297-data.js','a1-v297.js']){
    const asset='./course/'+path+'?v='+(path==='a1-v297.js'?version:297);
    assert.ok(html.includes('src="'+asset+'"'));
    assert.ok(sw.includes('"'+asset+'"'));
    assert.ok(fs.existsSync('course/'+path));
  }
});
