# v1 app build: code review, 02 Database (F1)

Spec compliance: pass
Quality: changes needed

Reviewed `6a6efe3..e3efa19` (migration, seed, smoke test, config, templates, `database.ts`, `values.ts`,
`api/*`) against build spec 02 with its "As built", the spec review's 02 section, A §6.2 and M §3, §5.
Every table, check, index, policy, trigger rule, rule order, error code, grant and api shape matches.
The builder's stated differences (email confirmations on, `GP101` before RLS on a foreign swap, the
repeat check after the lock, `valid_sequence` lower bound) are sound. Grants were confirmed on the
local database: `delete_account` and `email_in_use` are executable by `authenticated` and
`service_role` only, `private.sweep_anonymous_users` by `postgres` only, the `private` schema has no
usage for `public`, `anon` or `authenticated`. The paywall, the day key's value and
`subscription_status` stay client-trusted, as M §3.1, §3.3 and §4.1 say.

| # | Severity | File and line | What is wrong | Why it matters | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `supabase/migrations/20261205000001_v1_revision.sql:635-675`; spec "As built", review row 1 | The `email_in_use` cap is per user, and a new guest user costs one unauthenticated request. The real bound is 10 checks per anonymous sign-in, so with `[auth.rate_limit] anonymous_users = 30` about 300 lookups an hour per IP, and no bound across IPs. Each throwaway guest also sits in `auth.users` for 30 days until the sweep. The owner flag in "As built" ("any app install can still learn whether ten addresses a day have accounts") understates this by more than an order of magnitude. | The owner decides on A §12 row 3 from that flag. Whether an address has an account on a relationship app is sensitive. | Correct the flag in "As built" (and the hand-back for S3b) to the real bound. Then either add a second cap keyed on the caller's address from `current_setting('request.headers', true)::json` (`cf-connecting-ip` on hosted, `x-forwarded-for` locally), or record that S3b should drop the RPC if its `updateUser({ email })` spike shows GoTrue already answers a taken address. |
| 2 | important | `supabase/loop_smoke_test.sql:702-704` (case 17) | "Clients cannot update `user_programs`" is asserted as u2, who owns no run in the whole test. The update matches 0 rows whatever the policies are. Adding `update using (user_id = auth.uid())` to `user_programs` would still pass. | The missing update policy is the only thing keeping `sequence`, `status` and `completed_at` server-owned: the frozen sequence, the run lock and the completion at 20 all depend on it. The case looks like proof but proves nothing. | Run it as u1 against u1's own runs: `update public.user_programs set sequence[1] = 'zz', status = 'abandoned' where user_id = u1`, then assert `row_count = 0` and that the program 2 run's `sequence[1]` is unchanged. |
| 3 | important | `good-partner/src/utils/supabase/api/errors.ts:22` | `notSignedIn: '42501'` also catches every RLS refusal, because Postgres raises `new row violates row-level security policy` as 42501 too (confirmed for `user_action_completions` and `user_swaps`). `dbErrorKind` will call an `upsertDay` on a run that is not the caller's, or a write after the session changed user, `notSignedIn`. | F4 and S3b build on `dbErrorKind`. A branch that reads `notSignedIn` as "session gone" will sign out or route to Welcome on an ordinary refusal. | Rename the key to `denied`, with a comment that it covers "not signed in" from the two functions as well as an RLS refusal. Update `errors.check.mjs` and the S3b/F4 hand-back line. |
| 4 | minor | `supabase/loop_smoke_test.sql:657-688` (case 17) | When u2 inserts a completion or a swap on u1's run with `user_id = u1`, both triggers pass: the run's owner equals `new.user_id`, and for a completion the slot and action can be valid. Only the policies' `user_id = auth.uid()` stops it. I confirmed 42501 for both in a rolled-back transaction, but no case covers that path, and the `user_swaps` insert policy is never reached by any case. | Someone could weaken a policy later, for example to the run-ownership `exists` alone, and the test would not notice. | Add to case 17, as u2: a completion on u1's run with `user_id` u1 and the run's true next slot and action, and a swap with `user_id` u1. Expect 42501 for both. |
| 5 | minor | `supabase/migrations/20261205000001_v1_revision.sql:390-393`, `511-514` | Both triggers run the repeat check before the ownership check. So any signed-in caller can learn whether slot n of any run id is done (23505 against GP001), or whether it is swapped. | Low: run ids are UUIDs that only their owner reads. It still tells someone about another user's progress. | Optional. Add `and exists (select 1 from public.user_programs p where p.id = new.user_program_id and p.user_id = new.user_id)` to the pre-lock repeat condition. A retry on the owner's completed run still reads as a repeat. |
| 6 | minor | `supabase/loop_smoke_test.sql:364-439, 880-881` | Gaps and brittleness. `GP106` is tested only with a wrong `program_id`, never with a wrong `profile`. No swap is tried on a non-active run, so `GP101`'s status branch is untested. Case 21 asserts that the sweep removed exactly 1 user across the whole database, so a local database with a month-old dev guest fails `check:db`. | Two rule branches have no case. One check can fail for reasons outside the code. | Add a wrong-profile swap and a swap on smoke3's abandoned run. In case 21, assert only on the four test users and take the returned count relative to a count made before the call. |

