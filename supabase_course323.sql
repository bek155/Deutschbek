-- 323: four vocabulary views; v0 cards, v1 matching, v2 test. Old state/rewards remain.
CREATE OR REPLACE FUNCTION ustoz_private.course305_status(s jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare outp jsonb='{}'; k text; ok boolean; n integer=0; ready boolean;
begin
 foreach k in array array['words','grammar','exercises','reading','writing','speaking','final'] loop
  if k='words' then
   ok=not exists(select 1 from generate_series(0,2) i where s#>>array['passes','v'||i] is distinct from 'true');
  elsif k in ('writing','speaking') then ok=s#>>array['reviews',k,'status']='approved';
  else ok=s#>>array['passes',k]='true';end if;
  ok=coalesce(ok,false);outp=outp||jsonb_build_object(k,ok);if ok then n=n+1;end if;
 end loop;
 ready=not exists(select 1 from jsonb_each(outp) q(k1,v) where k1<>'final' and v<>'true'::jsonb);
 return jsonb_build_object('complete',outp,'count',n,'ready',ready,'done',ready and n=7);
end $function$
;

CREATE OR REPLACE FUNCTION ustoz_private.course319_words_finish(tid uuid, a uuid, gid uuid, p jsonb, s jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare idx int; v int; n int=jsonb_array_length(p->'words'); mark boolean; marks jsonb='[]'; item jsonb; wk text; st int; d date=(now() at time zone 'Asia/Tashkent')::date; days int[]=array[1,3,7,14,30]; score int=0;
begin
 if s#>>'{reviews,words,auto319}'='true' or s#>>'{reviews,words,status}'='approved' then return s;end if;
 if exists(select 1 from generate_series(0,2) i where s#>>array['passes','v'||i] is distinct from 'true') then return s;end if;
 for idx in 0..n-1 loop
  mark=true;
  for v in 1..2 loop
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
  p=p_data->'pack';if not coalesce(ustoz_private.course305_valid(p),false) then raise exception '7 bo‘limli vazifa tarkibi noto‘g‘ri';end if;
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
   if score<>total then s=jsonb_set(s,'{passes}',(coalesce(s->'passes','{}')-'v1'-'v2'));end if;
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
 if not exists(select 1 from generate_series(0,2) i where s#>>array['passes','v'||i] is distinct from 'true') and s#>>'{reviews,words,status}' is distinct from 'approved' then s=ustoz_private.course319_words_finish(tid,a,t.group_id,p,s);update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;end if;
 return jsonb_build_object('task',to_jsonb(t)-'pack','pack',ustoz_private.course305_safe_pack(p,ustoz_private.course305_status(s)->>'ready'='true'),'state',s,'status',ustoz_private.course305_status(s),'extra_count',jsonb_array_length(r.extra_words));end if;
 k=p_data->>'section';
 if p_action='request_review' then
  if k is null or k not in ('words','writing','speaking') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>>array['reviews',k,'status'] in ('pending','approved') then raise exception 'Allaqachon yuborilgan';end if;
  if k='words' then
   if exists(select 1 from generate_series(0,2) i where s#>>array['passes','v'||i] is distinct from 'true') then raise exception 'Kartochka, moslashtirish va testni bajaring';end if;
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
  if k is null or k not in ('v0','v1','v2','grammar','exercises','reading','final') then raise exception 'Noto‘g‘ri bo‘lim';end if;
  if s#>array['responses',k]=p_data->'answers' and s#>array['results',k] is not null then return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));end if;
  if k='final' and ustoz_private.course305_status(s)->>'ready'<>'true' then raise exception 'Avval 6 topshiriqni yakunlang';end if;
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
  if k like 'v%' and not exists(select 1 from generate_series(0,2) i where s#>>array['passes','v'||i] is distinct from 'true') then s=ustoz_private.course319_words_finish(tid,a,t.group_id,p,s);end if;
 else raise exception 'Noma’lum amal';end if;
 update ustoz_private.course305_students set state=s,updated_at=now() where task_id=tid and user_id=a;
 return jsonb_build_object('state',s,'status',ustoz_private.course305_status(s));
end $function$
;

CREATE OR REPLACE FUNCTION ustoz_private.course312_log()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 foreach k in array array['v1','v2','grammar','exercises','reading','final','words','writing','speaking'] loop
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
end $function$
;

CREATE OR REPLACE FUNCTION public.db_course312(p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    coalesce(round((avg((status->>'count')::numeric) filter(where not cancelled))*100/7),0) percent
   from rs
  )
  select jsonb_build_object('stats',(select to_jsonb(c) from counts c)||jsonb_build_object('pending',(select count(*) from queue)),
   'tasks',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (select t.*,(select count(*) from rs r where r.task_id=t.id) total,(select count(*) from rs r where r.task_id=t.id and r.status->>'done'='true') completed,(select count(*) from queue q where q.task_id=t.id) pending from tasks t order by t.created_at desc limit 500) x),'[]'),
   'queue',coalesce((select jsonb_agg(to_jsonb(x) order by x.submitted_at) from (select * from queue order by submitted_at nulls last limit 500) x),'[]'),
   'learners',coalesce((select jsonb_agg(to_jsonb(x) order by x.username,x.user_id) from (select user_id,username,count(*) total,count(*) filter(where status->>'done'='true') completed,round(avg((status->>'count')::numeric)*100/7) percent,count(*) filter(where due_on<d and status->>'done'<>'true') overdue,max(updated_at) last_seen from rs where not cancelled group by user_id,username) x),'[]')));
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
    where er.section not in ('listening','v3','v4','v5','v6') and t.group_id is not distinct from g and (sid is null or er.user_id=sid) and (tid is null or er.task_id=tid)
    order by er.last_error desc limit 500) x),'[]');
 elsif p_action='weekly' then
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.username,x.user_id) from
   (select q.user_id,pr.username,count(distinct q.day) active_days,count(distinct q.task_id) worked,count(distinct q.task_id) filter(where q.done) completed,sum(q.updates) updates,
      (select count(*) from ustoz_private.course312_errors er join ustoz_private.course305 t on t.id=er.task_id where er.section not in ('listening','v3','v4','v5','v6') and er.user_id=q.user_id and t.group_id is not distinct from g and (er.last_error at time zone 'Asia/Tashkent')::date>=d-6) errors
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
   if not coalesce(ustoz_private.course305_valid(p),false) or cardinality(ids)=0 then raise exception '7 bo‘limni to‘ldiring va o‘quvchilarni tanlang';end if;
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
end $function$
;
