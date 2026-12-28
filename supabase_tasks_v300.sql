-- v300: original sentence practice, private writing submissions and teacher review.
begin;
alter table public.db_task_recipients add column if not exists writing_approved integer[] not null default '{}';
create table if not exists public.db_task_writing(
 task_id uuid not null, user_id uuid not null, item_index integer not null check(item_index between 0 and 19),
 request_id uuid not null, revision integer not null default 1 check(revision>0),
 body text not null check(char_length(trim(body)) between 1 and 5000),
 status text not null default 'pending' check(status in ('pending','revise','approved')),
 scores integer[] not null default '{}', corrected text not null default '' check(char_length(corrected)<=5000),
 feedback text not null default '' check(char_length(feedback)<=4000),
 submitted_at timestamptz not null default now(), reviewed_at timestamptz,
 primary key(task_id,user_id,item_index),
 foreign key(task_id,user_id) references public.db_task_recipients(task_id,user_id) on delete cascade,
 check(cardinality(scores) in (0,4))
);
create index if not exists db_task_writing_user_idx on public.db_task_writing(user_id,task_id);
alter table public.db_task_writing enable row level security;
revoke all on public.db_task_writing from public,anon,authenticated;
grant select on public.db_task_writing to authenticated;
drop policy if exists db_task_writing_read on public.db_task_writing;
create policy db_task_writing_read on public.db_task_writing for select to authenticated
 using(user_id=(select auth.uid()) or (select public.chat_is_admin()));

-- Preserve old notices while allowing one notice for each writing item/revision.
alter table public.db_task_notices add column if not exists event_key text not null default '';
alter table public.db_task_notices drop constraint if exists db_task_notices_kind_check;
alter table public.db_task_notices add constraint db_task_notices_kind_check check(kind in ('assigned','due_soon','overdue','completed','writing_submitted','writing_reviewed'));
alter table public.db_task_notices drop constraint if exists db_task_notices_user_id_task_id_subject_id_kind_key;
create unique index if not exists db_task_notices_event_unique on public.db_task_notices(user_id,task_id,subject_id,kind,event_key);

create or replace function task_private.practice_norm(v text, sentence boolean) returns text
language sql immutable set search_path='' as $$
 select case when sentence then trim(regexp_replace(task_private.norm(v),'[.!?]+$','')) else task_private.norm(v) end;
$$;
revoke all on function task_private.practice_norm(text,boolean) from public,anon,authenticated;
create or replace function task_private.practice_correct(q jsonb, answer text) returns boolean
language plpgsql immutable set search_path='' as $$
declare is_sentence boolean:=q->>'kind' in ('build','correct','transform'); norm_answer text; a text;
begin
 norm_answer:=task_private.practice_norm(answer,coalesce(is_sentence,false));
 if norm_answer='' then return false;end if;
 if norm_answer=task_private.practice_norm(q->>'answer',coalesce(is_sentence,false)) then return true;end if;
 if jsonb_typeof(q->'alternatives')='array' then
  for a in select jsonb_array_elements_text(q->'alternatives') loop
   if norm_answer=task_private.practice_norm(a,coalesce(is_sentence,false)) then return true;end if;
  end loop;
 end if;
 return false;
end $$;
revoke all on function task_private.practice_correct(jsonb,text) from public,anon,authenticated;
-- Approval is a server-owned column, never taken from student progress JSON.
create or replace function task_private.done_v300(d jsonb,p jsonb,approved integer[]) returns boolean
language plpgsql stable set search_path='' as $$
declare k text; n integer; i integer; c integer; sections integer:=0; arr jsonb; answers jsonb;
begin
 foreach k in array array['theory','grammar','phrases','words','cards','match','exercises','grammar_tests','tests','writing'] loop
   if k='match' and d->>'schema' is distinct from '2' then continue;end if;
   arr:=case when k in ('cards','match') then d->'words' else d->k end;
   if jsonb_typeof(arr) is distinct from 'array' then continue;end if;
   n:=jsonb_array_length(arr);if n=0 then continue;end if;sections:=sections+1;
   if k='writing' then
    for i in 0..n-1 loop if not coalesce(i=any(approved),false) then return false;end if;end loop;
   elsif k in ('theory','grammar','phrases') then
     if p->'read'->>k is distinct from 'true' then return false;end if;
   elsif k in ('words','cards','match') then
     if jsonb_typeof(p->k) is distinct from 'array' then return false;end if;
     for i in 0..n-1 loop if not ((p->k) @> jsonb_build_array(i)) then return false;end if;end loop;
   else
     c:=0;answers:=p->k;
     for i in 0..n-1 loop
       if task_private.practice_correct(arr->i,answers->>i::text) then c:=c+1;end if;
     end loop;
     if k in ('grammar_tests','tests') then if c<ceil(n*0.8) then return false;end if;
     elsif c<>n then return false;end if;
   end if;
 end loop;
 return sections>0;
end $$;
revoke all on function task_private.done_v300(jsonb,jsonb,integer[]) from public,anon,authenticated;

create or replace function task_private.completed_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.db_tasks%rowtype; student text;
begin
 if new.progress is not distinct from old.progress and new.writing_approved is not distinct from old.writing_approved then return new;end if;
 select * into t from public.db_tasks where id=new.task_id;
 if t.cancelled or not task_private.done_v300(t.payload,new.progress,new.writing_approved) or task_private.done_v300(t.payload,old.progress,old.writing_approved) then return new;end if;
 select username into student from public.profiles where id=new.user_id;
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 select a.sender_id,new.task_id,new.user_id,'completed','O‘quvchi vazifani tugatdi',coalesce(student,'O‘quvchi')||': '||t.title
 from task_private.task_senders a where a.task_id=new.task_id on conflict do nothing;
 return new;
