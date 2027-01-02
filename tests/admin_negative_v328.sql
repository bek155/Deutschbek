begin;
do $test$
declare u uuid; a uuid; k uuid:=gen_random_uuid(); r jsonb;
begin
  for a in select id from auth.users where email_confirmed_at is not null loop
    perform set_config('request.jwt.claim.sub',a::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
    exit when public.chat_is_admin();
  end loop;
  if not public.chat_is_admin() then raise exception 'Admin required'; end if;
  select id into strict u from public.profiles where id<>a order by id limit 1 for update;
  update wealth_private.activity set last_active_at=now(),penalty_cursor_at=now(),usage_cursor_at=now() where user_id=u;
  update public.profiles set tokens=100 where id=u;
  r:=public.admin_adjust_tokens(u,'take',200,k);
  if r->>'tokens' is distinct from '-100' or r->>'delta' is distinct from '-200' then raise exception 'take failure %',r; end if;
  if public.admin_adjust_tokens(u,'take',200,k)->>'duplicate' is distinct from 'true' then raise exception 'duplicate'; end if;
  if public.admin_adjust_tokens(u,'take',25,gen_random_uuid())->>'tokens' is distinct from '-125' then raise exception 'negative'; end if;
  if public.admin_adjust_tokens(u,'take_all',0,gen_random_uuid())->>'tokens' is distinct from '-125' then raise exception 'take_all'; end if;
  if public.admin_adjust_tokens(u,'add',150,gen_random_uuid())->>'tokens' is distinct from '25' then raise exception 'add'; end if;
  perform public.admin_adjust_tokens(u,'take_all',0,gen_random_uuid());
  if (select tokens from public.profiles where id=u) is distinct from 0 then raise exception 'zero'; end if;
end $test$;
rollback;
