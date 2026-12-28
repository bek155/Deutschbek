-- Rollback-only integration test for the actual authenticated course and wallet RPC.
begin;
do $$
declare student uuid; outsider uuid; tid uuid; tid2 uuid; prefix text=gen_random_uuid()::text; pack jsonb; ans jsonb; r jsonb; before_tokens integer; after_tokens integer;
begin
 select id into student from public.profiles where coalesce(tokens,0)<2147483400 order by id limit 1;
 select id into outsider from public.profiles where id<>student order by id limit 1;
 if student is null or outsider is null then raise exception 'Missing smoke-test fixtures';end if;
 select jsonb_build_object('words',jsonb_agg(jsonb_build_object('de',prefix||'-'||i,'uz','test-'||i,'example','Beispiel','translation','Tarjima') order by i)) into pack from generate_series(1,30) i;
 insert into ustoz_private.course305(group_id,title,level,lesson_no,pack) values(null,'[ROLLBACK316] test','A1',999,pack) returning id into tid;
 insert into ustoz_private.course305_students(task_id,user_id) values(tid,student);
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 begin perform public.ustoz_course305('student_detail',jsonb_build_object('task',tid));raise exception 'Outsider access';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',student::text,true);
 perform wealth_private.expire_one(student);
 select coalesce(tokens,0) into before_tokens from public.profiles where id=student;
 select jsonb_agg('seen'::text) into ans from generate_series(1,30);
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','v0','answers',ans));
 if r#>>'{state,passes,v0}' is distinct from 'true' or (r#>>'{state,results,v0,tokens}')::int<>0 then raise exception 'Card confirmation changed';end if;
 select jsonb_agg(case when i<=20 then 'test-'||i else 'wrong' end order by i) into ans from generate_series(1,30) i;
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','v1','answers',ans));
 if r#>>'{state,passes,v1}' is distinct from 'false' or (r#>>'{state,results,v1,tokens}')::int<>40 then raise exception '20/30 should fail and earn 40';end if;
 select jsonb_agg('test-'||i order by i) into ans from generate_series(1,30) i;
 begin perform public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','v2','answers',ans));raise exception 'Locked step opened';exception when raise_exception then if sqlerrm='Locked step opened' then raise;end if;end;
 select jsonb_agg(case when i<=21 then 'test-'||i else 'wrong' end order by i) into ans from generate_series(1,30) i;
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','v1','answers',ans));
 if r#>>'{state,passes,v1}' is distinct from 'true' or (r#>>'{state,results,v1,tokens}')::int<>2 then raise exception '21/30 should pass and earn only two additional tokens';end if;
 select coalesce(tokens,0) into after_tokens from public.profiles where id=student;
 if after_tokens-before_tokens<>42 then raise exception 'Wallet total invalid';end if;
 -- Reassignment with the same question cannot generate duplicate tokens.
 insert into ustoz_private.course305(group_id,title,level,lesson_no,pack) values(null,'[ROLLBACK316] duplicate','A1',999,pack) returning id into tid2;
 insert into ustoz_private.course305_students(task_id,user_id,state) values(tid2,student,'{"passes":{"v0":true}}');
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid2,'section','v1','answers',ans));
 if r#>>'{state,passes,v1}' is distinct from 'true' or (r#>>'{state,results,v1,tokens}')::int<>0 then raise exception 'Duplicate question credited';end if;
 -- Non-nouns in article exercise are skipped and never rewarded.
 update ustoz_private.course305_students set state='{"passes":{"v0":true,"v1":true,"v2":true,"v3":true}}' where task_id=tid2 and user_id=student;
 select jsonb_agg(''::text) into ans from generate_series(1,30);
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid2,'section','v4','answers',ans));
 if r#>>'{state,passes,v4}' is distinct from 'true' or (r#>>'{state,results,v4,total}')::int<>0 or (r#>>'{state,results,v4,tokens}')::int<>0 then raise exception 'Non-noun skip failed';end if;
 if has_function_privilege('authenticated','ustoz_private.course316_credit(uuid,uuid,text,jsonb,jsonb)','execute') or has_table_privilege('authenticated','wealth_private.course316_reward_events','insert') then raise exception 'Reward write exposed';end if;
 raise notice 'PASS: 70%%, +2, retries, duplicated assignments, skips, ownership and grants';
end $$;
rollback;