## Could not verify from reading

- That `postgres` can `delete from auth.users` with every auth cascade on the hosted plan (`delete_account`, the sweep). Spec risk §12 row 2, which only wave 4's push proves.
- That `create extension pg_cron` succeeds from a migration on the hosted project. The `do` block swallows a failure into a notice that a `db push` may not surface.
- That the CLI deep-merges `[remotes.production.auth.email]` over `[auth.email]` instead of replacing it. If it replaces, `double_confirm_changes` and the other base keys would push as defaults. `supabase config diff` in wave 4 shows this.
- The race reasoning under real concurrency. Under read committed, each statement after `for update` takes a fresh snapshot, so the post-lock repeat check, the count and `r.sequence` see a committed rival. That is reasoned, not run, because one transaction cannot show it.
- The `email_change` mail for a non-guest with `double_confirm_changes = true`: two mails, the old address's mail saying "confirm {{ .NewEmail }}". It was proven only for a guest, who has no old address.

## Re-review of fix round 1

Scope: `git diff e3efa19..1704745` only, against the "Fix round 1" table in spec 02.

Verdict: changes needed (finding 1 only).

| # | Status | Notes |
| --- | --- | --- |
| 1 | partly fixed | The corrected owner flag is accurate and is the part that matters. The new address cap adds a defect: see R1 and R2 below. |
| 2 | fixed | Case 17 now runs the run updates as u1 on its own runs (`sequence[1]`, then `status` and `completed_at`) and reads back the program 2 run. With an update policy added, either update would touch rows, so the case can fail. |
| 3 | fixed | The key is now `denied`, documented as covering both "not signed in" and a row-security refusal, and `errors.check` asserts it. Nothing else imported the old key. Spec 02 §5.2 still shows `notSignedIn` in its code block, but "As built" records the rename. |
| 4 | fixed | u2 sends smoke4's `user_id` on smoke4's run, with the true next slot 2 (`a02`) and an unswapped slot 3 for the swap. Every trigger rule passes, so the `42501` can only come from the policies. |
| 5 | fixed | Both triggers now read the run's owner, without a lock, before the repeat check, and raise `GP001` or `GP101` for a non-owner, whether the run is missing or not theirs. The order stays sound: a retry on the owner's completed run still reads as `23505`. The locked re-read still re-checks `user_id` and `status`, and the owner of a run cannot change because there is no update policy. The leak remains only for a caller who sends a spoofed `user_id` and already knows both the victim's user id and run id, because RLS checks run after BEFORE triggers. That is negligible. |
| 6 | fixed | A wrong `profile` raises `GP106`. A swap on smoke3's abandoned run passes the owner check and then raises `GP101` from the status branch. Case 21 now asserts that the sweep removed the count that was due, and still checks the four test users one by one. |

New defects from the fixes:

