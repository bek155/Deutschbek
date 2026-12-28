-- Run after deploying supabase/functions/db-task-push and provisioning Vault:
-- db_task_vapid_public, db_task_vapid_private, db_task_dispatch_secret.
-- The random dispatcher secret is scoped to this function, not the service-role key.
create extension if not exists pg_net with schema extensions;
select cron.schedule('deutschbek-task-notices-v299','*/2 * * * *',$job$
select task_private.due_notices();
select net.http_post(
 url:='https://gcodvokjgwqndtflpvva.supabase.co/functions/v1/db-task-push',
 headers:=jsonb_build_object('Content-Type','application/json','x-db-task-dispatch',
  (select decrypted_secret from vault.decrypted_secrets where name='db_task_dispatch_secret')),
 body:='{}'::jsonb,
 timeout_milliseconds:=55000
) where exists(select 1 from public.db_task_notices n join task_private.push_subscriptions s on s.user_id=n.user_id and s.created_at<=n.created_at
 left join task_private.push_deliveries d on d.notice_id=n.id and d.subscription_id=s.id
 where n.read_at is null and n.created_at>now()-interval '2 days'
 and (d.notice_id is null or (not d.sent and d.attempts<3 and d.tried_at<now()-interval '2 minutes')));
$job$);
