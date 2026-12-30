const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
const c1=fs.readFileSync('course/c1-run.js','utf8');
const entry=html.slice(html.indexOf('function dbEntryIcon('),html.indexOf('function level(id){'));
function harness(){
 const state={markup:'',buttons:new Map(),calls:[]};
 function node(selector){if(!state.buttons.has(selector))state.buttons.set(selector,{isConnected:true});return state.buttons.get(selector)}
 let view={get innerHTML(){return state.markup},set innerHTML(value){for(const n of state.buttons.values())n.isConnected=false;state.buttons.clear();state.markup=value}};
 const ctx={window:{scrollTo(){}},VK:'ui',Promise,LEVELS:['A1','A2','B1','B2','C1'].map(id=>({id})),
  topicCount:id=>({A1:50,A2:40,B1:50,B2:40,C1:70}[id]),esc:v=>String(v),
  $:s=>s==='#view'?view:node(s),
  document:{querySelectorAll(sel){
   const name=sel.includes('data-entry')?'data-entry':'data-study-level',key=name==='data-entry'?'entry':'studyLevel';
   return [...state.markup.matchAll(new RegExp(name+'="([^"]+)"','g'))].map(m=>{const b=node(m[1]);b.dataset={[key]:m[1]};return b});
  }},
  syncLessons:()=>Promise.resolve(false),placementCard:()=>'<button id="placementOpen">Darajani aniqlash</button>',
  goalCard:()=>'<button id="goalOpen">Maqsadni belgilash</button>',bigPlanCard:()=>'<button id="bigPlanOpen">Katta maqsad</button>',
  dictCard:()=>'<button id="dictionaryOpen">Deutschbek lug‘ati</button>',refreshGoalToday(){state.calls.push('refreshGoalToday')},
  examHome(){state.calls.push('exam')},placementIntro(){state.calls.push('placement')},goalEditor(){state.calls.push('goalEditor')},
  bigPlanOpen(){state.calls.push('bigPlan')},asakaHome(){state.calls.push('asaka')},dictionaryHome(){state.calls.push('dictionary')},
  level(id){state.calls.push(id)},getMergedLessons(){return [{}]},doc(){state.calls.push('quickLesson')}
 };
 vm.createContext(ctx);vm.runInContext(entry,ctx);return {ctx,state,node};
}
test('home contains exactly four compact navigation entries, not the duplicated task button',()=>{
 const {ctx,state}=harness();ctx.home();
 assert.deepEqual([...state.markup.matchAll(/data-entry="([^"]+)"/g)].map(m=>m[1]),['lessons','books','goal','exam']);
 assert.match(state.markup,/Darslar/);assert.match(state.markup,/Kitoblar lug‘ati/);assert.match(state.markup,/Maqsad/);assert.match(state.markup,/Imtihonlar/);
 assert.doesNotMatch(state.markup,/Vazifalar|data-study-level/);assert.match(state.markup,/db-home-intro db-entry-grid/);
 assert.match(html,/\.db-entry-grid\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});
test('click routes, five levels, back buttons, goal and vocabulary tools remain reachable',()=>{
 const {ctx,state,node}=harness();ctx.home();node('lessons').onclick();
 assert.deepEqual([...state.markup.matchAll(/data-study-level="([^"]+)"/g)].map(m=>m[1]),['A1','A2','B1','B2','C1']);
 node('C1').onclick();node('#placementOpen').onclick();node('#dbStartLesson').onclick();node('#lessonsBack').onclick();
 node('books').onclick();assert.match(state.markup,/Asosiy kurs/);assert.match(state.markup,/8 ta Kapitel/);node('#asakaOpen').onclick();node('#dictionaryOpen').onclick();node('#booksBack').onclick();
 node('goal').onclick();node('#goalOpen').onclick();node('#bigPlanOpen').onclick();node('#goalsBack').onclick();node('exam').onclick();
 assert.deepEqual(state.calls,['C1','placement','quickLesson','asaka','dictionary','refreshGoalToday','goalEditor','bigPlan','exam']);
});
test('existing route parents and header controls retained; release shell versions match',()=>{
 for(const id of ['themeToggle','updatesOpen','chatOpen','out','tk','who'])assert.match(html,new RegExp('id="'+id+'"'));
 for(const id of ['t1','t3','t4','t5','t6'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/asakaBack\(booksHome\)/);assert.match(html,/id="dictBooksBack"/);assert.match(html,/goalBack'\)\.onclick=goalsHome/);
 assert.match(c1,/\$\("#bk"\)\.onclick=lessonsHome/);
 for(const str of ['function profil()','function marra()','window.DBTasks.student()','function examHome()'])assert.ok(html.includes(str),str);
 const version=Number(/var APP_VERSION = (\d+);/.exec(html)[1]);assert.ok(version>=318);
 assert.ok(sw.includes('const VERSION = "'+version+'"'));assert.ok(sw.includes('course/c1-run.js?v='+version));assert.ok(html.includes('course/c1-run.js?v='+version));
});
