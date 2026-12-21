begin;
do $test$
declare u1 uuid:=gen_random_uuid();u2 uuid:=gen_random_uuid(); rr uuid; s jsonb; c text; k text; blocked boolean;
begin
 foreach k in array array['daily','weekly'] loop
  perform set_config('request.jwt.claim.sub',u1::text,true);execute 'set local role authenticated';
  s:=public.arena_event(k);rr:=(s->>'id')::uuid;c:=s->>'code';
  if (public.arena_state(rr)->>'event_kind')<>k then raise exception 'event config';end if;
  if (public.arena_resume()->>'id')::uuid<>rr then raise exception 'resume failed';end if;
  perform set_config('request.jwt.claim.sub',u2::text,true);s:=public.arena_event(k);if (s->>'id')::uuid<>rr then raise exception 'different scheduled rooms';end if;
  blocked:=false;begin perform public.arena_start(rr);exception when others then blocked:=true;end;if not blocked then raise exception 'manual start accepted';end if;
  execute 'reset role';
  update arena_private.rooms set event_at=clock_timestamp()-interval '1 second' where id=rr;
  perform arena_private.sweep();
  if (select status from arena_private.rooms where id=rr)<>'running' then raise exception 'Scheduled start failed';end if;
  update arena_private.rooms set starts_at=clock_timestamp()-interval '1 hour' where id=rr;perform arena_private.sweep();
  if (select status from arena_private.rooms where id=rr)<>'finished' then raise exception 'Scheduled finish failed';end if;
 end loop;
 perform set_config('request.jwt.claim.sub',u1::text,true);execute 'set local role authenticated';
 s:=public.arena_create_v2('Asaka',1,array['A1','A2','A3','A4'],10,10,2,false,'test');rr:=(s->>'id')::uuid;c:=s->>'code';
 perform set_config('request.jwt.claim.sub',u2::text,true);perform public.arena_join(c);
 execute 'reset role';update arena_private.members set last_seen=clock_timestamp()-interval '95 seconds' where room=rr and uid=u1;
 execute 'set local role authenticated';s:=public.arena_state(rr);
 if not (s->>'host')::boolean then raise exception 'Host failover failed';end if;
 perform public.arena_start(rr);s:=public.arena_resume();if (s->>'id')::uuid<>rr then raise exception 'resume running failed';end if;
 execute 'reset role';
end $test$;
rollback;
select 'PASS: both scheduled events, same room, automatic starts and finishes, host timeout transfer, reconnect' as result;