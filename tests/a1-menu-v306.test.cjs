const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const raw=JSON.parse(html.match(/<script id="a1Course" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const menuSource=html.slice(html.indexOf('function menu7(id,i,t){'),html.indexOf('// 3 va 5-bo‘lim:'));
test('all 50 A1 lessons use the exact shared A2 seven-button menu and existing progress keys',()=>{
 const els={}, calls=[];
 const el=id=>els[id]||(els[id]={});
 const c=vm.createContext({$:el,window:{scrollTo(){}},esc:String,nz:a=>a?.length||0,
  store:{get:k=>k==='done:A1:0a1v2r'?1:null},
  lessonProgressKey:(p,id,i,k)=>p+':'+id+':'+i+(id==='A1'?'a1v2':'a2v1')+k,
  mountOfflinePronunciation:(root,lessons)=>calls.push(['audio',lessons.length]),
  level:id=>calls.push(['level',id]),doc:(id,i,t)=>calls.push(['doc',id,i]),
  quiz:(id,i,t)=>calls.push(['quiz',t.key]),wview:(id,i,t,f,l,k)=>calls.push(['wview',f,k]),
  wtest:(id,i,t,f,k)=>calls.push(['wtest',f,k]),finalIntro:(id,i,t)=>calls.push(['final',id,i]),toast:()=>assert.fail('unexpected unavailable section')});
 vm.runInContext(menuSource,c);
 for(let i=0;i<raw.length;i++){
  const r=raw[i],t={title:r.title,lesson:r.goal,words:r.words,must:r.must,ex:r.questions,doc:r.grammar,a1v297:{}};
  calls.length=0;c.menu7('A1',i,t);
  const screen=el('#view').innerHTML;
  assert.equal((screen.match(/id="a[0-6]"/g)||[]).length,7);
  for(const label of ['1. Mavzuni o‘qish','2. Mavzu testi','3. Mavzudagi so‘zlar ('+r.words.length+' ta)','4. Mavzudagi so‘zlar testi','5. Majburiy so‘zlar ('+r.must.length+' ta)','6. Majburiy so‘zlar testi','7. Umumiy test (30 savol)'])assert.ok(screen.includes(label),r.title+' '+label);
  assert.doesNotMatch(screen,/Nazariya va grammatika|Qo‘shimcha A1 mashqlari|a1section/);
  if(i===0)assert.match(screen,/Mavzuni o‘qish ✓/);
  for(let j=0;j<7;j++)el('#a'+j).onclick();
  assert.deepEqual(calls,[['audio',1],['doc','A1',i],['quiz','x'],['wview','words','w'],['wtest','words','wt'],['wview','must','m'],['wtest','must','mt'],['final','A1',i]]);
  c.menu7('A2',i,t);assert.equal((el('#view').innerHTML.match(/id="a[0-6]"/g)||[]).length,7);
 }
});
test('additional A1 content remains reachable from reading only; no altered progress version',()=>{
 const doc=html.slice(html.indexOf('function doc(id,i,t,automatic){'),html.indexOf('// ===== 7 bo‘limli'));
 assert.match(doc,/A1V297\.menu\(id,i,t\)/);assert.match(doc,/Qo‘shimcha A1 mashqlari/);assert.match(html,/COURSE_PROGRESS_VERSIONS=\{A1:'a1v2'/);
 const module=fs.readFileSync('course/a1-v297.js','utf8');
 for(const label of ['Zarur gaplar','Hören','Sprechen','Lesen, Schreiben va uy vazifasi'])assert.ok(module.includes(label));
 assert.match(module,/by\('a1back'\)\.onclick=\(\)=>doc\(id,i,t\)/);
});
