-- Direct learner enrollment in the teacher's own active group only.
-- Existing invitation flow remains for staff and learners who have opted out.
create table if not exists ustoz_private.member_add313_log(
 id bigint generated always as identity primary key,
 group_id uuid not null references ustoz_private.groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 added_by uuid not null references public.profiles(id) on delete cascade,
 added_at timestamptz not null default now()
);
create index if not exists member_add313_actor_idx on ustoz_private.member_add313_log(added_by,added_at);
create table if not exists ustoz_private.member_optout313(
 group_id uuid not null references ustoz_private.groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 opted_out_at timestamptz not null default now(),
 primary key(group_id,user_id)
);
alter table ustoz_private.member_add313_log enable row level security;
alter table ustoz_private.member_optout313 enable row level security;
revoke all on ustoz_private.member_add313_log,ustoz_private.member_optout313 from public,anon,authenticated;

-- A learner can leave as before; a teacher cannot repeatedly force that learner
-- back into the same group. An accepted invitation clears the opt-out.
create or replace function ustoz_private.member_choice313() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  if auth.uid()=old.user_id and exists(select 1 from ustoz_private.groups where id=old.group_id) and exists(select 1 from public.profiles where id=old.user_id) then
   insert into ustoz_private.member_optout313(group_id,user_id) values(old.group_id,old.user_id)
   on conflict(group_id,user_id) do update set opted_out_at=now();
  end if;
  return old;
 end if;
 if auth.uid()=new.user_id then
  delete from ustoz_private.member_optout313 where group_id=new.group_id and user_id=new.user_id;
 end if;
 return new;
end $$;
revoke all on function ustoz_private.member_choice313() from public,anon,authenticated;
drop trigger if exists member_choice313 on ustoz_private.members;
create trigger member_choice313 after insert or delete on ustoz_private.members for each row execute function ustoz_private.member_choice313();

create or replace function public.ustoz_member_add313(p_group uuid,p_user uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid=auth.uid(); c uuid;
begin
 if a is null or p_group is null or p_user is null or a=p_user then raise insufficient_privilege;end if;
 if not ustoz_private.manage_group(a,p_group) then raise insufficient_privilege;end if;
 -- Serialize direct additions per actor and group, so caps and idempotency cannot race.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text,313));
 select center_id into c from ustoz_private.groups where id=p_group for update;
 if not found or not ustoz_private.manage_group(a,p_group) then raise insufficient_privilege;end if;
 if not exists(select 1 from public.profiles pr join auth.users au on au.id=pr.id where pr.id=p_user) then raise exception 'Foydalanuvchi topilmadi';end if;
 if exists(select 1 from ustoz_private.members where group_id=p_group and user_id=p_user) then return jsonb_build_object('added',false,'already_member',true);end if;
 if exists(select 1 from ustoz_private.member_optout313 where group_id=p_group and user_id=p_user)
 or exists(select 1 from ustoz_private.invitations where group_id=p_group and recipient_id=p_user and kind='student' and status='declined') then
  return jsonb_build_object('added',false,'requires_invitation',true);
 end if;
 if (select count(*) from ustoz_private.members where group_id=p_group)>=500 then raise exception 'Guruhda 500 o‘quvchi chegarasi';end if;
 if (select count(*) from ustoz_private.member_add313_log where added_by=a and added_at>now()-interval '24 hours')>=100 then raise exception 'Bir kunda 100 ta bevosita qo‘shish chegarasi';end if;
 insert into ustoz_private.members(group_id,user_id) values(p_group,p_user) on conflict do nothing;
 if not found then return jsonb_build_object('added',false,'already_member',true);end if;
 update ustoz_private.invitations set status='revoked' where group_id=p_group and recipient_id=p_user and kind='student' and status='pending';
 -- A concurrent leave/decline may have committed while the INSERT waited.
 if exists(select 1 from ustoz_private.member_optout313 where group_id=p_group and user_id=p_user)
 or exists(select 1 from ustoz_private.invitations where group_id=p_group and recipient_id=p_user and kind='student' and status='declined') then
  delete from ustoz_private.members where group_id=p_group and user_id=p_user;
  return jsonb_build_object('added',false,'requires_invitation',true);
 end if;
 insert into ustoz_private.member_add313_log(group_id,user_id,added_by) values(p_group,p_user,a);
 return jsonb_build_object('added',true);
end $$;
revoke all on function public.ustoz_member_add313(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ustoz_member_add313(uuid,uuid) to authenticated;
