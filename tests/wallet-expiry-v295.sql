-- Read-only boundary/continuation checks; no user balances are touched.
select
 not wealth_private.token_expiry_due('2026-01-01 00:00+00','2026-01-01 00:00+00',null,'2026-01-03 23:59:59+00') as before_72,
 wealth_private.token_expiry_due('2026-01-01 00:00+00','2026-01-01 00:00+00',null,'2026-01-04 00:00+00') as exactly_72,
 not wealth_private.token_expiry_due('2026-01-01 00:00+00','2026-01-01 00:00+00','2026-01-04 00:00+00','2026-01-05 00:00+00') as once_per_episode,
 wealth_private.token_expiry_due('2026-01-05 00:00+00','2026-01-01 00:00+00','2026-01-04 00:00+00','2026-01-08 00:00+00') as rearmed,
 not wealth_private.token_expiry_due('2025-12-01 00:00+00','2026-01-01 00:00+00',null,'2026-01-03 23:59:59+00') as deployment_grace,
 wealth_private.token_balance_after_reset(0,0)=0 as zero_at_deadline,
 wealth_private.token_balance_after_reset(1,1)=-2 as hourly_continues,
 wealth_private.token_balance_after_reset(200,200)=-100 as floor_preserved;
