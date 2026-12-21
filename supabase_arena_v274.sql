-- Arena 274: additive schema and authenticated endpoints.
alter table arena_private.rooms add column if not exists mode text not null default 'test';
alter table arena_private.rooms add column if not exists event_kind text;
alter table arena_private.rooms add column if not exists event_at timestamptz;
create unique index if not exists arena_event_slot_idx on arena_private.rooms(event_kind,event_at) where event_kind is not null;
alter table arena_private.members add column if not exists last_seen timestamptz not null default clock_timestamp();
alter table arena_private.questions add column if not exists kind text not null default 'test';
alter table arena_private.questions add column if not exists expected text;
alter table arena_private.questions add column if not exists audio text;
alter table arena_private.questions add column if not exists pairs jsonb;
alter table arena_private.questions add column if not exists solution text;
alter table arena_private.answers add column if not exists response text;
create table if not exists arena_private.grammar_bank(level text not null,topic text not null,prompt text not null,options text[] not null,primary key(level,topic,prompt));
alter table arena_private.grammar_bank enable row level security;
revoke all on arena_private.grammar_bank from public,anon,authenticated;
create table if not exists public.arena_signal(room uuid primary key references arena_private.rooms(id) on delete cascade,revision bigint not null default 0,changed_at timestamptz not null default clock_timestamp());
alter table public.arena_signal enable row level security;
revoke all on public.arena_signal from public,anon,authenticated;
grant select on public.arena_signal to authenticated;
create or replace function arena_private.can_watch(p_room uuid) returns boolean language sql stable security definer set search_path=pg_catalog,arena_private as $$
 select auth.uid() is not null and exists(select 1 from arena_private.members where room=p_room and uid=auth.uid() and left_at is null)
$$;
revoke all on function arena_private.can_watch(uuid) from public,anon;
grant execute on function arena_private.can_watch(uuid) to authenticated;
drop policy if exists arena_signal_member on public.arena_signal;
create policy arena_signal_member on public.arena_signal for select to authenticated using (arena_private.can_watch(room));
create or replace function arena_private.signal() returns trigger language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare r uuid;
begin
 if tg_table_name='rooms' then r:=new.id; else r:=new.room; end if;
 insert into public.arena_signal(room) values(r) on conflict(room) do update set revision=arena_signal.revision+1,changed_at=clock_timestamp();
 return new;
