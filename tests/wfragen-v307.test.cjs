const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../course/ustoz305-core.js');global.DBUstoz305Core=C;require('../course/ustoz305-content.js');
const D=global.DBUstoz305Content;
test('W-Fragen template has all eight parts and round-trips without content loss',()=>{
 const p=D.wfragen();assert.deepEqual(C.validate(p),[]);assert.deepEqual(C.parse(C.format(p)),p);
 for(const [k,n] of Object.entries(C.counts))assert.equal(p[k].length,n);
 assert.equal(p.audio.length,2);for(const s of [1,2])assert.equal(p.listening.filter(q=>q.source===s).length,5);
 for(const [k,n] of Object.entries({wort:5,grammatik:5,satzbau:4,korrektur:3,lesen:3}))assert.equal(p.final.filter(q=>q.category===k).length,n);
 assert.deepEqual(C.validate(D.sample()),[]);
});
test('every W-Fragen vocabulary item supports translation, dictation and meaningful contextual practice',()=>{
 const p=D.wfragen();assert.equal(new Set(p.words.map(w=>w.de)).size,30);
 for(const w of p.words){
  assert.ok(w.uz&&w.example&&w.translation&&w.gapAnswer,w.de);
  assert.equal(w.gap.replace('___',w.gapAnswer),w.example+' — '+w.translation);
  assert.equal(C.expected(w,2),w.uz);assert.equal(C.expected(w,3),w.de);assert.equal(C.expected(w,5),w.de);assert.equal(C.expected(w,6),w.gapAnswer);
  if(C.article(w))assert.ok(w.plural&&C.expected(w,4));
 }
 for(const word of ['wer','was','wo','woher','wohin','wann','warum','wie','wie viel','wie viele','wie lange','wie oft','wen','wem'])assert.ok(p.words.some(w=>w.de===word));
});
test('template opens the existing editable A1 assignment form instead of sending an assignment',()=>{
 const js=fs.readFileSync('course/ustoz305.js','utf8');
 assert.match(js,/btn\('c305WFragen','Tayyor W-Fragen · So‘roq so‘zlar'\)/);
 assert.match(js,/by\(r,'c305WFragen'\)\.onclick=\(\)=>\{level\.value='A1';updateCat\(\);load\(D\.wfragen\(\),'W-Fragen · So‘roq so‘zlar'\);\};/);
 assert.match(js,/btn\('c305Sample'/);
});
