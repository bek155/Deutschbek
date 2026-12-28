const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const source=html.slice(html.indexOf('var GOAL_HOURS='),html.indexOf('/* ===== Darajani aniqlash:'));
const marks=html.slice(html.indexOf('function dictMark('),html.indexOf('function dictNext('));
const context=vm.createContext({Number,Math,Object,Array,JSON,Date,sharedActivity:()=>({d:{a:{t:3600},b:{t:1800},c:{t:-5},d:{t:'123'}}})});
vm.runInContext(marks+'\n'+source,context);
const run=code=>vm.runInContext(code,context);
test('Goethe A1–C2 and clearly marked planning values',()=>{
  assert.equal(run('GOAL_REFERENCE_LEVELS.join(",")'),'A1,A2,B1,B2,C1,C2');
  assert.equal(run('GOAL_VOCABULARY.A1'),650);
  assert.equal(run('GOAL_VOCABULARY.A2'),1300);
  assert.equal(run('GOAL_VOCABULARY.B1'),2400);
  assert.match(run('goalReferenceMarkup("B2")'),/B2 va C1 lug‘at soni Deutschbek rejalash taxmini/);
  assert.match(run('goalReferenceMarkup("B2")'),/750\+/);
});
test('counts only valid dictionary records and mastered stages',()=>{
  const result=run('goalLearned({"[\\"Hund\\",\\"it\\"]":{stage:5},"[\\"Katze\\",\\"mushuk\\"]":{stage:3},"[\\"Haus\\",\\"uy\\"]":{stage:0},"invalid":{stage:5}})');
  assert.equal(result.learned,1);assert.equal(result.learning,1);
});
test('total time is additive, malformed values ignored',()=>assert.equal(run('goalActivitySeconds()'),5400));
test('remaining progress uses midpoint and clamps overflow',()=>{
  let m=run('goalMetrics({level:"A1",days:5,hours:2},3600*5,{learned:100,learning:10})');
  assert.equal(m.timeLeft,3600*100);assert.equal(m.wordLeft,550);assert.equal(m.remainingWeeks,10);
  assert.equal(m.lowLeft,55*3600);assert.equal(m.highLeft,145*3600);
  m=run('goalMetrics({level:"A1",days:5,hours:2},1e9,{learned:1000,learning:0})');
  assert.equal(m.timeLeft,0);assert.equal(m.wordLeft,0);assert.equal(m.timePct,100);assert.equal(m.wordPct,100);
});
test('app and service worker versions match',()=>{
  const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=297);
  assert.ok(fs.readFileSync('sw.js','utf8').includes('const VERSION = "'+version+'";'));
});
