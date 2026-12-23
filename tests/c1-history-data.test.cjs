const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'../course/c1-history');
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n+'.json'),'utf8'));
const catalog=read('index');
assert.equal(catalog.length,70);
const all=Array.from({length:7},(_,i)=>read('group-'+(i+1))).flat();
assert.equal(all.length,70);
assert.equal(new Set(all.map(t=>t.id)).size,70);
assert.equal(new Set(all.map(t=>t.title)).size,70);
const count=s=>(s.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)||[]).length;
for(const t of all){
 const m=catalog.find(m=>m.id===t.id);
 assert.ok(m);
 assert.equal(t.length,count(t.paras.join(' ')));
 assert.ok(t.length>=700&&t.length<=900);
 assert.equal(m.length,t.length);assert.equal(m.title,t.title);
 assert.equal(t.words.length,30);
 assert.equal(new Set(t.words.map(w=>w[0].toLowerCase())).size,30);
 assert.equal(t.questions.length,10);assert.equal(t.grammar.length,2);
 assert.ok(t.schreiben&&t.sprechen&&t.sources.every(s=>s.url.startsWith('https://')));
}
assert.deepEqual([1,2,3,4,5,6,7].map(n=>catalog.filter(t=>t.pack===n).length),[5,10,10,15,10,10,10]);
console.log('70 texts, '+all.reduce((n,t)=>n+t.length,0)+' words; vocabulary, questions, grammar and packs validated.');
