const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../course/ustoz305-core.js');global.DBUstoz305Core=C;require('../course/ustoz305-content.js');
const code=fs.readFileSync('course/course312.js','utf8'),window={DBUstoz305Core:C};
vm.runInNewContext(code,{window});
const D=window.DBCourse312;
test('repeat assignment prioritizes unresolved mistakes without damaging the full 8-part pack',()=>{
 const p=global.DBUstoz305Content.wfragen(),copy=JSON.parse(JSON.stringify(p));
 const q=D.priorPack(p,[{section:'v3',item_no:4},{section:'grammar',item_no:5},{section:'words',item_no:6,resolved_at:'2026-12-28'}]);
 assert.equal(q.words[0].de,p.words[4].de);assert.equal(q.grammar[0].q,p.grammar[5].q);assert.equal(q.words[1].de,p.words[0].de);
 assert.deepEqual(C.validate(q),[]);assert.deepEqual(p,copy);assert.equal(q.final.length,20);
});
test('calendar respects Uzbekistan dates, intervals and cancelled tasks',()=>{
 const a=[{title:'A',due_on:'2026-12-29'},{title:'B',due_on:'2027-01-10'},{title:'C',due_on:'2026-12-30',cancelled:true}];
 const b=[{title:'D',state:'scheduled',release_at:'2026-12-28T20:00:00Z'},{title:'E',state:'draft',release_at:'2026-12-29T00:00:00Z'}];
 const r=D.calendarItems(a,b,'2026-12-29',7);assert.equal(r.length,2);assert.equal(r[0].title,'A');assert.equal(r[1].title,'D');assert.equal(r[1].day,'2026-12-29');assert.equal(D.calendarItems(a,b,'2026-12-29',30).length,3);
});
test('dashboard exposes real server actions and shared manager routes',()=>{
 const editor=fs.readFileSync('course/ustoz305.js','utf8'),legacy=fs.readFileSync('course/tasks.js','utf8'),sql=fs.readFileSync('supabase_course312.sql','utf8');
 for(const a of ['summary','plans','learner_detail','library','library_item','errors','weekly','plan_get','plan_cancel'])assert.ok(code.includes("'"+a+"'"),a);
 assert.match(editor,/w\.DBCourse312\.open\(group,back,members,group\.admin\?'home':'assignments'\)/);assert.match(editor,/savePlan\('draft_save'/);assert.match(editor,/savePlan\('schedule'/);assert.match(legacy,/openWritingReview/);
 assert.match(sql,/if not ustoz_private\.course312_allowed\(a,g\) then raise insufficient_privilege/);assert.match(sql,/for update skip locked/);assert.match(sql,/revoke all on function ustoz_private\.course312_tick\(\)/);assert.match(sql,/course312_notice_unique/);
});
test('312 release caches the dashboard and retains student task navigation',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 const v=Number(/APP_VERSION = (\d+)/.exec(html)[1]);assert.ok(v>=312);assert.ok(sw.includes('VERSION = "'+v+'"'));assert.ok(html.includes("course/course312.js?v="+v));assert.ok(sw.includes("course/course312.js?v="+v));assert.match(html,/id="t6"/);assert.doesNotMatch(html,/<button[^>]+id="t2"/);
});
