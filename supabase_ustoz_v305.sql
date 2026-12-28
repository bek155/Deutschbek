-- USTOZ 2.0: independent, scoped course assignments; legacy tasks/wallets unchanged.
create table if not exists ustoz_private.course305 (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references ustoz_private.groups(id) on delete cascade,
 title text not null check(length(title) between 1 and 150),
 level text not null check(level in ('A1','A2','B1','B2','C1')),
 lesson_no integer not null check(lesson_no between 1 and 999),
 due_on date,
 pack jsonb not null,
 created_at timestamptz not null default now(),
 cancelled boolean not null default false
);
create table if not exists ustoz_private.course305_students (
 task_id uuid references ustoz_private.course305(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 extra_words jsonb not null default '[]',
 state jsonb not null default '{}',
 updated_at timestamptz not null default now(),
 primary key(task_id,user_id)
);
create table if not exists ustoz_private.course305_words (
 group_id uuid references ustoz_private.groups(id) on delete cascade,
 user_id uuid references public.profiles(id) on delete cascade,
 word_key text not null,
 word jsonb not null,
 step integer not null check(step between 0 and 6),
 due_on date,
 primary key(group_id,user_id,word_key)
);
create index if not exists course305_group_idx on ustoz_private.course305(group_id,lesson_no);
create index if not exists course305_student_idx on ustoz_private.course305_students(user_id,task_id);
create index if not exists course305_words_due_idx on ustoz_private.course305_words(group_id,user_id,due_on);
alter table ustoz_private.course305 enable row level security;
alter table ustoz_private.course305_students enable row level security;
alter table ustoz_private.course305_words enable row level security;
revoke all on ustoz_private.course305,ustoz_private.course305_students,ustoz_private.course305_words from public,anon,authenticated;

create or replace function ustoz_private.course305_norm(v text) returns text language sql immutable set search_path='' as $$
 select trim(regexp_replace(regexp_replace(lower(translate(normalize(coalesce(v,''),NFC),'‘’ʻʼ`',repeat(chr(39),5))), '[[:space:]]+', ' ', 'g'),'[.!?]+[[:space:]]*$',''))
$$;
create or replace function ustoz_private.course305_key(w jsonb) returns text language sql immutable set search_path='' as $$
 select ustoz_private.course305_norm(w->>'de')||'|'||ustoz_private.course305_norm(w->>'uz')
$$;
create or replace function ustoz_private.course305_status(s jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare outp jsonb='{}'; k text; ok boolean; n integer=0; ready boolean;
begin
 foreach k in array array['words','grammar','exercises','reading','listening','writing','speaking','final'] loop
  if k='words' then
   ok=(s#>>'{reviews,words,status}'='approved') and not exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true');
  elsif k in ('writing','speaking') then ok=s#>>array['reviews',k,'status']='approved';
  else ok=s#>>array['passes',k]='true';end if;
  ok=coalesce(ok,false);outp=outp||jsonb_build_object(k,ok);if ok then n=n+1;end if;
 end loop;
 ready=not exists(select 1 from jsonb_each(outp) q(k1,v) where k1<>'final' and v<>'true'::jsonb);
 return jsonb_build_object('complete',outp,'count',n,'ready',ready,'done',ready and n=8);
end $$;
create or replace function ustoz_private.course305_valid(p jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare k text; required integer; x jsonb; cat text; n integer; keys text[];
begin
 if jsonb_typeof(p)<>'object' or length(p::text)>250000 then return false;end if;
 for k,required in select * from (values ('words',30),('grammar',20),('exercises',20),('reading',10),('listening',10),('writing',2),('speaking',5),('final',20)) q loop
  if jsonb_typeof(p->k) is distinct from 'array' or jsonb_array_length(p->k)<>required then return false;end if;
  if k='words' then
   for x in select value from jsonb_array_elements(p->k) loop
    if exists(select 1 from unnest(array['de','uz','example','translation']) f where coalesce(length(trim(x->>f)),0) not between 1 and 1000) or (coalesce(x->>'gap','')='')<>(coalesce(x->>'gapAnswer','')='') then return false;end if;
   end loop;
   if (select count(distinct ustoz_private.course305_key(value)) from jsonb_array_elements(p->k))<>required then return false;end if;
  elsif k in ('writing','speaking') then
   if exists(select 1 from jsonb_array_elements(p->k) q where jsonb_typeof(q.value)<>'string' or length(trim(q.value#>>'{}')) not between 1 and 2000) then return false;end if;
  else
   for x in select value from jsonb_array_elements(p->k) loop
    if coalesce(length(trim(x->>'q')),0) not between 1 and 1000 or coalesce(length(trim(x->>'answer')),0) not between 1 and 1000 or jsonb_typeof(x->'options') is distinct from 'array' or jsonb_array_length(x->'options')>8 then return false;end if;
    if k='listening' and coalesce(x->>'source','') not in ('1','2') then return false;end if;
    if k='final' and (jsonb_array_length(x->'options')<2 or not (x->'options' @> jsonb_build_array(x->>'answer'))) then return false;end if;
   end loop;
   if (select count(distinct ustoz_private.course305_norm(value->>'q')||case when k='listening' then value->>'source' else '' end) from jsonb_array_elements(p->k))<>required then return false;end if;
  end if;
 end loop;
 if coalesce(length(trim(p->>'readingText')),0) not between 1 and 12000 or jsonb_typeof(p->'audio') is distinct from 'array' or jsonb_array_length(p->'audio')<>2 then return false;end if;
 if exists(select 1 from jsonb_array_elements(p->'audio') q where jsonb_typeof(q.value)<>'string' or length(trim(q.value#>>'{}')) not between 1 and 6000) then return false;end if;
 if (select count(distinct value->>'source') from jsonb_array_elements(p->'listening'))<>2 then return false;end if;
 for cat,n in select * from (values ('wort',5),('grammatik',5),('satzbau',4),('korrektur',3),('lesen',3)) v loop
  if (select count(*) from jsonb_array_elements(p->'final') where value->>'category'=cat)<>n then return false;end if;
 end loop;
 return true;
exception when others then return false;
end $$;
create or replace function ustoz_private.course305_word_answer(w jsonb, stage integer) returns text language sql immutable set search_path='' as $$
 select case stage when 0 then 'seen' when 1 then w->>'uz' when 2 then w->>'uz' when 3 then w->>'de'
 when 4 then case when (w->>'de')~*'^(der|die|das) ' then concat_ws(' / ',lower(split_part(w->>'de',' ',1)),nullif(w->>'plural','')) else '' end
 when 5 then w->>'de' when 6 then coalesce(nullif(w->>'gapAnswer',''),w->>'example') end
$$;
create or replace function ustoz_private.course305_safe_pack(p jsonb,ready boolean) returns jsonb language plpgsql immutable set search_path='' as $$
declare k text; result jsonb=p;
begin
 foreach k in array array['grammar','exercises','reading','listening','final'] loop
  if k='final' and not ready then result=result-'final';
  else result=jsonb_set(result,array[k],coalesce((select jsonb_agg((value-'answer')||jsonb_build_object('options',coalesce((select jsonb_agg(o.value order by md5(o.value::text || (q.value->>'q')),o.value::text) from jsonb_array_elements(q.value->'options') o),'[]'::jsonb)) order by ord) from jsonb_array_elements(p->k) with ordinality q(value,ord)),'[]'));end if;
 end loop;return result;
end $$;

create or replace function public.ustoz_course305(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a uuid=auth.uid(); gid uuid; tid uuid; sid uuid; u uuid; t ustoz_private.course305%rowtype; r ustoz_private.course305_students%rowtype;
 p jsonb; s jsonb; k text; ans jsonb; marks jsonb; good jsonb='[]'; item jsonb; extra jsonb; idx integer; stage integer; total integer; score integer=0; pass boolean; expected text; actual text; rev jsonb; st integer; wk text; n integer; days integer[]:=array[1,3,7,14,30];
begin
 if a is null then raise insufficient_privilege;end if;
 if length(p_data::text)>300000 then raise exception 'Ma’lumot juda katta';end if;
 gid=nullif(p_data->>'group','')::uuid;tid=nullif(p_data->>'task','')::uuid;sid=nullif(p_data->>'student','')::uuid;
 if p_action='teacher_list' then
  if not ustoz_private.manage_group(a,gid) then raise insufficient_privilege;end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'level',x.level,'lesson_no',x.lesson_no,'due_on',x.due_on,'cancelled',x.cancelled,
   'total',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id),
   'completed',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id and ustoz_private.course305_status(z.state)->>'done'='true'),
   'pending',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id and exists(select 1 from jsonb_each(coalesce(z.state->'reviews','{}')) j where j.value->>'status'='pending'))) order by x.lesson_no,x.created_at)
   from ustoz_private.course305 x where x.group_id=gid),'[]');
 elsif p_action='student_list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'level',x.level,'lesson_no',x.lesson_no,'group_name',g.name,'due_on',x.due_on,'status',ustoz_private.course305_status(z.state)) order by x.lesson_no,x.created_at)
  from ustoz_private.course305_students z join ustoz_private.course305 x on x.id=z.task_id join ustoz_private.groups g on g.id=x.group_id
  where z.user_id=a and not x.cancelled and exists(select 1 from ustoz_private.members m where m.group_id=x.group_id and m.user_id=a)),'[]');
 elsif p_action='send' then
  if not ustoz_private.manage_group(a,gid) then raise insufficient_privilege;end if;
  p=p_data->'pack';if not coalesce(ustoz_private.course305_valid(p),false) then raise exception '8 bo‘limli vazifa tarkibi noto‘g‘ri';end if;
  if jsonb_typeof(p_data->'users') is distinct from 'array' or jsonb_array_length(p_data->'users') not between 1 and 500 then raise exception 'O‘quvchilarni tanlang';end if;
  if exists(select 1 from jsonb_array_elements_text(p_data->'users') j where not exists(select 1 from ustoz_private.members m where m.group_id=gid and m.user_id=j.value::uuid)) then raise insufficient_privilege;end if;
  insert into ustoz_private.course305(group_id,title,level,lesson_no,due_on,pack)
   values(gid,trim(p_data->>'title'),p_data->>'level',(p_data->>'lesson_no')::int,nullif(p_data->>'due_on','')::date,p) returning id into tid;
  for u in select distinct value::uuid from jsonb_array_elements_text(p_data->'users') loop
   select coalesce(jsonb_agg(w.word order by w.due_on,w.word_key),'[]') into extra
   from (select word,due_on,word_key from ustoz_private.course305_words w0 where w0.group_id=gid and w0.user_id=u and w0.due_on<=(now() at time zone 'Asia/Tashkent')::date
     and not exists(select 1 from jsonb_array_elements(p->'words') q where ustoz_private.course305_key(q.value)=w0.word_key) order by due_on,word_key limit 100) w;
   insert into ustoz_private.course305_students(task_id,user_id,extra_words) values(tid,u,extra);
  end loop;
  return jsonb_build_object('id',tid);
 end if;
 select * into t from ustoz_private.course305 where id=tid;
 if not found then raise insufficient_privilege;end if;
 if p_action in ('teacher_detail','cancel','review') then
  if not ustoz_private.manage_group(a,t.group_id) then raise insufficient_privilege;end if;
  if p_action='cancel' then update ustoz_private.course305 set cancelled=true where id=tid;return '{}'::jsonb;end if;
  if p_action='teacher_detail' then
   return jsonb_build_object('task',to_jsonb(t),'students',coalesce((select jsonb_agg(jsonb_build_object('id',z.user_id,'username',pr.username,'state',z.state,'extra_words',z.extra_words,'status',ustoz_private.course305_status(z.state),'updated_at',z.updated_at) order by pr.username)
    from ustoz_private.course305_students z join public.profiles pr on pr.id=z.user_id where z.task_id=tid),'[]'));
  end if;
  if t.cancelled then raise exception 'Vazifa bekor qilingan';end if;
  select * into r from ustoz_private.course305_students where task_id=tid and user_id=sid for update;
  if not found then raise insufficient_privilege;end if;
  s=r.state;p=jsonb_set(t.pack,'{words}',t.pack->'words'||r.extra_words);k=p_data->>'section';
  if k not in ('words','writing','speaking') or k is null then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>>array['reviews',k,'status'] is distinct from 'pending' then raise exception 'O‘quvchi hali tekshiruvga yubormagan';end if;
  marks=p_data->'marks';total=jsonb_array_length(p->k);
  if jsonb_typeof(marks) is distinct from 'array' or jsonb_array_length(marks)<>total or exists(select 1 from jsonb_array_elements(marks) j where jsonb_typeof(j.value)<>'boolean') then raise exception 'Barcha bandni belgilang';end if;
  if length(coalesce(p_data->>'feedback',''))>10000 then raise exception 'Izoh juda uzun';end if;
  score=(select count(*) from jsonb_array_elements(marks) j where j.value='true'::jsonb);
  rev=jsonb_build_object('status',case when score=total then 'approved' else 'returned' end,'marks',marks,'score',score,'total',total,'feedback',coalesce(p_data->>'feedback',''),'reviewed_at',now());
  s=jsonb_set(s,array['reviews',k],rev,true);
  if k='words' then
   for idx in 0..total-1 loop
    item=p->'words'->idx;wk=ustoz_private.course305_key(item);
    select coalesce(max(step),0) into st from ustoz_private.course305_words where group_id=t.group_id and user_id=sid and word_key=wk;
    if marks->idx='true'::jsonb then
     if exists(select 1 from ustoz_private.course305_words where group_id=t.group_id and user_id=sid and word_key=wk and (due_on is null or due_on>(now() at time zone 'Asia/Tashkent')::date)) then continue;end if;
     st=least(st+1,6);
    else st=0;end if;
    insert into ustoz_private.course305_words(group_id,user_id,word_key,word,step,due_on)
    values(t.group_id,sid,wk,item,st,case when st=0 then (now() at time zone 'Asia/Tashkent')::date when st=6 then null else (now() at time zone 'Asia/Tashkent')::date+days[st] end)
    on conflict(group_id,user_id,word_key) do update set word=excluded.word,step=excluded.step,due_on=excluded.due_on;
   end loop;
   if score<>total then s=jsonb_set(s,'{passes}',(coalesce(s->'passes','{}')-'v3'-'v5'-'v6'));end if;
  end if;
  update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=sid;return ustoz_private.course305_status(s);
 end if;
 -- Student calls: recipient and current group membership are both necessary.
 if t.cancelled or not exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=a) then raise insufficient_privilege;end if;
 select * into r from ustoz_private.course305_students where task_id=tid and user_id=a for update;
 if not found then raise insufficient_privilege;end if;
 p=jsonb_set(t.pack,'{words}',t.pack->'words'||r.extra_words);s=r.state;
 s=s||jsonb_build_object('passes',coalesce(s->'passes','{}'),'reviews',coalesce(s->'reviews','{}'),'results',coalesce(s->'results','{}'),'responses',coalesce(s->'responses','{}'));
 if p_action='student_detail' then return jsonb_build_object('task',to_jsonb(t)-'pack','pack',ustoz_private.course305_safe_pack(p,ustoz_private.course305_status(s)->>'ready'='true'),'state',s,'status',ustoz_private.course305_status(s),'extra_count',jsonb_array_length(r.extra_words));end if;
 k=p_data->>'section';
 if p_action='request_review' then
  if k is null or k not in ('words','writing','speaking') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>>array['reviews',k,'status'] in ('pending','approved') then raise exception 'Allaqachon yuborilgan';end if;
  if k='words' and exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true') then raise exception 'Lug‘atning 7 mashqini bajaring';end if;
  if k='writing' then
   ans=p_data->'answers';if jsonb_typeof(ans) is distinct from 'array' or jsonb_array_length(ans)<>2 or exists(select 1 from jsonb_array_elements(ans) x where jsonb_typeof(x.value)<>'string' or length(trim(x.value#>>'{}')) not between 1 and 10000) then raise exception 'Ikkala yozma ishni yozing';end if;
   s=jsonb_set(s,'{responses,writing}',ans,true);
  end if;
  s=jsonb_set(s,array['reviews',k],jsonb_build_object('status','pending','submitted_at',now()),true);
 elsif p_action='submit' then
  if k is null or k not in ('v0','v1','v2','v3','v4','v5','v6','grammar','exercises','reading','listening','final') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if k='final' and ustoz_private.course305_status(s)->>'ready'<>'true' then raise exception 'Avval 7 topshiriqni tasdiqlating';end if;
  if k like 'v%' then
   if s#>>'{reviews,words,status}' in ('pending','approved') then raise exception 'Lug‘at tekshiruvda yoki tasdiqlangan';end if;
   stage=substring(k from 2)::int;total=jsonb_array_length(p->'words');
   if stage>0 and s#>>array['passes','v'||(stage-1)] is distinct from 'true' then raise exception 'Avval oldingi lug‘at bosqichini bajaring';end if;
  else total=jsonb_array_length(p->k);end if;
  if s#>>array['passes',k]='true' then raise exception 'Bo‘lim allaqachon bajarilgan';end if;
  ans=p_data->'answers';if jsonb_typeof(ans) is distinct from 'array' or jsonb_array_length(ans)<>total or exists(select 1 from jsonb_array_elements(ans) x where jsonb_typeof(x.value)<>'string' or length(x.value#>>'{}')>10000) then raise exception 'Barcha savollarga javob bering';end if;
  for idx in 0..total-1 loop
   expected=case when k like 'v%' then ustoz_private.course305_word_answer(p->'words'->idx,stage) else p->k->idx->>'answer' end;actual=ans->>idx;
   if coalesce(trim(actual),'')='' and not (k='v4' and coalesce(expected,'')='') then raise exception 'Barcha savollarga javob bering';end if;
   pass=ustoz_private.course305_norm(actual)=ustoz_private.course305_norm(expected);if pass then score=score+1;end if;good=good||jsonb_build_array(pass);
  end loop;
  pass=score>=case when k='final' then 14 else total end;
  s=jsonb_set(s,array['passes',k],to_jsonb(pass),true);
  s=jsonb_set(s,array['results',k],jsonb_build_object('score',score,'total',total,'correct',good,'attempts',coalesce((s#>>array['results',k,'attempts'])::int,0)+1),true);
  s=jsonb_set(s,array['responses',k],ans,true);
 else raise exception 'Noma’lum amal';end if;
 update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;
 return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));
end $$;
revoke all on function public.ustoz_course305(text,jsonb) from public,anon,authenticated;
grant execute on function public.ustoz_course305(text,jsonb) to authenticated;
revoke all on function ustoz_private.course305_norm(text),ustoz_private.course305_key(jsonb),
 ustoz_private.course305_status(jsonb),ustoz_private.course305_valid(jsonb),
 ustoz_private.course305_word_answer(jsonb,integer),ustoz_private.course305_safe_pack(jsonb,boolean)
 from public,anon,authenticated;
