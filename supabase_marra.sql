-- Marra: internet qaytganda yuborilgan vaqtni qayta sanamaslik uchun.
begin;

create table if not exists public.marra_sync_batches (
  user_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null,
  day_seconds jsonb not null,
  primary key (user_id, batch_id)
);
alter table public.marra_sync_batches enable row level security;
revoke all on public.marra_sync_batches from public, anon, authenticated;

create or replace function public.sync_marra_batch(
  p_batch_id uuid, p_days jsonb, p_legacy_secs integer, p_plus integer, p_minus integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  account uuid := auth.uid();
  seconds integer;
begin
  if account is null then
    raise insufficient_privilege;
  end if;
  if p_batch_id is null or jsonb_typeof(p_days) is distinct from 'object' then
    raise invalid_parameter_value;
  end if;
  if exists (
    select 1 from jsonb_each_text(p_days)
    where key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       or value is null or value !~ '^[0-9]{1,5}$'
  ) then
    raise invalid_parameter_value;
  end if;
  select coalesce(sum(value::integer), 0) into seconds from jsonb_each_text(p_days);

  insert into public.marra_sync_batches (user_id, batch_id, day_seconds)
    values (account, p_batch_id, p_days)
    on conflict do nothing;
  if not found then
    return to_jsonb(public.sync_state(p_secs => 0, p_plus => 0, p_minus => 0));
  end if;
  return to_jsonb(public.sync_state(
    p_secs => seconds + p_legacy_secs, p_plus => p_plus, p_minus => p_minus
  ));
end;
$$;
revoke all on function public.sync_marra_batch(uuid,jsonb,integer,integer,integer) from public, anon;
grant execute on function public.sync_marra_batch(uuid,jsonb,integer,integer,integer) to authenticated;

notify pgrst, 'reload schema';
commit;
