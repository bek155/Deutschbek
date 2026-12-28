-- Deutschbek 303: a single USTOZ entitlement for teachers and learning centres.
create schema if not exists ustoz_private;
revoke all on schema ustoz_private from public,anon,authenticated;
create table if not exists ustoz_private.entitlements(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 valid_until timestamptz not null
);
create table if not exists ustoz_private.centers(
 id uuid primary key references public.profiles(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 100),
 logo text not null default '' check(char_length(logo)<=150000)
);
create table if not exists ustoz_private.staff(
 center_id uuid references ustoz_private.centers(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 primary key(center_id,user_id)
);
create table if not exists ustoz_private.groups(
 id uuid primary key default gen_random_uuid(),
 center_id uuid not null references ustoz_private.centers(id) on delete cascade,
 teacher_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 100)
);
create table if not exists ustoz_private.members(
 group_id uuid references ustoz_private.groups(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(group_id,user_id)
);
create table if not exists ustoz_private.invitations(
 id uuid primary key default gen_random_uuid(),
 center_id uuid not null references ustoz_private.centers(id) on delete cascade,
 group_id uuid references ustoz_private.groups(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 invited_by uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('student','staff')),
 status text not null default 'pending' check(status in ('pending','accepted','declined','revoked')),
 expires_at timestamptz not null default now()+interval '7 days',
 check((kind='student' and group_id is not null) or (kind='staff' and group_id is null)),
 unique nulls not distinct(center_id,group_id,recipient_id,kind)
);
create table if not exists ustoz_private.attendance(
 group_id uuid not null references ustoz_private.groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 day date not null,
 status text not null check(status in ('present','absent','late')),
 primary key(group_id,user_id,day)
);
create index if not exists ustoz_staff_user on ustoz_private.staff(user_id);
create index if not exists ustoz_groups_center on ustoz_private.groups(center_id);
create index if not exists ustoz_members_user on ustoz_private.members(user_id);
create index if not exists ustoz_invite_user on ustoz_private.invitations(recipient_id,status);
do $$ declare v text; begin
 foreach v in array array['entitlements','centers','staff','groups','members','invitations','attendance'] loop
 execute format('alter table ustoz_private.%I enable row level security',v);
 execute format('revoke all on table ustoz_private.%I from public,anon,authenticated',v);
 end loop;
end $$;
alter table public.db_tasks add column if not exists ustoz_group uuid references ustoz_private.groups(id) on delete restrict;
create index if not exists db_tasks_ustoz_group on public.db_tasks(ustoz_group) where ustoz_group is not null;

create or replace function ustoz_private.active(p_owner uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from ustoz_private.entitlements e where e.user_id=p_owner and e.valid_until>now())
$$;
create or replace function ustoz_private.center_access(p_actor uuid,p_center uuid) returns boolean
language sql stable set search_path='' as $$
 select p_actor is not null and ustoz_private.active(p_center)
 and (p_actor=p_center or exists(select 1 from ustoz_private.staff where center_id=p_center and user_id=p_actor))
$$;
create or replace function ustoz_private.manage_group(p_actor uuid,p_group uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from ustoz_private.groups g where g.id=p_group
 and ustoz_private.center_access(p_actor,g.center_id) and (p_actor=g.center_id or p_actor=g.teacher_id))
$$;
-- Narrow predicate used by task RLS; checks current authenticated identity and scope.
create or replace function public.ustoz_can_manage_task(p_task uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.db_tasks t where t.id=p_task and t.ustoz_group is not null
 and ustoz_private.manage_group((select auth.uid()),t.ustoz_group))
$$;
revoke all on function public.ustoz_can_manage_task(uuid) from public,anon,authenticated;
grant execute on function public.ustoz_can_manage_task(uuid) to authenticated;
drop policy if exists ustoz_task_read on public.db_tasks;
create policy ustoz_task_read on public.db_tasks for select to authenticated using (public.ustoz_can_manage_task(id));
drop policy if exists ustoz_task_update on public.db_tasks;
create policy ustoz_task_update on public.db_tasks for update to authenticated using(public.ustoz_can_manage_task(id)) with check(public.ustoz_can_manage_task(id));
drop policy if exists ustoz_recipients_read on public.db_task_recipients;
create policy ustoz_recipients_read on public.db_task_recipients for select to authenticated using(public.ustoz_can_manage_task(task_id));
drop policy if exists ustoz_writing_read on public.db_task_writing;
create policy ustoz_writing_read on public.db_task_writing for select to authenticated using(public.ustoz_can_manage_task(task_id));

create or replace function public.ustoz_admin_set(p_user uuid,p_grant boolean) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare result timestamptz;
begin
 if auth.uid() is null or not public.chat_is_admin() then raise insufficient_privilege;end if;
 if p_user is null or p_grant is null then raise invalid_parameter_value;end if;
 if p_grant then
 insert into ustoz_private.entitlements(user_id,valid_until) values(p_user,now()+interval '1 month')
 on conflict(user_id) do update set valid_until=greatest(ustoz_private.entitlements.valid_until,now())+interval '1 month'
 returning valid_until into result;
 else
 update ustoz_private.entitlements set valid_until=now() where user_id=p_user returning valid_until into result;
 end if;
 return result;
end $$;
create or replace function public.ustoz_admin_list() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.chat_is_admin() then raise insufficient_privilege;end if;
 return coalesce((select jsonb_object_agg(user_id,valid_until) from ustoz_private.entitlements),'{}'::jsonb);
end $$;
revoke all on function public.ustoz_admin_set(uuid,boolean),public.ustoz_admin_list() from public,anon,authenticated;
grant execute on function public.ustoz_admin_set(uuid,boolean),public.ustoz_admin_list() to authenticated;

create or replace function public.ustoz_workspace(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); c uuid; g uuid; u uuid; i uuid; teacher uuid; d date; name text; logo text; kind text; st text; q text;
 inv ustoz_private.invitations%rowtype; obj jsonb; mg boolean;
begin
 if a is null then raise insufficient_privilege;end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>200000 or p_action is null then raise invalid_parameter_value;end if;
 c:=(p_data->>'center')::uuid;g:=(p_data->>'group')::uuid;u:=(p_data->>'user')::uuid;
 if p_action='overview' then
   return jsonb_build_object(
    'entitled',ustoz_private.active(a),'valid_until',(select valid_until from ustoz_private.entitlements where user_id=a),
    'centers',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'logo',x.logo,'owner',x.id=a) order by x.name) from ustoz_private.centers x where ustoz_private.center_access(a,x.id)),'[]'::jsonb),
    'groups',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'center',x.center_id,'name',x.name,'teacher',p.username,'teacher_id',x.teacher_id,'count',(select count(*) from ustoz_private.members m where m.group_id=x.id)) order by x.name) from ustoz_private.groups x join public.profiles p on p.id=x.teacher_id where ustoz_private.manage_group(a,x.id)),'[]'::jsonb),
    'memberships',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'center_name',cc.name) order by x.name) from ustoz_private.members m join ustoz_private.groups x on x.id=m.group_id join ustoz_private.centers cc on cc.id=x.center_id where m.user_id=a),'[]'::jsonb),
    'invitations',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'kind',v.kind,'center_name',cc.name,'group_name',gg.name) order by v.expires_at) from ustoz_private.invitations v join ustoz_private.centers cc on cc.id=v.center_id left join ustoz_private.groups gg on gg.id=v.group_id where v.recipient_id=a and v.status='pending' and v.expires_at>now() and ustoz_private.active(v.center_id)),'[]'::jsonb));
 elsif p_action='center_save' then
   if not ustoz_private.active(a) then raise insufficient_privilege;end if;
   name:=trim(p_data->>'name');logo:=coalesce(p_data->>'logo','');
   if name is null or char_length(name) not between 1 and 100 or length(logo)>150000 or (logo<>'' and logo !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$') then raise invalid_parameter_value;end if;
   insert into ustoz_private.centers(id,name,logo) values(a,name,logo) on conflict(id) do update set name=excluded.name,logo=excluded.logo;
   return jsonb_build_object('id',a);
 elsif p_action='staff_list' then
   if not ustoz_private.center_access(a,c) then raise insufficient_privilege;end if;
   return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'username',p.username) order by p.username) from public.profiles p where p.id=c or exists(select 1 from ustoz_private.staff s where s.center_id=c and s.user_id=p.id)),'[]'::jsonb);
 elsif p_action='group_create' then
   if not ustoz_private.center_access(a,c) or not exists(select 1 from ustoz_private.centers where id=c) then raise insufficient_privilege;end if;
   name:=trim(p_data->>'name');teacher:=coalesce((p_data->>'teacher')::uuid,a);
   if name is null or char_length(name) not between 1 and 100 then raise invalid_parameter_value;end if;
   if (a<>c and teacher<>a) or not ustoz_private.center_access(teacher,c) then raise insufficient_privilege;end if;
   insert into ustoz_private.groups(center_id,teacher_id,name) values(c,teacher,name) returning id into g;
   return jsonb_build_object('id',g);
 elsif p_action='group_rename' then
   if not ustoz_private.manage_group(a,g) then raise insufficient_privilege;end if;
   name:=trim(p_data->>'name');if name is null or char_length(name) not between 1 and 100 then raise invalid_parameter_value;end if;
   update ustoz_private.groups set name=trim(p_data->>'name') where id=g;return '{}'::jsonb;
 elsif p_action='group_teacher' then
   if not exists(select 1 from ustoz_private.groups x where x.id=g and x.center_id=a) or not ustoz_private.active(a) or not ustoz_private.center_access(u,a) then raise insufficient_privilege;end if;
   update ustoz_private.groups set teacher_id=u where id=g;return '{}'::jsonb;
 elsif p_action='search' then
   if not (ustoz_private.manage_group(a,g) or (a=c and ustoz_private.active(c) and exists(select 1 from ustoz_private.centers where id=c))) then raise insufficient_privilege;end if;
   q:=trim(p_data->>'query');if q is null or char_length(q) not between 2 and 80 then return '[]'::jsonb;end if;
   return coalesce((select jsonb_agg(to_jsonb(z)) from (select id,username from public.profiles where id<>a and strpos(lower(coalesce(username,'')),lower(q))>0 order by username,id limit 20) z),'[]'::jsonb);
 elsif p_action='invite' then
   kind:=p_data->>'kind';
   if u is null or u=a or kind is null or kind not in ('student','staff') then raise invalid_parameter_value;end if;
   if kind='staff' then
     if a is distinct from c or not ustoz_private.active(a) or not exists(select 1 from ustoz_private.centers where id=a) then raise insufficient_privilege;end if;
     g:=null;
     if exists(select 1 from ustoz_private.staff where center_id=c and user_id=u) then raise exception 'Ustoz allaqachon biriktirilgan';end if;
   else
     if not ustoz_private.manage_group(a,g) then raise insufficient_privilege;end if;
     select center_id into c from ustoz_private.groups where id=g;
     if exists(select 1 from ustoz_private.members where group_id=g and user_id=u) then raise exception 'O‘quvchi allaqachon guruhda';end if;
   end if;
   insert into ustoz_private.invitations(center_id,group_id,recipient_id,invited_by,kind) values(c,g,u,a,kind)
   on conflict on constraint invitations_center_id_group_id_recipient_id_kind_key do update set invited_by=excluded.invited_by,status='pending',expires_at=now()+interval '7 days',id=gen_random_uuid()
   returning id into i;return jsonb_build_object('id',i);
 elsif p_action in ('accept','decline') then
   i:=(p_data->>'invite')::uuid;
   select * into inv from ustoz_private.invitations where id=i and recipient_id=a and status='pending' and expires_at>now() for update;
   if not found then raise insufficient_privilege;end if;
   if p_action='accept' then
     if not ustoz_private.active(inv.center_id) or (inv.kind='student' and not ustoz_private.manage_group(inv.invited_by,inv.group_id)) or (inv.kind='staff' and inv.invited_by<>inv.center_id) then raise insufficient_privilege;end if;
     if inv.kind='staff' then insert into ustoz_private.staff values(inv.center_id,a) on conflict do nothing;
     else insert into ustoz_private.members(group_id,user_id) values(inv.group_id,a) on conflict do nothing;end if;
   end if;
   update ustoz_private.invitations set status=case when p_action='accept' then 'accepted' else 'declined' end where id=i;
   return '{}'::jsonb;
 elsif p_action='member_remove' then
   if not ustoz_private.manage_group(a,g) then raise insufficient_privilege;end if;
   delete from ustoz_private.members where group_id=g and user_id=u;return '{}'::jsonb;
 elsif p_action='leave_group' then
   delete from ustoz_private.members where group_id=g and user_id=a;return '{}'::jsonb;
 elsif p_action='staff_remove' then
   if c is distinct from a or not ustoz_private.active(a) or u=a then raise insufficient_privilege;end if;
   update ustoz_private.groups set teacher_id=a where center_id=c and teacher_id=u;
   delete from ustoz_private.staff where center_id=c and user_id=u;return '{}'::jsonb;
 elsif p_action='group_detail' then
   if not ustoz_private.manage_group(a,g) then raise insufficient_privilege;end if;
   d:=coalesce((p_data->>'day')::date,current_date);
   return jsonb_build_object('members',coalesce((select jsonb_agg(to_jsonb(z) order by z.completed desc,z.username) from (
     select p.id,p.username, (select count(*) from public.db_tasks t join public.db_task_recipients r on r.task_id=t.id where t.ustoz_group=g and r.user_id=p.id and not t.cancelled) total,
     (select count(*) from public.db_tasks t join public.db_task_recipients r on r.task_id=t.id where t.ustoz_group=g and r.user_id=p.id and not t.cancelled and task_private.done_v300(t.payload,r.progress,r.writing_approved)) completed,
     (select at.status from ustoz_private.attendance at where at.group_id=g and at.user_id=p.id and at.day=d) attendance,
     (select count(*) from ustoz_private.attendance at where at.group_id=g and at.user_id=p.id and at.status in ('present','late')) present,
     (select count(*) from ustoz_private.attendance at where at.group_id=g and at.user_id=p.id) attendance_total
     from ustoz_private.members m join public.profiles p on p.id=m.user_id where m.group_id=g
    ) z),'[]'::jsonb),'day',d);
 elsif p_action='attendance' then
   if not ustoz_private.manage_group(a,g) or not exists(select 1 from ustoz_private.members where group_id=g and user_id=u) then raise insufficient_privilege;end if;
   d:=(p_data->>'day')::date;st:=p_data->>'status';
   if d is null or d>current_date+1 or d<current_date-366 or st is null or st not in ('present','absent','late') then raise invalid_parameter_value;end if;
   insert into ustoz_private.attendance(group_id,user_id,day,status) values(g,u,d,st)
   on conflict(group_id,user_id,day) do update set status=excluded.status;return '{}'::jsonb;
 else raise invalid_parameter_value;
 end if;
