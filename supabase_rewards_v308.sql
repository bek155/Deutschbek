-- Deutschbek 308, stage 1: private, finite catalogue and server wallet event ledger.
-- Seed supabase_reward_catalog_v308.sql before activating supabase_rewards_activate_v308.sql.
create table if not exists wealth_private.study_reward_catalog (
 kind text not null check (kind in ('c','q','m','a')),
 item_hash text not null check (item_hash ~ '^[0-9a-f]{32}$'),
 units smallint not null check (units between 1 and 10),
 primary key(kind,item_hash)
);
create table if not exists wealth_private.study_reward_events (
 user_id uuid not null references public.profiles(id) on delete cascade,
 event_id uuid not null,
 kind text not null check (kind in ('card','quiz','final','match','asaka')),
 item_hash text not null,
 award_key text not null,
 units smallint not null,
 delta integer not null default 0,
 balance_after integer,
 created_at timestamptz not null default clock_timestamp(),
 primary key(user_id,event_id)
);
-- A positive award has exactly one identity per account, independent of device/attempt.
create unique index if not exists study_reward_once_v308 on wealth_private.study_reward_events(user_id,kind,award_key) where units>0;
create table if not exists wealth_private.study_reward_half (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 half smallint not null default 0 check(half in (0,1)),
 reset_epoch timestamptz
);
alter table wealth_private.study_reward_catalog enable row level security;
alter table wealth_private.study_reward_events enable row level security;
alter table wealth_private.study_reward_half enable row level security;
revoke all on wealth_private.study_reward_catalog,wealth_private.study_reward_events,wealth_private.study_reward_half from public,anon,authenticated;
