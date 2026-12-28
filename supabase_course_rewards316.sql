-- USTOZ course: 70% automatic pass, two tokens per unique correct question.
-- This migration preserves the installed admin, teacher, review, and legacy assignment code.
begin;
create table if not exists wealth_private.course316_reward_events(
 user_id uuid not null references public.profiles(id) on delete cascade,
 award_key text not null,
 task_id uuid not null,
 section text not null,
 delta integer not null check(delta between 0 and 2),
 created_at timestamptz not null default now(),
 primary key(user_id,award_key)
);
alter table wealth_private.course316_reward_events enable row level security;
revoke all on wealth_private.course316_reward_events from public,anon,authenticated;

-- Called exclusively by the existing authorized course grader with its server-verified answers.
create or replace function ustoz_private.course316_credit(account uuid,tid uuid,k text,p jsonb,good jsonb)
returns integer language plpgsql set search_path='' as $$
declare idx integer; item jsonb; expected text; question text; award text; stage integer; bal integer; initial integer; delta integer; inserted integer;
begin
 if account is null or account is distinct from auth.uid() then raise insufficient_privilege;end if;
 if k not in ('v1','v2','v3','v4','v5','v6','grammar','exercises','reading','listening','final') then return 0;end if;
 perform wealth_private.expire_one(account);
 select coalesce(tokens,0) into bal from public.profiles where id=account for update;
 if not found then raise insufficient_privilege;end if;
 initial=bal;
 if k like 'v%' then stage=substring(k from 2)::integer;end if;
 for idx in 0..jsonb_array_length(good)-1 loop
  if good->idx is distinct from 'true'::jsonb then continue;end if;
  if k like 'v%' then
   item=p->'words'->idx;expected=ustoz_private.course305_word_answer(item,stage);
   -- Same word and the same skill cannot generate repeated rewards in a later assignment.
   question=ustoz_private.course305_norm(item->>'de');
  else
   item=p->k->idx;expected=item->>'answer';
   question=ustoz_private.course305_norm(item->>'q');
  end if;
  if coalesce(trim(expected),'')='' or coalesce(question,'')='' then continue;end if;
  award=md5((case when k like 'v%' then k else 'quiz' end)||chr(31)||question||chr(31)||ustoz_private.course305_norm(expected));
  delta=least(2::bigint,2147483647::bigint-bal)::integer;
  insert into wealth_private.course316_reward_events(user_id,award_key,task_id,section,delta)
    values(account,award,tid,k,delta) on conflict do nothing;
  get diagnostics inserted=row_count;
  if inserted=1 then bal=bal+delta;end if;
 end loop;
 if bal<>initial then update public.profiles set tokens=bal where id=account;end if;
 return bal-initial;
end $$;
revoke all on function ustoz_private.course316_credit(uuid,uuid,text,jsonb,jsonb) from public,anon,authenticated;

-- Patch narrow anchors in the deployed grader, refusing unknown function bodies.
do $$
declare def text; next_def text;
begin
 select pg_get_functiondef('public.ustoz_course305(text,jsonb)'::regprocedure) into def;
 if position('ustoz_private.course316_credit(a,tid,k,p,good)' in def)>0 then return;end if;
 next_def=replace(def,'score integer=0; pass boolean;', 'score integer=0; eligible integer=0; reward_delta integer=0; pass boolean;');
 if next_def=def then raise exception 'Unexpected course declaration';end if;def=next_def;
 next_def=replace(def,
  'pass=ustoz_private.course305_norm(actual)=ustoz_private.course305_norm(expected);if pass then score=score+1;end if;good=good||jsonb_build_array(pass);',
  'if k=''v4'' and coalesce(expected,'''')='''' then pass=true;else eligible=eligible+1;pass=ustoz_private.course305_norm(actual)=ustoz_private.course305_norm(expected);if pass then score=score+1;end if;end if;good=good||jsonb_build_array(pass);');
 if next_def=def then raise exception 'Unexpected course answer grader';end if;def=next_def;
 next_def=replace(def,
  'pass=score>=case when k=''final'' then 14 else total end;',
  'pass=case when k=''v0'' then score=total else score::bigint*10>=eligible::bigint*7 end;
  if k<>''v0'' then reward_delta=ustoz_private.course316_credit(a,tid,k,p,good);end if;');
 if next_def=def then raise exception 'Unexpected course pass rule';end if;def=next_def;
 next_def=replace(def,'''score'',score,''total'',total,''correct'',good,''attempts'',coalesce((s#>>array[''results'',k,''attempts''])::int,0)+1',
  '''score'',score,''total'',eligible,''correct'',good,''tokens'',reward_delta,''attempts'',coalesce((s#>>array[''results'',k,''attempts''])::int,0)+1');
 if next_def=def then raise exception 'Unexpected result record';end if;
 execute next_def;
end $$;
commit;