end $$;
revoke all on function public.ustoz_workspace(text,jsonb) from public,anon,authenticated;
grant execute on function public.ustoz_workspace(text,jsonb) to authenticated;

create or replace function public.ustoz_task_send(p_group uuid,p_id uuid,p_title text,p_payload jsonb,p_due date,p_users uuid[])
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); prior public.db_tasks%rowtype; actual uuid[];
begin
 if not ustoz_private.manage_group(a,p_group) then raise insufficient_privilege;end if;
 if p_id is null or p_title is null or char_length(trim(p_title)) not between 1 and 200
 or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>800000
 or coalesce(cardinality(p_users),0) not between 1 and 500 or array_position(p_users,null) is not null then raise invalid_parameter_value;end if;
 if exists(select 1 from unnest(p_users) u where not exists(select 1 from ustoz_private.members m where m.group_id=p_group and m.user_id=u)) then raise insufficient_privilege;end if;
 select * into prior from public.db_tasks where id=p_id;
 if found then
   select array_agg(user_id order by user_id) into actual from public.db_task_recipients where task_id=p_id;
   if prior.ustoz_group is distinct from p_group or prior.title is distinct from trim(p_title) or prior.payload is distinct from p_payload or prior.due_on is distinct from p_due or actual is distinct from (select array_agg(distinct u order by u) from unnest(p_users) u) then raise invalid_parameter_value;end if;
   return p_id;
 end if;
 insert into public.db_tasks(id,title,payload,due_on,ustoz_group) values(p_id,trim(p_title),p_payload,p_due,p_group);
 insert into task_private.task_senders(task_id,sender_id) values(p_id,a) on conflict do nothing;
 insert into public.db_task_recipients(task_id,user_id) select p_id,u from (select distinct unnest(p_users) u) s;
 return p_id;
