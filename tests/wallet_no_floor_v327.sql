-- Run against the migrated database. Every temporary change is rolled back.
begin;
do $$
declare student uuid; task uuid:=gen_random_uuid(); balance integer; delta integer;
begin
  assert wealth_private.hourly_balance(-100,1)=-101, 'floor -100 remains';
  assert wealth_private.hourly_balance(-500,50)=-550, 'negative hourly charge';
  assert wealth_private.hourly_balance(-2147483648,100)=-2147483648, 'integer underflow';
  select id into student from public.profiles order by id limit 1 for update;
  assert student is not null, 'need one profile for rollback-only integration test';
  perform set_config('request.jwt.claim.sub',student::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',student::text)::text,true);
  insert into wealth_private.activity(user_id) values(student) on conflict do nothing;
  update public.profiles set tokens=-100 where id=student;
  update wealth_private.activity set last_active_at=now()-interval '2 hours', token_expiry_enabled_at=now()-interval '2 hours', token_reset_at=null, penalty_cursor_at=now()-interval '2 hours', usage_cursor_at=now()-interval '2 hours' where user_id=student;
  perform wealth_private.expire_one(student);
  select tokens into balance from public.profiles where id=student;
  assert balance=-104, format('2 hours after -100: %s',balance);
  update public.profiles set tokens=-200 where id=student;
  update wealth_private.activity set last_active_at=now()-interval '73 hours', token_expiry_enabled_at=now()-interval '73 hours', token_reset_at=null, penalty_cursor_at=now()-interval '73 hours', usage_cursor_at=now()-interval '73 hours' where user_id=student;
  perform wealth_private.expire_one(student);
  select tokens into balance from public.profiles where id=student;
  assert balance=-346, format('negative balance at 73 hours: %s',balance);
  update public.profiles set tokens=500 where id=student;
  update wealth_private.activity set last_active_at=now()-interval '73 hours', token_expiry_enabled_at=now()-interval '73 hours', token_reset_at=null, penalty_cursor_at=now()-interval '73 hours', usage_cursor_at=now()-interval '73 hours' where user_id=student;
  perform wealth_private.expire_one(student);
  select tokens into balance from public.profiles where id=student;
  assert balance=-2, format('positive balance at 73 hours: %s',balance);
  update public.profiles set tokens=-100 where id=student;
  update wealth_private.activity set last_active_at=now(), token_expiry_enabled_at=now(), token_reset_at=null, penalty_cursor_at=now(), usage_cursor_at=now() where user_id=student;
  select ustoz_private.course326_retry_credit(student,task,'v1',2,0,20) into delta;
  select tokens into balance from public.profiles where id=student;
  assert delta=-20 and balance=-120, format('retry delta %s balance %s',delta,balance);
  select ustoz_private.course326_retry_credit(student,task,'v1',2,0,20) into delta;
  select tokens into balance from public.profiles where id=student;
  assert delta=0 and balance=-120, format('duplicate retry delta %s balance %s',delta,balance);
end $$;
select 'PASS: hourly balance, inactivity, positive reset, negative debt, retry deduplication' as result;
rollback;
