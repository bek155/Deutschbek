-- Deutschbek admin chati. Bu faylni Supabase SQL Editor’da qayta ishlatish mumkin.
begin;

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  request_id uuid not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  from_admin boolean not null default false,
  body text not null check (char_length(body) <= 1000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_thread_idx
  on public.chat_messages (user_id, id desc);

alter table public.chat_messages
  add column if not exists delivered_at timestamptz,
  add column if not exists read_at timestamptz;

create index if not exists chat_messages_pending_delivery_idx
  on public.chat_messages (from_admin, user_id)
  where delivered_at is null;

alter table public.chat_messages enable row level security;
revoke all on public.chat_messages from public, anon, authenticated;
grant select on public.chat_messages to authenticated;
grant insert (request_id, user_id, from_admin, body) on public.chat_messages to authenticated;

create or replace function public.chat_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users
    where id = (select auth.uid())
      and email_confirmed_at is not null
      and lower(email) = 'dxabibilloyev@gmail.com'
  );
$$;
revoke all on function public.chat_is_admin() from public, anon;
grant execute on function public.chat_is_admin() to authenticated;

drop policy if exists chat_read on public.chat_messages;
create policy chat_read on public.chat_messages for select to authenticated
  using (user_id = (select auth.uid()) or (select public.chat_is_admin()));

drop policy if exists chat_send on public.chat_messages;
create policy chat_send on public.chat_messages for insert to authenticated
  with check (
    (not from_admin and user_id = (select auth.uid()))
    or (from_admin and (select public.chat_is_admin()))
  );

create or replace function public.chat_inbox(p_before bigint default null)
returns table (id bigint, user_id uuid, username text, body text, from_admin boolean)
language sql
stable
security invoker
set search_path = ''
as $$
  select latest.id, latest.user_id, p.username::text, latest.body, latest.from_admin
  from (
    select distinct on (m.user_id) m.id, m.user_id, m.body, m.from_admin
    from public.chat_messages m
    where (select public.chat_is_admin())
    order by m.user_id, m.id desc
  ) latest
  left join public.profiles p on p.id = latest.user_id
  where p_before is null or latest.id < p_before
  order by latest.id desc
  limit 30;
$$;
revoke all on function public.chat_inbox(bigint) from public, anon;
grant execute on function public.chat_inbox(bigint) to authenticated;

-- Faqat xabarni oluvchi yetib kelganini yoki o‘qilganini tasdiqlaydi.
create or replace function public.chat_receipts(p_read_ids bigint[] default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid := auth.uid();
  administrator boolean := public.chat_is_admin();
begin
  if recipient is null then
    raise insufficient_privilege;
  end if;

  if p_read_ids is null then
    update public.chat_messages m
    set delivered_at = now()
    where m.delivered_at is null
      and m.from_admin <> administrator
      and ((administrator and m.user_id <> recipient) or (not administrator and m.user_id = recipient));
  else
    update public.chat_messages m
    set delivered_at = coalesce(m.delivered_at, now()), read_at = greatest(m.delivered_at, now())
    where m.id = any(p_read_ids)
      and m.read_at is null
      and m.from_admin <> administrator
      and ((administrator and m.user_id <> recipient) or (not administrator and m.user_id = recipient));
  end if;
end;
$$;
revoke all on function public.chat_receipts(bigint[]) from public, anon;
grant execute on function public.chat_receipts(bigint[]) to authenticated;

notify pgrst, 'reload schema';
commit;