end $$;
revoke all on function public.ustoz_task_send(uuid,uuid,text,jsonb,date,uuid[]) from public,anon,authenticated;
grant execute on function public.ustoz_task_send(uuid,uuid,text,jsonb,date,uuid[]) to authenticated;

revoke all on all functions in schema ustoz_private from public,anon,authenticated;

CREATE OR REPLACE FUNCTION public.db_task_review_writing(p_task uuid, p_user uuid, p_index integer, p_revision integer, p_scores integer[], p_corrected text, p_feedback text, p_approve boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.db_tasks%rowtype; r public.db_task_writing%rowtype;
begin
 if auth.uid() is null or not (public.chat_is_admin() or public.ustoz_can_manage_task(p_task)) then raise exception 'Admin only' using errcode='42501';end if;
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
end $function$
;
CREATE OR REPLACE FUNCTION public.db_task_attempt(p_task uuid, p_section text, p_index integer, p_answer text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 wanted:=case when exists(select 1 from public.db_tasks where id=p_task and ustoz_group is not null) then 0 when not ok then -1 when p_section in ('cards','match') then 3 else 5 end;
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
end $function$
;

create or replace function ustoz_private.valid_payload(p jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare k text; item jsonb; a jsonb; field text; n integer:=0;
begin
 if jsonb_typeof(p) is distinct from 'object' or p->>'schema' is distinct from '2' then return false;end if;
 foreach k in array array['theory','words','grammar','phrases','grammar_tests','exercises','writing','tests'] loop
  a:=p->k;
  if jsonb_typeof(a) is distinct from 'array' then return false;end if;
  if jsonb_array_length(a)>(case when k='writing' then 20 else 500 end) then return false;end if;
  n:=n+jsonb_array_length(a);
  for item in select value from jsonb_array_elements(a) loop
   if k in ('theory','grammar') then
    if jsonb_typeof(item) is distinct from 'string' then return false;end if;
   else
    if jsonb_typeof(item) is distinct from 'object' then return false;end if;
    if k in ('words','phrases') then
      if jsonb_typeof(item->'de') is distinct from 'string' or jsonb_typeof(item->'uz') is distinct from 'string' then return false;end if;
      foreach field in array array['plural','example','translation'] loop
        if item?field and jsonb_typeof(item->field) is distinct from 'string' then return false;end if;
      end loop;
    else
      if jsonb_typeof(item->'q') is distinct from 'string' then return false;end if;
      if k<>'writing' and (jsonb_typeof(item->'answer') is distinct from 'string' or length(item->>'answer')>2000) then return false;end if;
      foreach field in array array['criteria','explanation','hint','topic','kind'] loop
        if item?field and jsonb_typeof(item->field) is distinct from 'string' then return false;end if;
      end loop;
      foreach field in array array['options','alternatives'] loop
        if item?field then
          if jsonb_typeof(item->field) is distinct from 'array' then return false;end if;
          if jsonb_array_length(item->field)>50 or exists(select 1 from jsonb_array_elements(item->field) o where jsonb_typeof(o) is distinct from 'string') then return false;end if;
        end if;
      end loop;
    end if;
   end if;
  end loop;
 end loop;
 return n>0;
end $$;
revoke all on function ustoz_private.valid_payload(jsonb) from public,anon,authenticated;
create or replace function public.ustoz_task_send(p_group uuid,p_id uuid,p_title text,p_payload jsonb,p_due date,p_users uuid[])
returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); prior public.db_tasks%rowtype; actual uuid[];
begin
 if not ustoz_private.manage_group(a,p_group) then raise insufficient_privilege;end if;
 if p_id is null or p_title is null or char_length(trim(p_title)) not between 1 and 200
 or p_payload is null or not ustoz_private.valid_payload(p_payload) or octet_length(p_payload::text)>800000
 or coalesce(cardinality(p_users),0) not between 1 and 500 or array_position(p_users,null) is not null then raise invalid_parameter_value;end if;
 if exists(select 1 from unnest(p_users) u where not exists(select 1 from ustoz_private.members m where m.group_id=p_group and m.user_id=u)) then raise insufficient_privilege;end if;
 select * into prior from public.db_tasks where id=p_id;
 if found then
   select array_agg(user_id order by user_id) into actual from public.db_task_recipients where task_id=p_id;
   if prior.ustoz_group is distinct from p_group or prior.title is distinct from trim(p_title) or prior.payload is distinct from p_payload or prior.due_on is distinct from p_due or actual is distinct from (select array_agg(distinct u order by u) from unnest(p_users) u) then raise invalid_parameter_value;end if;
   return p_id;
 end if;
 insert into public.db_tasks(id,title,payload,due_on,ustoz_group) values(p_id,trim(p_title),p_payload,p_due,p_group);
 insert into task_private.task_senders(task_id,sender_id) values(p_id,a) on conflict do nothing;
 insert into public.db_task_recipients(task_id,user_id) select p_id,u from (select distinct unnest(p_users) u) s;
 return p_id;
end $$;

CREATE OR REPLACE FUNCTION public.db_task_submit_writing(p_task uuid, p_index integer, p_request uuid, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 from task_private.task_senders a where a.task_id=p_task and (t.ustoz_group is null or ustoz_private.manage_group(a.sender_id,t.ustoz_group)) on conflict do nothing;
 return to_jsonb(r);
end $function$
;
create or replace function task_private.completed_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.db_tasks%rowtype; student text;
begin
 if new.progress is not distinct from old.progress and new.writing_approved is not distinct from old.writing_approved then return new;end if;
 select * into t from public.db_tasks where id=new.task_id;
 if t.cancelled or not task_private.done_v300(t.payload,new.progress,new.writing_approved) or task_private.done_v300(t.payload,old.progress,old.writing_approved) then return new;end if;
 select username into student from public.profiles where id=new.user_id;
 insert into public.db_task_notices(user_id,task_id,subject_id,kind,title,body)
 select a.sender_id,new.task_id,new.user_id,'completed','O‘quvchi vazifani tugatdi',coalesce(student,'O‘quvchi')||': '||t.title
 from task_private.task_senders a where a.task_id=new.task_id and (t.ustoz_group is null or ustoz_private.manage_group(a.sender_id,t.ustoz_group)) on conflict do nothing;
 return new;
end $$;

-- Preserve historical teacher assignment provenance even when a group no longer exists.
alter table public.db_tasks drop constraint if exists db_tasks_ustoz_group_fkey;
