-- Finalize expired Arena games even if every device disconnected.
create extension if not exists pg_cron;
create index if not exists arena_running_start_idx on arena_private.rooms(starts_at) where status='running';
create or replace function arena_private.sweep() returns integer language plpgsql set search_path=pg_catalog,arena_private as $$
declare v_id uuid; n int:=0;
begin
 for v_id in select id from arena_private.rooms where status='running' and starts_at+make_interval(secs=>count*seconds)<=clock_timestamp() order by starts_at limit 100 for update skip locked loop
  perform arena_private.finish(v_id); n:=n+1;
 end loop;
 update arena_private.rooms set status='cancelled' where status='lobby' and created_at<clock_timestamp()-interval '1 hour';
 return n;
end $$;
revoke all on function arena_private.sweep() from public,anon,authenticated;
select cron.schedule('deutschbek_arena_finalize_v273','* * * * *','select arena_private.sweep()');
