alter table arena_private.questions add column if not exists source_words jsonb not null default '[]'::jsonb;
create or replace function arena_private.generate_room(p_room uuid) returns void language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare r arena_private.rooms%rowtype; w record; v record; g record; opts text[]; i int; k text; p text; a text; aud text; expected text; sol text; source jsonb; pairs jsonb; used text[]:='{}'; used_g text[]:='{}'; rev boolean; modecycle text[]:=array['test','reverse','audio','write','article','match','grammar','cloze']; first_i int;
begin
 select * into r from arena_private.rooms where id=p_room for update;
 if not found or r.status<>'lobby' then raise exception 'Xona boshlanmaydi'; end if;
 if (select count(*) from arena_private.members where room=r.id and left_at is null)<2 then raise exception 'Kamida 2 ishtirokchi kerak'; end if;
 if exists(select 1 from arena_private.members m where m.room=r.id and m.left_at is null and not arena_private.can_use(m.uid,r.level,r.topics)) then raise exception 'Dars ruxsati o‘zgargan'; end if;
 for i in 0..r.count-1 loop
   k:=case when r.mode='mixed' then modecycle[1+(i%cardinality(modecycle))] else r.mode end;
   p:=null;a:=null;aud:=null;expected:=null;sol:=null;pairs:=null;opts:=null;source:='[]'::jsonb;
   if k='grammar' then
     select * into g from arena_private.grammar_bank where level=r.level and topic=any(r.topics) and not (lower(prompt)=any(used_g)) order by random() limit 1;
     if found then p:=g.prompt;a:=g.options[1];select array_agg(x order by random()) into opts from unnest(g.options) x; used_g:=array_append(used_g,lower(p));
     elsif r.mode='mixed' then k:='test'; else raise exception 'Grammatik savollar yetarli emas';end if;
   end if;
   if k<>'grammar' then
     select de,uz into w from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) and (k not in ('article','cloze') or de~*'^(der|die|das) ') order by lower(de),uz) b order by random() limit 1;
     if not found and r.mode='mixed' then k:='test';select de,uz into w from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) order by lower(de),uz)b order by random() limit 1;end if;
     if not found then raise exception 'Takrorsiz savollar yetarli emas';end if;
     used:=array_append(used,lower(w.de));source:=jsonb_build_array(jsonb_build_object('de',w.de,'uz',w.uz)); rev:=k='reverse';
     if k='match' and r.mode='mixed' and (select count(distinct lower(de)) from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)))<=r.count-i-1 then k:='test';end if;
     if k='match' then
       select de,uz into v from (select distinct on(lower(de)) de,uz from arena_private.bank where level=r.level and chapter=r.chapter and topic=any(r.topics) and not (lower(de)=any(used)) and arena_private.norm(uz)<>arena_private.norm(w.uz) order by lower(de),uz)b order by random() limit 1;
       if not found then if r.mode='mixed' then k:='test';else raise exception 'Moslashtirish uchun so‘zlar yetarli emas';end if;
       else
        used:=array_append(used,lower(v.de));source:=source||jsonb_build_array(jsonb_build_object('de',v.de,'uz',v.uz));select array_agg(x order by random()) into opts from unnest(array[w.uz,v.uz]) x;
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
   insert into arena_private.questions(room,idx,prompt,options,answer,kind,expected,audio,pairs,solution,source_words) values(r.id,i,p,opts,coalesce(array_position(opts,a)-1,-1),k,expected,aud,pairs,sol,source);
 end loop;
 update arena_private.rooms set status='running',starts_at=clock_timestamp()+interval '3 seconds' where id=r.id;
end $$;
create or replace function arena_private.arena_mistakes() returns jsonb language plpgsql security definer set search_path=pg_catalog,arena_private as $$
declare u uuid:=arena_private.me();
begin
 return coalesce((select jsonb_agg(to_jsonb(z) order by z.finished_at desc) from (
 select q.prompt,coalesce(q.solution,q.options[q.answer+1]) as answer,q.kind,q.source_words,r.finished_at from arena_private.results r join arena_private.questions q on q.room=r.room left join arena_private.answers a on a.room=q.room and a.idx=q.idx and a.uid=r.uid where r.uid=u and not coalesce(a.correct,false) order by r.finished_at desc,q.idx limit 200
 ) z),'[]'::jsonb);
end $$;
revoke all on function arena_private.arena_mistakes() from public,anon;
grant execute on function arena_private.arena_mistakes() to authenticated;
create or replace function public.arena_mistakes() returns jsonb language sql security invoker set search_path=pg_catalog as $$ select arena_private.arena_mistakes() $$;
revoke all on function public.arena_mistakes() from public,anon;
grant execute on function public.arena_mistakes() to authenticated;
