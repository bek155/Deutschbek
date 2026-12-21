
begin;
do $test$
declare u1 uuid;u2 uuid;u3 uuid:=gen_random_uuid(); rr uuid; s jsonb; s2 jsonb; code1 text; qrow arena_private.questions%rowtype; k text; i int; n int; blocked boolean; v int;
begin
 select id into u1 from public.profiles order by id limit 1;
 select id into u2 from public.profiles where id<>u1 order by id limit 1;
 foreach k in array array['test','reverse','audio','write','article','cloze','match','grammar','mixed'] loop
  perform set_config('request.jwt.claim.sub',u1::text,true);
  execute 'set local role authenticated';
  if k='grammar' then s:=public.arena_create_v2('A1',0,array['0','2','4','6','8','10','12','14','16','18'],10,10,2,false,k);
  else s:=public.arena_create_v2('Asaka',1,array['A1','A2','A3','A4','A5','A6','A7','A8','A9','A10'],10,10,2,false,k);end if;
  rr:=(s->>'id')::uuid;code1:=s->>'code';
  if not exists(select 1 from public.arena_signal where room=rr) then raise exception 'Signal not visible to member';end if;
  perform set_config('request.jwt.claim.sub',u3::text,true);
  if exists(select 1 from public.arena_signal where room=rr) then raise exception 'Signal leaked';end if;
  perform set_config('request.jwt.claim.sub',u2::text,true);perform public.arena_join(code1);
  blocked:=false;begin perform public.arena_start(rr);exception when others then blocked:=true;end;if not blocked then raise exception 'Nonhost start';end if;
  perform set_config('request.jwt.claim.sub',u1::text,true);perform public.arena_start(rr);
  execute 'reset role';
  if (select count(*) from arena_private.questions where room=rr)<>10 then raise exception 'Bad question count %',k;end if;
  for i in 0..9 loop
   update arena_private.rooms set starts_at=clock_timestamp()-make_interval(secs=>10*i+1) where id=rr;
   select * into qrow from arena_private.questions where room=rr and idx=i;
   execute 'set local role authenticated';
   perform set_config('request.jwt.claim.sub',u1::text,true);
   s:=public.arena_state(rr);
   if (s->>'index')::int<>i or (s->'question')?'expected' or (s->'question')?'solution' or (s->'question')?'answer' then raise exception 'Question leaked or wrong idx';end if;
   if qrow.kind in ('write','match') then perform public.arena_answer_text(rr,i,qrow.expected);perform public.arena_answer_text(rr,i,'wrong');
   else perform public.arena_answer(rr,i,qrow.answer);perform public.arena_answer(rr,i,(qrow.answer+1)%cardinality(qrow.options));end if;
   perform set_config('request.jwt.claim.sub',u2::text,true);s2:=public.arena_state(rr);
   if s2->'question'<>s->'question' then raise exception 'Question mismatch';end if;
   if qrow.kind in ('write','match') then perform public.arena_answer_text(rr,i,'wrong');else perform public.arena_answer(rr,i,(qrow.answer+1)%cardinality(qrow.options));end if;
   execute 'reset role';
  end loop;
  if (select count(*) from arena_private.answers where room=rr)<>20 or (select count(*) from arena_private.answers where room=rr and uid=u1 and correct)<>10 or (select count(*) from arena_private.answers where room=rr and uid=u2 and not correct)<>10 then raise exception 'Submission incorrect %',k;end if;
  update arena_private.rooms set starts_at=clock_timestamp()-interval '101 seconds' where id=rr;
  execute 'set local role authenticated';perform public.arena_state(rr);s:=public.arena_state(rr);if s->>'status'<>'finished' then raise exception 'Not finished';end if;if jsonb_array_length(public.arena_mistakes())<10 then raise exception 'Mistakes missing';end if;execute 'reset role';
  if (select count(*) from arena_private.rewards where room=rr)<>2 then raise exception 'Duplicate rewards';end if;
 end loop;
 -- 50 identities join one room (sequential capacity test, not concurrency).
 perform set_config('request.jwt.claim.sub',u1::text,true);execute 'set local role authenticated';
 s:=public.arena_create_v2('Asaka',1,array['A1','A2','A3','A4','A5','A6','A7','A8','A9','A10'],50,15,50,false,'mixed');rr:=(s->>'id')::uuid;code1:=s->>'code';
 for i in 1..49 loop perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);perform public.arena_join(code1);end loop;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);blocked:=false;begin perform public.arena_join(code1);exception when others then blocked:=true;end;if not blocked then raise exception '51st member accepted';end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);perform public.arena_start(rr);execute 'reset role';
 if (select count(*) from arena_private.members where room=rr)<>50 or (select count(*) from arena_private.questions where room=rr)<>50 then raise exception 'Capacity failed';end if;
end $test$;
rollback;
select 'PASS: 9 modes, 180 answers, duplicate rewards, private signals, 50-player capacity' as result;