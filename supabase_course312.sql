-- Assignment workspace only. Existing course305 assessment and wallet RPCs are unchanged.
create table if not exists ustoz_private.course312_plans(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 group_id uuid references ustoz_private.groups(id) on delete cascade,
 title text not null check(length(title) between 1 and 150),
 level text not null check(level in ('A1','A2','B1','B2','C1')),
 lesson_no integer not null check(lesson_no between 1 and 999),
 due_on date, release_at timestamptz,
 form jsonb not null default '{}', pack jsonb, users uuid[] not null default '{}',
 state text not null default 'draft' check(state in ('draft','scheduled','sent','failed','cancelled')),
 task_id uuid references ustoz_private.course305(id) on delete set null,
 error text, updated_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create index if not exists course312_plans_scope_idx on ustoz_private.course312_plans(group_id,owner_id,updated_at desc);
create index if not exists course312_plans_due_idx on ustoz_private.course312_plans(release_at) where state='scheduled';
create table if not exists ustoz_private.course312_errors(
 task_id uuid not null references ustoz_private.course305(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 section text not null, item_no integer not null,
 question text not null, answer text not null, expected text not null,
 occurrences integer not null default 1, first_error timestamptz not null default now(),
 last_error timestamptz not null default now(), resolved_at timestamptz,
 primary key(task_id,user_id,section,item_no)
);
create index if not exists course312_errors_user_idx on ustoz_private.course312_errors(user_id,last_error desc);
create table if not exists ustoz_private.course312_activity(
 task_id uuid not null references ustoz_private.course305(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 day date not null, updates integer not null default 1,
 sections integer not null check(sections between 0 and 8), done boolean not null,
 updated_at timestamptz not null default now(),
 primary key(task_id,user_id,day)
);
create index if not exists course312_activity_day_idx on ustoz_private.course312_activity(day,user_id);
alter table ustoz_private.course312_plans enable row level security;
alter table ustoz_private.course312_errors enable row level security;
alter table ustoz_private.course312_activity enable row level security;
revoke all on ustoz_private.course312_plans,ustoz_private.course312_errors,ustoz_private.course312_activity from public,anon,authenticated;

-- Extend notices narrowly: old legacy task_id remains a foreign key; new course notices
-- use an independent foreign key and the existing inbox and permitted push dispatcher.
alter table public.db_task_notices add column if not exists course_task_id uuid references ustoz_private.course305(id) on delete cascade;
alter table public.db_task_notices alter column task_id drop not null;
alter table public.db_task_notices drop constraint if exists db_task_notices_one_task_v312;
alter table public.db_task_notices add constraint db_task_notices_one_task_v312 check(num_nonnulls(task_id,course_task_id)=1);
create unique index if not exists db_course312_notice_unique on public.db_task_notices(user_id,course_task_id,subject_id,kind,event_key) where course_task_id is not null;

create or replace function ustoz_private.course312_allowed(a uuid,g uuid) returns boolean
language sql stable set search_path='' as $$
 select a is not null and a=auth.uid() and (case when g is null then public.chat_is_admin() else ustoz_private.manage_group(a,g) end)
$$;
revoke all on function ustoz_private.course312_allowed(uuid,uuid) from public,anon,authenticated;

create or replace function ustoz_private.course312_log() returns trigger
language plpgsql security definer set search_path='' as $$
declare t ustoz_private.course305%rowtype; p jsonb; k text; i integer; stage integer; v jsonb; q text; expected text; actual text; st jsonb; marks jsonb; good boolean;
begin
 if new.state is not distinct from old.state then return new;end if;
 select * into t from ustoz_private.course305 where id=new.task_id;
 if not found then return new;end if;
 st=ustoz_private.course305_status(new.state);
 if auth.uid()=new.user_id then
 insert into ustoz_private.course312_activity(task_id,user_id,day,sections,done)
 values(new.task_id,new.user_id,(now() at time zone 'Asia/Tashkent')::date,(st->>'count')::int,(st->>'done')::boolean)
 on conflict(task_id,user_id,day) do update set updates=ustoz_private.course312_activity.updates+1,sections=excluded.sections,done=excluded.done,updated_at=now();
 end if;
 p=jsonb_set(t.pack,'{words}',t.pack->'words'||new.extra_words);
 foreach k in array array['v2','v3','v4','v5','v6','grammar','exercises','reading','listening','final','words','writing','speaking'] loop
  if k in ('words','writing','speaking') then
   if new.state#>array['reviews',k] is not distinct from old.state#>array['reviews',k] or coalesce(new.state#>>array['reviews',k,'status'],'') not in ('returned','approved') then continue;end if;
   marks=new.state#>array['reviews',k,'marks'];
  else
   if coalesce((new.state#>>array['results',k,'attempts'])::int,0)<=coalesce((old.state#>>array['results',k,'attempts'])::int,0) then continue;end if;
   marks=new.state#>array['results',k,'correct'];
  end if;
  if jsonb_typeof(marks) is distinct from 'array' then continue;end if;
  for i in 0..jsonb_array_length(marks)-1 loop
   good=marks->i='true'::jsonb;
   if good then
    update ustoz_private.course312_errors set resolved_at=now() where task_id=new.task_id and user_id=new.user_id and section=k and item_no=i and resolved_at is null;
    continue;
   end if;
   if k like 'v%' or k='words' then
    v=p->'words'->i;if v is null then continue;end if;
    stage=case when k='words' then 2 else substring(k from 2)::int end;
    q=coalesce(v->>'de','');expected=coalesce(ustoz_private.course305_word_answer(v,stage),'');
    actual=case when k='words' then 'Ustoz tekshiruvida yodlanmagan' else coalesce(new.state#>>array['responses',k,i::text],'') end;
   elsif k in ('writing','speaking') then
    q=coalesce(p->k->>i,'');expected=coalesce(nullif(new.state#>>array['reviews',k,'feedback'],''),'Ustoz qayta ishlashni so‘radi');actual=coalesce(new.state#>>array['responses',k,i::text],'Ustoz tekshiruvida qaytarilgan');
   else
    v=p->k->i;if v is null then continue;end if;
    q=coalesce(v->>'q','');expected=coalesce(v->>'answer','');actual=coalesce(new.state#>>array['responses',k,i::text],'');
   end if;
   insert into ustoz_private.course312_errors(task_id,user_id,section,item_no,question,answer,expected)
    values(new.task_id,new.user_id,k,i,left(q,2000),left(actual,10000),left(expected,2000))
    on conflict(task_id,user_id,section,item_no) do update set answer=excluded.answer,expected=excluded.expected,occurrences=ustoz_private.course312_errors.occurrences+1,last_error=now(),resolved_at=null;
  end loop;
 end loop;
 return new;
end $$;
revoke all on function ustoz_private.course312_log() from public,anon,authenticated;
drop trigger if exists course312_log_state on ustoz_private.course305_students;
create trigger course312_log_state after update of state on ustoz_private.course305_students for each row execute function ustoz_private.course312_log();

create or replace function ustoz_private.course312_new_notice() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.db_task_notices(user_id,course_task_id,subject_id,kind,title,body)
 select new.user_id,t.id,new.user_id,'assigned','Yangi 8 bo‘limli vazifa',t.title||' — Vazifalar bo‘limini oching.'
 from ustoz_private.course305 t where t.id=new.task_id
 on conflict do nothing;
 return new;
end $$;
revoke all on function ustoz_private.course312_new_notice() from public,anon,authenticated;
drop trigger if exists course312_new_notice on ustoz_private.course305_students;
create trigger course312_new_notice after insert on ustoz_private.course305_students for each row execute function ustoz_private.course312_new_notice();

create or replace function public.db_course312(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid=auth.uid(); g uuid; tid uuid; pid uuid; sid uuid; p jsonb; v ustoz_private.course312_plans%rowtype;
 v_title text; lvl text; lesson integer; due date; release_time timestamptz; ids uuid[]; d date=(now() at time zone 'Asia/Tashkent')::date;
begin
 if a is null or jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>500000 then raise insufficient_privilege;end if;
 g=nullif(p_data->>'group','')::uuid;tid=nullif(p_data->>'task','')::uuid;pid=nullif(p_data->>'id','')::uuid;sid=nullif(p_data->>'student','')::uuid;
 if not ustoz_private.course312_allowed(a,g) then raise insufficient_privilege;end if;
 if p_action='summary' then
  return (with tasks as (
   select x.id,x.title,x.level,x.lesson_no,x.due_on,x.cancelled,x.created_at from ustoz_private.course305 x where x.group_id is not distinct from g
  ), rs as (
   select t.id task_id,t.title,t.due_on,t.cancelled,z.user_id,pr.username,z.updated_at,z.state,ustoz_private.course305_status(z.state) status
   from tasks t join ustoz_private.course305_students z on z.task_id=t.id join public.profiles pr on pr.id=z.user_id
  ), queue as (
   select r.task_id,r.title,r.user_id,r.username,j.key section,j.value->>'submitted_at' submitted_at,'course'::text type from rs r
   cross join lateral jsonb_each(coalesce(r.state->'reviews','{}')) j
   where not r.cancelled and j.key in ('words','writing','speaking') and j.value->>'status'='pending'
   union all
   select t.id,t.title,w.user_id,pr.username,'writing',min(w.submitted_at)::text,'legacy'
   from public.db_task_writing w join public.db_tasks t on t.id=w.task_id join public.profiles pr on pr.id=w.user_id
   where t.ustoz_group is not distinct from g and not t.cancelled and w.status='pending' group by t.id,t.title,w.user_id,pr.username
  ), counts as (
   select count(*) filter(where not cancelled) assigned,
    count(*) filter(where not cancelled and status->>'done'='true') completed,
    count(distinct user_id) filter(where not cancelled and due_on<d and status->>'done'<>'true') overdue,
    coalesce(round((avg((status->>'count')::numeric) filter(where not cancelled))*100/8),0) percent
   from rs
  )
  select jsonb_build_object('stats',(select to_jsonb(c) from counts c)||jsonb_build_object('pending',(select count(*) from queue)),
   'tasks',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (select t.*,(select count(*) from rs r where r.task_id=t.id) total,(select count(*) from rs r where r.task_id=t.id and r.status->>'done'='true') completed,(select count(*) from queue q where q.task_id=t.id) pending from tasks t order by t.created_at desc limit 500) x),'[]'),
   'queue',coalesce((select jsonb_agg(to_jsonb(x) order by x.submitted_at) from (select * from queue order by submitted_at nulls last limit 500) x),'[]'),
   'learners',coalesce((select jsonb_agg(to_jsonb(x) order by x.username,x.user_id) from (select user_id,username,count(*) total,count(*) filter(where status->>'done'='true') completed,round(avg((status->>'count')::numeric)*100/8) percent,count(*) filter(where due_on<d and status->>'done'<>'true') overdue,max(updated_at) last_seen from rs where not cancelled group by user_id,username) x),'[]')));
 elsif p_action='learner_detail' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from
   (select t.id,t.title,t.level,t.lesson_no,t.due_on,t.created_at,t.cancelled,z.updated_at,ustoz_private.course305_status(z.state) status,
    z.state->'reviews' reviews,z.state->'results' results,jsonb_array_length(t.pack->'words')+jsonb_array_length(z.extra_words) word_count
    from ustoz_private.course305 t join ustoz_private.course305_students z on z.task_id=t.id
    where t.group_id is not distinct from g and z.user_id=sid order by t.created_at desc limit 500) x),'[]');
 elsif p_action='library' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from
   (select t.id,t.title,t.level,t.lesson_no,t.created_at,t.group_id,coalesce(gr.name,'Admin') group_name
    from ustoz_private.course305 t left join ustoz_private.groups gr on gr.id=t.group_id
    where ustoz_private.course312_allowed(a,t.group_id) order by t.created_at desc limit 500) x),'[]');
 elsif p_action='library_item' then
  select jsonb_build_object('title',t.title,'level',t.level,'lesson_no',t.lesson_no,'pack',t.pack) into p from ustoz_private.course305 t where t.id=tid and ustoz_private.course312_allowed(a,t.group_id);
  if p is null then raise insufficient_privilege;end if;return p;
 elsif p_action='errors' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.last_error desc) from
   (select er.*,t.title,pr.username from ustoz_private.course312_errors er join ustoz_private.course305 t on t.id=er.task_id join public.profiles pr on pr.id=er.user_id
    where t.group_id is not distinct from g and (sid is null or er.user_id=sid) and (tid is null or er.task_id=tid)
    order by er.last_error desc limit 500) x),'[]');
 elsif p_action='weekly' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.username,x.user_id) from
   (select q.user_id,pr.username,count(distinct q.day) active_days,count(distinct q.task_id) worked,count(distinct q.task_id) filter(where q.done) completed,sum(q.updates) updates,
      (select count(*) from ustoz_private.course312_errors er join ustoz_private.course305 t on t.id=er.task_id where er.user_id=q.user_id and t.group_id is not distinct from g and (er.last_error at time zone 'Asia/Tashkent')::date>=d-6) errors
    from ustoz_private.course312_activity q join ustoz_private.course305 t on t.id=q.task_id join public.profiles pr on pr.id=q.user_id
    where t.group_id is not distinct from g and q.day between d-6 and d group by q.user_id,pr.username) x),'[]');
 elsif p_action='plans' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc) from
   (select id,title,level,lesson_no,due_on,release_at,state,task_id,error,updated_at,cardinality(users) recipients,owner_id=a mine
    from ustoz_private.course312_plans where group_id is not distinct from g and (owner_id=a or state='scheduled') order by updated_at desc limit 500) x),'[]');
 elsif p_action='plan_get' then
  select * into v from ustoz_private.course312_plans where id=pid and group_id is not distinct from g and owner_id=a;
  if not found then raise insufficient_privilege;end if;return to_jsonb(v);
 elsif p_action in ('draft_save','schedule') then
  v_title=trim(coalesce(p_data->>'title','Qoralama'));if v_title='' then v_title='Qoralama';end if;
  lvl=coalesce(p_data->>'level','A1');lesson=coalesce((p_data->>'lesson_no')::int,1);due=nullif(p_data->>'due_on','')::date;
  if length(v_title)>150 or lvl not in ('A1','A2','B1','B2','C1') or lesson not between 1 and 999 then raise exception 'Vazifa nomi yoki darajasi noto‘g‘ri';end if;
  if jsonb_typeof(p_data->'form') is distinct from 'object' or exists(select 1 from jsonb_each(p_data->'form') j where jsonb_typeof(j.value)<>'string') then raise exception 'Qoralama shakli noto‘g‘ri';end if;
  if jsonb_typeof(p_data->'users') is distinct from 'array' or jsonb_array_length(p_data->'users')>500 then raise exception 'O‘quvchilar ro‘yxati noto‘g‘ri';end if;
  select coalesce(array_agg(distinct j.value::uuid),'{}') into ids from jsonb_array_elements_text(p_data->'users') j;
  if exists(select 1 from unnest(ids) u(id) where not exists(select 1 from public.profiles pr join auth.users au on au.id=pr.id where pr.id=u.id) or (g is not null and not exists(select 1 from ustoz_private.members m where m.group_id=g and m.user_id=u.id))) then raise insufficient_privilege;end if;
  if p_action='schedule' then
   p=p_data->'pack';release_time=nullif(p_data->>'release_at','')::timestamptz;
   if not coalesce(ustoz_private.course305_valid(p),false) or cardinality(ids)=0 then raise exception '8 bo‘limni to‘ldiring va o‘quvchilarni tanlang';end if;
   if release_time is null or release_time<=now() or release_time>now()+interval '1 year' or (due is not null and due<(release_time at time zone 'Asia/Tashkent')::date) then raise exception 'Yuborish va topshirish sanasini tekshiring';end if;
  end if;
  if pid is null then
   insert into ustoz_private.course312_plans(owner_id,group_id,title,level,lesson_no,due_on,release_at,form,pack,users,state)
   values(a,g,v_title,lvl,lesson,due,release_time,p_data->'form',p,ids,case when p_action='schedule' then 'scheduled' else 'draft' end) returning * into v;
  else
   update ustoz_private.course312_plans set title=v_title,level=lvl,lesson_no=lesson,due_on=due,release_at=release_time,form=p_data->'form',pack=p,users=ids,state=case when p_action='schedule' then 'scheduled' else 'draft' end,error=null,updated_at=now()
    where id=pid and owner_id=a and group_id is not distinct from g and state in ('draft','failed') returning * into v;
   if not found then raise insufficient_privilege;end if;
  end if;
  return jsonb_build_object('id',v.id,'state',v.state);
 elsif p_action='plan_cancel' then
  update ustoz_private.course312_plans set state='cancelled',updated_at=now() where id=pid and group_id is not distinct from g and state in ('draft','scheduled','failed') and (owner_id=a or state='scheduled');
  if not found then raise insufficient_privilege;end if;return '{}'::jsonb;
 end if;
 raise invalid_parameter_value;
