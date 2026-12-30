const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('release, scoped task editor, no coin rewards on USTOZ and offline shell',()=>{
 const html=read('index.html'),sw=read('sw.js'),sql=read('supabase_ustoz_v303.sql'),ui=read('course/tasks.js');
 const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=303);assert.ok(sw.includes('const VERSION = "'+version+'"'));
 assert.match(html,/ustoz_admin_set/);assert.match(html,/id="ustozOpen"/);
 assert.ok(html.includes('ustoz.js?v='+version)&&sw.includes('ustoz.js?v='+version));
 assert.match(ui,/scope\?'ustoz_task_send':'db_task_send'/);assert.match(ui,/ustoz_group=eq\./);
 assert.match(ui,/Ustoz vazifasi · tokenlar o‘zgarmaydi/);
 assert.match(sql,/ustoz_private.manage_group/);assert.match(sql,/ustoz_can_manage_task/);
 assert.match(sql,/then 0 when not ok then -1/);assert.match(sql,/ustoz_private.valid_payload/);
});
test('overview renders entitlement, groups, invitations and escapes untrusted names',async()=>{
 let root,body={innerHTML:''},error={textContent:''},view={replaceChildren(r){root=r;}};
 const ctx={window:null,document:{createElement(){let node={isConnected:true,innerHTML:'',querySelector(q){if(q==='[data-ustoz-body]')return body;if(q==='[data-error]')return error;return null;},querySelectorAll(){return [];}};const map={};node.querySelector=q=>q==='[data-ustoz-body]'?body:q==='[data-error]'?error:(map[q]||(map[q]={}));return node;},getElementById:()=>view},
 user:{uid:'u'},isCloud:()=>true,navigator:{onLine:true},location:{href:'https://example.org/'},URL,Date,setTimeout,profil(){},VK:'ui',scrollTo(){},DBTasks:{student(){},admin(){}},
 api:async(path,method,params)=>{assert.equal(params.p_action,'overview');return {entitled:true,valid_until:'2027-01-20',centers:[{id:'c',name:'<script>bad</script>',owner:true}],groups:[{id:'g',center:'c',name:'A1',teacher:'Ustoz',count:5}],invitations:[{id:'i',kind:'student',center_name:'Test',group_name:'B1'}],memberships:[{id:'m',name:'B2',center_name:'Test'}]};}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('course/ustoz.js'),ctx);await ctx.DBUstoz.open();assert.match(body.innerHTML,/Guruhlar/);assert.doesNotMatch(body.innerHTML,/Takliflar<\/h3>/);await ctx.DBUstoz.open('groups');
 assert.ok(root.isConnected);assert.match(body.innerHTML,/Faol/);assert.match(body.innerHTML,/A1/);assert.match(body.innerHTML,/Takliflar/);assert.match(body.innerHTML,/B2/);assert.match(body.innerHTML,/&lt;script&gt;/);assert.doesNotMatch(body.innerHTML,/<script>bad/);
});
