const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const ctx={fetch:async(url)=>({ok:true,json:async()=>JSON.parse(read(url.split('?')[0]))})};
vm.createContext(ctx);vm.runInContext(read('course/card-metadata.js'),ctx);
const api=ctx.DBCards;
test('Each level pack loads; all rows have bilingual sentences and grammatical records where applicable',async()=>{
  const expected={A1:1391,A2:828,B1:544,B2:456,C1:3643,Asaka:2100};
  for(const [level,count] of Object.entries(expected)){
    const pack=await api.ensure(level);
    assert.equal(Object.keys(pack).length,count);
    for(const [key,r] of Object.entries(pack)){
      const pair=JSON.parse(key);
      assert.equal(pair.length,2);
      assert(pair[0]&&pair[1]&&r[2]&&r[3]);
      if(r[0]==='noun'||r[0]==='verb')assert(r[1],key);
      assert(['curated','course','pattern','study'].includes(r[4]));
    }
  }
});
test('Front: German word, plural, sentence; back: Uzbek meaning and translation only', async()=>{
  await api.ensure('A1');
  const w=['der Apfel','olma','der apfel'];
  const result=api.lookup('A1',w);
  assert(result);
  const front=api.face(w,false,result),back=api.face(w,true,result);
  assert(front.includes('der Apfel'));assert(front.includes('die Äpfel'));assert(front.includes(result[2]));
  assert(!front.includes(result[3]));assert(!front.includes('>olma<'));
  assert(back.includes('olma'));assert(back.includes(result[3]));assert(!back.includes(result[2]));
  const verb=api.lookup('A1',['gehen','bormoq, yurmoq'])||Object.values(await api.ensure('A1')).find(r=>r[1]==='Präteritum: ging · Perfekt: ist gegangen');
  assert(verb[1].includes('ging')&&verb[1].includes('ist gegangen'));
});
test('Data is escaped, no HTML injection; study prompts explicitly labeled',()=>{
  const w=['<img src=x onerror=alert(1)>','<script>alert(1)</script>'];
  const m=['','','<script>x</script>','<img>','study',''];
  const front=api.face(w,false,m),back=api.face(w,true,m);
  assert(!front.includes('<script>'));assert(!back.includes('<img>'));assert(front.includes('Lernsatz'));
});
test('Versioned assets and existing four card entry points remain wired',()=>{
  const html=read('index.html'),sw=read('sw.js');
  const version=/var APP_VERSION = (\d+);/.exec(html)[1];assert(Number(version)>=293);assert(sw.includes('const VERSION = "'+version+'";'));
  assert(html.includes('card-metadata.js?v=292'));assert(sw.includes('card-metadata.js?v=292'));
  for(const id of ['dbCardFace','dictCardFace','asakaCardFace']) assert(html.includes(id));
  assert(read('course/c1-kapitel1.js').includes('c1k-card-face'));
  assert(read('course/c1-history.js').includes('historyCardFace'));
  assert(sw.includes('cards-v292/'));assert(html.includes('Har soat −1 tanga'));
});
