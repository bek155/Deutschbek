-- Additive Android-only device registry. No existing learning/account tables changed.
begin;
create table if not exists public.db_android_push_devices (
 token text primary key check(char_length(token) between 20 and 4096),
 user_id uuid not null references auth.users(id) on delete cascade,
 updated_at timestamptz not null default now()
);
create index if not exists db_android_push_devices_user on public.db_android_push_devices(user_id);
alter table public.db_android_push_devices enable row level security;
revoke all on public.db_android_push_devices from public, anon, authenticated;
grant select,insert,update,delete on public.db_android_push_devices to authenticated;
grant select,delete on public.db_android_push_devices to service_role;
create policy android_device_select on public.db_android_push_devices for select to authenticated using (user_id=(select auth.uid()));
create policy android_device_insert on public.db_android_push_devices for insert to authenticated with check (user_id=(select auth.uid()));
create policy android_device_update on public.db_android_push_devices for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy android_device_delete on public.db_android_push_devices for delete to authenticated using (user_id=(select auth.uid()));
notify pgrst,'reload schema';
commit;
