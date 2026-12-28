-- v299: idempotent server-side rewards, progress counters and targeted notifications.
begin;
create schema if not exists task_private;
revoke all on schema task_private from public,anon,authenticated;
alter table public.db_task_recipients
 add column if not exists reward_plus integer not null default 0,
 add column if not exists reward_minus integer not null default 0;
create table if not exists task_private.reward_events(
 task_id uuid not null, user_id uuid not null, section text not null, item_index integer not null,
 correct boolean not null, delta integer not null default 0, created_at timestamptz not null default now(),
 primary key(task_id,user_id,section,item_index,correct),
 foreign key(task_id,user_id) references public.db_task_recipients(task_id,user_id) on delete cascade
);
revoke all on task_private.reward_events from public,anon,authenticated;
create or replace function task_private.norm(v text) returns text
 language sql immutable set search_path='' as $$
 select lower(regexp_replace(trim(coalesce(v,'')),'[[:space:]]+',' ','g'));
$$;
revoke all on function task_private.norm(text) from public,anon,authenticated;

-- Privileged only to credit the authenticated student's own wallet. The answer and
-- reward amount come from the assigned content, never from a client-supplied score.
create or replace function public.db_task_attempt(p_task uuid,p_section text,p_index integer,p_answer text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 account uuid:=auth.uid(); data jsonb; items jsonb; expected text; ok boolean;
 wanted integer; actual integer:=0; old_balance integer; new_balance integer; inserted integer;
begin
 if account is null then raise exception 'Login required' using errcode='42501'; end if;
 if p_task is null or p_section not in ('cards','match','grammar_tests','tests') or p_index is null or p_index<0 or p_index>499
    or p_answer is null or char_length(p_answer)>2000 or length(trim(p_answer))=0 then
   raise exception 'Invalid attempt';
 end if;
 select t.payload into data from public.db_tasks t join public.db_task_recipients r on r.task_id=t.id
   where t.id=p_task and r.user_id=account and not t.cancelled;
 if not found then raise exception 'Assignment unavailable' using errcode='42501';end if;
 if p_section='match' and data->>'schema' is distinct from '2' then raise exception 'Matching not enabled';end if;
 items:=case when p_section in ('cards','match') then data->'words' else data->p_section end;
 if jsonb_typeof(items) is distinct from 'array' or p_index>=jsonb_array_length(items) then raise exception 'Invalid item';end if;
 expected:=case when p_section in ('cards','match') then items->p_index->>'uz' else items->p_index->>'answer' end;
 if expected is null or length(trim(expected))=0 then raise exception 'Answer unavailable';end if;
 ok:=task_private.norm(p_answer)=task_private.norm(expected);
 wanted:=case when not ok then -1 when p_section in ('cards','match') then 3 else 5 end;
 -- Apply the established hourly/72h wallet policy and lock in its normal order.
 perform wealth_private.expire_one(account);
 select coalesce(tokens,0) into old_balance from public.profiles where id=account for update;
 if not found then raise exception 'Profile unavailable';end if;
 insert into task_private.reward_events(task_id,user_id,section,item_index,correct)
 values(p_task,account,p_section,p_index,ok) on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=1 then
   new_balance:=greatest(-100,old_balance+wanted);actual:=new_balance-old_balance;
   update public.profiles set tokens=new_balance where id=account;
   update task_private.reward_events set delta=actual
     where task_id=p_task and user_id=account and section=p_section and item_index=p_index and correct=ok;
   update public.db_task_recipients set reward_plus=reward_plus+greatest(actual,0),reward_minus=reward_minus+greatest(-actual,0)
     where task_id=p_task and user_id=account;
 else new_balance:=old_balance;end if;
 return jsonb_build_object('correct',ok,'delta',actual,'tokens',new_balance,'duplicate',inserted=0);
end $$;
revoke all on function public.db_task_attempt(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.db_task_attempt(uuid,text,integer,text) to authenticated;

-- Completion follows the same study rules as the UI (80% each marked test).
create or replace function task_private.done(d jsonb,p jsonb) returns boolean
language plpgsql stable set search_path='' as $$
declare k text; n integer; i integer; c integer; sections integer:=0; arr jsonb; answers jsonb;
begin
 foreach k in array array['theory','grammar','phrases','words','cards','match','exercises','grammar_tests','tests'] loop
   if k='match' and d->>'schema' is distinct from '2' then continue;end if;
   arr:=case when k in ('cards','match') then d->'words' else d->k end;
   if jsonb_typeof(arr) is distinct from 'array' then continue;end if;
   n:=jsonb_array_length(arr);if n=0 then continue;end if;sections:=sections+1;
   if k in ('theory','grammar','phrases') then
     if p->'read'->>k is distinct from 'true' then return false;end if;
   elsif k in ('words','cards','match') then
     if jsonb_typeof(p->k) is distinct from 'array' then return false;end if;
     for i in 0..n-1 loop if not ((p->k) @> jsonb_build_array(i)) then return false;end if;end loop;
   else
     c:=0;answers:=p->k;
     for i in 0..n-1 loop
       if length(task_private.norm(answers->>i::text))>0 and task_private.norm(answers->>i::text)=task_private.norm(arr->i->>'answer') then c:=c+1;end if;
     end loop;
     if k in ('grammar_tests','tests') then if c<ceil(n*0.8) then return false;end if;
     elsif c<>n then return false;end if;
   end if;
 end loop;
 return sections>0;
end $$;
revoke all on function task_private.done(jsonb,jsonb) from public,anon,authenticated;

create table if not exists public.db_task_notices(
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 task_id uuid not null references public.db_tasks(id) on delete cascade,
 subject_id uuid not null,
 kind text not null check(kind in('assigned','due_soon','overdue','completed')),
 title text not null, body text not null, created_at timestamptz not null default now(), read_at timestamptz,
 unique(user_id,task_id,subject_id,kind)
);
create index if not exists db_task_notices_user_idx on public.db_task_notices(user_id,created_at desc);
alter table public.db_task_notices enable row level security;
revoke all on public.db_task_notices from public,anon,authenticated;
grant select,update(read_at) on public.db_task_notices to authenticated;
drop policy if exists db_task_notice_read on public.db_task_notices;
create policy db_task_notice_read on public.db_task_notices for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists db_task_notice_seen on public.db_task_notices;
create policy db_task_notice_seen on public.db_task_notices for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create or replace function task_private.new_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.db_tasks%rowtype;
begin
 select * into t from public.db_tasks where id=new.task_id;
 if not t.cancelled then
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 values(new.user_id,new.task_id,new.user_id,'assigned','Yangi vazifa berildi',t.title) on conflict do nothing;
 end if; return new;
end $$;
revoke all on function task_private.new_notice() from public,anon,authenticated;
drop trigger if exists db_task_new_notice on public.db_task_recipients;
create trigger db_task_new_notice after insert on public.db_task_recipients for each row execute function task_private.new_notice();

-- Capture the verified sender privately; no personal email or ID belongs in the repository.
create table if not exists task_private.task_senders(
 task_id uuid primary key references public.db_tasks(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade
);
revoke all on task_private.task_senders from public,anon,authenticated;
create or replace function task_private.record_sender() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and public.chat_is_admin() then
   insert into task_private.task_senders(task_id,sender_id) values(new.id,auth.uid()) on conflict do nothing;
 end if; return new;
end $$;
revoke all on function task_private.record_sender() from public,anon,authenticated;
drop trigger if exists db_task_record_sender on public.db_tasks;
create trigger db_task_record_sender after insert on public.db_tasks for each row execute function task_private.record_sender();

create or replace function task_private.completed_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.db_tasks%rowtype; student text;
begin
 if new.progress is not distinct from old.progress then return new;end if;
 select * into t from public.db_tasks where id=new.task_id;
 if t.cancelled or not task_private.done(t.payload,new.progress) or task_private.done(t.payload,old.progress) then return new;end if;
 select username into student from public.profiles where id=new.user_id;
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 select a.sender_id,new.task_id,new.user_id,'completed','O‘quvchi vazifani tugatdi',coalesce(student,'O‘quvchi')||': '||t.title
 from task_private.task_senders a where a.task_id=new.task_id on conflict do nothing;
 return new;
end $$;
revoke all on function task_private.completed_notice() from public,anon,authenticated;
drop trigger if exists db_task_completed_notice on public.db_task_recipients;
create trigger db_task_completed_notice after update of progress on public.db_task_recipients for each row execute function task_private.completed_notice();

create or replace function task_private.due_notices() returns integer language plpgsql security invoker set search_path='' as $$
declare day date:=(now() at time zone 'Asia/Tashkent')::date; n integer;
begin
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 select r.user_id,t.id,r.user_id,case when t.due_on<day then 'overdue' else 'due_soon' end,
 case when t.due_on<day then 'Vazifa muddati tugadi' else 'Vazifa muddati yaqinlashdi' end,t.title
 from public.db_tasks t join public.db_task_recipients r on r.task_id=t.id
 where not t.cancelled and t.due_on is not null and (t.due_on=day+1 or t.due_on<day)
 and not task_private.done(t.payload,r.progress) on conflict do nothing;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function task_private.due_notices() from public,anon,authenticated;

-- Web Push subscriptions and deliveries are private. Only a verified browser
-- subscription from the current signed-in account can be stored.
create table if not exists task_private.push_subscriptions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique, p256dh text not null, auth text not null, created_at timestamptz not null default now()
);
create index if not exists db_task_push_user_idx on task_private.push_subscriptions(user_id);
create table if not exists task_private.push_deliveries(
 notice_id bigint not null references public.db_task_notices(id) on delete cascade,
 subscription_id uuid not null references task_private.push_subscriptions(id) on delete cascade,
 attempts integer not null default 1, tried_at timestamptz not null default now(), sent boolean not null default false,
 primary key(notice_id,subscription_id)
);
revoke all on task_private.push_subscriptions,task_private.push_deliveries from public,anon,authenticated;
create or replace function public.db_task_push_register(p_endpoint text,p256dh text,p_auth text) returns boolean
language plpgsql security definer set search_path='' as $$
declare account uuid:=auth.uid();
begin
 if account is null then raise exception 'Login required' using errcode='42501';end if;
 if p_endpoint is null or length(p_endpoint)>2048 or p_endpoint !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)/[^[:space:]]+$'
 or p256dh !~ '^[A-Za-z0-9_-]{85,90}$' or p_auth !~ '^[A-Za-z0-9_-]{20,26}$' then raise exception 'Invalid push subscription';end if;
 -- Same-device re-registration only with identical cryptographic subscription keys.
 insert into task_private.push_subscriptions(user_id,endpoint,p256dh,auth)
 values(account,p_endpoint,p256dh,p_auth) on conflict(endpoint) do update set user_id=excluded.user_id,created_at=case when task_private.push_subscriptions.user_id=excluded.user_id then task_private.push_subscriptions.created_at else now() end
 where task_private.push_subscriptions.p256dh=excluded.p256dh and task_private.push_subscriptions.auth=excluded.auth;
 if not found then raise exception 'Subscription conflict';end if;
 return true;
end $$;
revoke all on function public.db_task_push_register(text,text,text) from public,anon,authenticated;
grant execute on function public.db_task_push_register(text,text,text) to authenticated;
create or replace function public.db_task_push_unregister(p_endpoint text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Login required' using errcode='42501';end if;
 delete from task_private.push_subscriptions where user_id=auth.uid() and endpoint=p_endpoint;return true;
end $$;
revoke all on function public.db_task_push_unregister(text) from public,anon,authenticated;
grant execute on function public.db_task_push_unregister(text) to authenticated;

create or replace function public.db_task_push_key() returns text language sql stable security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='db_task_vapid_public' and auth.uid() is not null limit 1;
$$;
revoke all on function public.db_task_push_key() from public,anon,authenticated;
grant execute on function public.db_task_push_key() to authenticated;
create or replace function public.db_task_push_config() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_object_agg(name,decrypted_secret) from vault.decrypted_secrets where name in('db_task_vapid_public','db_task_vapid_private','db_task_dispatch_secret');
$$;
revoke all on function public.db_task_push_config() from public,anon,authenticated;
grant execute on function public.db_task_push_config() to service_role;

create or replace function public.db_task_push_claim() returns table(notice_id bigint,subscription_id uuid,endpoint text,p256dh text,auth text,kind text)
language sql volatile security definer set search_path='' as $$
 with eligible as (
 select n.id nid,s.id sid from public.db_task_notices n
 join task_private.push_subscriptions s on s.user_id=n.user_id and s.created_at<=n.created_at
 left join task_private.push_deliveries d on d.notice_id=n.id and d.subscription_id=s.id
 where n.created_at>now()-interval '2 days' and n.read_at is null
   and (d.notice_id is null or (not d.sent and d.attempts<3 and d.tried_at<now()-interval '2 minutes'))
 order by n.created_at limit 80
 ), claimed as (
 insert into task_private.push_deliveries(notice_id,subscription_id) select nid,sid from eligible
 on conflict(notice_id,subscription_id) do update set attempts=task_private.push_deliveries.attempts+1,tried_at=now()
 where not task_private.push_deliveries.sent and task_private.push_deliveries.attempts<3 and task_private.push_deliveries.tried_at<now()-interval '2 minutes'
 returning task_private.push_deliveries.notice_id,task_private.push_deliveries.subscription_id
 )
 select c.notice_id,c.subscription_id,s.endpoint,s.p256dh,s.auth,n.kind from claimed c
 join task_private.push_subscriptions s on s.id=c.subscription_id join public.db_task_notices n on n.id=c.notice_id;
$$;
revoke all on function public.db_task_push_claim() from public,anon,authenticated;
grant execute on function public.db_task_push_claim() to service_role;
create or replace function public.db_task_push_finish(p_notice bigint,p_subscription uuid,p_status integer) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_status in(404,410) then delete from task_private.push_subscriptions where id=p_subscription;
 elsif p_status between 200 and 299 then update task_private.push_deliveries set sent=true where notice_id=p_notice and subscription_id=p_subscription;end if;
end $$;
revoke all on function public.db_task_push_finish(bigint,uuid,integer) from public,anon,authenticated;
grant execute on function public.db_task_push_finish(bigint,uuid,integer) to service_role;
commit;
