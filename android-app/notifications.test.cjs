const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'course/task-notifications.js'),'utf8');
test('notification module parses and web fallback survives without Capacitor',()=>{
 const context={window:{},navigator:{},document:{body:{},getElementById:()=>null},MutationObserver:class{observe(){}},localStorage:{getItem:()=>null},Map,Set,console};
 vm.runInNewContext(source,context);
 assert.equal(typeof context.window.DBTaskNotices.activate,'function');
 assert.equal(Boolean(context.window.DBAndroidNotifications.native()),false);
});
test('native permission and account registry workflow',async()=>{
 const listeners={},calls=[],storage=new Map();
 const context={window:{DEUTSCHBEK_FCM_CONFIGURED:true,Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{PushNotifications:{
  requestPermissions:async()=>({receive:'granted'}),addListener:async(n,fn)=>{listeners[n]=fn;},register:async()=>{await listeners.registration({value:'test-fcm-token-123456789'});},unregister:async()=>{calls.push('unregister');}
 }}}},navigator:{},document:{body:{},getElementById:()=>null,addEventListener(){}},MutationObserver:class{observe(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},isCloud:()=>true,user:{uid:'test-user'},api:async(...args)=>{calls.push(args);},Map,Set,console,setTimeout,clearTimeout};
 vm.runInNewContext(source,context);
 const n=context.window.DBAndroidNotifications;assert.equal(await n.activate(),true);
 assert.equal(calls[0][1],'POST');assert.equal(calls[0][2].user_id,'test-user');
 await n.deactivate();assert.equal(calls[1][1],'DELETE');assert.equal(calls[2],'unregister');assert.equal(storage.size,0);
});
test('FCM backend validates admin before reading secret and tokens',()=>{
 const s=fs.readFileSync(path.join(root,'supabase/functions/db-android-push/index.ts'),'utf8');
 assert.ok(s.indexOf('chat_is_admin')<s.indexOf('Deno.env.get("FCM_SERVICE_ACCOUNT_JSON")'));
 const sql=fs.readFileSync(path.join(root,'supabase_android_push.sql'),'utf8');
 assert.match(sql,/enable row level security/);assert.match(sql,/with check \(user_id=\(select auth.uid\(\)\)\)/);
});
