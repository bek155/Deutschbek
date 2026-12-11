-- Admin sovg‘alari va tasdiqlangan token/olmos buyurtmalarini balansga o‘tkazish.
begin;

alter table public.orders add column if not exists reward_request_id uuid;
create unique index if not exists orders_reward_request_id_idx on public.orders (reward_request_id);

-- Eski sozlamada olmos buyurtmasi ro‘yxatga kiritilmagan.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_kind_check'
      and pg_get_constraintdef(oid) not like '%gems%'
  ) then
    alter table public.orders drop constraint orders_kind_check;
    alter table public.orders add constraint orders_kind_check
      check (kind in ('pro', 'tokens', 'gems')) not valid;
  end if;
end;
$$;

create or replace function public.credit_reward_order(p_id bigint, p_recipient uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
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
$$;
revoke all on function public.credit_reward_order(bigint,uuid) from public, anon, authenticated;

create or replace function public.redeem_reward_order(p_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise insufficient_privilege;
  end if;
  return public.credit_reward_order(p_id, auth.uid());
end;
$$;
revoke all on function public.redeem_reward_order(bigint) from public, anon;
grant execute on function public.redeem_reward_order(bigint) to authenticated;

create or replace function public.send_admin_reward(
  p_user_id uuid, p_kind text, p_amount integer, p_request_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reward public.orders%rowtype;
begin
  if not public.chat_is_admin() then
    raise insufficient_privilege;
  end if;
  if p_request_id is null or p_kind is null or p_kind not in ('tokens', 'gems')
     or p_amount is null or p_amount <= 0 or p_amount > 10000 then
    raise invalid_parameter_value;
  end if;
  insert into public.orders (user_id, username, kind, amount, price, status, reward_request_id)
  select p.id, p.username, p_kind, p_amount, 0, 'approved', p_request_id
  from public.profiles p where p.id = p_user_id
  on conflict (reward_request_id) do nothing;

  select * into reward from public.orders where reward_request_id = p_request_id;
  if not found or reward.user_id is distinct from p_user_id
     or reward.kind is distinct from p_kind or reward.amount is distinct from p_amount then
    raise exception 'Foydalanuvchi topilmadi yoki yuborish raqami band.';
  end if;
  return public.credit_reward_order(reward.id, p_user_id);
end;
$$;
revoke all on function public.send_admin_reward(uuid,text,integer,uuid) from public, anon;
grant execute on function public.send_admin_reward(uuid,text,integer,uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
