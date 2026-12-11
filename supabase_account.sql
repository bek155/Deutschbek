-- Deutschbek: bir martalik sovg‘a va qurilmalararo o‘quv natijalari.
begin;

create table if not exists public.account_sync_version (
  id boolean primary key check (id),
  activated_at timestamptz not null default now()
);
insert into public.account_sync_version (id) values (true) on conflict do nothing;
create table if not exists public.account_wallet (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ice integer not null default 0 check (ice >= 0),
  welcomed boolean not null default false,
  checked_on date
);
create table if not exists public.account_device_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  day date not null,
  seconds integer not null,
  quizzes integer not null,
  cards integer not null,
  primary key (user_id, device_id, day)
);
create table if not exists public.account_best_results (
  user_id uuid not null references auth.users(id) on delete cascade,
  result_key text not null,
  score integer not null,
  primary key (user_id, result_key)
);
create table if not exists public.account_daily_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create table if not exists public.account_frozen_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create table if not exists public.marra_sync_batches (
  user_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null,
  day_seconds jsonb not null,
  primary key (user_id, batch_id)
);
do $$
declare name text;
begin
  foreach name in array array['account_sync_version','account_wallet','account_device_days','account_best_results',
    'account_daily_rewards','account_frozen_days','marra_sync_batches'] loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from public, anon, authenticated', name);
  end loop;
end;
$$;

create or replace function public.sync_account_progress(
  p_device uuid, p_day date, p_days jsonb, p_results jsonb,
  p_batch uuid, p_batch_days jsonb, p_plus integer, p_minus integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
    if found then delta := delta+coalesce(p_plus,0)-coalesce(p_minus,0); end if;
  end if;

  insert into public.account_daily_rewards (user_id,day)
  select account,day from public.account_device_days
  where user_id=account and day between activated::date and today
  group by day having sum(seconds)>=300
  on conflict do nothing;
  get diagnostics inserted = row_count;
  delta := delta+5*inserted;

  delete from public.account_frozen_days f
  where f.user_id=account and f.day in (
    select d.day from public.account_device_days d where d.user_id=account
    group by d.day having sum(d.seconds)>=300
  );
  get diagnostics refund = row_count;
  wallet.ice := wallet.ice+refund;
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
    streak=current_streak, best_streak=greatest(coalesce(p.best_streak,0),best_streak_days)
    where p.id=account returning * into profile;

  select coalesce(jsonb_object_agg(day,jsonb_build_object('t',t,'q',q,'c',c)),'{}') into other_days
  from (select day,sum(seconds) t,sum(quizzes) q,sum(cards) c from public.account_device_days
    where user_id=account and device_id<>p_device group by day) d;
  select coalesce(jsonb_object_agg(result_key,score),'{}') into scores from public.account_best_results where user_id=account;
  select coalesce(jsonb_agg(day),'[]') into frozen from public.account_frozen_days where user_id=account;
  return jsonb_build_object('tokens',profile.tokens,'gems',profile.gems,'unlocked',coalesce(profile.unlocked,''),
    'ice',wallet.ice,'welcome',bonus,'other_days',other_days,'results',scores,'frozen',frozen,
    'live',current_streak,'streak',0,'best',profile.best_streak,'burned',false,'lost',0);
end;
$$;
revoke all on function public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer) from public, anon;
grant execute on function public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer) to authenticated;

create or replace function public.use_account_wallet(p_action text, p_amount integer, p_lesson text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  profile public.profiles%rowtype;
  ice_balance integer;
  used_gems integer;
  cost integer;
begin
  if account is null then raise insufficient_privilege; end if;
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
      if p_lesson is null or p_lesson !~ '^(A1|A2|B1|B2|C1):[0-9]{1,3}$' then raise invalid_parameter_value; end if;
      if not exists (select 1 from unnest(string_to_array(coalesce(profile.unlocked,''),',')) item
          where split_part(item,'#',1)=p_lesson) then
        cost := case when profile.plan='pro_plus' and (profile.plan_until is null or profile.plan_until>now()) then 1 else 2 end;
        select coalesce(sum(case when split_part(item,'#',2)='2' then 2 else 1 end),0) into used_gems
        from unnest(string_to_array(coalesce(profile.unlocked,''),',')) item where item<>'';
        if coalesce(profile.gems,0)-used_gems<cost then raise exception 'Olmos yetarli emas.'; end if;
        update public.profiles set unlocked=concat_ws(',',nullif(unlocked,''),p_lesson||case when cost=2 then '#2' else '' end)
          where id=account returning * into profile;
      end if;
    else raise invalid_parameter_value;
  end case;
  select ice into ice_balance from public.account_wallet where user_id=account;
  return jsonb_build_object('tokens',profile.tokens,'gems',profile.gems,'unlocked',coalesce(profile.unlocked,''),'ice',ice_balance);
end;
$$;
revoke all on function public.use_account_wallet(text,integer,text) from public, anon;
grant execute on function public.use_account_wallet(text,integer,text) to authenticated;

notify pgrst, 'reload schema';
commit;