| # | Severity | File and line | What is wrong | Why it matters | The fix |
| --- | --- | --- | --- | --- | --- |
| R1 | important | `supabase/migrations/20261205000001_v1_revision.sql`, `email_in_use`, the `split_part(... 'x-forwarded-for' ..., ',', 1)` read | The cap keys on the **first** `x-forwarded-for` entry, which the client controls. Kong locally, and Cloudflare and the gateway on hosted, append the address they saw. They do not replace what the client sent, so the first entry is whatever the caller wrote. The cap therefore fails both ways. A bot sends a new `X-Forwarded-For` on each call and is never capped, which is the bypass the fix was meant to close. A bot can also send a victim network's address (a carrier NAT, an office) 30 times and lock every guest behind it out of `email_in_use` for the rest of the UTC day. Shared addresses also mean honest users can reach 30 a day without any attacker. | A cap that a header defeats gives false comfort, and S3b's account step can be shut for innocent users. | Key on an address the client cannot set: `cf-connecting-ip` on hosted (Cloudflare overwrites it), else the **last** `x-forwarded-for` entry, the one the gateway appended. Confirm which header reaches `request.headers` on the hosted project in wave 4. Tell S3b to treat `GP301` as "skip the pre-check and send the code anyway", never as a blocked claim. Or drop the RPC, as the corrected owner flag already argues. |
| R2 | minor | Same function; `private.email_checks` | Rows keyed by `ip_hash` have no owner and are never deleted. Each call with a new (spoofed) address inserts a new row, up to 10 per throwaway guest, so the table grows without bound. Also, the sha256 of an IPv4 address can be reversed by trying all 2^32 values, so "stored only as a hash" is pseudonymous, not anonymous. | Unbounded growth, and a privacy claim that overstates. | Delete rows with `day < current_date` in the nightly sweep job, or at the start of `email_in_use`. Describe the hash as pseudonymous, or add a secret salt from a `private` setting. |

The address counting itself is sound. `insert ... on conflict do update` serialises concurrent callers on the row. A `GP301` raise rolls back both increments, so the count stays at the cap and every later call is refused. The per-user and per-address increments commit or roll back together. With no header (psql), the function skips the address cap without error.

I did not send a request through the local API to see which `x-forwarded-for` entries reach PostgREST, because that would write rows outside a rolled-back transaction. R1 rests on how Kong and Cloudflare are documented to handle the header.

## Re-review of fix round 2

Scope: `git diff 1704745..3213a5b`, findings R1 and R2 only.

Verdict: approved.

| # | Status | Notes |
| --- | --- | --- |
| R1 | fixed | `email_in_use` now takes the address from `cf-connecting-ip` when it is present, otherwise from the last `x-forwarded-for` entry, and never from the first. Edge cases are handled: with no header, or an empty one, `hops` is null or `{}`, the index gives null, and only the per-user cap applies. Smoke case 19 varies the first entry on every call, and the 31st check is still refused. With both headers, `cf-connecting-ip` decides in both directions. The builder's probe through local Kong confirms that the gateway appends the address it saw. |
| R2 | fixed | The nightly sweep deletes address rows dated before `current_date - 2`. That keeps today's row, which is all the cap needs. Case 21 shows that a row from three days ago is deleted and a row from yesterday is kept. Rows keyed by user are bounded, one per user, and are removed with the user. The comments now call the stored value a pseudonymous hash. |

No defect introduced. Two things for wave 4 to confirm, which the builder already notes: these are deployment facts, not code faults.

- **Does `cf-connecting-ip` reach PostgREST on hosted?** If it does not reach PostgREST's `request.headers` on the hosted project, the code falls back to the last `x-forwarded-for` entry. Behind more than one proxy (Cloudflare, then the Supabase gateway), that entry can be the inner proxy's peer, such as a Cloudflare edge address shared by many users. All users behind that address would then share one cap of 30 a day. Check with one request on hosted before relying on the cap.
- **Trusting `cf-connecting-ip` is only safe behind Cloudflare.** Locally, Kong passes through a `cf-connecting-ip` the client sent, so the address cap can be dodged there. That is harmless for development. On hosted it holds only because every request goes through Cloudflare.

The cleanup runs only if pg_cron is scheduled. If the hosted push only gives the "not scheduled" notice, address rows grow again (see the earlier note on pg_cron).
