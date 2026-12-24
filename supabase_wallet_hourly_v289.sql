-- Deutschbek v289: one token per full inactive hour; debt capped at -100.
-- Requires v284 wallet migration. Existing balances, gems, ice and course data survive.
-- Existing accounts start their first hourly interval at migration deployment.
alter table wealth_private.activity add column if not exists penalty_cursor_at timestamptz not null default clock_timestamp();
create index if not exists wealth_activity_penalty_cursor_idx on wealth_private.activity(penalty_cursor_at);

create or replace function wealth_private.hourly_balance(balance integer, hours_due bigint)
returns integer language sql immutable set search_path='' as $$
  select greatest(-100,coalesce(balance,0)::bigint-greatest(0,hours_due))::integer;
$$;
revoke all on function wealth_private.hourly_balance(integer,bigint) from public, anon, authenticated;

-- Retain old function names so existing RPCs and cron cannot trigger an old reset.
create or replace function wealth_private.expire_one(account uuid)
returns boolean language plpgsql set search_path='' as $$
declare
  state wealth_private.activity%rowtype;
  stamp timestamptz;
  hours_due bigint;
  old_balance integer;
  new_balance integer;
begin
  select coalesce(tokens,0) into old_balance from public.profiles where id=account for update;
  if not found then return false; end if;
  insert into wealth_private.activity(user_id) values(account) on conflict do nothing;
  select * into state from wealth_private.activity where user_id=account for update;
  stamp := clock_timestamp();
  hours_due := greatest(0,floor(extract(epoch from (stamp-state.penalty_cursor_at))/3600)::bigint);
  if hours_due=0 then return false; end if;
  new_balance := wealth_private.hourly_balance(old_balance,hours_due);
  -- Advance even at the debt floor so missed hours are never double-charged.
  update wealth_private.activity set
    penalty_cursor_at=state.penalty_cursor_at+hours_due*interval '1 hour',
    retained_xp=retained_xp+greatest(0,old_balance::bigint-new_balance)
    where user_id=account;
  if new_balance<>old_balance then
    update public.profiles set tokens=new_balance where id=account;
    return true;
  end if;
  return false;
end;
$$;
revoke all on function wealth_private.expire_one(uuid) from public, anon, authenticated;

create or replace function wealth_private.sweep()
returns integer language plpgsql set search_path='' as $$
declare account uuid; changed integer:=0;
begin
  for account in select user_id from wealth_private.activity
    where penalty_cursor_at<=clock_timestamp()-interval '1 hour'
    order by user_id loop
    if wealth_private.expire_one(account) then changed:=changed+1; end if;
  end loop;
  return changed;
