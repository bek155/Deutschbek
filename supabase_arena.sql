-- Deutschbek Arena 273. Additive migration. Run as project DB owner in SQL Editor.
begin;
create schema if not exists arena_private;
revoke all on schema arena_private from public, anon, authenticated;
create table if not exists arena_private.bank(
 level text not null, chapter integer not null, topic text not null, de text not null, uz text not null,
 primary key(level,chapter,topic,de,uz)
);
create table if not exists arena_private.rooms(
 id uuid primary key default gen_random_uuid(), code text not null unique default replace(gen_random_uuid()::text,'-',''),
 host uuid not null, level text not null, chapter integer not null, topics text[] not null,
 count integer not null check(count in (10,15,20,30,50)), seconds integer not null check(seconds in (10,15,20,30)),
 capacity integer not null check(capacity between 2 and 50), is_public boolean not null,
 status text not null default 'lobby' check(status in ('lobby','running','finished','cancelled')),
 created_at timestamptz not null default clock_timestamp(), starts_at timestamptz, finished_at timestamptz
);
create table if not exists arena_private.members(
 room uuid references arena_private.rooms on delete cascade, uid uuid not null, name text not null,
 joined_at timestamptz not null default clock_timestamp(), left_at timestamptz, primary key(room,uid)
);
create table if not exists arena_private.questions(
 room uuid references arena_private.rooms on delete cascade, idx integer not null, prompt text not null,
 options text[] not null, answer integer not null, primary key(room,idx)
);
create table if not exists arena_private.answers(
 room uuid, uid uuid, idx integer, choice integer not null, score integer not null check(score between 0 and 50),
 elapsed_ms integer not null, correct boolean not null,
 primary key(room,uid,idx), foreign key(room,uid) references arena_private.members(room,uid),
 foreign key(room,idx) references arena_private.questions(room,idx)
);
create table if not exists arena_private.results(
 room uuid, uid uuid, name text not null, score integer not null, correct integer not null, wrong integer not null,
 avg_ms integer not null, finished_at timestamptz not null, primary key(room,uid),
 foreign key(room,uid) references arena_private.members(room,uid)
);
create table if not exists arena_private.rewards(
 room uuid, uid uuid, points integer not null check(points>=0), granted_at timestamptz not null,
 primary key(room,uid), foreign key(room,uid) references arena_private.results(room,uid)
);
create index if not exists arena_rewards_date_idx on arena_private.rewards(granted_at,uid);
alter table arena_private.bank enable row level security;
alter table arena_private.rooms enable row level security;
alter table arena_private.members enable row level security;
alter table arena_private.questions enable row level security;
alter table arena_private.answers enable row level security;
alter table arena_private.results enable row level security;
alter table arena_private.rewards enable row level security;
revoke all on all tables in schema arena_private from public,anon,authenticated;
create or replace function arena_private.me() returns uuid language plpgsql stable set search_path=pg_catalog as $$
declare u uuid:=auth.uid();
begin if u is null then raise exception 'Hisobga kiring'; end if; return u; end $$;
create or replace function arena_private.can_use(u uuid,lv text,topics text[]) returns boolean
language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare p record; t text; k int; plan text;
begin
 if lv='Asaka' then return true; end if;
 select pr.plan,pr.plan_until,pr.unlocked into p from public.profiles pr where pr.id=u;
 if not found then return false; end if;
 plan:=case when p.plan_until is not null and p.plan_until<=now() then 'free' else coalesce(p.plan,'free') end;
 foreach t in array topics loop
  if t !~ '^\d+$' then return false; end if; k:=t::int;
  if plan='pro_plus' or (lv='A1' and ((k<20 and mod(k,2)=0) or plan='plus')) then continue; end if;
  if not exists(select 1 from unnest(string_to_array(coalesce(p.unlocked,''),',')) z where split_part(z,'#',1)=lv||':'||t) then return false; end if;
 end loop;
 return true;
end $$;
create or replace function public.arena_create(p_level text,p_chapter int,p_topics text[],p_count int,p_seconds int,p_capacity int,p_public boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended(u::text,273));
 if p_level is null or p_chapter is null or p_count is null or p_seconds is null or p_capacity is null or p_public is null or p_level not in ('A1','A2','B1','B2','C1','Asaka') or p_topics is null or cardinality(p_topics) not between 1 and 500 or p_count not in (10,15,20,30,50) or p_seconds not in (10,15,20,30) or p_capacity not between 2 and 50 then raise exception 'Noto‘g‘ri sozlama'; end if;
 if not arena_private.can_use(u,p_level,p_topics) then raise exception 'Tanlangan darslar ochilmagan'; end if;
 select count(distinct lower(de)) into n from arena_private.bank where level=p_level and chapter=p_chapter and topic=any(p_topics);
 if n<p_count then raise exception 'Mavjud takrorsiz savollar: %',n; end if;
 if (select count(*) from arena_private.rooms where host=u and status='lobby' and created_at>now()-interval '1 hour')>=5 then raise exception 'Avval mavjud xonangizdan foydalaning'; end if;
 insert into arena_private.rooms(host,level,chapter,topics,count,seconds,capacity,is_public) values(u,p_level,p_chapter,p_topics,p_count,p_seconds,p_capacity,p_public) returning * into r;
 insert into arena_private.members(room,uid,name) values(r.id,u,coalesce((select left(username,80) from public.profiles where id=u),'Ishtirokchi'));
 return jsonb_build_object('id',r.id,'code',r.code);
