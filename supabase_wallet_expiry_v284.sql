-- Deutschbek v284: server-authoritative 72-hour wallet expiry.
-- Existing accounts receive a full 72-hour grace period from deployment.
begin;
create schema if not exists wealth_private;
revoke all on schema wealth_private from public, anon, authenticated;
create table if not exists wealth_private.activity (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_active_at timestamptz not null default clock_timestamp(),
  reset_at timestamptz,
  retained_xp bigint not null default 0 check (retained_xp>=0)
);
create table if not exists wealth_private.device_epoch (
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_id uuid not null,
  reset_at timestamptz not null,
  primary key(user_id,device_id)
);
alter table wealth_private.activity enable row level security;
alter table wealth_private.device_epoch enable row level security;
revoke all on all tables in schema wealth_private from public, anon, authenticated;
insert into wealth_private.activity(user_id) select id from public.profiles on conflict do nothing;

create or replace function wealth_private.init_activity()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into wealth_private.activity(user_id) values(new.id) on conflict do nothing;
  return new;
end;
$$;
revoke all on function wealth_private.init_activity() from public, anon, authenticated;
create or replace trigger wealth_activity_init after insert on public.profiles
for each row execute function wealth_private.init_activity();

create or replace function wealth_private.is_due(last_active timestamptz, last_reset timestamptz, as_of timestamptz)
returns boolean language sql immutable set search_path='' as $$
  select last_active+interval '72 hours' <= as_of
    and (last_reset is null or last_reset < last_active);
$$;
revoke all on function wealth_private.is_due(timestamptz,timestamptz,timestamptz) from public, anon, authenticated;

create or replace function wealth_private.expire_one(account uuid)
returns boolean language plpgsql set search_path='' as $$
declare
  state wealth_private.activity%rowtype;
  stamp timestamptz;
begin
  -- Consistent lock order with account sync/wallet purchases.
  perform 1 from public.profiles where id=account for update;
  if not found then return false; end if;
  insert into wealth_private.activity(user_id) values(account) on conflict do nothing;
  select * into state from wealth_private.activity where user_id=account for update;
  stamp := clock_timestamp();
  if not wealth_private.is_due(state.last_active_at,state.reset_at,stamp) then return false; end if;
  -- Gems are lifetime credits minus spent gems; retain spent credits to keep
  -- previously unlocked lessons available, but leave zero spendable gems.
  update wealth_private.activity a set retained_xp=a.retained_xp+greatest(0,coalesce(p.tokens,0))
    from public.profiles p where p.id=account and a.user_id=account;
  update public.profiles p set tokens=0,gems=(
    select coalesce(sum(case when split_part(entry,'#',2)='2' then 2 else 1 end),0)::integer
    from unnest(string_to_array(coalesce(p.unlocked,''),',')) as x(entry) where entry<>''
  ) where id=account;
  update public.account_wallet set ice=0 where user_id=account;
  update wealth_private.activity set reset_at=stamp where user_id=account;
  return true;
end;
$$;
revoke all on function wealth_private.expire_one(uuid) from public, anon, authenticated;

create or replace function wealth_private.sweep()
returns integer language plpgsql set search_path='' as $$
declare account uuid; expired integer:=0;
begin
  for account in select user_id from wealth_private.activity
    where wealth_private.is_due(last_active_at,reset_at,clock_timestamp())
    order by user_id loop
      if wealth_private.expire_one(account) then expired:=expired+1; end if;
    end loop;
  return expired;
end;
$$;
revoke all on function wealth_private.sweep() from public, anon, authenticated;

-- Do not allow stale clients to directly restore their previous wallet or
-- overwrite server activity timestamps. Current profile edits use these two fields.
revoke update on public.profiles from authenticated;
grant update(username,avatar) on public.profiles to authenticated;

-- Preserve the live RPC signature (existing clients continue working).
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
    update wealth_private.activity set last_active_at=server_now where user_id=account returning * into wealth_state;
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
    tokens=greatest(0,coalesce(p.tokens,0)+delta),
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
    'wealth_remaining_seconds',greatest(0,floor(extract(epoch from (wealth_state.last_active_at+interval '72 hours'-clock_timestamp())))::integer),
    'wealth_stale_batch',stale_batch);
end;
$function$;
revoke all on function public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer) from public, anon;
grant execute on function public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer) to authenticated;
select cron.schedule('deutschbek-wallet-expiry-v284','* * * * *','select wealth_private.sweep()');
notify pgrst, 'reload schema';
commit;