end $$;
revoke all on function arena_private.signal() from public,anon,authenticated;
drop trigger if exists arena_signal_room on arena_private.rooms;
create trigger arena_signal_room after insert or update of status,host,starts_at on arena_private.rooms for each row execute function arena_private.signal();
drop trigger if exists arena_signal_member on arena_private.members;
create trigger arena_signal_member after insert or update of left_at on arena_private.members for each row execute function arena_private.signal();
-- Only membership and lifecycle changes are published; answers and correct scores remain private.
do $$ begin if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='arena_signal') then alter publication supabase_realtime add table public.arena_signal; end if; end $$;
create or replace function arena_private.norm(v text) returns text language sql immutable set search_path=pg_catalog as $$ select lower(regexp_replace(btrim(coalesce(v,'')), '\s+',' ','g')) $$;
revoke all on function arena_private.norm(text) from public,anon,authenticated;
create or replace function arena_private.generate_room(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare r arena_private.rooms%rowtype; w record; v record; g record; opts text[]; i int; k text; p text; a text; aud text; expected text; sol text; pairs jsonb; used text[]:='{}'; used_g text[]:='{}'; rev boolean; modecycle text[]:=array['test','reverse','audio','write','article','match','grammar','cloze']; first_i int;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.status<>'lobby' then raise exception 'Xona boshlanmaydi'; end if;
 if (select count(*) from arena_private.members where room=r.id and left_at is null)<2 then raise exception 'Kamida 2 ishtirokchi kerak'; end if;
 if exists(select 1 from arena_private.members m where m.room=r.id and m.left_at is null and not arena_private.can_use(m.uid,r.level,r.topics)) then raise exception 'Dars ruxsati o‘zgargan'; end if;
 for i in 0..r.count-1 loop
   k:=case when r.mode='mixed' then modecycle[1+(i%cardinality(modecycle))] else r.mode end;
   p:=null;a:=null;aud:=null;expected:=null;sol:=null;pairs:=null;opts:=null;
   if k='grammar' then
     select * into g from arena_private.grammar_bank where level=r.level and topic=any(r.topics) and not (lower(prompt)=any(used_g)) order by random() limit 1;
     if found then p:=g.prompt;a:=g.options[1];select array_agg(x order by random()) into opts from unnest(g.options) x; used_g:=array_append(used_g,lower(p));
     elsif r.mode='mixed' then k:='test'; else raise exception 'Grammatik savollar yetarli emas';end if;
   end if;
   if k<>'grammar' then
     select de,uz into w from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) and (k not in ('article','cloze') or de~*'^(der|die|das) ') order by lower(de),uz) b order by random() limit 1;
     if not found and r.mode='mixed' then k:='test';select de,uz into w from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) order by lower(de),uz)b order by random() limit 1;end if;
     if not found then raise exception 'Takrorsiz savollar yetarli emas';end if;
     used:=array_append(used,lower(w.de)); rev:=k='reverse';
     if k='match' and r.mode='mixed' and (select count(distinct lower(de)) from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)))<=r.count-i-1 then k:='test';end if;
     if k='match' then
       select de,uz into v from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) and arena_private.norm(uz)<>arena_private.norm(w.uz) order by lower(de),uz)b order by random() limit 1;
       if not found then if r.mode='mixed' then k:='test';else raise exception 'Moslashtirish uchun so‘zlar yetarli emas';end if;
       else
        used:=array_append(used,lower(v.de));select array_agg(x order by random()) into opts from unnest(array[w.uz,v.uz]) x;
        pairs:=jsonb_build_array(w.de,v.de);p:='So‘zlarni tarjimasi bilan moslang';expected:= (array_position(opts,w.uz)-1)::text||','||(array_position(opts,v.uz)-1)::text;
        sol:=w.de||' — '||w.uz||'; '||v.de||' — '||v.uz;
       end if;
     end if;
     if k='write' then p:=w.uz;expected:=w.de;opts:='{}';sol:=w.de;
     elsif k in ('article','cloze') then p:=regexp_replace(w.de,'^\S+ ','');if k='cloze' then p:='___ '||p;end if; a:=lower(split_part(w.de,' ',1));opts:=array['der','die','das'];
     elsif k in ('test','reverse','audio') then
      p:=case when rev then w.uz when k='audio' then 'Audioni tinglang' else w.de end; a:=case when rev then w.de else w.uz end; if k='audio' then aud:=w.de;end if;
      -- Correct option is retained regardless of randomness.
      select array_agg(x order by random()) into opts from (select a x union all select x from (select x from (select distinct case when rev then de else uz end x from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and lower(de)<>lower(w.de) and arena_private.norm(case when rev then de else uz end)<>arena_private.norm(a)) d order by random() limit 3) b) z;
     end if;
   end if;
   if expected is null then if cardinality(opts)<2 or array_position(opts,a) is null then raise exception 'Variantlar yetarli emas';end if;sol:=a;end if;
   insert into arena_private.questions(room,idx,prompt,options,answer,kind,expected,audio,pairs,solution) values(r.id,i,p,opts,coalesce(array_position(opts,a)-1,-1),k,expected,aud,pairs,sol);
 end loop;
 update arena_private.rooms set status='running',starts_at=clock_timestamp()+interval '3 seconds' where id=r.id;
