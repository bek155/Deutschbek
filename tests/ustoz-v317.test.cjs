const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../course/ustoz305-core.js'),window={DBUstoz305Core:C};
vm.runInNewContext(fs.readFileSync('course/course312.js','utf8'),{window});
const D=window.DBCourse312;
test('results use weighted recorded scores, including zero and excluding cancelled tasks',()=>{
 const rows=[{results:{grammar:{score:2,total:5}}},{results:{grammar:{score:9,total:10}}},{results:{grammar:{score:0,total:5}}},{cancelled:true,results:{grammar:{score:20,total:20}}},{}];
 const value=D.sectionSummary(rows,'grammar');assert.equal(value.score,11);assert.equal(value.total,20);assert.equal(value.percent,55);
 assert.equal(D.sectionSummary(rows,'speaking'),null);
});
test('word results use actual practice until teacher marks are available',()=>{
 const t={results:{v1:{score:7,total:10},v3:{score:4,total:5}}};
 assert.equal(D.sectionScore(t,'words').score,11);assert.equal(D.sectionScore(t,'words').total,15);
 t.reviews={words:{marks:[true,false,true]}};assert.equal(D.sectionScore(t,'words').score,2);assert.equal(D.sectionScore(t,'words').total,3);
 assert.equal(D.sectionScore({reviews:{speaking:{status:'pending'}}},'speaking'),null);
});
test('navigation retains group actions and legacy tools',()=>{
 const ui=fs.readFileSync('course/ustoz.js','utf8'),dashboard=fs.readFileSync('course/course312.js','utf8'),tasks=fs.readFileSync('course/tasks.js','utf8');
 for(const x of ['ustozGroups','ustozStudents','ustozLessons','ustozResults','group_create','member_remove','attendance','group_teacher'])assert.ok(ui.includes(x),x);
 for(const x of ['assignments','learners','queue','calendar','errors','weekly','drafts','library','c312Legacy','teacherStudentDetail'])assert.ok(dashboard.includes(x),x);
 assert.match(tasks,/DBUstoz\.openGroup\(g\.id,back\)/);
});

test('group and results buttons navigate to the selected group with correct back routes',async()=>{
 let root;
 const calls=[];
 function element(){const nodes=new Map();return {isConnected:true,innerHTML:'',textContent:'',value:'',
  querySelector(q){if(!nodes.has(q))nodes.set(q,element());return nodes.get(q);},
  querySelectorAll(){return [];}
 };}
 const center={id:'c',name:'Center',owner:true},group={id:'g',name:'Asaka A1',center:'c',count:1};
 const member={id:'s',username:'Azizbek',total:4,completed:1};
 const context={window:null,document:{createElement:element,getElementById(){return {replaceChildren(r){if(root)root.isConnected=false;root=r;}};}},
  isCloud:()=>true,user:{uid:'teacher'},navigator:{onLine:true},location:{href:'https://example.org/'},URL,Date,setTimeout,profil(){},VK:'ui',scrollTo(){},
  DBUstoz305Core:C, DBTasks:{student(){},admin(){}},
  api:async(url,method,{p_action:a,p_data:d})=>{calls.push([a,d]);switch(a){
   case 'overview':return {entitled:true,centers:[center],groups:[group],valid_until:'2027-01-20'};
   case 'group_detail':return {members:[member],day:'2026-12-30'};
   case 'staff_list':return [];
   case 'summary':return {learners:[{user_id:'s',total:1,percent:38}],tasks:[],stats:{}};
   case 'plans':return [];
   default:throw Error(a);
  }}};
 context.window=context;vm.createContext(context);
 for(const f of ['course/course312.js','course/ustoz.js'])vm.runInContext(fs.readFileSync(f,'utf8'),context);
 await context.DBUstoz.open();assert.match(root.querySelector('[data-ustoz-body]').innerHTML,/Guruhlar/);
 await root.querySelector('#ustozGroups').onclick();assert.match(root.querySelector('[data-ustoz-body]').innerHTML,/Asaka A1/);
 await context.DBUstoz.openGroup('g');await Promise.resolve();await Promise.resolve();
 assert.match(root.querySelector('[data-ustoz-body]').innerHTML,/ustozStudents.*ustozLessons.*ustozResults/);
 await root.querySelector('#ustozResults').onclick();assert.match(root.innerHTML,/Asaka A1 · Natijalar/);
 assert.match(root.querySelector('#c312LearnerRows').innerHTML,/Azizbek/);assert.match(root.querySelector('#c312LearnerRows').innerHTML,/38%/);
 await root.querySelector('#c312Back').onclick();
 await root.querySelector('#ustozLessons').onclick();assert.match(root.innerHTML,/Asaka A1 · Darslar va vazifalar/);
 assert.match(root.querySelector('[data-content]').innerHTML,/Yangi vazifa berish/);
 await root.querySelector('#c312Back').onclick();
 await root.querySelector('#ustozStudents').onclick();assert.match(root.querySelector('[data-ustoz-body]').innerHTML,/Azizbek/);
 assert.match(root.querySelector('[data-ustoz-body]').innerHTML,/O‘quvchi qo‘shish/);
 assert.ok(calls.filter(([a])=>a==='summary').every(([,d])=>d.group==='g'));
});
