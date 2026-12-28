# Deutschbek 308 — server token validation

- Existing balances remain unchanged. The new ledger starts at deployment; old unverified client-only pending deltas are intentionally not credited.
- Lesson flashcards award +1 once per normalized German word per account. Repeat actions remain available on every device.
- Normal and final test answers are checked against the existing trusted content catalogue; the first correct question earns +1 or +3, wrong submitted answers cost −1. Repeated correct answers earn nothing. Matching earns its existing +1…+5 per distinct complete deck; Asaka retains its half-unit conversion on the server.
- The catalogue is finite and derived from the built-in lesson data; trusted admin-uploaded lessons are checked directly. This blocks arbitrary balance requests and replay but does not establish that a learner truly memorized a publicly available answer.
- Existing task, Arena, admin, purchase, welcome, daily and hourly/72-hour balance rules are not rewritten. The eight-section USTOZ and legacy admin imports are untouched.
- An offline learner can continue studying; the device queues evidence, not token amounts. Tokens appear only once the server accepts. The server ignores old raw plus/minus sync parameters.

## Deployment
1. Apply `supabase_rewards_v308.sql`, then `supabase_reward_catalog_v308.sql`. Generated catalogue refresh: `node scripts/build-reward308.cjs`.
2. Apply `supabase_rewards_activate_v308.sql`. This patches only the raw-delta line in the installed sync function; it refuses an unknown function body.
3. Run `tests/reward-v308.sql` (rollback fixture) and `node --test tests/*.test.cjs tests/*.test.js`.
4. Publish the app with the version-matched worker. The old fallback RPC is not allowed to mint tokens.
