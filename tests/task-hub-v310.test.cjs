const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('course/tasks.js','utf8');
const groupId='11111111-1111-1111-1111-111111111111',centerId='22222222-2222-2222-2222-222222222222',userId='33333333-3333-3333-3333-333333333333';
function fixture({admin=false,overview={},online=true,detail={members:[{id:userId,username:'Student'}]}}={}){
 let adminNow=admin,uid=userId;const calls=[],notices=[],routes=[];
 const window={addEventListener:()=>{},DBTaskCore:{},DBTaskImport:{},DBUstoz:{rpc:async(action,data)=>{calls.push({action,data});return action==='overview'?overview:detail;},open:()=>routes.push('groups')},DBUstoz305:{admin:back=>routes.push({admin:true,back}),teacher:(g,back,members)=>routes.push({g,back,members})}};
 const context={window,URL,location:{href:"https://example.test/"},isCloud:()=>!!uid,isAdmin:()=>adminNow,get user(){return {uid};},navigator:{onLine:online},toast:x=>notices.push(x),WeakMap,Map,document:{getElementById:()=>null,addEventListener:()=>{}},setInterval:()=>0,setTimeout:()=>0};
 vm.createContext(context);vm.runInContext(code,context);
 class Host{
  constructor(){this.isConnected=true;this.hidden=true;this.html='';this.buttons={};this.groups=[];}
  set innerHTML(v){this.html=v;this.buttons={};this.groups=[];for(const m of v.matchAll(/<button[^>]*\bid="([^"]+)"[^>]*>/g))this.buttons['#'+m[1]]={isConnected:true};for(const m of v.matchAll(/data-managed-group="(\d+)"/g))this.groups.push({dataset:{managedGroup:m[1]},isConnected:true,disabled:false});}
  get innerHTML(){return this.html;}
  replaceChildren(){this.innerHTML='';}
  querySelector(x){return this.buttons[x]||null;}
  querySelectorAll(x){return x==='[data-managed-group]'?this.groups:[];}
 }
 const host=new Host(),back=()=>routes.push('back');
 return {host,back,calls,routes,notices,load:()=>window.DBTasks.mountManagement(host,userId,back),revoke:()=>adminNow=false,logout:()=>uid=null};
}
test('student membership does not show teacher or administration tools',async()=>{
 const f=fixture({overview:{entitled:false,centers:[],groups:[],memberships:[{id:groupId,name:'A1'}]}});await f.load();assert.equal(f.host.hidden,true);assert.equal(f.host.innerHTML,'');assert.equal(f.calls.length,1);
});
test('admin sees both assignment types and opens existing eight-part management',async()=>{
 const f=fixture({admin:true});await f.load();assert.equal(f.host.hidden,false);assert.match(f.host.innerHTML,/8 bo‘limli vazifa/);assert.match(f.host.innerHTML,/Oddiy vazifalar/);f.host.querySelector('#dbTaskDirectCourse').onclick();assert.equal(f.routes[0].admin,true);assert.equal(f.routes[0].back,f.back);f.revoke();f.host.querySelector('#dbTaskDirectCourse').onclick();assert.equal(f.routes.length,1);
});
test('teacher only sees server-authorized groups and opens scoped existing teacher workspace',async()=>{
 const f=fixture({overview:{entitled:false,centers:[{id:centerId,name:'Markaz'}],groups:[{id:groupId,center:centerId,name:'A1 <Test>',count:1},{id:'invalid',name:'Should not appear'}],memberships:[{id:userId,name:'Other group'}]}});
 await f.load();assert.equal(f.host.hidden,false);assert.match(f.host.innerHTML,/A1 &lt;Test&gt;/);assert.doesNotMatch(f.host.innerHTML,/Other group|Should not appear|Admin ·/);
 assert.equal(f.host.groups.length,1);await f.host.groups[0].onclick();assert.equal(f.calls[1].action,'group_detail');assert.equal(f.calls[1].data.group,groupId);assert.equal(f.routes[0].g.id,groupId);assert.equal(f.routes[0].g.taskHub,true);assert.equal(f.routes[0].members.length,1);assert.equal(f.routes[0].back,f.back);
});
test('offline ordinary learner and an account change cannot open old manager controls',async()=>{
 const learner=fixture({online:false});await learner.load();assert.equal(learner.host.hidden,true);assert.equal(learner.calls.length,0);
 const admin=fixture({admin:true});await admin.load();admin.logout();admin.host.querySelector('#dbTaskDirectCourse').onclick();assert.equal(admin.routes.length,0);
});
test('existing shortcuts and direct teachers return to shared task tab; both direct routes can import full files',()=>{
 const html=fs.readFileSync('index.html','utf8'),teacher=fs.readFileSync('course/ustoz.js','utf8'),editor=fs.readFileSync('course/ustoz305.js','utf8');
 assert.match(html,/\$\("#dbTaskAdminOpen"\).onclick=function\(\)\{window.DBTasks.student\(\)/);
 assert.match(teacher,/setTab\(6\);w.DBUstoz305.teacher\(\{\.\.\.g,taskHub:true\},w.DBTasks.student,members/);
 assert.match(editor,/const canImport=group.admin\|\|group.taskHub/);assert.match(editor,/if\(group.taskHub\)by\(r,'c305Legacy'\)/);
 assert.match(code,/w.DBUstoz305\?\.mountStudent/);
});
