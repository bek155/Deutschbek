-- Transactional integration test. All writes in this fixture are rolled back.
begin;
do $test$
declare u uuid; other_uid uuid; before_balance int; s jsonb; ev jsonb; now_ms bigint; blocked boolean; batch uuid:=gen_random_uuid(); did uuid:=gen_random_uuid(); second jsonb;
begin
 select id into u from public.profiles order by id limit 1;
 select id into other_uid from public.profiles where id<>u order by id limit 1;
 if u is null or other_uid is null then raise exception 'Two accounts required for rollback fixture';end if;
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform wealth_private.expire_one(u);
 select tokens into before_balance from public.profiles where id=u;
 now_ms:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 ev:=jsonb_build_object('id',gen_random_uuid(),'kind','card','q','guten morgen!','correct','Xayrli tong!','answer','Xayrli tong!','at',now_ms);
 execute 'set local role authenticated';
 s:=public.claim_study_rewards_308(jsonb_build_array(ev));
 if (s->>'delta')::int<>1 or (s->>'tokens')::int<>before_balance+1 then raise exception 'first award failed: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev));
 if (s->>'delta')::int<>0 or (s->>'duplicate')::int<>1 then raise exception 'request replay minted tokens: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'q','GUTEN MORGEN!')));
 if (s->>'delta')::int<>0 or (s->>'duplicate')::int<>1 then raise exception 'new request/case replay minted tokens: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'q','nicht-existierendes Wort 308','correct','invented','amount',999999)));
 if (s->>'delta')::int<>0 or (s->>'rejected')::int<>1 then raise exception 'unknown word accepted: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'kind','quiz','q','„Guten Morgen!“ — o‘zbekcha ma’nosi?','correct','Xayrli tong!','answer','Xayrli tong!')));
 if (s->>'delta')::int<>1 then raise exception 'correct ordinary test not rewarded: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'kind','final','q','„Guten Morgen!“ – o‘zbekcha ma’nosi?','correct','Xayrli tong!','answer','Xayrli tong!')));
 if (s->>'delta')::int<>3 then raise exception 'final reward incorrect: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'kind','quiz','q','„Guten Morgen!“ — o‘zbekcha ma’nosi?','correct','Xayrli tong!','answer','wrong')));
 if (s->>'delta')::int<>-1 then raise exception 'wrong answer penalty incorrect: %',s;end if;
 s:=public.claim_study_rewards_308(jsonb_build_array(ev||jsonb_build_object('id',gen_random_uuid(),'kind','asaka','q','Guten Morgen!','correct','Xayrli tong!','answer','Xayrli tong!'),ev||jsonb_build_object('id',gen_random_uuid(),'kind','asaka','q','Guten Tag!','correct','Xayrli kun!','answer','Xayrli kun!')));
 if (s->>'delta')::int<>1 or (s->>'half')::int<>0 then raise exception 'half-token carry incorrect: %',s;end if;
 blocked:=false;begin update public.profiles set tokens=999999 where id=u;exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'Direct token update is allowed';end if;
 -- A second account has an independent one-time entitlement, never the first user's balance.
 perform set_config('request.jwt.claim.sub',other_uid::text,true);
 second:=public.claim_study_rewards_308(jsonb_build_array(ev));
 if (second->>'delta')::int<>1 then raise exception 'cross-account entitlement incorrect: %',second;end if;
 perform set_config('request.jwt.claim.sub',u::text,true);
 s:=public.sync_account_progress(did,current_date,'{}','{}',batch,'{}',1000000,0);
 execute 'reset role';
 if (s->>'tokens')::int>before_balance+400 then raise exception 'raw sync delta still accepted: %',s;end if;
 if has_function_privilege('anon','public.claim_study_rewards_308(jsonb)','EXECUTE') or has_function_privilege('authenticated','public.sync_marra_batch(uuid,jsonb,integer,integer,integer)','EXECUTE') then raise exception 'Legacy/anonymous permission leak';end if;
end $test$;
rollback;
select 'PASS: first award, repeat/alternate ID, unknown words, ordinary/final/wrong quiz, Asaka half, account isolation, direct update and raw sync rejection' as result;
