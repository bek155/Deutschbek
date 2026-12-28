const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const ui=fs.readFileSync('course/ustoz.js','utf8'),sql=fs.readFileSync('supabase_ustoz_member313.sql','utf8');
test('group managers use direct enrollment for students only; staff invitations remain',()=>{
 assert.match(ui,/\+ O‘quvchi qo‘shish/);assert.match(ui,/kind==='staff'\?invite:/);assert.match(ui,/rpc\/ustoz_member_add313','POST',\{p_group:g.id,p_user:u.id\}/);assert.match(ui,/r.requires_invitation/);assert.match(ui,/rpc\('leave_group'/);
});
test('server validates actor, current managed group, account, group capacity, duplicate and opt-out before adding',()=>{
 assert.match(sql,/a uuid=auth.uid\(\)/);assert.match(sql,/not ustoz_private.manage_group\(a,p_group\)/);assert.match(sql,/join auth.users/);assert.match(sql,/already_member/);assert.match(sql,/member_optout313/);assert.match(sql,/status='declined'/);assert.match(sql,/requires_invitation/);assert.match(sql,/for update/);assert.match(sql,/pg_advisory_xact_lock/);assert.match(sql,/greater|>=500/);assert.match(sql,/interval '24 hours'/);
 assert.match(sql,/revoke all on function public.ustoz_member_add313\(uuid,uuid\) from public,anon,authenticated/);
 assert.match(sql,/grant execute on function public.ustoz_member_add313\(uuid,uuid\) to authenticated/);assert.match(sql,/enable row level security/);
});
