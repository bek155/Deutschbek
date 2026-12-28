-- Integration fixture: always rollback. No real membership or entitlement persists.
begin;
do $$
declare ids uuid[]; owner_id uuid; delegated_id uuid; learner_id uuid; g uuid; g2 uuid; i uuid; r jsonb;
begin
 select array_agg(id) into ids from (select p.id from public.profiles p join auth.users u on u.id=p.id order by p.id limit 3) x;
 if coalesce(cardinality(ids),0)<>3 then raise exception 'Missing test accounts';end if;
 owner_id=ids[1];delegated_id=ids[2];learner_id=ids[3];
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 insert into ustoz_private.entitlements(user_id,valid_until) values(owner_id,now()+interval '2 days') on conflict(user_id) do update set valid_until=excluded.valid_until;
 insert into ustoz_private.centers(id,name) values(owner_id,'[ROLLBACK313] Center') on conflict(id) do nothing;
 insert into ustoz_private.staff(center_id,user_id) values(owner_id,delegated_id) on conflict do nothing;
 insert into ustoz_private.groups(center_id,teacher_id,name) values(owner_id,owner_id,'[ROLLBACK313] Group 1') returning id into g;
 insert into ustoz_private.groups(center_id,teacher_id,name) values(owner_id,delegated_id,'[ROLLBACK313] Group 2') returning id into g2;
 r=public.ustoz_workspace('invite',jsonb_build_object('group',g,'user',learner_id,'kind','student'));
 i=(r->>'id')::uuid;
 r=public.ustoz_member_add313(g,learner_id);
 if r->>'added'<>'true' or not exists(select 1 from ustoz_private.members where group_id=g and user_id=learner_id) then raise exception 'Direct enrollment failed';end if;
 if not exists(select 1 from ustoz_private.invitations where id=i and status='revoked') then raise exception 'Old invite was not revoked';end if;
 r=public.ustoz_member_add313(g,learner_id);
 if r->>'already_member'<>'true' or (select count(*) from ustoz_private.member_add313_log where group_id=g and user_id=learner_id)<>1 then raise exception 'Duplicate enrollment';end if;
 -- Assigned teacher can manage their own group and not another teacher's group.
 perform set_config('request.jwt.claim.sub',delegated_id::text,true);
 begin perform public.ustoz_member_add313(g,learner_id);raise exception 'Unauthorized group enrollment';exception when insufficient_privilege then null;end;
 r=public.ustoz_member_add313(g2,learner_id);if r->>'added'<>'true' then raise exception 'Delegated teacher failed';end if;
 -- Ordinary learner can see and leave membership; cannot add others.
 perform set_config('request.jwt.claim.sub',learner_id::text,true);
 r=public.ustoz_workspace('overview','{}');
 if not exists(select 1 from jsonb_array_elements(r->'memberships') j where j.value->>'id'=g::text) then raise exception 'Learner cannot see enrollment';end if;
 begin perform public.ustoz_member_add313(g,delegated_id);raise exception 'Learner was allowed to enroll someone';exception when insufficient_privilege then null;end;
 perform public.ustoz_workspace('leave_group',jsonb_build_object('group',g));
 if exists(select 1 from ustoz_private.members where group_id=g and user_id=learner_id) then raise exception 'Learner could not leave';end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 r=public.ustoz_member_add313(g,learner_id);if r->>'requires_invitation'<>'true' then raise exception 'Opt-out bypassed';end if;
 r=public.ustoz_workspace('invite',jsonb_build_object('group',g,'user',learner_id,'kind','student'));i=(r->>'id')::uuid;
 perform set_config('request.jwt.claim.sub',learner_id::text,true);
 perform public.ustoz_workspace('accept',jsonb_build_object('invite',i));
 if exists(select 1 from ustoz_private.member_optout313 where group_id=g and user_id=learner_id) then raise exception 'Accepted invite did not clear opt-out';end if;
 -- Removed or expired tariff cannot perform direct enrollment.
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 update ustoz_private.entitlements set valid_until=now()-interval '1 minute' where user_id=owner_id;
 begin perform public.ustoz_member_add313(g,delegated_id);raise exception 'Expired entitlement bypassed';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.ustoz_member_add313(uuid,uuid)','EXECUTE') or has_table_privilege('authenticated','ustoz_private.member_add313_log','SELECT') then raise exception 'Private data exposed';end if;
end $$;
rollback;
select 'PASS: direct membership, pending invite cleanup, duplicate prevention, group and tariff scope, learner visibility and leave, opt-out, invitation acceptance, private audit' as result;
