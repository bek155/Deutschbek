const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('course/ustoz-ring313.js','utf8'),html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('course/ustoz-ring313.css','utf8'),sw=fs.readFileSync('sw.js','utf8');
const id=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
function fixture(result){
 let account=id(1),requests=[];const window={addEventListener(){},DBUstoz:{}},navigator={onLine:true},document={querySelector:()=>null,getElementById:()=>null,addEventListener(){},visibilityState:'visible'};
 const ctx={window,navigator,document,isCloud:()=>true,get user(){return {uid:account}},setInterval(){},api:async(path,m,d)=>{assert.equal(path,'/rest/v1/rpc/ustoz_leaderboard_badges314');requests.push(d.p_ids);return result(d.p_ids);}};
 vm.runInNewContext(src,ctx);return {D:window.DBUstozRing313,requests,change(v){account=v;},offline(){navigator.onLine=false;}};
}
test('a ranked teacher other than the current viewer gets the badge, not regular members or unverified rows',async()=>{
 const f=fixture(()=>[id(2),id(99)]);const r=await f.D.leaderboard([{id:id(1),username:'viewer',ustoz314:true},{id:id(2),username:'teacher'},{id:id(3),username:'student'},{username:'guest',ustoz314:true}]);
 assert.deepEqual(Array.from(r,x=>x.ustoz314),[false,true,false,false]);assert.deepEqual(Array.from(f.requests[0]),[id(1),id(2),id(3)]);
});
test('large fallback ranking uses bounded batches; network error or account change never guesses active status',async()=>{
 const f=fixture(a=>a.filter(x=>x===id(301)));const r=await f.D.leaderboard(Array.from({length:301},(_,i)=>({id:id(i+1)})));assert.deepEqual(f.requests.map(a=>a.length),[300,1]);assert.equal(r[300].ustoz314,true);
 const fail=fixture(()=>{throw Error('network')});assert.equal((await fail.D.leaderboard([{id:id(2),ustoz314:true}]))[0].ustoz314,false);
 let resolve;const late=fixture(()=>new Promise(r=>resolve=r));const p=late.D.leaderboard([{id:id(2)}]);late.change(id(3));resolve([id(2)]);assert.equal((await p)[0].ustoz314,false);
});
test('coral ornament has 12 petals and no duplicate SVG IDs; both portrait sizes carry small USTOZ badge',()=>{
 const {D}=fixture(()=>[]),avatar='<span class="lrav plan-pro">A</span>';
 assert.equal(D.lbAvatar(avatar,false),avatar);assert.equal(D.lbBadge(false),'');assert.match(D.lbBadge(true),/>USTOZ<\/span>/);
 const list=D.lbAvatar(avatar,true),pod=D.lbAvatar('<div class="avp plan-plus">B</div>',true,true);
 assert.match(list,/ustoz-lb-avatar/);assert.match(pod,/<div class="ustoz-lb-avatar ustoz-lb-podium"/);assert.match(list,/plan-pro/);assert.match(pod,/plan-plus/);assert.equal((list.match(/<g transform=/g)||[]).length,12);assert.doesNotMatch(list,/\bid=/);assert.match(list,/#ff6557/);
 assert.match(css,/font-size:9px/);assert.match(css,/ustoz-lb-avatar .ustoz-ring-ornament svg/);
});
test('existing Marra loader decorates podium and list, including fallback; shell upgrade and syntax are valid',()=>{
 const start=html.indexOf('function loadLb(sortBy){'),end=html.indexOf('function ring(p){',start),code=html.slice(start,end);
 new vm.Script(code);assert.match(code,/redAvatar\(avatarMarkup,r,true\)/);assert.match(code,/redAvatar\(avatarMarkup,r,false\)/);assert.match(code,/redBadge\(r\)/);assert.match(code,/then\(decorate\)\.then\(draw\)/);assert.match(code,/return decorate\(rows\|\|\[\]\)/);assert.match(code,/el\._lbRequest===request/);
 const version=Number(/APP_VERSION = (\d+)/.exec(html)[1]);assert.ok(version>=314);assert.ok(sw.includes('VERSION = "'+version+'"'));for(const ext of ['css','js'])assert.ok(sw.includes('ustoz-ring313.'+ext+'?v='+version));
});
test('Marra renderer draws a different ranked teacher in both podium and full ranking',async()=>{
 const nodes={'#lb':{innerHTML:''},'#lbme':{textContent:''},'#podium':{innerHTML:''}},f=fixture(()=>[id(2)]);
 const data=[{id:id(1),username:'Viewer',tokens:2,streak:1,avatar:''},{id:id(2),username:'Teacher',tokens:10,streak:2,avatar:''},{id:id(3),username:'Student',tokens:3,streak:1,avatar:''}];
 const context={$:s=>nodes[s],window:{DBUstozRing313:f.D},sbOn:()=>true,user:{uid:id(1),type:'cloud',name:'Viewer'},navigator:{onLine:true},sync:()=>Promise.resolve(),api:async()=>data,lbPlan:()=> 'free',planClass:()=>'',lbBadge:()=>'',esc:s=>String(s),safeAvatarUrl:()=>'',localStorage:{getItem:()=>''},avKey:()=>''};
 const start=html.indexOf('function loadLb(sortBy){'),end=html.indexOf('function ring(p){',start);
 vm.runInNewContext(html.slice(start,end),context);context.loadLb('tokens');await new Promise(r=>setImmediate(r));
 for(const k of ['#lb','#podium']){const v=nodes[k].innerHTML;assert.match(v,/Teacher/);assert.equal((v.match(/class="ustoz-lb-badge">USTOZ/g)||[]).length,1);assert.equal((v.match(/class="ustoz-lb-avatar/g)||[]).length,1);assert.match(v,/#ff6557/);}
 assert.match(nodes['#lbme'].textContent,/3-o‘rin/);
});
