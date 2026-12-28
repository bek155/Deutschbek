const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html');
const helper=html.slice(html.indexOf('var ADM_TOKEN_PENDING='),html.indexOf('function anyDone('));
test('release and both admin features coexist',()=>{
 const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=304);
 assert.ok(read('sw.js').includes('const VERSION = "'+version+'"'));
 assert.ok(html.includes('ustoz.js?v='+version));
 for(const action of ['ustoz_grant','ustoz_revoke','grant','revoke','gm','tk','add_custom','take_custom','take_all'])assert.ok(html.includes('data-a="'+action+'"'),action);
 assert.match(html,/admin_adjust_tokens/);assert.match(html,/ustoz_admin_set/);
 const sql=read('supabase_admin_tokens_v302.sql');
 assert.match(sql,/not public.chat_is_admin\(\)/);assert.match(sql,/for update/);assert.match(sql,/admin_token_adjustments/);
});
test('each user gets independent amount and actions',()=>{
 const list=[{id:'a',username:'Alpha',tokens:4502,plan:'free'},{id:'b',username:'Beta',tokens:0,plan:'plus'}];
 let htmlOut='';const el={set innerHTML(v){htmlOut=v;},querySelectorAll(){return [];}};
 const ctx={$:s=>s==='#usrs'?el:{value:''},ADM_USERS:list,ADM_USTOZ:{a:'2099-01-01'},user:{uid:'admin'},
 assignedPlan:u=>u.plan,activePlan:u=>u.plan,PLAN_NAMES:{free:'Oddiy',plus:'Plus',pro:'Pro',pro_plus:'Pro Plus'},dt:v=>v,esc:v=>v,TOKENS_PACK:100,GEM_PACKS:[{n:1}]};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function admUsersDraw()'),html.indexOf('var ADM_TOKEN_PENDING=')),ctx);ctx.admUsersDraw();
 assert.equal((htmlOut.match(/Tangalarni boshqarish/g)||[]).length,2);
 assert.match(htmlOut,/id="admTokenAmount0"/);assert.match(htmlOut,/id="admTokenAmount1"/);
 assert.match(htmlOut,/data-a="take_all" data-i="1" disabled/);
 assert.match(htmlOut,/data-a="take_all" data-i="0">/);
 assert.match(htmlOut,/data-a="ustoz_revoke"/);
});
test('confirmation, invalid values, per-user request, retry from rerender, and reset',async()=>{
 let calls=[],messages=[],confirm=true,admin=true,online=true,refresh=0,counter=0,fail=false;
 let input={value:'123',disabled:false,focus(){}},b={dataset:{},disabled:false},other={disabled:true};
 const row={querySelector:()=>input,querySelectorAll:()=>[input,b,other]};b.closest=()=>row;
 const ctx={isAdmin:()=>admin,navigator:{get onLine(){return online}},toast:m=>messages.push(m),window:{confirm:()=>confirm},crypto:{randomUUID:()=>String(++counter)},api:(path,method,body)=>{calls.push(body);return fail?Promise.reject(Error('network')):Promise.resolve({tokens:1000,delta:body.p_action==='add'?body.p_amount:-body.p_amount});},admUsers:()=>refresh++,admErr:e=>messages.push(e.message)};
 vm.createContext(ctx);vm.runInContext(helper,ctx);
 const u={id:'test',username:'sample',tokens:4502},run=async(action)=>{ctx.admAdjustTokens(u,action,b);await new Promise(r=>setImmediate(r));};
 confirm=false;await run('add_custom');assert.equal(calls.length,0);
 confirm=true;for(const v of ['0','-1','1.5','2000000001']){input.value=v;await run('add_custom');}assert.equal(calls.length,0);
 input.value='4503';await run('take_custom');assert.equal(calls.length,0);
 input.value='123';fail=true;await run('add_custom');assert.equal(b.disabled,false);assert.equal(other.disabled,true);
 let old=calls.at(-1).p_request_id;b={dataset:{},disabled:false,closest:()=>row};fail=false;await run('add_custom');assert.equal(calls.at(-1).p_request_id,old);assert.equal(calls.at(-1).p_user_id,'test');assert.equal(refresh,1);
 input.value='40';await run('take_custom');assert.equal(calls.at(-1).p_action,'take');assert.equal(calls.at(-1).p_amount,40);
 await run('take_all');assert.equal(calls.at(-1).p_action,'take_all');assert.equal(calls.at(-1).p_amount,0);
 admin=false;await run('add_custom');assert.equal(calls.length,4);
});