end $$;
revoke all on function arena_private.generate_room(uuid) from public,anon,authenticated;
create or replace function arena_private.arena_start(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.host<>u or r.status<>'lobby' or r.event_at is not null or r.created_at<now()-interval '1 hour' then raise exception 'Boshlashga ruxsat yo‘q';end if;
 perform arena_private.generate_room(p_room);
end $$;
create or replace function arena_private.arena_create_v2(p_level text,p_chapter int,p_topics text[],p_count int,p_seconds int,p_capacity int,p_public boolean,p_mode text) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare v jsonb; n int;
begin
 perform arena_private.me();
 if p_mode is null or p_mode not in ('mixed','test','reverse','audio','write','article','cloze','grammar','match') then raise exception 'Savol turi noto‘g‘ri';end if;
 if p_mode='grammar' then select count(distinct lower(prompt)) into n from arena_private.grammar_bank where level=p_level and topic=any(p_topics);
 elsif p_mode in ('article','cloze') then select count(distinct lower(de)) into n from arena_private.bank where level=p_level and chapter=p_chapter and topic=any(p_topics) and de~*'^(der|die|das) ';
 elsif p_mode='match' then select count(distinct lower(de))/2 into n from arena_private.bank where level=p_level and chapter=p_chapter and topic=any(p_topics);
 else n:=p_count; end if;
 if n<p_count then raise exception 'Bu turdagi mavjud savollar: %',n;end if;
 v:=arena_private.arena_create(p_level,p_chapter,p_topics,p_count,p_seconds,p_capacity,p_public);
 update arena_private.rooms set mode=p_mode where id=(v->>'id')::uuid;
 return v;
end $$;
create or replace function arena_private.submit(p_room uuid,p_index integer,p_choice integer,p_response text) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; q arena_private.questions%rowtype; age_ms bigint; ms int; good boolean; pts int;
begin
 select * into r from arena_private.rooms where id=p_room for share;
 if not found or r.status<>'running' or not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q';end if;
 age_ms:=floor(extract(epoch from clock_timestamp()-r.starts_at)*1000);
 if age_ms<0 or age_ms>=r.count*r.seconds*1000 or p_index is distinct from (age_ms/(r.seconds*1000))::int then raise exception 'Savol vaqti tugagan';end if;
 select * into q from arena_private.questions where room=p_room and idx=p_index;
 if not found then raise exception 'Savol topilmadi';end if;
 if q.kind in ('write','match') then
  if p_response is null or length(p_response)>500 then raise exception 'Javob noto‘g‘ri';end if;
  good:=arena_private.norm(p_response)=arena_private.norm(q.expected);
 else
  if p_choice is null or p_choice<0 or p_choice>=cardinality(q.options) then raise exception 'Javob noto‘g‘ri'; end if;good:=p_choice=q.answer;
 end if;
 ms:=(age_ms%(r.seconds*1000))::int;pts:=case when good then greatest(1,round(50*(1-ms::numeric/(r.seconds*1000)))::int) else 0 end;
 insert into arena_private.answers(room,uid,idx,choice,score,elapsed_ms,correct,response) values(p_room,u,p_index,coalesce(p_choice,-1),pts,ms,good,left(p_response,500)) on conflict do nothing;
end $$;
revoke all on function arena_private.submit(uuid,integer,integer,text) from public,anon,authenticated;
create or replace function arena_private.arena_answer(p_room uuid,p_index int,p_answer int) returns void language sql security definer set search_path=pg_catalog,arena_private as $$ select arena_private.submit(p_room,p_index,p_answer,null) $$;
create or replace function arena_private.arena_answer_text(p_room uuid,p_index int,p_response text) returns void language sql security definer set search_path=pg_catalog,arena_private as $$ select arena_private.submit(p_room,p_index,null,p_response) $$;

create or replace function arena_private.arena_state(p_room uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; q arena_private.questions%rowtype; v_idx int:=-1; age_ms bigint; rem int:=0; members jsonb; results jsonb; mistakes jsonb;
begin
 if not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q'; end if;
 select * into r from arena_private.rooms where id=p_room;
 if r.status='running' and clock_timestamp()>=r.starts_at+make_interval(secs=>r.count*r.seconds) then perform arena_private.finish(p_room);select * into r from arena_private.rooms where id=p_room;end if;
 update arena_private.members set last_seen=clock_timestamp() where room=p_room and uid=u and last_seen<clock_timestamp()-interval '12 seconds';
 if r.status='lobby' and r.event_at is null and r.host<>u and exists(select 1 from arena_private.members where room=r.id and uid=r.host and (left_at is not null or last_seen<clock_timestamp()-interval '90 seconds')) then update arena_private.rooms set host=u where id=r.id and host=r.host and status='lobby';select * into r from arena_private.rooms where id=p_room;end if;
 if r.status='lobby' and r.event_at is null and r.created_at<now()-interval '1 hour' then update arena_private.rooms set status='cancelled' where id=p_room; r.status:='cancelled'; end if;
 if r.status='running' then
 age_ms:=floor(extract(epoch from clock_timestamp()-r.starts_at)*1000);
 if age_ms>=0 then v_idx:=least(r.count-1,(age_ms/(r.seconds*1000))::int);rem:=r.seconds*1000-(age_ms%(r.seconds*1000))::int; select * into q from arena_private.questions where room=r.id and arena_private.questions.idx=v_idx;
 else rem:=-age_ms; end if;
 elsif r.status='finished' then v_idx:=r.count; end if;
 select coalesce(jsonb_agg(to_jsonb(z) order by z.score desc,z.name),'[]'::jsonb) into members from (
 select m.name,coalesce(sum(a.score),0) score from arena_private.members m left join arena_private.answers a on a.room=m.room and a.uid=m.uid and a.idx<v_idx where m.room=r.id and (r.status<>'lobby' or m.left_at is null) group by m.uid,m.name)z;
 if r.status='finished' then
 select coalesce(jsonb_agg(jsonb_build_object('name',x.name,'score',x.score,'correct',x.correct,'wrong',x.wrong,'avg_ms',x.avg_ms) order by x.score desc,x.name),'[]') into results from arena_private.results x where x.room=r.id;
 select coalesce(jsonb_agg(jsonb_build_object('prompt',z.prompt,'answer',coalesce(z.solution,z.options[z.answer+1])) order by z.idx),'[]') into mistakes from arena_private.questions z left join arena_private.answers a on a.room=z.room and a.idx=z.idx and a.uid=u where z.room=r.id and not coalesce(a.correct,false);
 end if;
 return jsonb_build_object('status',r.status,'code',r.code,'host',r.host=u and r.event_at is null,'index',v_idx,'count',r.count,'remaining_ms',rem,'event_at',r.event_at,'event_kind',r.event_kind,'mode',r.mode,
 'members',members,'answered',exists(select 1 from arena_private.answers a where a.room=r.id and a.uid=u and a.idx=v_idx),
 'question',case when r.status='running' and v_idx>=0 then jsonb_build_object('prompt',q.prompt,'options',q.options,'kind',q.kind,'audio',q.audio,'pairs',q.pairs) else null end,'results',results,'mistakes',mistakes);
end $$;
create or replace function arena_private.arena_join(p_code text) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype;
begin
 select * into r from arena_private.rooms where code=p_code for update;
 if not found then raise exception 'Xona topilmadi'; end if;
 if exists(select 1 from arena_private.members where room=r.id and uid=u and left_at is null) then return jsonb_build_object('id',r.id,'code',r.code); end if;
 if r.status<>'lobby' or (r.event_at is null and r.created_at<now()-interval '1 hour') or (r.event_at is not null and r.event_at<=clock_timestamp()) then raise exception 'Xona yopilgan'; end if;
 if not arena_private.can_use(u,r.level,r.topics) then raise exception 'Tanlangan darslar ochilmagan'; end if;
 if (select count(*) from arena_private.members where room=r.id and left_at is null)>=r.capacity then raise exception 'Xona to‘lgan'; end if;
 insert into arena_private.members(room,uid,name) values(r.id,u,coalesce((select left(username,80) from public.profiles where id=u),'Ishtirokchi'))
 on conflict(room,uid) do update set left_at=null,last_seen=clock_timestamp();
 return jsonb_build_object('id',r.id,'code',r.code);
end $$;
create or replace function arena_private.arena_leave(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; nxt uuid;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q'; end if;
 update arena_private.members set left_at=clock_timestamp() where room=p_room and uid=u and left_at is null;
 if r.status='lobby' and r.event_at is null and r.host=u then
 select uid into nxt from arena_private.members where room=p_room and left_at is null order by joined_at limit 1;
 if nxt is null then update arena_private.rooms set status='cancelled' where id=p_room; else update arena_private.rooms set host=nxt where id=p_room; end if;
 end if;
end $$;
create or replace function arena_private.arena_list() returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
begin perform arena_private.me();
 return coalesce((select jsonb_agg(to_jsonb(x)) from (select r.code,r.level,r.capacity,r.mode,r.event_at,(select count(*) from arena_private.members m where m.room=r.id and m.left_at is null) members from arena_private.rooms r where r.is_public and r.status='lobby' and ((r.event_at is null and r.created_at>now()-interval '1 hour') or r.event_at>clock_timestamp()) order by r.created_at desc limit 50)x),'[]'::jsonb);
end $$;

create or replace function arena_private.arena_event(p_kind text) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); local_now timestamp:=clock_timestamp() at time zone 'Asia/Tashkent'; slot timestamp; ts timestamptz; r arena_private.rooms%rowtype; topics text[];
begin
 if p_kind='daily' then slot:=date_trunc('day',local_now)+interval '19 hours';if slot<=local_now then slot:=slot+interval '1 day';end if;
 elsif p_kind='weekly' then slot:=date_trunc('week',local_now)+interval '6 days 20 hours';if slot<=local_now then slot:=slot+interval '7 days';end if;
 else raise exception 'Musobaqa turi noto‘g‘ri';end if;
 ts:=slot at time zone 'Asia/Tashkent';
 perform pg_advisory_xact_lock(hashtextextended(p_kind||ts::text,274));
 select * into r from arena_private.rooms where event_kind=p_kind and event_at=ts for update;
 if not found then
  select array_agg(distinct topic) into topics from arena_private.bank where level='Asaka' and chapter=1;
  insert into arena_private.rooms(host,level,chapter,topics,count,seconds,capacity,is_public,mode,event_kind,event_at) values(u,'Asaka',1,topics,case when p_kind='daily' then 20 else 30 end,15,50,true,'mixed',p_kind,ts) returning * into r;
 end if;
 return arena_private.arena_join(r.code);
end $$;
create or replace function arena_private.arena_resume() returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me();
begin return coalesce((select jsonb_build_object('id',r.id,'code',r.code,'status',r.status) from arena_private.members m join arena_private.rooms r on r.id=m.room where m.uid=u and m.left_at is null and r.status in ('lobby','running') order by (r.status='running') desc,m.joined_at desc limit 1),'null'::jsonb);end $$;
create index if not exists arena_members_resume_idx on arena_private.members(uid,joined_at desc) where left_at is null;
create or replace function arena_private.sweep() returns integer language plpgsql set search_path=pg_catalog,arena_private as $$
declare v_id uuid; n int:=0;
begin
 for v_id in select id from arena_private.rooms where status='lobby' and event_at is not null and event_at<=clock_timestamp() order by event_at limit 100 for update skip locked loop
  if (select count(*) from arena_private.members where room=v_id and left_at is null)>=2 and (select event_at from arena_private.rooms where id=v_id)>clock_timestamp()-interval '2 minutes' then
   begin perform arena_private.generate_room(v_id); exception when others then update arena_private.rooms set status='cancelled' where id=v_id; end;
  else update arena_private.rooms set status='cancelled' where id=v_id;end if;
 end loop;
 for v_id in select id from arena_private.rooms where status='running' and starts_at+make_interval(secs=>count*seconds)<=clock_timestamp() order by starts_at limit 100 for update skip locked loop
  perform arena_private.finish(v_id); n:=n+1;
 end loop;
 update arena_private.rooms set status='cancelled' where status='lobby' and event_at is null and created_at<clock_timestamp()-interval '1 hour';
 return n;
end $$;
revoke all on function arena_private.sweep() from public,anon,authenticated;
select cron.schedule('deutschbek_arena_finalize_v273','10 seconds','select arena_private.sweep()');

revoke all on function arena_private.arena_create_v2(text,integer,text[],integer,integer,integer,boolean,text) from public,anon;
grant execute on function arena_private.arena_create_v2(text,integer,text[],integer,integer,integer,boolean,text) to authenticated;
create or replace function public.arena_create_v2(p_level text,p_chapter int,p_topics text[],p_count int,p_seconds int,p_capacity int,p_public boolean,p_mode text) returns jsonb language sql security invoker set search_path=pg_catalog as $$ select arena_private.arena_create_v2(p_level,p_chapter,p_topics,p_count,p_seconds,p_capacity,p_public,p_mode) $$;
revoke all on function public.arena_create_v2(text,integer,text[],integer,integer,integer,boolean,text) from public,anon;
grant execute on function public.arena_create_v2(text,integer,text[],integer,integer,integer,boolean,text) to authenticated;
revoke all on function arena_private.arena_answer_text(uuid,integer,text) from public,anon;
grant execute on function arena_private.arena_answer_text(uuid,integer,text) to authenticated;
create or replace function public.arena_answer_text(p_room uuid,p_index int,p_response text) returns void language sql security invoker set search_path=pg_catalog as $$ select arena_private.arena_answer_text(p_room,p_index,p_response) $$;
revoke all on function public.arena_answer_text(uuid,integer,text) from public,anon;
grant execute on function public.arena_answer_text(uuid,integer,text) to authenticated;
revoke all on function arena_private.arena_event(text) from public,anon;
grant execute on function arena_private.arena_event(text) to authenticated;
create or replace function public.arena_event(p_kind text) returns jsonb language sql security invoker set search_path=pg_catalog as $$ select arena_private.arena_event(p_kind) $$;
revoke all on function public.arena_event(text) from public,anon;
grant execute on function public.arena_event(text) to authenticated;
revoke all on function arena_private.arena_resume() from public,anon;
grant execute on function arena_private.arena_resume() to authenticated;
create or replace function public.arena_resume() returns jsonb language sql security invoker set search_path=pg_catalog as $$ select arena_private.arena_resume() $$;
revoke all on function public.arena_resume() from public,anon;
grant execute on function public.arena_resume() to authenticated;