end $$;
revoke all on function public.db_course312(text,jsonb) from public,anon,authenticated;
grant execute on function public.db_course312(text,jsonb) to authenticated;

-- Only the database scheduler may send due plans. Recheck the creator's live
-- privileges and group membership; lock each plan so retries cannot duplicate it.
create or replace function ustoz_private.course312_tick() returns jsonb
language plpgsql security definer set search_path='' as $$
declare v ustoz_private.course312_plans%rowtype; res jsonb; sent int=0; failed int=0; notices int=0;
 oldsub text=current_setting('request.jwt.claim.sub',true); oldclaims text=current_setting('request.jwt.claims',true);
 d date=(now() at time zone 'Asia/Tashkent')::date;
begin
 for v in select * from ustoz_private.course312_plans where state='scheduled' and release_at<=now() order by release_at limit 50 for update skip locked loop
  begin
   perform set_config('request.jwt.claim.sub',v.owner_id::text,true);
   perform set_config('request.jwt.claims',jsonb_build_object('sub',v.owner_id,'role','authenticated')::text,true);
   if not ustoz_private.course312_allowed(v.owner_id,v.group_id) then raise insufficient_privilege;end if;
   res=public.ustoz_course305('send',jsonb_build_object('group',v.group_id,'title',v.title,'level',v.level,'lesson_no',v.lesson_no,'due_on',v.due_on,'users',to_jsonb(v.users),'pack',v.pack));
   update ustoz_private.course312_plans set state='sent',task_id=(res->>'id')::uuid,updated_at=now(),error=null where id=v.id;
   sent=sent+1;
  exception when others then
   update ustoz_private.course312_plans set state='failed',error='Yuborilmadi: ruxsat, o‘quvchi ro‘yxati yoki sana o‘zgargan bo‘lishi mumkin.',updated_at=now() where id=v.id;
   failed=failed+1;
  end;
 end loop;
 perform set_config('request.jwt.claim.sub',coalesce(oldsub,''),true);
 perform set_config('request.jwt.claims',coalesce(oldclaims,''),true);
 insert into public.db_task_notices(user_id,course_task_id,subject_id,kind,title,body)
 select z.user_id,t.id,z.user_id,case when t.due_on<d then 'overdue' else 'due_soon' end,
  case when t.due_on<d then 'Vazifa muddati o‘tdi' else 'Vazifa muddati yaqin' end,
  t.title||' — '||t.due_on::text||'. Vazifalar bo‘limini oching.'
 from ustoz_private.course305 t join ustoz_private.course305_students z on z.task_id=t.id
 where not t.cancelled and t.due_on<=d+1 and ustoz_private.course305_status(z.state)->>'done'<>'true'
 and (t.group_id is null or exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=z.user_id))
 on conflict do nothing;
 get diagnostics notices=row_count;
 return jsonb_build_object('sent',sent,'failed',failed,'notices',notices);
end $$;
revoke all on function ustoz_private.course312_tick() from public,anon,authenticated;
select cron.schedule('deutschbek-course312','*/5 * * * *','select ustoz_private.course312_tick();');