end;
$$;
revoke all on function wealth_private.sweep() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_account_progress(p_device uuid, p_day date, p_days jsonb, p_results jsonb, p_batch uuid, p_batch_days jsonb, p_plus integer, p_minus integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  account uuid := auth.uid();
  activated timestamptz;
  wallet public.account_wallet%rowtype;
  profile public.profiles%rowtype;
  today date := least(greatest(coalesce(p_day,current_date),current_date-1),current_date+1);
  bonus boolean := false;
  delta bigint := 0;
  inserted integer;
  refund integer;
  last_day date;
  start_day date;
  frozen jsonb;
  other_days jsonb;
  scores jsonb;
  total_seconds bigint;
  current_streak integer;
  best_streak_days integer;
  wealth_state wealth_private.activity%rowtype;
  stale_batch boolean := false;
  active_now boolean := false;
  current_data jsonb;
  previous_day public.account_device_days%rowtype;
  server_now timestamptz;
begin
  if account is null then raise insufficient_privilege; end if;
  if p_device is null or jsonb_typeof(p_days) is distinct from 'object'
     or jsonb_typeof(p_results) is distinct from 'object'
     or coalesce(p_plus,0) < 0 or coalesce(p_minus,0) < 0 then
    raise invalid_parameter_value;
  end if;
  -- Bitta hisobdagi parallel yangilanishlar profil satrida ketma-ket bajariladi.
  perform 1 from public.profiles where id=account for update;
  if not found then raise exception 'Foydalanuvchi profili topilmadi.'; end if;
  perform wealth_private.expire_one(account);
  select * into wealth_state from wealth_private.activity where user_id=account;
  -- First sync on each device after a reset acknowledges its new wallet epoch.
  if wealth_state.reset_at is not null then
    insert into wealth_private.device_epoch(user_id,device_id,reset_at)
    values(account,p_device,wealth_state.reset_at)
    on conflict(user_id,device_id) do update set reset_at=excluded.reset_at
      where wealth_private.device_epoch.reset_at < excluded.reset_at;
    stale_batch := found;
  end if;
  -- Background / repeated syncs are not activity. Only new current-day study counts.
  server_now := clock_timestamp();
  if p_day between (server_now at time zone 'UTC')::date-1 and (server_now at time zone 'UTC')::date+1 then
    current_data := p_days->(p_day::text);
    select * into previous_day from public.account_device_days where user_id=account and device_id=p_device and day=p_day;
    if jsonb_typeof(current_data)='object' then
      active_now := least(86400,greatest(0,coalesce((current_data->>'t')::integer,0))) > coalesce(previous_day.seconds,0)
        or greatest(0,coalesce((current_data->>'q')::integer,0)) > coalesce(previous_day.quizzes,0)
        or greatest(0,coalesce((current_data->>'c')::integer,0)) > coalesce(previous_day.cards,0);
    end if;
  end if;
  if active_now then
    update wealth_private.activity set last_active_at=server_now, penalty_cursor_at=server_now where user_id=account returning * into wealth_state;
  end if;
  insert into public.account_wallet (user_id) values (account) on conflict do nothing;
  select * into wallet from public.account_wallet where user_id=account;
  select activated_at into activated from public.account_sync_version where id;
  if not wallet.welcomed and exists (select 1 from auth.users where id=account and created_at>=activated) then
    wallet.welcomed := true;
    wallet.ice := wallet.ice+1;
    delta := 300;
    bonus := true;
  end if;

  insert into public.account_device_days as existing (user_id,device_id,day,seconds,quizzes,cards)
  select account,p_device,k::date,
    least(86400,greatest(0,coalesce((v->>'t')::integer,0))),
    greatest(0,coalesce((v->>'q')::integer,0)),greatest(0,coalesce((v->>'c')::integer,0))
  from jsonb_each(p_days) as a(k,v)
  where k ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and k::date<=today+1
  on conflict (user_id,device_id,day) do update set
    seconds=greatest(existing.seconds,excluded.seconds),
    quizzes=greatest(existing.quizzes,excluded.quizzes),cards=greatest(existing.cards,excluded.cards)
    where existing.seconds<excluded.seconds or existing.quizzes<excluded.quizzes or existing.cards<excluded.cards;
  insert into public.account_best_results as existing (user_id,result_key,score)
  select account,k,greatest(0,least(10000,v::integer))
  from jsonb_each_text(p_results) as a(k,v)
  where k ~ '^(done|exdone|att):[A-Za-z0-9_|:-]{1,100}$'
    and v ~ '^[0-9]{1,8}$'
  on conflict (user_id,result_key) do update set score=excluded.score where existing.score<excluded.score;

  if p_batch is not null then
    insert into public.marra_sync_batches (user_id,batch_id,day_seconds)
    values (account,p_batch,coalesce(p_batch_days,'{}'::jsonb)) on conflict do nothing;
    if found and not stale_batch then delta := delta+coalesce(p_plus,0)-coalesce(p_minus,0); end if;
  end if;

  insert into public.account_daily_rewards (user_id,day)
  select account,day from public.account_device_days
  where user_id=account and day between activated::date and today
  group by day having sum(seconds)>=300
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if not stale_batch then delta := delta+5*inserted; end if;

  delete from public.account_frozen_days f
  where f.user_id=account and f.day in (
    select d.day from public.account_device_days d where d.user_id=account
    group by d.day having sum(d.seconds)>=300
  );
  get diagnostics refund = row_count;
  if not stale_batch then wallet.ice := wallet.ice+refund; end if;
  select max(day) into last_day from (
    select day from public.account_daily_rewards where user_id=account and day<today
    union all select day from public.account_frozen_days where user_id=account and day<today
  ) known;
  if wallet.ice>0 and last_day is not null and (wallet.checked_on is null or last_day+1>=wallet.checked_on) then
    start_day := last_day+1;
    insert into public.account_frozen_days (user_id,day)
      select account,day::date from generate_series(start_day,least(today-1,start_day+wallet.ice-1),interval '1 day') day
      on conflict do nothing;
    get diagnostics inserted = row_count;
    wallet.ice := wallet.ice-inserted;
  end if;
  update public.account_wallet set ice=wallet.ice, welcomed=wallet.welcomed,
    checked_on=greatest(wallet.checked_on,today) where user_id=account;

  with calendar as (
    select d.day, sum(d.seconds)>=300 as active from public.account_device_days d
    where d.user_id=account and d.day<=today group by d.day having sum(d.seconds)>=300
    union all select f.day,false from public.account_frozen_days f where f.user_id=account
  ), runs as (
    select day,active,day-(row_number() over(order by day))::integer as run from calendar
  ), summary as (
    select max(day) as last, count(*) filter (where active)::integer as days from runs group by run
  )
  select coalesce(max(days) filter (where last>=today-1),0),coalesce(max(days),0)
  into current_streak,best_streak_days from summary;
  select coalesce(sum(seconds),0) into total_seconds from public.account_device_days where user_id=account;
  update public.profiles p set
    tokens=greatest(-100,coalesce(p.tokens,0)+delta),
    gems=coalesce(p.gems,0)+case when bonus then 2 else 0 end,
    minutes=greatest(coalesce(p.minutes,0),total_seconds/60.0),
    streak=current_streak, best_streak=greatest(coalesce(p.best_streak,0),best_streak_days),
    last_seen=case when active_now then server_now else p.last_seen end
    where p.id=account returning * into profile;

  select coalesce(jsonb_object_agg(day,jsonb_build_object('t',t,'q',q,'c',c)),'{}') into other_days
  from (select day,sum(seconds) t,sum(quizzes) q,sum(cards) c from public.account_device_days
    where user_id=account and device_id<>p_device group by day) d;
  select coalesce(jsonb_object_agg(result_key,score),'{}') into scores from public.account_best_results where user_id=account;
  select coalesce(jsonb_agg(day),'[]') into frozen from public.account_frozen_days where user_id=account;
  return jsonb_build_object('tokens',profile.tokens,'gems',profile.gems,'unlocked',coalesce(profile.unlocked,''),
    'ice',wallet.ice,'welcome',bonus,'other_days',other_days,'results',scores,'frozen',frozen,
    'live',current_streak,'streak',0,'best',profile.best_streak,'burned',false,'lost',0,
    'wealth_reset_at',wealth_state.reset_at,'wealth_retained_xp',wealth_state.retained_xp,
    'wealth_policy','hourly_v289',
    'wealth_remaining_seconds',greatest(0,ceil(extract(epoch from (wealth_state.penalty_cursor_at+interval '1 hour'-clock_timestamp())))::integer),
    'wealth_stale_batch',stale_batch);
end;
$function$;

CREATE OR REPLACE FUNCTION public.use_account_wallet(p_action text, p_amount integer, p_lesson text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  account uuid := auth.uid();
  profile public.profiles%rowtype;
  ice_balance integer;
  cost integer;
begin
  if account is null then raise insufficient_privilege; end if;
  perform wealth_private.expire_one(account);
  select * into profile from public.profiles where id=account for update;
  if not found then raise exception 'Foydalanuvchi profili topilmadi.'; end if;
  insert into public.account_wallet (user_id) values (account) on conflict do nothing;
  case p_action
    when 'ice' then
      if p_amount is null or p_amount not between 1 and 10 then raise invalid_parameter_value; end if;
      cost := 100*p_amount;
      if coalesce(profile.tokens,0)<cost then raise exception 'Token yetarli emas.'; end if;
      update public.profiles set tokens=tokens-cost where id=account returning * into profile;
      update public.account_wallet set ice=ice+p_amount where user_id=account;
    when 'gem' then
      if coalesce(profile.tokens,0)<200 then raise exception 'Token yetarli emas.'; end if;
      update public.profiles set tokens=tokens-200,gems=coalesce(gems,0)+1 where id=account returning * into profile;
    when 'lesson' then
      perform public.unlock_plan_lesson(p_lesson, null);
      select * into profile from public.profiles where id=account;
    else raise invalid_parameter_value;
  end case;
  select ice into ice_balance from public.account_wallet where user_id=account;
  return jsonb_build_object('tokens',profile.tokens,'gems',profile.gems,'unlocked',coalesce(profile.unlocked,''),'ice',ice_balance);
end;
$function$;

CREATE OR REPLACE FUNCTION public.credit_reward_order(p_id bigint, p_recipient uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  reward public.orders%rowtype;
begin
  select * into reward
  from public.orders o
  where o.id = p_id and o.user_id = p_recipient
    and o.status in ('approved', 'done') and o.kind in ('tokens', 'gems')
  for update;
  if not found or reward.amount is null or reward.amount <= 0 then
    raise exception 'Tasdiqlangan buyurtma topilmadi.';
  end if;
  if reward.status = 'done' then
    return false;
  end if;

  if reward.kind = 'tokens' then
    perform wealth_private.expire_one(p_recipient);
    update public.profiles set tokens = coalesce(tokens, 0) + reward.amount where id = p_recipient;
  else
    update public.profiles set gems = coalesce(gems, 0) + reward.amount where id = p_recipient;
  end if;
  if not found then
    raise exception 'Foydalanuvchi profili topilmadi.';
  end if;
  update public.orders set status = 'done' where id = reward.id;
  return true;
end;
$function$;

-- Reuse the established cron job while replacing its implementation atomically.
select cron.schedule('deutschbek-wallet-expiry-v284','* * * * *','select wealth_private.sweep()');
notify pgrst, 'reload schema';
