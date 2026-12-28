-- Targeted study assignments, separate from the public course catalogue.
-- Existing chat_is_admin() checks the verified admin identity against auth.users.
begin;
create table if not exists public.db_tasks (
 id uuid primary key, title text not null check (char_length(title) between 1 and 200),
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 800000),
 due_on date, created_at timestamptz not null default now(),
 cancelled boolean not null default false
);
create table if not exists public.db_task_recipients (
 task_id uuid not null references public.db_tasks(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress) = 'object' and octet_length(progress::text) <= 100000),
 updated_at timestamptz not null default now(),
 primary key (task_id,user_id)
);
create index if not exists db_task_recipients_user_idx on public.db_task_recipients(user_id,task_id);
alter table public.db_tasks enable row level security;
alter table public.db_task_recipients enable row level security;
revoke all on public.db_tasks,public.db_task_recipients from public,anon,authenticated;
grant select on public.db_tasks,public.db_task_recipients to authenticated;
grant insert(id,title,payload,due_on),update(cancelled,due_on,title) on public.db_tasks to authenticated;
grant insert(task_id,user_id),update(progress) on public.db_task_recipients to authenticated;
drop policy if exists db_tasks_read on public.db_tasks;
create policy db_tasks_read on public.db_tasks for select to authenticated using (
 (select public.chat_is_admin()) or exists (select 1 from public.db_task_recipients r where r.task_id=id and r.user_id=(select auth.uid()))
);
drop policy if exists db_tasks_insert on public.db_tasks;
create policy db_tasks_insert on public.db_tasks for insert to authenticated with check ((select public.chat_is_admin()));
drop policy if exists db_tasks_admin_update on public.db_tasks;
create policy db_tasks_admin_update on public.db_tasks for update to authenticated using ((select public.chat_is_admin())) with check ((select public.chat_is_admin()));
drop policy if exists db_recipients_read on public.db_task_recipients;
create policy db_recipients_read on public.db_task_recipients for select to authenticated using (user_id=(select auth.uid()) or (select public.chat_is_admin()));
drop policy if exists db_recipients_insert on public.db_task_recipients;
create policy db_recipients_insert on public.db_task_recipients for insert to authenticated with check ((select public.chat_is_admin()));
drop policy if exists db_recipients_progress on public.db_task_recipients;
create policy db_recipients_progress on public.db_task_recipients for update to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
-- Server timestamp, not writable by clients.
create or replace function public.db_task_progress_timestamp() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 new.updated_at=now();
 return new;
end $$;
revoke all on function public.db_task_progress_timestamp() from public,anon,authenticated;
drop trigger if exists db_task_progress_timestamp on public.db_task_recipients;
create trigger db_task_progress_timestamp before update on public.db_task_recipients
 for each row execute function public.db_task_progress_timestamp();
-- Atomic send. An identical request ID can safely be retried.
create or replace function public.db_task_send(p_id uuid,p_title text,p_payload jsonb,p_due date,p_users uuid[])
returns uuid language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not public.chat_is_admin() then raise exception 'Admin only' using errcode='42501'; end if;
 if p_id is null or p_title is null or char_length(trim(p_title)) not between 1 and 200
 or p_payload is null or jsonb_typeof(p_payload)<>'object'
 or octet_length(p_payload::text)>800000
 or coalesce(cardinality(p_users),0) not between 1 and 5000
 or array_position(p_users,null) is not null then raise exception 'Invalid assignment'; end if;
 if exists(select 1 from public.db_tasks where id=p_id) then return p_id; end if;
 insert into public.db_tasks(id,title,payload,due_on) values(p_id,trim(p_title),p_payload,p_due);
 insert into public.db_task_recipients(task_id,user_id)
 select p_id,uid from (select distinct unnest(p_users) uid) s;
 return p_id;
end $$;
revoke all on function public.db_task_send(uuid,text,jsonb,date,uuid[]) from public,anon,authenticated;
grant execute on function public.db_task_send(uuid,text,jsonb,date,uuid[]) to authenticated;
commit;
