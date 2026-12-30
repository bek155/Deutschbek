-- 319: deterministic grading, no AI service or third-party audio processing.
create table if not exists ustoz_private.course319_audio(
 task_id uuid not null, user_id uuid not null, slot int not null check(slot between 0 and 4),
 mime text not null check(mime in ('audio/webm','audio/ogg','audio/mp4','audio/wav','audio/mpeg')),
 payload bytea not null check(octet_length(payload) between 1 and 524288),
 updated_at timestamptz not null default now(),
 primary key(task_id,user_id,slot),
 foreign key(task_id,user_id) references ustoz_private.course305_students(task_id,user_id) on delete cascade
);
alter table ustoz_private.course319_audio enable row level security;
revoke all on ustoz_private.course319_audio from public,anon,authenticated;
create or replace function ustoz_private.course319_words_finish(tid uuid,a uuid,gid uuid,p jsonb,s jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare idx int; v int; n int=jsonb_array_length(p->'words'); mark boolean; marks jsonb='[]'; item jsonb; wk text; st int; d date=(now() at time zone 'Asia/Tashkent')::date; days int[]=array[1,3,7,14,30]; score int=0;
begin
 if s#>>'{reviews,words,auto319}'='true' or s#>>'{reviews,words,status}'='approved' then return s;end if;
 if exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true') then return s;end if;
 for idx in 0..n-1 loop
  mark=true;
  for v in 1..6 loop
   if (s#>array['results','v'||v,'correct',idx::text]) is distinct from 'true'::jsonb then mark=false;end if;
  end loop;
  marks=marks||jsonb_build_array(mark);if mark then score=score+1;end if;
  item=p->'words'->idx;wk=ustoz_private.course305_key(item);
  if gid is null then
   select coalesce(max(step),0) into st from ustoz_private.admin_course305_words where user_id=a and word_key=wk;
   if mark and exists(select 1 from ustoz_private.admin_course305_words where user_id=a and word_key=wk and (due_on is null or due_on>d)) then continue;end if;
   st=case when mark then least(st+1,6) else 0 end;
   insert into ustoz_private.admin_course305_words(user_id,word_key,word,step,due_on) values(a,wk,item,st,case when st=0 then d when st=6 then null else d+days[st] end)
   on conflict(user_id,word_key) do update set word=excluded.word,step=excluded.step,due_on=excluded.due_on;
  else
   select coalesce(max(step),0) into st from ustoz_private.course305_words where group_id=gid and user_id=a and word_key=wk;
   if mark and exists(select 1 from ustoz_private.course305_words where group_id=gid and user_id=a and word_key=wk and (due_on is null or due_on>d)) then continue;end if;
   st=case when mark then least(st+1,6) else 0 end;
   insert into ustoz_private.course305_words(group_id,user_id,word_key,word,step,due_on) values(gid,a,wk,item,st,case when st=0 then d when st=6 then null else d+days[st] end)
   on conflict(group_id,user_id,word_key) do update set word=excluded.word,step=excluded.step,due_on=excluded.due_on;
  end if;
 end loop;
 return jsonb_set(s,'{reviews,words}',jsonb_build_object('status','approved','auto319',true,'marks',marks,'score',score,'total',n,'reviewed_at',now()),true);
end $$;
revoke all on function ustoz_private.course319_words_finish(uuid,uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
create or replace function public.course319_voice(p_action text,p_task uuid,p_slot int,p_mime text default null,p_audio text default null,p_student uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid=auth.uid(); t ustoz_private.course305%rowtype; r ustoz_private.course305_students%rowtype; who uuid; audio ustoz_private.course319_audio%rowtype; raw bytea; 
begin
 if a is null or p_slot is null or p_slot not between 0 and 4 then raise insufficient_privilege;end if;
 select * into t from ustoz_private.course305 where id=p_task;
 if not found then raise insufficient_privilege;end if;
 who=coalesce(p_student,a);
 if who<>a then
  if p_action<>'get' or (t.group_id is null and not public.chat_is_admin()) or (t.group_id is not null and not ustoz_private.manage_group(a,t.group_id)) then raise insufficient_privilege;end if;
 elsif t.cancelled or (t.group_id is not null and not exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=a)) then raise insufficient_privilege;end if;
 select * into r from ustoz_private.course305_students where task_id=p_task and user_id=who for update;
 if not found or p_slot>=jsonb_array_length(t.pack->'speaking') then raise insufficient_privilege;end if;
 if p_action='put' then
  if who<>a or t.cancelled or r.state#>>'{reviews,speaking,status}' in ('pending','approved') then raise insufficient_privilege;end if;
  if p_mime is null or p_mime not in ('audio/webm','audio/ogg','audio/mp4','audio/wav','audio/mpeg') or p_audio is null or length(p_audio)>699052 then raise exception 'Ovoz formati yoki hajmi noto‘g‘ri';end if;
  raw=decode(p_audio,'base64');
  if octet_length(raw) not between 1 and 524288 then raise exception 'Ovoz hajmi noto‘g‘ri';end if;
  insert into ustoz_private.course319_audio(task_id,user_id,slot,mime,payload) values(p_task,a,p_slot,p_mime,raw)
  on conflict(task_id,user_id,slot) do update set mime=excluded.mime,payload=excluded.payload,updated_at=now();
  return jsonb_build_object('saved',true);
 elsif p_action='get' then
  if who<>a and r.state#>>'{reviews,speaking,mode}' is distinct from 'audio' then raise insufficient_privilege;end if;
  select * into audio from ustoz_private.course319_audio where task_id=p_task and user_id=who and slot=p_slot;
  if not found then return '{}'::jsonb;end if;
  return jsonb_build_object('mime',audio.mime,'audio',replace(encode(audio.payload,'base64'),chr(10),''));
 end if;
 raise exception 'Noma’lum amal';
end $$;
revoke all on function public.course319_voice(text,uuid,int,text,text,uuid) from public,anon,authenticated;
grant execute on function public.course319_voice(text,uuid,int,text,text,uuid) to authenticated;

CREATE OR REPLACE FUNCTION ustoz_private.course305_status(s jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare outp jsonb='{}'; k text; ok boolean; n integer=0; ready boolean;
begin
 foreach k in array array['words','grammar','exercises','reading','listening','writing','speaking','final'] loop
  if k='words' then
   ok=not exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true');
  elsif k in ('writing','speaking') then ok=s#>>array['reviews',k,'status']='approved';
  else ok=s#>>array['passes',k]='true';end if;
  ok=coalesce(ok,false);outp=outp||jsonb_build_object(k,ok);if ok then n=n+1;end if;
 end loop;
 ready=not exists(select 1 from jsonb_each(outp) q(k1,v) where k1<>'final' and v<>'true'::jsonb);
 return jsonb_build_object('complete',outp,'count',n,'ready',ready,'done',ready and n=8);
end $function$
;

CREATE OR REPLACE FUNCTION public.ustoz_course305(p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 a uuid=auth.uid(); gid uuid; tid uuid; sid uuid; u uuid; t ustoz_private.course305%rowtype; r ustoz_private.course305_students%rowtype;
 p jsonb; s jsonb; k text; ans jsonb; rubric jsonb; band jsonb; marks jsonb; good jsonb='[]'; item jsonb; extra jsonb; idx integer; stage integer; total integer; score integer=0; eligible integer=0; reward_delta integer=0; pass boolean; expected text; actual text; rev jsonb; st integer; wk text; n integer; days integer[]:=array[1,3,7,14,30];
begin
 if a is null then raise insufficient_privilege;end if;
 if length(p_data::text)>300000 then raise exception 'Ma’lumot juda katta';end if;
 gid=nullif(p_data->>'group','')::uuid;tid=nullif(p_data->>'task','')::uuid;sid=nullif(p_data->>'student','')::uuid;
 if p_action='admin_roster' then
  if not public.chat_is_admin() then raise insufficient_privilege;end if;
  n=coalesce((p_data->>'offset')::int,0);
  if n<0 or n>10000 then raise exception 'Noto‘g‘ri sahifa';end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'username',x.username) order by x.username,x.id)
   from (select pr.id,pr.username from public.profiles pr join auth.users au on au.id=pr.id order by pr.username,pr.id limit 500 offset n) x),'[]');
 elsif p_action='teacher_list' then
  if (gid is null and not public.chat_is_admin()) or (gid is not null and not ustoz_private.manage_group(a,gid)) then raise insufficient_privilege;end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'level',x.level,'lesson_no',x.lesson_no,'due_on',x.due_on,'cancelled',x.cancelled,
   'total',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id),
   'completed',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id and ustoz_private.course305_status(z.state)->>'done'='true'),
   'pending',(select count(*) from ustoz_private.course305_students z where z.task_id=x.id and exists(select 1 from jsonb_each(coalesce(z.state->'reviews','{}')) j where j.value->>'status'='pending'))) order by x.lesson_no,x.created_at)
   from ustoz_private.course305 x where x.group_id is not distinct from gid),'[]');
 elsif p_action='student_list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'level',x.level,'lesson_no',x.lesson_no,'group_name',coalesce(g.name,'Admin'),'due_on',x.due_on,'status',ustoz_private.course305_status(z.state)) order by x.lesson_no,x.created_at)
  from ustoz_private.course305_students z join ustoz_private.course305 x on x.id=z.task_id left join ustoz_private.groups g on g.id=x.group_id
  where z.user_id=a and not x.cancelled and (x.group_id is null or exists(select 1 from ustoz_private.members m where m.group_id=x.group_id and m.user_id=a))),'[]');
 elsif p_action='send' then
  if (gid is null and not public.chat_is_admin()) or (gid is not null and not ustoz_private.manage_group(a,gid)) then raise insufficient_privilege;end if;
  p=p_data->'pack';if not coalesce(ustoz_private.course305_valid(p),false) then raise exception '8 bo‘limli vazifa tarkibi noto‘g‘ri';end if;
  if jsonb_typeof(p_data->'users') is distinct from 'array' or jsonb_array_length(p_data->'users') not between 1 and 500 then raise exception 'O‘quvchilarni tanlang';end if;
  if gid is null then
   if exists(select 1 from jsonb_array_elements_text(p_data->'users') j where not exists(select 1 from public.profiles pr join auth.users au on au.id=pr.id where pr.id=j.value::uuid)) then raise insufficient_privilege;end if;
   if nullif(p_data->>'due_on','')::date<(now() at time zone 'Asia/Tashkent')::date then raise exception 'Muddati o‘tgan sanani tanlamang';end if;
  else
   if exists(select 1 from jsonb_array_elements_text(p_data->'users') j where not exists(select 1 from ustoz_private.members m where m.group_id=gid and m.user_id=j.value::uuid)) then raise insufficient_privilege;end if;
  end if;
  insert into ustoz_private.course305(group_id,title,level,lesson_no,due_on,pack)
   values(gid,trim(p_data->>'title'),p_data->>'level',(p_data->>'lesson_no')::int,nullif(p_data->>'due_on','')::date,p) returning id into tid;
  for u in select distinct value::uuid from jsonb_array_elements_text(p_data->'users') loop
   if gid is null then
   select coalesce(jsonb_agg(w.word order by w.due_on,w.word_key),'[]') into extra
   from (select word,due_on,word_key from ustoz_private.admin_course305_words w0 where w0.user_id=u and w0.due_on<=(now() at time zone 'Asia/Tashkent')::date
     and not exists(select 1 from jsonb_array_elements(p->'words') q where ustoz_private.course305_key(q.value)=w0.word_key) order by due_on,word_key limit 100) w;
   else
   select coalesce(jsonb_agg(w.word order by w.due_on,w.word_key),'[]') into extra
   from (select word,due_on,word_key from ustoz_private.course305_words w0 where w0.group_id=gid and w0.user_id=u and w0.due_on<=(now() at time zone 'Asia/Tashkent')::date
     and not exists(select 1 from jsonb_array_elements(p->'words') q where ustoz_private.course305_key(q.value)=w0.word_key) order by due_on,word_key limit 100) w;
   end if;
   insert into ustoz_private.course305_students(task_id,user_id,extra_words) values(tid,u,extra);
  end loop;
  return jsonb_build_object('id',tid);
 end if;
 select * into t from ustoz_private.course305 where id=tid;
 if not found then raise insufficient_privilege;end if;
 if p_action in ('teacher_detail','cancel','review') then
  if (t.group_id is null and not public.chat_is_admin()) or (t.group_id is not null and not ustoz_private.manage_group(a,t.group_id)) then raise insufficient_privilege;end if;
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
  if k='writing' and p_data ? 'rubrics' then
   rubric=p_data->'rubrics';
   if jsonb_typeof(rubric) is distinct from 'array' or jsonb_array_length(rubric)<>2 then raise exception 'Ikkala yozma ishni baholang';end if;
   marks='[]';score=0;total=200;
   for band in select value from jsonb_array_elements(rubric) loop
    if jsonb_typeof(band) is distinct from 'object' or not (band ?& array['content','grammar','vocab','structure']) or
     jsonb_typeof(band->'content') is distinct from 'number' or jsonb_typeof(band->'grammar') is distinct from 'number' or jsonb_typeof(band->'vocab') is distinct from 'number' or jsonb_typeof(band->'structure') is distinct from 'number' or
     (band->>'content') !~ '^[0-9]+$' or (band->>'grammar') !~ '^[0-9]+$' or (band->>'vocab') !~ '^[0-9]+$' or (band->>'structure') !~ '^[0-9]+$' or
     (band->>'content')::numeric not between 0 and 40 or (band->>'grammar')::numeric not between 0 and 30 or (band->>'vocab')::numeric not between 0 and 20 or (band->>'structure')::numeric not between 0 and 10 then raise exception 'Baholash mezonlari noto‘g‘ri';end if;
    n=(band->>'content')::int+(band->>'grammar')::int+(band->>'vocab')::int+(band->>'structure')::int;score=score+n;marks=marks||jsonb_build_array(n>=70);
   end loop;
   if length(coalesce(p_data->>'feedback',''))>10000 then raise exception 'Izoh juda uzun';end if;
   rev=jsonb_build_object('status',case when score>=140 then 'approved' else 'returned' end,'marks',marks,'score',score,'total',total,'rubrics',rubric,'feedback',coalesce(p_data->>'feedback',''),'reviewed_at',now());
   s=jsonb_set(s,array['reviews',k],rev,true);
   update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=sid;return ustoz_private.course305_status(s);
  end if;
  marks=p_data->'marks';total=jsonb_array_length(p->k);
  if jsonb_typeof(marks) is distinct from 'array' or jsonb_array_length(marks)<>total or exists(select 1 from jsonb_array_elements(marks) j where jsonb_typeof(j.value)<>'boolean') then raise exception 'Barcha bandni belgilang';end if;
  if length(coalesce(p_data->>'feedback',''))>10000 then raise exception 'Izoh juda uzun';end if;
  score=(select count(*) from jsonb_array_elements(marks) j where j.value='true'::jsonb);
  rev=jsonb_build_object('status',case when (k='speaking' and score*10>=total*7) or (k<>'speaking' and score=total) then 'approved' else 'returned' end,'marks',marks,'score',score,'total',total,'feedback',coalesce(p_data->>'feedback',''),'reviewed_at',now(),'mode',s#>>array['reviews',k,'mode']);
  s=jsonb_set(s,array['reviews',k],rev,true);
  if k='words' then
   for idx in 0..total-1 loop
    item=p->'words'->idx;wk=ustoz_private.course305_key(item);
    if t.group_id is null then
    select coalesce(max(step),0) into st from ustoz_private.admin_course305_words where user_id=sid and word_key=wk;
    if marks->idx='true'::jsonb then
     if exists(select 1 from ustoz_private.admin_course305_words where user_id=sid and word_key=wk and (due_on is null or due_on>(now() at time zone 'Asia/Tashkent')::date)) then continue;end if;
     st=least(st+1,6);
    else st=0;end if;
    insert into ustoz_private.admin_course305_words(user_id,word_key,word,step,due_on)
    values(sid,wk,item,st,case when st=0 then (now() at time zone 'Asia/Tashkent')::date when st=6 then null else (now() at time zone 'Asia/Tashkent')::date+days[st] end)
    on conflict(user_id,word_key) do update set word=excluded.word,step=excluded.step,due_on=excluded.due_on;
    else
    select coalesce(max(step),0) into st from ustoz_private.course305_words where group_id=t.group_id and user_id=sid and word_key=wk;
    if marks->idx='true'::jsonb then
     if exists(select 1 from ustoz_private.course305_words where group_id=t.group_id and user_id=sid and word_key=wk and (due_on is null or due_on>(now() at time zone 'Asia/Tashkent')::date)) then continue;end if;
     st=least(st+1,6);
    else st=0;end if;
    insert into ustoz_private.course305_words(group_id,user_id,word_key,word,step,due_on)
    values(t.group_id,sid,wk,item,st,case when st=0 then (now() at time zone 'Asia/Tashkent')::date when st=6 then null else (now() at time zone 'Asia/Tashkent')::date+days[st] end)
    on conflict(group_id,user_id,word_key) do update set word=excluded.word,step=excluded.step,due_on=excluded.due_on;
    end if;
   end loop;
   if score<>total then s=jsonb_set(s,'{passes}',(coalesce(s->'passes','{}')-'v3'-'v5'-'v6'));end if;
  end if;
  update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=sid;return ustoz_private.course305_status(s);
 end if;
 -- Student calls: recipient and current group membership are both necessary.
 if t.cancelled or (t.group_id is not null and not exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=a)) then raise insufficient_privilege;end if;
 select * into r from ustoz_private.course305_students where task_id=tid and user_id=a for update;
 if not found then raise insufficient_privilege;end if;
 p=jsonb_set(t.pack,'{words}',t.pack->'words'||r.extra_words);s=r.state;
 s=s||jsonb_build_object('passes',coalesce(s->'passes','{}'),'reviews',coalesce(s->'reviews','{}'),'results',coalesce(s->'results','{}'),'responses',coalesce(s->'responses','{}'));
 if p_action='student_detail' then
 if not exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true') and s#>>'{reviews,words,status}' is distinct from 'approved' then s=ustoz_private.course319_words_finish(tid,a,t.group_id,p,s);update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;end if;
 return jsonb_build_object('task',to_jsonb(t)-'pack','pack',ustoz_private.course305_safe_pack(p,ustoz_private.course305_status(s)->>'ready'='true'),'state',s,'status',ustoz_private.course305_status(s),'extra_count',jsonb_array_length(r.extra_words));end if;
 k=p_data->>'section';
 if p_action='request_review' then
  if k is null or k not in ('words','writing','speaking') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>>array['reviews',k,'status'] in ('pending','approved') then raise exception 'Allaqachon yuborilgan';end if;
  if k='words' then
   if exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true') then raise exception 'Lug‘atning 7 mashqini bajaring';end if;
   s=ustoz_private.course319_words_finish(tid,a,t.group_id,p,s);
   update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;
   return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));
  end if;
  if k='writing' then
   ans=p_data->'answers';if jsonb_typeof(ans) is distinct from 'array' or jsonb_array_length(ans)<>2 or exists(select 1 from jsonb_array_elements(ans) x where jsonb_typeof(x.value)<>'string' or length(trim(x.value#>>'{}')) not between 1 and 10000) then raise exception 'Ikkala yozma ishni yozing';end if;
   s=jsonb_set(s,'{responses,writing}',ans,true);
  end if;
  if k='speaking' and p_data->>'mode'='audio' and (select count(*) from ustoz_private.course319_audio where task_id=tid and user_id=a)<>jsonb_array_length(p->'speaking') then raise exception 'Barcha ovozli javoblarni yuklang';end if;
  s=jsonb_set(s,array['reviews',k],jsonb_build_object('status','pending','submitted_at',now(),'mode',case when k='speaking' and p_data->>'mode'='audio' then 'audio' else 'manual' end),true);
 elsif p_action='submit' then
  if k is null or k not in ('v0','v1','v2','v3','v4','v5','v6','grammar','exercises','reading','listening','final') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>array['responses',k]=p_data->'answers' and s#>array['results',k] is not null then return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));end if;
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
   if k='v4' and coalesce(expected,'')='' then pass=true;else eligible=eligible+1;pass=ustoz_private.course305_norm(actual)=ustoz_private.course305_norm(expected);if pass then score=score+1;end if;end if;good=good||jsonb_build_array(pass);
  end loop;
  pass=case when k='v0' then score=total else score::bigint*10>=eligible::bigint*7 end;
  if k<>'v0' then reward_delta=ustoz_private.course316_credit(a,tid,k,p,good);end if;
  s=jsonb_set(s,array['passes',k],to_jsonb(pass),true);
  s=jsonb_set(s,array['results',k],jsonb_build_object('score',score,'total',eligible,'correct',good,'tokens',reward_delta,'attempts',coalesce((s#>>array['results',k,'attempts'])::int,0)+1,'first_score',coalesce((s#>>array['results',k,'first_score'])::int,(s#>>array['results',k,'score'])::int,score),'best_score',greatest(score,coalesce((s#>>array['results',k,'best_score'])::int,(s#>>array['results',k,'score'])::int,score)),'latest_score',score),true);
  s=jsonb_set(s,array['responses',k],ans,true);
  if k like 'v%' and not exists(select 1 from generate_series(0,6) i where s#>>array['passes','v'||i] is distinct from 'true') then s=ustoz_private.course319_words_finish(tid,a,t.group_id,p,s);end if;
 else raise exception 'Noma’lum amal';end if;
 update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;
 return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));
end $function$
;
