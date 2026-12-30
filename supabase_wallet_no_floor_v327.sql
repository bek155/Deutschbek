-- Deutschbek 327: remove the -100 business-rule floor; retain the existing
-- signed PostgreSQL integer range to prevent arithmetic overflow.
-- Installing this migration does not reset or otherwise rewrite any balance.
begin;

create or replace function wealth_private.hourly_balance(balance integer, hours_due bigint)
returns integer language sql immutable set search_path='' as $$
  select greatest(-2147483648::bigint,coalesce(balance,0)::bigint-least(greatest(0,hours_due),4294967295::bigint))::integer;
$$;

-- Preserve the currently deployed authorization, reward deduplication and
-- progress routines. Apply only the balance expressions; fail atomically on
-- unexpected function bodies.
do $$
declare def text; changed text; proc regprocedure;
begin
  proc='public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer)'::regprocedure;
  def=pg_get_functiondef(proc);
  if position('tokens=greatest(-100,coalesce(p.tokens,0)+delta),' in def)>0 then
    changed=replace(def,'tokens=greatest(-100,coalesce(p.tokens,0)+delta),',
      'tokens=greatest(-2147483648::bigint,least(2147483647::bigint,coalesce(p.tokens,0)::bigint+delta))::integer,');
    execute changed;
  elsif position('tokens=greatest(-2147483648::bigint,least(2147483647::bigint,coalesce(p.tokens,0)::bigint+delta))::integer,' in def)=0 then
    raise exception 'Unexpected sync_account_progress balance expression';
  end if;

  proc='public.db_task_attempt(uuid,text,integer,text)'::regprocedure;
  def=pg_get_functiondef(proc);
  if position('new_balance:=greatest(-100,old_balance+wanted);' in def)>0 then
    execute replace(def,'new_balance:=greatest(-100,old_balance+wanted);',
      'new_balance:=greatest(-2147483648::bigint,least(2147483647::bigint,old_balance::bigint+wanted))::integer;');
  elsif position('new_balance:=greatest(-2147483648::bigint,least(2147483647::bigint,old_balance::bigint+wanted))::integer;' in def)=0 then
    raise exception 'Unexpected db_task_attempt balance expression';
  end if;

  proc='wealth_private.reward308_claim(jsonb)'::regprocedure;
  def=pg_get_functiondef(proc);
  if position('change:=greatest(-100,bal-1)-bal;' in def)>0 and
     position('bal:=least(2147483647::bigint,greatest(-100::bigint,bal::bigint+change))::integer;' in def)>0 then
    changed=replace(def,'change:=greatest(-100,bal-1)-bal;','change:=-1;');
    changed=replace(changed,'bal:=least(2147483647::bigint,greatest(-100::bigint,bal::bigint+change))::integer;',
      'change:=(least(2147483647::bigint,greatest(-2147483648::bigint,bal::bigint+change))-bal)::integer; bal:=bal+change;');
    execute changed;
  elsif position('change:=(least(2147483647::bigint,greatest(-2147483648::bigint,bal::bigint+change))-bal)::integer; bal:=bal+change;' in def)=0 then
    raise exception 'Unexpected reward308_claim balance expression';
  end if;

  proc='ustoz_private.course326_retry_credit(uuid,uuid,text,integer,integer,integer)'::regprocedure;
  def=pg_get_functiondef(proc);
  if position('target=greatest(least(-100,bal)::bigint,least(2147483647::bigint,bal::bigint+score-(total-score)))::integer;' in def)>0 then
    execute replace(def,'target=greatest(least(-100,bal)::bigint,least(2147483647::bigint,bal::bigint+score-(total-score)))::integer;',
      'target=greatest(-2147483648::bigint,least(2147483647::bigint,bal::bigint+score-(total-score)))::integer;');
  elsif position('target=greatest(-2147483648::bigint,least(2147483647::bigint,bal::bigint+score-(total-score)))::integer;' in def)=0 then
    raise exception 'Unexpected course326_retry_credit balance expression';
  end if;

  -- A 72h inactivity reset still clears positive wealth, but must never erase
  -- debt: negative balances continue through the reset event.
  proc='wealth_private.expire_one(uuid)'::regprocedure;
  def=pg_get_functiondef(proc);
  if position('new_balance := wealth_private.token_balance_after_reset(idle_hours-pre_idle,usage_hours-pre_usage);' in def)>0 then
    changed=replace(def,'  after_usage integer;','  after_usage integer; pre_reset_balance integer; reset_balance integer; post_usage_balance integer;');
    if changed=def then raise exception 'Unexpected expire_one declaration';end if;
    def=replace(changed,
      'usage_charged := greatest(0,old_balance::bigint-after_usage)
      - wealth_private.hourly_balance(0,usage_hours-pre_usage)::bigint;
    new_balance := wealth_private.token_balance_after_reset(idle_hours-pre_idle,usage_hours-pre_usage);',
      'pre_reset_balance := wealth_private.hourly_balance(after_usage,pre_idle);
    reset_balance := least(0,pre_reset_balance);
    post_usage_balance := wealth_private.hourly_balance(reset_balance,usage_hours-pre_usage);
    usage_charged := greatest(0,old_balance::bigint-after_usage)
      + greatest(0,reset_balance::bigint-post_usage_balance);
    new_balance := wealth_private.hourly_balance(post_usage_balance,idle_hours-pre_idle);');
    if def=changed then raise exception 'Unexpected expire_one reset expression';end if;
    execute def;
  elsif position('reset_balance := least(0,pre_reset_balance);' in def)=0 then
    raise exception 'Unexpected expire_one reset expression';
  end if;
end $$;
commit;