end $$;
create or replace function public.arena_join(p_code text) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype;
begin
 select * into r from arena_private.rooms where code=p_code for update;
 if not found then raise exception 'Xona topilmadi'; end if;
 if exists(select 1 from arena_private.members where room=r.id and uid=u and left_at is null) then return jsonb_build_object('id',r.id,'code',r.code); end if;
 if r.status<>'lobby' or r.created_at<now()-interval '1 hour' then raise exception 'Xona yopilgan'; end if;
 if not arena_private.can_use(u,r.level,r.topics) then raise exception 'Tanlangan darslar ochilmagan'; end if;
 if (select count(*) from arena_private.members where room=r.id and left_at is null)>=r.capacity then raise exception 'Xona to‘lgan'; end if;
 insert into arena_private.members(room,uid,name) values(r.id,u,coalesce((select left(username,80) from public.profiles where id=u),'Ishtirokchi'))
 on conflict(room,uid) do update set left_at=null;
 return jsonb_build_object('id',r.id,'code',r.code);
end $$;
create or replace function public.arena_list() returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
begin perform arena_private.me();
 return coalesce((select jsonb_agg(to_jsonb(x)) from (select r.code,r.level,r.capacity,(select count(*) from arena_private.members m where m.room=r.id and m.left_at is null) members from arena_private.rooms r where r.is_public and r.status='lobby' and r.created_at>now()-interval '1 hour' order by r.created_at desc limit 50)x),'[]'::jsonb);
end $$;
create or replace function public.arena_start(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; w record; opts text[]; i int:=0;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.host<>u or r.status<>'lobby' or r.created_at<now()-interval '1 hour' then raise exception 'Boshlashga ruxsat yo‘q'; end if;
 if (select count(*) from arena_private.members where room=r.id and left_at is null)<2 then raise exception 'Kamida 2 ishtirokchi kerak'; end if;
 if exists(select 1 from arena_private.members m where m.room=r.id and m.left_at is null and not arena_private.can_use(m.uid,r.level,r.topics)) then raise exception 'Ishtirokchining dars ruxsati o‘zgargan'; end if;
 for w in select * from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) order by lower(de),uz) b order by random() limit r.count loop
   -- Always retain the correct answer; shuffle after selecting distractors.
   select array_agg(x order by random()) into opts from (select w.uz as x union all select uz from (select uz from (select distinct uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and lower(de)<>lower(w.de) and uz<>w.uz) a order by random() limit 3) b) c;
   if cardinality(opts)<2 then raise exception 'Javob variantlari yetarli emas'; end if;
   insert into arena_private.questions values(r.id,i,w.de,opts,array_position(opts,w.uz)-1);i:=i+1;
 end loop;
 if i<>r.count then raise exception 'Savollar yetarli emas'; end if;
 update arena_private.rooms set status='running',starts_at=clock_timestamp()+interval '3 seconds' where id=r.id;
end $$;
create or replace function public.arena_answer(p_room uuid,p_index int,p_answer int) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; q arena_private.questions%rowtype; ms int; age_ms bigint; good boolean; pts int;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.status<>'running' or not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q'; end if;
 age_ms:=floor(extract(epoch from clock_timestamp()-r.starts_at)*1000);
 if age_ms<0 or age_ms>=r.count*r.seconds*1000 or p_index is distinct from (age_ms/(r.seconds*1000))::int then raise exception 'Savol vaqti tugagan'; end if;
 select * into q from arena_private.questions where room=p_room and idx=p_index;
 if p_answer is null or p_answer<0 or p_answer>=cardinality(q.options) then raise exception 'Javob noto‘g‘ri'; end if;
 ms:=(age_ms%(r.seconds*1000))::int;good:=p_answer=q.answer;
 pts:=case when good then greatest(1,round(50*(1-ms::numeric/(r.seconds*1000)))::int) else 0 end;
 insert into arena_private.answers values(p_room,u,p_index,p_answer,pts,ms,good) on conflict do nothing;
