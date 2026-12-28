-- Deutschbek 308, stage 2. Existing balances, task/arena/admin/order rewards stay untouched.
-- Fail closed if the finite catalogue was not fully deployed.
do $$ begin
 if (select count(*) from wealth_private.study_reward_catalog where kind='c')<7900
 or (select count(*) from wealth_private.study_reward_catalog where kind='q')<14200
 or (select count(*) from wealth_private.study_reward_catalog where kind='m')<400
 or (select count(*) from wealth_private.study_reward_catalog where kind='a')<2000 then
  raise exception 'Study reward catalogue is incomplete';
 end if;
end $$;
create or replace function wealth_private.reward308_norm(s text)
returns text language sql immutable set search_path='' as $$
 select lower(trim(regexp_replace(normalize(coalesce(s,''),NFC),'[[:space:]]+',' ','g')))
$$;
create or replace function wealth_private.reward308_word(s text)
returns text language sql immutable set search_path='' as $$
 select trim(regexp_replace(regexp_replace(wealth_private.reward308_norm(s),'^(der|die|das) ',''),'[.!?]+$',''))
$$;
-- The admin's trusted uploaded lesson data is also eligible. No user-provided amount is used.
create or replace function wealth_private.reward308_uploaded(k text,q text,a text)
returns smallint language plpgsql stable set search_path='' as $$
declare res smallint;
begin
 if k='c' then
  if exists(select 1 from public.lessons l cross join lateral jsonb_array_elements(coalesce(l.data->'words','[]')||coalesce(l.data->'must','[]')) w
   where wealth_private.reward308_norm(w->>0)=q and wealth_private.reward308_norm(w->>1)=a) then return 2; end if;
 elsif k='q' then
  if exists(select 1 from public.lessons l cross join lateral jsonb_array_elements(coalesce(l.data->'ex','[]')||coalesce(l.data->'quiz','[]')||coalesce(l.data->'final','[]')) w
    where replace(normalize(w->>'q',NFC),' – ',' — ')=q and normalize(w->'o'->>0,NFC)=a)
   or exists(select 1 from public.lessons l cross join lateral jsonb_array_elements(coalesce(l.data->'words','[]')||coalesce(l.data->'must','[]')) w
    where (q='„'||normalize(w->>0,NFC)||'“ — o‘zbekcha ma’nosi?' and a=normalize(w->>1,NFC)) or (q='„'||normalize(w->>1,NFC)||'“ — nemischasi?' and a=normalize(w->>0,NFC))) then return 2;end if;
 elsif k='m' then
  select max(least(5,n)*2)::smallint into res from (
   select count(*) n,string_agg(pair,chr(10) order by pair collate "C") deck
   from public.lessons l cross join lateral (values(l.data->'words'),(l.data->'must')) v(ws)
   cross join lateral (select wealth_private.reward308_norm(w->>0)||chr(31)||wealth_private.reward308_norm(w->>1) pair from jsonb_array_elements(coalesce(ws,'[]')) w) w
   group by l.level,l.slot,v.ws
  ) x where x.deck=q and n>=2;
  return res;
 end if;
 return null;
