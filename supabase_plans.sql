-- Deutschbek: Pro va Plus tariflari. Ilovaning 236-versiyasidan oldin ishga tushiring.
-- supabase_setup.sql, supabase_chat.sql va supabase_account.sql avval bajarilgan bo‘lishi kerak.
begin;

alter table public.profiles add column if not exists avatar text;

-- Eski tarif cheklovi bo‘lsa, Plus qiymatini ham qabul qilsin.
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check
  check (plan in ('free', 'pro', 'plus', 'pro_plus')) not valid;

-- Eski pro_plus qiymati mavjud hisoblar uchun Plus sifatida o‘qiladi.
create or replace function public.set_user_plan(
  p_user_id uuid, p_plan text, p_months integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile public.profiles%rowtype;
  existing_plan text;
begin
  if p_plan is null or p_plan not in ('pro','plus')
     or p_months is null or p_months not between 0 and 120 then
    raise invalid_parameter_value;
  end if;

  if exists (
    select 1 from auth.users
    where id = p_user_id and lower(email) = 'dxabibilloyev@gmail.com'
  ) then
    raise exception 'Admin tarifi doim Pro Plus.';
  end if;

  select * into profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Foydalanuvchi profili topilmadi.';
  end if;
  existing_plan := case when profile.plan = 'pro_plus' then 'plus' else profile.plan end;

  if p_months = 0 then
    if existing_plan = p_plan then
      update public.profiles set plan = 'free', plan_until = null where id = p_user_id;
    end if;
  elsif existing_plan is distinct from p_plan or profile.plan_until is not null then
    update public.profiles
    set plan = p_plan,
        plan_until = (case when existing_plan = p_plan
                           then greatest(now(), profile.plan_until)
                           else now() end) + (p_months * interval '30 days')
    where id = p_user_id;
  end if;
end;
$$;
revoke all on function public.set_user_plan(uuid,text,integer) from public, anon, authenticated;

create or replace function public.admin_change_plan(p_user_id uuid, p_plan text, p_grant boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.chat_is_admin() then
    raise insufficient_privilege;
  end if;
  if p_grant is null then
    raise invalid_parameter_value;
  end if;
  perform public.set_user_plan(p_user_id, p_plan, case when p_grant then 1 else 0 end);
end;
$$;
revoke all on function public.admin_change_plan(uuid,text,boolean) from public, anon;
grant execute on function public.admin_change_plan(uuid,text,boolean) to authenticated;

-- Eski Pro Plus buyurtmasi Plus sifatida bajariladi.
create or replace function public.admin_approve_plan_order(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  purchase public.orders%rowtype;
begin
  if not public.chat_is_admin() then
    raise insufficient_privilege;
  end if;
  select * into purchase from public.orders where id = p_id and kind = 'pro' for update;
  if not found or purchase.status not in ('pending','done')
      or purchase.amount is null or purchase.amount < 1 then
    raise exception 'Tasdiqlanadigan buyurtma topilmadi.';
  end if;
  if purchase.status = 'pending' then
    perform public.set_user_plan(purchase.user_id, 'plus', purchase.amount);
    update public.orders set status = 'done' where id = purchase.id;
  end if;
end;
$$;
revoke all on function public.admin_approve_plan_order(bigint) from public, anon;
grant execute on function public.admin_approve_plan_order(bigint) to authenticated;

create or replace function public.unlock_plan_lesson(p_key text, p_cost integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  profile public.profiles%rowtype;
  level_id text;
  slot integer;
  plan text;
  cost integer;
  spent integer;
  already_open boolean;
begin
  if account is null then
    raise insufficient_privilege;
  end if;
  if p_key is null or p_key !~ '^(A1|A2|B1|B2|C1):(0|[1-9][0-9]?)$' then
    raise invalid_parameter_value;
  end if;
  level_id := split_part(p_key, ':', 1);
  slot := split_part(p_key, ':', 2)::integer;
  if slot >= (case level_id when 'A1' then 50 when 'A2' then 40 when 'B1' then 50
                           when 'B2' then 60 else 70 end) then
    raise invalid_parameter_value;
  end if;

  select * into profile from public.profiles where id = account for update;
  if not found then
    raise exception 'Foydalanuvchi profili topilmadi.';
  end if;
  plan := case
    when public.chat_is_admin() then 'pro_plus'
    when profile.plan_until <= now() then 'free'
    when profile.plan = 'pro_plus' then 'plus'
    else profile.plan
  end;
  cost := case
    when plan = 'pro_plus' or (level_id = 'A1' and ((slot < 20 and mod(slot, 2) = 0) or plan = 'plus')) then 0
    when plan = 'plus' or (plan = 'pro' and level_id = 'A1' and slot < 6) then 1
    else 2
  end;

  select coalesce(sum(lesson_cost), 0), coalesce(bool_or(lesson_key = p_key), false)
  into spent, already_open
  from (
    select split_part(entry, '#', 1) as lesson_key,
           max(case split_part(entry, '#', 2) when '2' then 2 else 1 end) as lesson_cost
    from unnest(string_to_array(profile.unlocked, ',')) as saved(entry)
    where entry <> ''
    group by 1
  ) as lessons;

  if cost > 0 and not already_open then
    if p_cost is not null and p_cost <> cost then
      raise exception 'Tarif o‘zgardi. Mavzuni qayta tanlang.';
    end if;
    if coalesce(profile.gems, 0) - spent < cost then
      raise exception 'Olmos yetarli emas.';
    end if;
    update public.profiles
    set unlocked = concat_ws(',', nullif(unlocked, ''), p_key || case cost when 2 then '#2' else '' end)
    where id = account
    returning unlocked into profile.unlocked;
  end if;

  return jsonb_build_object('gems', coalesce(profile.gems, 0), 'unlocked', profile.unlocked);
end;
$$;
revoke all on function public.unlock_plan_lesson(text,integer) from public, anon;
grant execute on function public.unlock_plan_lesson(text,integer) to authenticated;

-- Avvalgi ilovada ham bir xil mavzu narxi qo‘llanadi.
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
      perform public.unlock_plan_lesson(p_lesson, null);
      select * into profile from public.profiles where id=account;
    else raise invalid_parameter_value;
  end case;
  select ice into ice_balance from public.account_wallet where user_id=account;
  return jsonb_build_object('tokens',profile.tokens,'gems',profile.gems,'unlocked',coalesce(profile.unlocked,''),'ice',ice_balance);
end;
$$;
revoke all on function public.use_account_wallet(text,integer,text) from public, anon;
grant execute on function public.use_account_wallet(text,integer,text) to authenticated;

-- Yangi tarif narxi serverda tekshiriladi. Eski narx qabul qiluvchi RPC yopiladi.
do $$
declare
  signature regprocedure;
begin
  for signature in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'unlock_lesson'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', signature);
  end loop;
end;
$$;

-- Marra adminning tarifini email manzilini ko‘rsatmasdan belgilaydi.
create or replace function public.leaderboard_plans()
returns table (
  id uuid, username text, tokens bigint, streak integer, minutes double precision,
  plan text, plan_until timestamptz, avatar text, is_admin boolean
)
language sql
security definer
stable
set search_path = ''
as $$
  select p.id, p.username::text, coalesce(p.tokens,0)::bigint, coalesce(p.streak,0)::integer,
         coalesce(p.minutes,0)::double precision, p.plan::text, p.plan_until, p.avatar,
         coalesce(lower(u.email) = 'dxabibilloyev@gmail.com' and u.email_confirmed_at is not null, false)
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by coalesce(p.tokens,0) desc
  limit 300;
$$;
revoke all on function public.leaderboard_plans() from public, anon;
grant execute on function public.leaderboard_plans() to authenticated;

notify pgrst, 'reload schema';
commit;
