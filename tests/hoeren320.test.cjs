const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('course/hoeren320.js','utf8');
const local={name:'Deutsch',voiceURI:'de-local',lang:'de-DE',localService:true,default:true};
function setup(list=[local],web=true){
 const spoken=[],timers=new Map();let id=0,cancels=0;
 const engine={getVoices:()=>list,speak:u=>spoken.push(u),cancel:()=>cancels++,resume(){}};
 const w={speechSynthesis:web?engine:undefined,SpeechSynthesisUtterance:web?class{constructor(text){this.text=text}}:undefined,
 setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i)};
 vm.runInNewContext(src,{window:w});const api=w.DBHoeren320;return {api,w,spoken,timers,cancels:()=>cancels};
}
test('German local default is preferred and remote/non-German voices excluded',()=>{
 const remote={name:'remote',lang:'de-DE',localService:false,default:true},en={name:'en',lang:'en-US',localService:true};
 const {api}=setup([remote,en,local]);assert.equal(api.voices().length,1);assert.equal(api.choose(api.voices(),''),local);
});
test('long speech splits without dropping words and each chunk stays short',()=>{
 const {api}=setup();const s=Array(130).fill('Deutsch lernen macht Spaß.').join(' ');const parts=api.chunks(s);
 assert.equal(parts.join(' '),s);assert.ok(parts.every(p=>p.length<=160));
});
test('speech queues successive chunks, selects German and rate, reports successful completion',()=>{
 const {api,spoken,timers}=setup(),events=[];
 api.play('Guten Morgen. Wie geht es dir?',{rate:.75,status:(s,p)=>events.push([s,p])});
 assert.equal(spoken.length,1);assert.equal(spoken[0].lang,'de-DE');assert.equal(spoken[0].voice,local);assert.equal(spoken[0].rate,.75);
 spoken[0].onstart();spoken[0].onend();assert.equal(spoken.length,2);spoken[1].onstart();spoken[1].onend();
 assert.deepEqual(events.at(-1),['Tinglash yakunlandi.',false]);assert.equal(timers.size,0);
});
test('empty voice list still requests German OS locale; known remote-only list fails clearly',()=>{
 const empty=setup([]);empty.api.play('Hallo');assert.equal(empty.spoken[0].lang,'de-DE');
 const remote=setup([{lang:'de-DE',localService:false}]);let msg='';remote.api.play('Hallo',{status:s=>msg=s});
 assert.equal(remote.spoken.length,0);assert.match(msg,/mahalliy nemischa ovoz/);
});
test('stop and watchdog prevent stale callbacks and report missing playback',()=>{
 const {api,spoken,timers}=setup(),events=[];api.play('Eins. Zwei.',{status:s=>events.push(s)});const old=spoken[0];
 api.stop();old.onend();assert.equal(spoken.length,1);assert.match(events.at(-1),/To‘xtatildi/);
 api.play('Drei.',{status:s=>events.push(s)});[...timers.values()][0]();assert.match(events.at(-1),/ijro etilmadi/);
});
test('no web engine with native bridge queues chunks and supports stop',async()=>{
 const {api,w}=setup([],false);const chunks=[];let stopped=0;w.Capacitor={Plugins:{DeutschbekSpeech:{speak:async p=>chunks.push(p),stop:async()=>stopped++}}};
 api.play('Eins. Zwei.');await new Promise(setImmediate);
 assert.equal(chunks.length,2);assert.equal(chunks[0].queue,false);assert.equal(chunks[1].queue,true);
 api.stop();assert.equal(stopped,1);
});
test('Hören remains required and both teacher preview and student play integrate into version 320',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),course=fs.readFileSync('course/ustoz305.js','utf8');
 const version=Number(/APP_VERSION = (\d+)/.exec(html)[1]);for(const s of [html,sw])assert.ok(s.includes('hoeren320.js?v='+version));
 assert.match(course,/DBHoeren320\.mount\(host,\(\)=>el\(k\)\.value\)/);
 assert.match(course,/DBHoeren320\.mount\(by\(r,'c320Hoeren'\),\(\)=>q\.audio\|\|d\.pack\.audio\[q\.source-1\]\)/);
 assert.equal(require('../course/ustoz305-core.js').counts.listening,10);
 assert.doesNotMatch(src,/fetch\(|api\.openai|SpeechRecognition/);
});
