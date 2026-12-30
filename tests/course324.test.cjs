const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../course/ustoz305-core.js');
const qs=[{q:'der Schlüssel',translation:'kalit'},{q:'der Ball',translation:'to‘p'},{q:'der Tag',translation:'kun'},{q:'der Garten',translation:'bog‘'},{q:'der Schrank',translation:'shkaf'},{q:'die Frau',translation:'ayol'},{q:'die Zeitung',translation:'gazeta'}];
test('old response arrays are ignored; matched display starts clean',()=>{
 const s=C.matchDraft(qs,['kalit','to‘p','ayol','gazeta','gazeta']);
 assert.deepEqual(s.first,Array(7).fill(''));assert.deepEqual(s.matched,Array(7).fill(false));
});
test('wrong pair is never accepted, first wrong attempt is retained for actual scoring',()=>{
 const s=C.matchDraft(qs,null);
 assert.equal(C.matchChoose(qs,s,2,'ayol'),false);assert.equal(s.first[2],'');
 assert.equal(C.matchChoose(qs,s,2,'shkaf'),false);assert.equal(s.matched[2],false);assert.equal(s.first[2],'shkaf');
 assert.equal(C.matchChoose(qs,s,2,'kun'),true);assert.equal(s.matched[2],true);assert.equal(s.first[2],'shkaf');assert.equal(qs[2].translation,'kun');
 assert.equal(C.matchChoose(qs,s,4,'shkaf'),true);assert.equal(s.first[4],'shkaf');
});
test('correct matching survives reload, changed word ordering invalidates cached pair progress',()=>{
 const s=C.matchDraft(qs,null);C.matchChoose(qs,s,2,'shkaf');C.matchChoose(qs,s,2,'kun');
 const restored=C.matchDraft(qs,JSON.parse(JSON.stringify(s)));assert.equal(restored.matched[2],true);assert.equal(restored.first[2],'shkaf');
 assert.equal(C.matchDraft([...qs].reverse(),s).matched.some(Boolean),false);
});
test('completed old attempts display only dictionary pairs, never incorrect old answers',()=>{
 const s=C.matchDraft(qs,null,true);assert.equal(s.matched.every(Boolean),true);assert.deepEqual(s.first,qs.map(q=>q.translation));
 const ui=fs.readFileSync('course/ustoz305.js','utf8');assert.ok(ui.includes(':attempt326:'));assert.match(ui,/e\(qs\[j\]\.translation\)/);assert.match(ui,/if\(!correct\)/);assert.match(ui,/match\.matched\.every\(Boolean\)/);
});
