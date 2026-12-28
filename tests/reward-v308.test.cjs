const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),R=require('../course/reward308');
const html=fs.readFileSync('index.html','utf8'),sql=fs.readFileSync('supabase_rewards_v308.sql','utf8'),activation=fs.readFileSync('supabase_rewards_activate_v308.sql','utf8'),sw=fs.readFileSync('sw.js','utf8');
test('word identity deduplicates across capitalization, articles, punctuation and devices; no client amount',()=>{
 assert.equal(R.word('DER Hund!'),R.word('hund'));assert.equal(R.word('die Katze'),R.word('Katze'));
 const e=R.event('card','DER Hund','IT','IT','a',100),x=R.event('card','hund','it','it','b',200),p={};
 assert.equal('amount' in e,false);assert.equal(R.queue(p,e),true);assert.equal(R.queue(p,x),false);assert.equal(p.rewards.length,1);
 assert.equal(R.queue(p,R.event('quiz','Frage','ok','falsch','c',100)),true);assert.equal(R.queue(p,R.event('quiz','Frage','ok','falsch','d',100)),true);
 const events=R.take(p);R.acknowledge(p,[events[0]]);assert.deepEqual(p.rewards.map(e=>e.id),['c','d']);
});
test('verified event retries keep identical IDs, batch ack preserves later claims and size limits',()=>{
 const p={};for(let i=0;i<100;i++)R.queue(p,R.event('quiz','q'+i,'a','a','req-'+i,1));
 const sent=R.take(p);assert.equal(sent.length,80);assert.deepEqual(R.take(p),sent);R.queue(p,R.event('quiz','new','a','a','later',1));R.acknowledge(p,sent);assert.equal(p.rewards.length,21);assert.equal(p.rewards.at(-1).id,'later');
 const large={rewards:Array.from({length:80},(_,i)=>R.event('match','x'.repeat(40000)+i,'','','id'+i,1))};assert.ok(R.take(large).length<5);
});
test('cloud balance server-only with catalog/unique constraints, old sync bypass disabled',()=>{
 assert.match(sql,/unique index.*on wealth_private.study_reward_events\(user_id,kind,award_key\) where units>0/);
 assert.match(activation,/uid uuid:=auth.uid\(\)/);assert.match(activation,/for update/);assert.match(activation,/from wealth_private.study_reward_catalog/);assert.match(activation,/on conflict do nothing/);assert.match(activation,/raw client token amounts are deliberately ignored/);
 assert.match(activation,/revoke execute on function public.sync_marra_batch/);assert.match(html,/p_plus:0,p_minus:0/);assert.doesNotMatch(html,/\/rest\/v1\/rpc\/sync_state/);
 assert.match(html,/studyReward308\('card',w\[0\],w\[1\]/);assert.match(html,/studyReward308\(t.final\?'final':'quiz'/);assert.match(html,/studyReward308\('match'/);assert.match(html,/studyReward308\('asaka'/);
 assert.match(html,/if\(!isCloud\(\)\)a.xp=Math.max\(0,a.xp\+x\)/);assert.match(html,/claim_study_rewards_308/);
 assert.match(sw,/reward308.js\?v=308/);
});
test('catalogue contains all known core reward classes and deterministic deck identity',()=>{
 assert.equal(R.deck([['Hund','it'],['Katze','mushuk']]),R.deck([['Katze','mushuk'],['Hund','it']]));
 const catalog=fs.readFileSync('supabase_reward_catalog_v308.sql','utf8'),counts={};
 for(const m of catalog.matchAll(/select '([cqma])',substr\(v,i,32\).*?values \('([0-9a-f]+)'\)/g)){assert.equal(m[2].length%34,0);counts[m[1]]=(counts[m[1]]||0)+m[2].length/34;}
 assert.ok(counts.c>=7900&&counts.q>=14200&&counts.m>=400&&counts.a>=2000);
});
