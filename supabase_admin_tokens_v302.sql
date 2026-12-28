-- Deutschbek v302: explicit administrator token adjustment with an idempotent private audit.
-- Applies to coins only; plans, gems, lessons, account progress and inactivity policy are unchanged.
create table if not exists wealth_private.admin_token_adjustments (
  request_id uuid primary key,
  admin_id uuid not null,
  user_id uuid not null,
  action text not null check (action in ('add','take','take_all')),
  amount integer not null check (amount >= 0),
  balance_before integer not null,
  balance_after integer not null,
  created_at timestamptz not null default now()
);
alter table wealth_private.admin_token_adjustments enable row level security;
revoke all on table wealth_private.admin_token_adjustments from public, anon, authenticated;

create or replace function public.admin_adjust_tokens(
  p_user_id uuid, p_action text, p_amount integer, p_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  old_balance integer;
  new_balance integer;
  candidate bigint;
  prior wealth_private.admin_token_adjustments%rowtype;
begin
  if actor is null or not public.chat_is_admin() then
    raise insufficient_privilege;
  end if;
  if p_user_id is null or p_request_id is null or p_action is null
      or p_action not in ('add','take','take_all') or p_amount is null
      or (p_action = 'take_all' and p_amount <> 0)
      or (p_action <> 'take_all' and p_amount <= 0) then
    raise exception 'Tanga miqdori noto‘g‘ri.' using errcode='22023';
  end if;
  -- Serialize all wallet updates using the same profile-first lock order.
  perform 1 from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Foydalanuvchi topilmadi.'; end if;
  select * into prior from wealth_private.admin_token_adjustments where request_id=p_request_id;
  if found then
    if prior.admin_id is distinct from actor or prior.user_id is distinct from p_user_id
       or prior.action is distinct from p_action or prior.amount is distinct from p_amount then
      raise exception 'Amal raqami band.' using errcode='22023';
    end if;
    return jsonb_build_object('tokens',prior.balance_after,'delta',prior.balance_after::bigint-prior.balance_before,'duplicate',true);
  end if;
  perform wealth_private.expire_one(p_user_id);
  select coalesce(tokens,0) into old_balance from public.profiles where id=p_user_id;
  case p_action
    when 'add' then
      candidate := old_balance::bigint + p_amount;
      if candidate > 2000000000 then raise exception 'Balans 2 milliard tangadan oshmasligi kerak.' using errcode='22023'; end if;
      new_balance := candidate::integer;
    when 'take' then
      if old_balance < p_amount then raise exception 'Yetarli tanga yo‘q. Balansni yangilang.' using errcode='22023'; end if;
      new_balance := old_balance-p_amount;
    when 'take_all' then
      -- Do not forgive a pre-existing negative balance.
      new_balance := least(old_balance,0);
  end case;
  insert into wealth_private.admin_token_adjustments(request_id,admin_id,user_id,action,amount,balance_before,balance_after)
    values(p_request_id,actor,p_user_id,p_action,p_amount,old_balance,new_balance);
  update public.profiles set tokens=new_balance where id=p_user_id;
  return jsonb_build_object('tokens',new_balance,'delta',new_balance::bigint-old_balance,'duplicate',false);
end;
$$;
revoke all on function public.admin_adjust_tokens(uuid,text,integer,uuid) from public, anon, authenticated;
grant execute on function public.admin_adjust_tokens(uuid,text,integer,uuid) to authenticated;