end $$;
revoke all on function task_private.completed_notice() from public,anon,authenticated;
drop trigger if exists db_task_completed_notice on public.db_task_recipients;
create trigger db_task_completed_notice after update of progress,writing_approved on public.db_task_recipients for each row execute function task_private.completed_notice();

create or replace function task_private.due_notices() returns integer language plpgsql security invoker set search_path='' as $$
declare day date:=(now() at time zone 'Asia/Tashkent')::date; n integer;
begin
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 select r.user_id,t.id,r.user_id,case when t.due_on<day then 'overdue' else 'due_soon' end,
 case when t.due_on<day then 'Vazifa muddati tugadi' else 'Vazifa muddati yaqinlashdi' end,t.title
 from public.db_tasks t join public.db_task_recipients r on r.task_id=t.id
 where not t.cancelled and t.due_on is not null and (t.due_on=day+1 or t.due_on<day)
 and not task_private.done_v300(t.payload,r.progress,r.writing_approved) on conflict do nothing;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function task_private.due_notices() from public,anon,authenticated;

-- Students can submit only their assigned writing; pending and approved submissions are immutable.
create or replace function public.db_task_submit_writing(p_task uuid,p_index integer,p_request uuid,p_body text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare account uuid:=auth.uid(); t public.db_tasks%rowtype; r public.db_task_writing%rowtype; student text;
begin
 if account is null then raise exception 'Login required' using errcode='42501';end if;
 if p_task is null or p_index is null or p_index not between 0 and 19 or p_request is null or p_body is null or char_length(trim(p_body)) not between 1 and 5000 then raise exception 'Invalid writing';end if;
 perform 1 from public.db_task_recipients where task_id=p_task and user_id=account for update;
 if not found then raise exception 'Assignment unavailable' using errcode='42501';end if;
 select * into t from public.db_tasks where id=p_task and not cancelled;
 if not found or jsonb_typeof(t.payload->'writing') is distinct from 'array' or p_index>=jsonb_array_length(t.payload->'writing') then raise exception 'Writing unavailable' using errcode='42501';end if;
 select * into r from public.db_task_writing where task_id=p_task and user_id=account and item_index=p_index for update;
 if found then
   if r.request_id=p_request then return to_jsonb(r);end if;
   if r.status<>'revise' then raise exception 'Writing is already submitted';end if;
   update public.db_task_writing set request_id=p_request,revision=revision+1,body=trim(p_body),status='pending',scores='{}',corrected='',feedback='',submitted_at=now(),reviewed_at=null
   where task_id=p_task and user_id=account and item_index=p_index returning * into r;
 else
   insert into public.db_task_writing(task_id,user_id,item_index,request_id,body) values(p_task,account,p_index,p_request,trim(p_body)) returning * into r;
 end if;
 select username into student from public.profiles where id=account;
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body,event_key)
 select a.sender_id,p_task,account,'writing_submitted','Yangi Schreiben yuborildi',coalesce(student,'O‘quvchi')||': '||t.title,p_index::text||':'||r.revision::text
 from task_private.task_senders a where a.task_id=p_task on conflict do nothing;
 return to_jsonb(r);
end $$;
revoke all on function public.db_task_submit_writing(uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.db_task_submit_writing(uuid,integer,uuid,text) to authenticated;

-- Only the verified admin can review; revision check prevents stale-form edits.
create or replace function public.db_task_review_writing(p_task uuid,p_user uuid,p_index integer,p_revision integer,p_scores integer[],p_corrected text,p_feedback text,p_approve boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.db_tasks%rowtype; r public.db_task_writing%rowtype;
begin
 if auth.uid() is null or not public.chat_is_admin() then raise exception 'Admin only' using errcode='42501';end if;
 if p_task is null or p_user is null or p_index is null or p_revision is null or p_scores is null or cardinality(p_scores)<>4 or array_position(p_scores,null) is not null or exists(select 1 from unnest(p_scores) s where s<0 or s>5) or p_approve is null or p_corrected is null or p_feedback is null or char_length(p_corrected)>5000 or char_length(p_feedback)>4000 or (not p_approve and length(trim(p_feedback))=0) then raise exception 'Invalid review';end if;
 perform 1 from public.db_task_recipients where task_id=p_task and user_id=p_user for update;
 if not found then raise exception 'Assignment unavailable';end if;
 select * into t from public.db_tasks where id=p_task and not cancelled;
 if not found then raise exception 'Assignment unavailable';end if;
 select * into r from public.db_task_writing where task_id=p_task and user_id=p_user and item_index=p_index for update;
 if not found or r.revision<>p_revision or r.status<>'pending' then raise exception 'Review is stale; refresh';end if;
 update public.db_task_writing set scores=p_scores,corrected=trim(p_corrected),feedback=trim(p_feedback),status=case when p_approve then 'approved' else 'revise' end,reviewed_at=now()
 where task_id=p_task and user_id=p_user and item_index=p_index returning * into r;
 update public.db_task_recipients set writing_approved=coalesce((select array_agg(item_index order by item_index) from public.db_task_writing where task_id=p_task and user_id=p_user and status='approved'),'{}')
 where task_id=p_task and user_id=p_user;
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body,event_key)
 values(p_user,p_task,p_user,'writing_reviewed',case when p_approve then 'Schreiben tekshirildi' else 'Schreiben qayta ishlash uchun qaytarildi' end,t.title,p_index::text||':'||r.revision::text) on conflict do nothing;
 return to_jsonb(r);
end $$;
revoke all on function public.db_task_review_writing(uuid,uuid,integer,integer,integer[],text,text,boolean) from public,anon,authenticated;
grant execute on function public.db_task_review_writing(uuid,uuid,integer,integer,integer[],text,text,boolean) to authenticated;
commit;
