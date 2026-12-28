-- The fixture only changes the entitlement data within this rollback transaction.
begin;
do $$
declare ids uuid[]; owner_id uuid; teacher_id uuid; viewer_id uuid; learner_id uuid; g uuid; r jsonb;
begin
 select array_agg(id) into ids from (select p.id from public.profiles p join auth.users u on u.id=p.id order by p.id limit 4) x;
 if coalesce(cardinality(ids),0)<>4 then raise exception 'Missing test accounts';end if;
 owner_id=ids[1];teacher_id=ids[2];viewer_id=ids[3];learner_id=ids[4];
 -- Isolate role fixtures from any existing entitlement or staff relationships.
 delete from ustoz_private.staff where user_id=any(ids);
 insert into ustoz_private.entitlements(user_id,valid_until) values(owner_id,now()+interval '2 days'),(teacher_id,now()-interval '1 second'),(viewer_id,now()-interval '1 second'),(learner_id,now()-interval '1 second') on conflict(user_id) do update set valid_until=excluded.valid_until;
 insert into ustoz_private.centers(id,name) values(owner_id,'[ROLLBACK314] Center') on conflict(id) do nothing;
 insert into ustoz_private.staff(center_id,user_id) values(owner_id,teacher_id) on conflict do nothing;
 insert into ustoz_private.groups(center_id,teacher_id,name) values(owner_id,teacher_id,'[ROLLBACK314] Group') returning id into g;
 insert into ustoz_private.members(group_id,user_id) values(g,learner_id);
 perform set_config('request.jwt.claim.sub',viewer_id::text,true);
 r=public.ustoz_leaderboard_badges314(ids);
 if jsonb_array_length(r)<>2 or not r ? owner_id::text or not r ? teacher_id::text or r ? viewer_id::text or r ? learner_id::text then raise exception 'Badge scope incorrect';end if;
 r=public.ustoz_leaderboard_badges314(array[teacher_id]);if jsonb_array_length(r)<>1 or not r ? teacher_id::text then raise exception 'Requested ID filtering failed';end if;
 update ustoz_private.entitlements set valid_until=now()-interval '1 second' where user_id=owner_id;
 if public.ustoz_leaderboard_badges314(ids)<>'[]'::jsonb then raise exception 'Expired tariff still visible';end if;
 begin perform public.ustoz_leaderboard_badges314(array_fill(viewer_id,array[301]));raise exception 'Unbounded lookup';exception when invalid_parameter_value then null;end;
 if has_function_privilege('anon','public.ustoz_leaderboard_badges314(uuid[])','execute') then raise exception 'Anonymous lookup';end if;
end $$;
rollback;
select 'PASS: another viewer sees active owner and teacher badges; ordinary and expired accounts excluded; requested IDs only; bounded and authenticated lookup' as result;