end $$;
create or replace function wealth_private.reward308_claim(p_events jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
 uid uuid:=auth.uid(); e jsonb; rid uuid; k text; ck text; q text; a text; selected text;
 h text; award text; units smallint; bal integer; initial integer; change integer; carry smallint; epoch timestamptz;
 granted integer:=0; denied integer:=0; repeated integer:=0; time_ms bigint; actual_count integer;
begin
 if uid is null then raise insufficient_privilege;end if;
 if jsonb_typeof(p_events) is distinct from 'array' or jsonb_array_length(p_events)>80 or length(p_events::text)>650000 then raise invalid_parameter_value;end if;
 -- Same lock order as existing 72h expiry, task awards, wallet and admin operations.
 perform 1 from public.profiles where id=uid for update;
 if not found then raise insufficient_privilege;end if;
 perform wealth_private.expire_one(uid);
 select coalesce(tokens,0) into bal from public.profiles where id=uid;initial:=bal;
 select token_reset_at into epoch from wealth_private.activity where user_id=uid;
 insert into wealth_private.study_reward_half(user_id,reset_epoch) values(uid,epoch)
 on conflict(user_id) do update set half=0,reset_epoch=excluded.reset_epoch where study_reward_half.reset_epoch is distinct from excluded.reset_epoch;
 select x.half into carry from wealth_private.study_reward_half x where x.user_id=uid;
 for e in select value from jsonb_array_elements(p_events) loop
  if jsonb_typeof(e)<>'object' or coalesce(e->>'id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
     or coalesce(e->>'at','') !~ '^[0-9]{1,15}$' then denied:=denied+1;continue;end if;
  rid:=(e->>'id')::uuid;time_ms:=(e->>'at')::bigint;k:=e->>'kind';
  ck:=case k when 'card' then 'c' when 'quiz' then 'q' when 'final' then 'q' when 'match' then 'm' when 'asaka' then 'a' else null end;
  if ck is null or time_ms>extract(epoch from clock_timestamp()+interval '1 day')*1000
     or (epoch is not null and time_ms<extract(epoch from epoch)*1000) then denied:=denied+1;continue;end if;
  if exists(select 1 from wealth_private.study_reward_events x where x.user_id=uid and x.event_id=rid) then repeated:=repeated+1;continue;end if;
  q:=e->>'q';a:=e->>'correct';selected:=e->>'answer';
  if q is null or a is null or selected is null or length(q) not between 1 and 40000 or length(a)>4000 or length(selected)>4000 or (k<>'match' and a='') then denied:=denied+1;continue;end if;
  if k='card' then q:=wealth_private.reward308_norm(q);a:=wealth_private.reward308_norm(a);
  elsif k in ('quiz','final') then q:=replace(normalize(q,NFC),' – ',' — ');a:=normalize(a,NFC);
  else q:=normalize(q,NFC);a:=normalize(a,NFC);end if;
  h:=md5(q||chr(31)||a);
  select c.units into units from wealth_private.study_reward_catalog c where kind=ck and item_hash=h;
  if units is null then units:=wealth_private.reward308_uploaded(ck,q,a);end if;
  if units is null then denied:=denied+1;continue;end if;
  if k='asaka' and normalize(selected,NFC)<>a then denied:=denied+1;continue;end if;
  if k in ('quiz','final') then
   units:=case when normalize(selected,NFC)<>a then -2 when k='final' then 6 else 2 end;
  end if;
  award:=case when k in ('card','asaka') then md5(wealth_private.reward308_word(q)) else h end;
  insert into wealth_private.study_reward_events(user_id,event_id,kind,item_hash,award_key,units)
   values(uid,rid,k,h,award,units) on conflict do nothing;
  get diagnostics actual_count=row_count;
  if actual_count=0 then repeated:=repeated+1;continue;end if;
  if units<0 then change:=greatest(-100,bal-1)-bal;
  elsif units=1 then change:=(carry+1)/2;carry:=(carry+1)%2;
  else change:=units/2;end if;
  bal:=least(2147483647::bigint,greatest(-100::bigint,bal::bigint+change))::integer;
  update wealth_private.study_reward_events set delta=change,balance_after=bal where user_id=uid and event_id=rid;
  granted:=granted+1;
 end loop;
 update wealth_private.study_reward_half set half=carry where user_id=uid;
 if bal<>initial then update public.profiles set tokens=bal where id=uid;end if;
 return jsonb_build_object('tokens',bal,'delta',bal-initial,'processed',granted,'duplicate',repeated,'rejected',denied,'half',carry);
end $$;
-- Only this authenticated entry point crosses the private schema boundary.
create or replace function public.claim_study_rewards_308(p_events jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise insufficient_privilege;end if;
 return wealth_private.reward308_claim(p_events);
end $$;
revoke all on function wealth_private.reward308_norm(text),wealth_private.reward308_word(text),wealth_private.reward308_uploaded(text,text,text),wealth_private.reward308_claim(jsonb) from public,anon,authenticated;
revoke all on function public.claim_study_rewards_308(jsonb) from public,anon,authenticated;
grant execute on function public.claim_study_rewards_308(jsonb) to authenticated;
-- Keep the installed sync function and all activity, daily rewards, wallet and progress logic.
-- Drop only the old unrestricted client-provided token delta. Legacy clients keep syncing progress.
do $patch$
declare def text; old text:='if found and not stale_batch then delta := delta+coalesce(p_plus,0)-coalesce(p_minus,0); end if;';
begin
 select pg_get_functiondef('public.sync_account_progress(uuid,date,jsonb,jsonb,uuid,jsonb,integer,integer)'::regprocedure) into def;
 if position(old in def)>0 then execute replace(def,old,'-- v308: raw client token amounts are deliberately ignored; claims are server-validated.');
 elsif position('v308: raw client token amounts' in def)=0 then raise exception 'Unexpected sync_account_progress body';end if;
end $patch$;
-- Old fallback cannot be allowed to bypass server validation.
revoke execute on function public.sync_marra_batch(uuid,jsonb,integer,integer,integer) from public,anon,authenticated;
do $$ begin
 if to_regprocedure('public.sync_state(integer,integer,integer)') is not null then
   execute 'revoke execute on function public.sync_state(integer,integer,integer) from public,anon,authenticated';
 end if;
end $$;