end $$;
create or replace function arena_private.finish(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare r arena_private.rooms%rowtype;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.status<>'running' or clock_timestamp()<r.starts_at+make_interval(secs=>r.count*r.seconds) then return; end if;
 update arena_private.rooms set status='finished',finished_at=r.starts_at+make_interval(secs=>r.count*r.seconds) where id=p_room;
 insert into arena_private.results(room,uid,name,score,correct,wrong,avg_ms,finished_at)
 select r.id,m.uid,m.name,coalesce(sum(a.score),0)::int,(count(*) filter(where a.correct))::int,
 r.count-(count(*) filter(where a.correct))::int,coalesce(round(avg(a.elapsed_ms)),r.seconds*1000)::int,r.starts_at+make_interval(secs=>r.count*r.seconds)
 from arena_private.members m left join arena_private.answers a on a.room=m.room and a.uid=m.uid where m.room=r.id group by m.uid,m.name
 on conflict do nothing;
 insert into arena_private.rewards(room,uid,points,granted_at) select room,uid,score,finished_at from arena_private.results where room=p_room on conflict do nothing;
end $$;
create or replace function public.arena_state(p_room uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; q arena_private.questions%rowtype; v_idx int:=-1; age_ms bigint; rem int:=0; members jsonb; results jsonb; mistakes jsonb;
begin
 if not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q'; end if;
 perform arena_private.finish(p_room);
 select * into r from arena_private.rooms where id=p_room;
 if r.status='lobby' and r.created_at<now()-interval '1 hour' then update arena_private.rooms set status='cancelled' where id=p_room; r.status:='cancelled'; end if;
 if r.status='running' then
 age_ms:=floor(extract(epoch from clock_timestamp()-r.starts_at)*1000);
 if age_ms>=0 then v_idx:=least(r.count-1,(age_ms/(r.seconds*1000))::int);rem:=r.seconds*1000-(age_ms%(r.seconds*1000))::int; select * into q from arena_private.questions where room=r.id and arena_private.questions.idx=v_idx;
 else rem:=-age_ms; end if;
 elsif r.status='finished' then v_idx:=r.count; end if;
 select coalesce(jsonb_agg(to_jsonb(z) order by z.score desc,z.name),'[]'::jsonb) into members from (
 select m.name,coalesce(sum(a.score),0) score from arena_private.members m left join arena_private.answers a on a.room=m.room and a.uid=m.uid and a.idx<v_idx where m.room=r.id and (r.status<>'lobby' or m.left_at is null) group by m.uid,m.name)z;
 if r.status='finished' then
 select coalesce(jsonb_agg(jsonb_build_object('name',x.name,'score',x.score,'correct',x.correct,'wrong',x.wrong,'avg_ms',x.avg_ms) order by x.score desc,x.name),'[]') into results from arena_private.results x where x.room=r.id;
 select coalesce(jsonb_agg(jsonb_build_object('prompt',z.prompt,'answer',z.options[z.answer+1]) order by z.idx),'[]') into mistakes from arena_private.questions z left join arena_private.answers a on a.room=z.room and a.idx=z.idx and a.uid=u where z.room=r.id and not coalesce(a.correct,false);
 end if;
 return jsonb_build_object('status',r.status,'code',r.code,'host',r.host=u,'index',v_idx,'count',r.count,'remaining_ms',rem,
 'members',members,'answered',exists(select 1 from arena_private.answers a where a.room=r.id and a.uid=u and a.idx=v_idx),
 'question',case when r.status='running' and v_idx>=0 then jsonb_build_object('prompt',q.prompt,'options',q.options) else null end,'results',results,'mistakes',mistakes);
end $$;
create or replace function public.arena_leave(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me(); r arena_private.rooms%rowtype; nxt uuid;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or not exists(select 1 from arena_private.members where room=p_room and uid=u and left_at is null) then raise exception 'Ruxsat yo‘q'; end if;
 update arena_private.members set left_at=clock_timestamp() where room=p_room and uid=u and left_at is null;
 if r.status='lobby' and r.host=u then
 select uid into nxt from arena_private.members where room=p_room and left_at is null order by joined_at limit 1;
 if nxt is null then update arena_private.rooms set status='cancelled' where id=p_room; else update arena_private.rooms set host=nxt where id=p_room; end if;
 end if;
end $$;
create or replace function public.arena_ranking(p_period text) returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare cutoff timestamptz;
begin perform arena_private.me();
 cutoff:=case p_period when 'day' then date_trunc('day',now(),'Asia/Tashkent') when 'week' then date_trunc('week',now(),'Asia/Tashkent') when 'month' then date_trunc('month',now(),'Asia/Tashkent') when 'all' then '-infinity'::timestamptz else now() end;
 return coalesce((select jsonb_agg(to_jsonb(z) order by z.score desc,z.name) from (select coalesce(p.username,'Ishtirokchi') name,sum(w.points) score from arena_private.rewards w left join public.profiles p on p.id=w.uid where w.granted_at>=cutoff group by w.uid,p.username order by score desc limit 100)z),'[]');
end $$;
create or replace function public.arena_history() returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me();
begin return coalesce((select jsonb_agg(to_jsonb(z) order by z.finished_at desc) from (select r.level,x.score,x.correct,x.wrong,x.finished_at from arena_private.results x join arena_private.rooms r on r.id=x.room where x.uid=u order by x.finished_at desc limit 100)z),'[]'); end $$;
revoke all on all functions in schema arena_private from public,anon,authenticated;
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='public' and p.proname in ('arena_create','arena_join','arena_list','arena_start','arena_answer','arena_state','arena_leave','arena_ranking','arena_history') loop
 execute format('revoke all on function %s from public, anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
commit;