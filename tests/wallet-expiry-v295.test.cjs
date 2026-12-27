const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const sql=fs.readFileSync('supabase_wallet_expiry_v295.sql','utf8');
test('72-hour policy keeps both hourly clocks, server epoch and token-only reset',()=>{
  assert.match(sql,/greatest\(last_active,enabled_at\)\+interval '72 hours'<=observed_at/);
  assert.match(sql,/last_reset is null or last_reset<last_active/);
  assert.match(sql,/usage_hours := wealth_private.full_hours_due\(state.usage_cursor_at,stamp\)/);
  assert.match(sql,/idle_hours := wealth_private.full_hours_due\(state.penalty_cursor_at,stamp\)/);
  assert.match(sql,/token_balance_after_reset\(idle_hours-pre_idle,usage_hours-pre_usage\)/);
  assert.match(sql,/reset_at=case when reset_due then stamp else state.reset_at end/);
  const expiry=sql.slice(sql.indexOf('create or replace function wealth_private.expire_one'),sql.indexOf('create or replace function wealth_private.sweep'));
  assert.match(expiry,/update public.profiles set tokens=new_balance/);
  assert.doesNotMatch(expiry,/set gems=|set ice=|set unlocked=/);
});
test('UI shows 72-hour reset and preserves old timers',()=>{
  let state={wealth_policy:'hourly_v289',wealth_remaining_seconds:600,wealth_usage_remaining_seconds:120,wealth_expiry_remaining_seconds:259200,tokens:10};
  const ctx=vm.createContext({store:{get:()=>state},isCloud:()=>true,esc:s=>s});
  vm.runInContext(html.slice(html.indexOf('function wealthStatusText()'),html.indexOf('function wealthRefresh')),ctx);
  assert.match(ctx.wealthStatusText(),/2 daqiqa.*10 daqiqa.*72 soat/);
  state.wealth_expiry_remaining_seconds=null;
  assert.match(ctx.wealthStatusText(),/nollanish bajarilgan/);
  assert.match(ctx.wealthCard(),/72 soat.*0 bo‘ladi/);
});
