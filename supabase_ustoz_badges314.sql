-- The Marra leaderboard may show the same public USTOZ badge as the profile.
-- Return only the visible badge IDs, never entitlement dates or center memberships.
create or replace function public.ustoz_leaderboard_badges314(p_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a uuid=auth.uid();
begin
 if a is null then raise insufficient_privilege;end if;
 if p_ids is null or cardinality(p_ids)>300 or array_position(p_ids,null) is not null then raise invalid_parameter_value;end if;
 return coalesce((select jsonb_agg(p.id order by p.id)
  from public.profiles p
  where p.id=any(p_ids) and (
    ustoz_private.active(p.id)
    or exists(select 1 from ustoz_private.staff s join ustoz_private.centers c on c.id=s.center_id
              where s.user_id=p.id and ustoz_private.active(c.id))
  )),'[]'::jsonb);
end $$;
revoke all on function public.ustoz_leaderboard_badges314(uuid[]) from public,anon,authenticated;
grant execute on function public.ustoz_leaderboard_badges314(uuid[]) to authenticated;
