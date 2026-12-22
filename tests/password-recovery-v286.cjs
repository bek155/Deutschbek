const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const moduleSource=fs.readFileSync(path.join(__dirname,'../course/password-recovery.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const ids=['loginNormal','recoveryPanel','recoveryEmail','recoverySend','recoveryRequestForm','recoveryUpdateForm','recoveryStatus','recoveryRetry','recoveryBack','recoveryPassword','recoveryConfirm','recoveryUpdate','recoveryTitle','recoveryHint','recoveryAccount','ce','forgotPassword'];
const event={preventDefault(){}};
function harness(){
  const nodes={},calls=[],answers=[],messages=[];
  for(const id of ids){
    const classes=new Set();
    nodes[id]={value:'',textContent:'',disabled:false,classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k)},contains(k){return classes.has(k)}},focus(){}};
  }
  const window={document:{getElementById:id=>nodes[id]},setInterval(){return 1},clearInterval(){}};
  vm.runInNewContext(moduleSource,{window});
  let online=true,starts=0;
  const ctrl=window.DeutschbekPasswordRecovery.mount({url:'https://test.invalid',key:'test-public-key',redirect:'https://bek155.github.io/Deutschbek/',
    fetch:async(url,opts)=>{
      calls.push({url,method:opts.method,authorization:opts.headers.Authorization,body:opts.body});
      const a=answers.shift();assert.ok(a,'unexpected auth call');
      return {ok:a.status>=200&&a.status<300,status:a.status,json:async()=>a.data||{}};
    },online:()=>online,onRecoveryStart:()=>starts++,onBack:(msg,mail)=>messages.push({msg,mail})});
  return {nodes,calls,answers,messages,ctrl,offline(){online=false},get starts(){return starts}};
}
const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
test('invalid input, offline request, neutral success, cooldown and back',async()=>{
  const {nodes:n,calls,answers,ctrl,offline}=harness();
  n.ce.value='person@example.invalid';n.forgotPassword.onclick();
  assert.equal(n.recoveryEmail.value,n.ce.value);assert.ok(ctrl.isOpen());
  n.recoveryEmail.value='invalid';await n.recoveryRequestForm.onsubmit(event);assert.equal(calls.length,0);
  n.recoveryEmail.value='person@example.invalid';answers.push({status:200});await n.recoveryRequestForm.onsubmit(event);
  assert.equal(calls[0].method,'POST');assert.ok(calls[0].url.includes('/recover?redirect_to=https%3A%2F%2Fbek155.github.io%2FDeutschbek%2F'));
  assert.equal(JSON.parse(calls[0].body).email,n.recoveryEmail.value);
  assert.match(n.recoveryStatus.textContent,/Agar/);assert.ok(n.recoverySend.disabled);
  await n.recoveryRequestForm.onsubmit(event);assert.equal(calls.length,1);
  n.recoveryBack.onclick();assert.ok(!ctrl.isOpen());
  const h=harness();h.nodes.ce.value='person@example.invalid';h.nodes.forgotPassword.onclick();h.offline();
  await h.nodes.recoveryRequestForm.onsubmit(event);assert.equal(h.calls.length,0);assert.match(h.nodes.recoveryStatus.textContent,/internet/);
});
test('expired and invalid recovery link never permit password update',async()=>{
  const {nodes:n,answers,ctrl,calls}=harness();
  ctrl.openIntent({error:true});assert.match(n.recoveryStatus.textContent,/eskirgan/);n.recoveryBack.onclick();
  answers.push({status:401,data:{code:'session_not_found'}});ctrl.openIntent({accessToken:'fake-invalid'});await flush();
  assert.ok(n.recoveryUpdateForm.classList.contains('hide'));assert.match(n.recoveryStatus.textContent,/eskirgan/);
  await n.recoveryUpdateForm.onsubmit(event);assert.equal(calls.length,1);
});
test('validated recovery token, password confirmation, successful update and sign-out',async()=>{
  const {nodes:n,calls,answers,messages,ctrl}=harness();
  answers.push({status:200,data:{id:'mock-user',email:'person@example.invalid'}});
  ctrl.openIntent({accessToken:'fake-token'});await flush();
  assert.ok(!n.recoveryUpdateForm.classList.contains('hide'));
  assert.equal(calls[0].authorization,'Bearer fake-token');
  n.recoveryPassword.value='short';n.recoveryConfirm.value='short';await n.recoveryUpdateForm.onsubmit(event);assert.equal(calls.length,1);
  n.recoveryPassword.value='long-password';n.recoveryConfirm.value='mismatch';await n.recoveryUpdateForm.onsubmit(event);assert.equal(calls.length,1);
  n.recoveryConfirm.value='long-password';answers.push({status:200,data:{id:'mock-user'}},{status:204});
  await n.recoveryUpdateForm.onsubmit(event);await flush();
  assert.equal(calls[1].method,'PUT');assert.equal(calls[1].authorization,'Bearer fake-token');assert.ok(calls[2].url.endsWith('/logout?scope=global'));
  assert.ok(!ctrl.isOpen());assert.match(messages[0].msg,/yangilandi/);assert.equal(n.recoveryPassword.value,'');assert.equal(n.recoveryConfirm.value,'');
});
test('token-hash callback and cancellation',async()=>{
  const {nodes:n,calls,answers,ctrl}=harness();
  answers.push({status:200,data:{access_token:'fake-recovery'}},{status:200,data:{id:'mock-user'}});
  ctrl.openIntent({tokenHash:'fake-hash'});await flush();
  assert.ok(calls[0].url.endsWith('/verify'));assert.equal(JSON.parse(calls[0].body).type,'recovery');assert.equal(calls[1].authorization,'Bearer fake-recovery');
  answers.push({status:204});n.recoveryBack.onclick();await flush();assert.ok(calls[2].url.endsWith('/logout?scope=local'));
});
test('recovery credential is removed from browser URL immediately',()=>{
  const code=html.match(/function dbReadRecoveryIntent\(\)\{[\s\S]*?\n\}\nvar dbInitialRecovery/)[0].replace(/\nvar dbInitialRecovery$/,'');
  let replaced;
  const ctx={URL,URLSearchParams,location:{href:'https://bek155.github.io/Deutschbek/#access_token=fake-secret&refresh_token=fake-refresh&type=recovery'},history:{state:null,replaceState(_a,_b,url){replaced=url}}};
  vm.createContext(ctx);vm.runInContext(code,ctx);
  const result=vm.runInContext('dbReadRecoveryIntent()',ctx);assert.equal(result.accessToken,'fake-secret');assert.equal(replaced,'/Deutschbek/');assert.equal(result.refreshToken,undefined);
  ctx.location.href='https://bek155.github.io/Deutschbek/?token_hash=fake-hash&type=recovery';replaced=null;
  assert.equal(vm.runInContext('dbReadRecoveryIntent()',ctx).tokenHash,'fake-hash');assert.equal(replaced,'/Deutschbek/');
});
