const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const sql=fs.readFileSync('supabase_course326.sql','utf8'),ui=fs.readFileSync('course/ustoz305.js','utf8');
test('79 percent threshold, first attempt and two controlled retries',()=>{
 assert.match(sql,/score::bigint\*100>=eligible::bigint\*79/);assert.match(sql,/attempt_no not between 1 and 3/);assert.match(sql,/attempt_no<>previous_attempt\+1/);
 assert.match(sql,/if attempt_no=1 then reward_delta=ustoz_private.course316_credit/);assert.match(sql,/bal::bigint\+score-\(total-score\)/);
 assert.match(sql,/primary key\(user_id,task_id,section,attempt\)/);assert.match(sql,/if inserted=0 then return 0/);
});
test('answers lock and incorrect selection receives red border; retry opens fresh attempt only',()=>{
 assert.match(ui,/locked\[i\]\|\|!String\(value\).trim\(\)/);assert.match(ui,/locked\[i\]=true/);assert.match(ui,/marks\[i\]===false\?'#ef4444'/);
 assert.match(ui,/attempt=n\+1;finished=false;i=0;selected=-1;resetLocal\(null\)/);assert.match(ui,/!pass&&n<3/);assert.match(ui,/attempt326:number/);
});
test('matching retains first wrong guess and no group reset is offered in same attempt',()=>{
 assert.match(ui,/Birinchi javob xato/);assert.doesNotMatch(ui,/c323Reset/);assert.match(ui,/matchChoose/);
});
