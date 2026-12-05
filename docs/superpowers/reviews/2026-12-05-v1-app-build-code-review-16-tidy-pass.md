---
name: v1-app-build-code-review-16-tidy-pass
description: Code review of wave 4's schema pass and parked fixes on feat/v1-tidy (a646627..4dde9f6, six commits) — the second migration (analysis spend cap, email_in_use dropped), three sign-in hardening items, the shared TextAction / letterLimit moves and the capped start hold, the Today ring pulse, the paywall's copy-fault form, and the capture patterns. Read before a fix round on next-program-region.tsx, auth.ts's linkWith, stage-tiles.tsx's pulse, or the 20261205000002 migration.
---

# Code review 16: the tidy pass (wave 4)

Branch `feat/v1-tidy`, commits `582909a`, `39267cb`, `a747ab4`, `9c0e6f0`, `d88400f`, `4dde9f6`. Read: the whole
review package (commit list, stat, full diff), the builder's report, reviews 07/10/13/14 (re-review and parked
notes), the ledger's "Parked for wave 4" lines and rulings 17, 18, 21, 22, and the touched files in full where the
diff's context was not enough (`next-program-region.tsx`, `account-step.tsx` and `machine.ts`, `home-scene.tsx` and
`region.tsx`/`region-kept.ts`, `use-enrol.ts`, `today-region.tsx`'s deal latch, `use-delete-account.ts`,
`pending-auth.ts`, the first migration's sections 7 and 8). Ran `auth-rules.check.mjs` (36 pass). Did not re-run the
suites.

- **Spec compliance: pass.** Every item was done as asked, and each original scenario is closed.
- **Quality: changes needed.** One important finding, in the part of C3 that goes beyond the brief.

Counts: 0 critical, 1 important, 4 minor.

## What holds

- **The migration is safe on the hosted project.** It runs after `20261205000001` on a database with real rows:
  - Nothing in it touches a user table. `drop function if exists public.email_in_use(text)` takes its grant with it.
  - `drop table if exists private.email_checks` removes the only table that needed it, plus both partial indexes.
    Its FK to `auth.users` is on the dropped side, so there is nothing to cascade.
  - The old sweep's plpgsql body named `email_checks`. It is not bound at create time, so the drop does not fail, and
    `create or replace` swaps in the new body in the same file.
  - The pg_cron job calls `select private.sweep_anonymous_users()` by name and needs no change.
  - `grep` across `good-partner/src`, `good-partner/scripts` and `supabase/` finds no live `email_in_use`,
    `emailInUse`, `email_checks`, `GP301`, `emailChecksSpent` or `supabase/pending`. Only history comments remain,
    plus the first migration's own text, which `errors.check.mjs`' `RETIRED` set handles.
  - It is idempotent: `if not exists`, `create or replace`, `drop … if exists`, and revokes and grants that repeat
    harmlessly.
- **The cap function is sound.**
  - It is `security definer` with `search_path = ''` and schema-qualified names.
  - Execute is revoked from `public, anon, authenticated` (this also covers Supabase's default grant on new `public`
    functions) and granted to `service_role`.
  - Both tables sit in `private`, whose usage the first migration revokes, and they also get `revoke all`.
  - The count is atomic. The day row is upserted and then locked `for update` before any read. Every call that day,
    the same user's included, is serialised on that row, so two calls cannot both take the last slot. Under READ
    COMMITTED, the `on conflict do nothing` of a racing first insert waits for the other commit and then sees its row.
  - The UTC day is computed once, from `now()`.
  - A refused call writes nothing: there is no user row on refusal, and the day row only gets its `n = 0` seed.
  - User counts cascade on `auth.users` delete, and the day total stays.
  - Fail-closed is the edge function's job (`slotOf`: anything but `true` is `capped` or `unread`), and it is
    unchanged.
- **Smoke case 19 asserts what it claims.** It checks:
  - five granted and the sixth refused, with both counts checked to be unchanged
  - another user not held
  - 499 → 500 → refused for two users, with the total pinned at 500
  - yesterday's full counts not holding today, the earlier user day dropped and yesterday's total untouched
  - `22004` on a null user
  - `has_function_privilege` for three roles
  - `authenticated` and `anon` each refused execute and both table reads with `42501`. The table reads are refused on
    schema usage, which is still the client's real barrier.
  - the cascade
  - `to_regprocedure` and `to_regclass` both null for the dropped objects.

  The whole file runs in `begin … rollback`, so the day-row edits do not leak into the local data.
- **`database.ts`** loses only the `email_in_use` row. It deliberately leaves out `take_analysis_call`, which only the
  service role can call, and says so in the header. No union is widened.
- **B1 and B2** are exactly the reviewed fixes.
  - `tokenLive` takes `exp*1000 > now + 60_000`, with the 59, 60 and 61 s cases.
  - `localTeardown` now awaits `clearPendingAuth()`, which swallows its own storage errors and so cannot abort the
    teardown. Both sign-out and delete run it.
- **B3's pin cannot link the wrong user.** `linkWith` reads `{id, isAnonymous}` before the prompt. `linkStep` links
  only when the same id is still held and still anonymous. Everything else is a no-op.
- **B3's "cancelled" on a claim confirmed on this device is the right outcome, and the user is not stranded.** The
  account machine already handles it: a checked link emits `signedIn`. In `linking` that sets `settled`, and the
  `cancelled` outcome then goes to `toRead("submit")`. If `cancelled` lands first, the machine is back in `form`,
  where `signedInElsewhere` (checked) also goes to `toRead("submit")`. Either order, the user continues into the
  account they just confirmed, and nothing is lost. The old code signed in with the provider token instead, which
  swapped the claimed account for the Apple or Google one.
- **C1, C2.**
  - `git mv` with three importers updated; no import of the old path remains.
  - `letterLimit` and `LETTER_MAX` now live beside `letterOk`, and `letterOk`'s default is `LETTER_MAX`.
  - No caller of the removed `ending/rules` exports remains.
- **C3's cap** is the pure `startHoldLeft` with 7 cases, a clock going back included. Back and the close are released
  once it runs out.
- **The module store cannot carry one user's start into another account.** Sign-out and delete both end in
  `nukeLocalDatabase` → `reloadAppAsync`, which drops the module. A second start is refused while one is stored,
  because `start` guards on the shared `since`.
- **D.**
  - `pulse` and `pulseDelay` are optional with defaults, so every existing `StageTiles` caller (the program screen,
    the gallery, the board) is unchanged.
  - `withTiming` runs once, with no repeat, so the pulse cannot loop.
  - Reduce Motion is guarded twice: `dealKindOf` never yields `arrive` or `oneMore` under it, and `pulses` checks it.
  - `cancelAnimation(ringPulse)` runs on unmount.
  - The effect depends on `pulsing` alone. A refetch that re-renders with the same tile does not replay, because
    Today is a kept region and its `dealing` latches per card. A new deal on a new current tile does replay.
  - Border Views only, no shadow, as the catalogue's RN note asks.
- **E.** `noneReason` is additive.
  - Every `none` the store causes still shows Retry: `offer.status === "none"` (no key, a failed fetch or an empty
    offering) and a ready offering with no annual price.
  - A copy fault drops only the Retry. The `noOffering` panel and the `noOfferingCta` close link stay, so there is
    always a way through.
  - No string literal was added.
- **F.** The four lines change as described. `[0-9]*-*.png` and `dark-[0-9]*-*.png` (bash) take frame names of any
  width, and the script's notes stay out because they do not start with a digit.

## Per item

| Item | Done | Original scenario closed? |
| --- | --- | --- |
| A1 cap as migration 2 | Done as asked (idempotent; pending file deleted; check moved to the migration) | Yes, ruling 18's cap exists. The function's timing on a served stack is unmeasured (Kong down; see last section) |
| A2 drop `email_in_use()` | Done, with its table, the sweep clause, `emailInUse`, `GP301`/`emailChecksSpent`, the `database.ts` row, old smoke rows | Yes. No dangling grant, policy, cron step or caller |
| A3 types diff | Done (generated diffed; only Functions differ; `take_analysis_call` left out on purpose and recorded) | Yes |
| B1 `tokenLive` margin | Done | Yes (review 10 M1) |
| B2 pending record on delete | Done (via the shared `localTeardown`; sign-out already did it) | Yes |
| B3 guest pin | Done | Yes for the review's scenario. See minor m2 for a residual that was there before and is now easier to reach |
| C1 `TextAction` to `ui/` | Done (three importers, not two) | Yes |
| C2 `letterLimit` to `utils/loop/` | Done, cases moved and extended | Yes |
| C3 back hold capped at 10 s | Done, and extended past the brief with a module store | The cap: yes. The extension: partly, see important I1 |
| D `StageTiles.pulse` + Today pulse | Done | Yes (review 07 minor 11 and "As built" 4). Skip not wired (m1) |
| E store vs copy `none` | Done | Yes (review 13 N1) |
| F capture patterns | Done | Yes |

## Findings

### Critical

None.

### Important

**I1. A start that settles after the user came back to a *new* next-program screen is lost on that screen.**
`good-partner/src/components/ending/next-program-region.tsx` 105, 152–159, 206–227.

- **The problem.** `next` is not a kept region (`region-kept.ts`: only today, board and profile), so it unmounts when
  the camera leaves and mounts fresh on return. `start`'s closure checks `live.current`, and `live` is the ref of the
  instance that began the start. That instance is gone, so the ref is `false` for good.
- **Failing scenario, the start fails.**
  1. A captive portal stalls the start.
  2. After 10 s the user backs to Today, then taps Today's ending button. `openEnding` reaches `choose` and pans to
     `next`.
  3. The fresh screen shows the Start button spinning, which is right: `since` is in the store.
  4. The request fails. The old closure sees `live.current === false` and writes `late` to the store.
  5. The screen on display never reads it. `failed` is plain state, seeded from the store only at mount and at the
     entry latch. The spinner stops with no notice and no haptic.
  6. The message then turns up on a later visit, out of context.
- **Failing scenario, the start succeeds.** The same steps, but the request succeeds.
  1. `nav.goToday()` is skipped, so the user stays on the next-program screen while their new run is already active.
  2. The offer is still read ("even once the new run is active"), and Start is live again.
  3. A tap on the same program resolves to `existing` and pans. A tap on another program fails on the one-active-run
     index and shows "couldn't start".
  4. Close still works, so nobody is trapped, but the screen is stale and misleading.
- **Why it matters.** This is the very path the store was added for: "a region that comes back still shows it
  pending".
- **Fix.** Make the settle store-driven, not closure-driven.
  - `start` always writes its outcome to the store, `{ since: null, late: message }` or `{ since: null, landed: Date.now() }`.
  - The region reacts while `active` with one effect on `record`:
    - `late` present: `setFailed(late)`, `haptics.warn()`, clear `late`.
    - `landed` present: `nav.goToday()`, clear `landed`.
  - Alternatively, replace the per-instance `live` ref with a module-level "an instance is active" flag that every
    instance's `[active]` effect maintains. Either way, add the case to the device pass: stall, back after 10 s,
    re-enter, let it settle.

### Minor

**m1. The pulse is not cut by a touch that skips the deal.**
`good-partner/src/components/ui/stage-tiles.tsx` 124–133, with `today-region.tsx`'s deal skip.
- **The rule.** The catalogue's `today-ring-pulse` reads "Interrupt / skip: Snaps with the arrival". The motion rule
  says everything over 200 ms can be skipped. This pulse runs 400 ms after a 420 ms delay.
- **Scenario.** The user touches at 100 ms to skip the arrive deal. The card snaps, and 320 ms later a ring still
  leaves the tile.
- **Severity.** It blocks nothing, which is why it is minor. The builder flagged it.
- **Fix.** Pass a `skipped` signal down (or clear `pulse` when `deal.skip()` fires). The effect then
  `cancelAnimation`s and sets `ringPulse` to 1, so `ringPulseFrame` reads opacity 0.

**m2. A claim confirmed *off this device* mid-prompt reads as cancelled, and the retry it invites replaces the
claimed account.** `good-partner/src/utils/supabase/api/auth-rules.ts` 133–136, `auth.ts` 92.
- **Scenario.**
  1. A guest has a pending claim and opens the Apple prompt.
  2. Meanwhile the claim link is opened on a laptop (D §7 allows that).
  3. The session's refresh brings `is_anonymous: false` under the same id. With no link event on this device,
     `cancelled` drops the machine to `form` with no notice.
  4. The user taps Apple again. Now `started` is a settled user, so `linkStep` answers `signIn`, and
     `signInWithToken` swaps the device onto the Apple account. The claimed account and its answers are left behind.
- **Severity.** The old code did the same swap on the first tap, so this is not a regression. Now the swap is one tap
  further away and the user has no reason to expect it.
- **Fix.**
  - Give `linkStep` a fourth answer, `settled`, for the same id now non-anonymous. `linkWith` returns
    `{ kind: "signedInExisting" }` without touching the session, and the machine then reads that account, as it does
    for `not_a_guest`.
  - Add a case.

**m3. `late` is not tied to the run it belongs to.** `next-program-region.tsx` 49–58, 222.
- **Scenario.** A late failure is stored, and the user never reopens `next` (for example, the nav's own `start` step
  begins a program, and it does not touch the store). The failure line then shows on the next-program screen at the
  *next* program's end, if the JS context lives that long.
- **Fix.** Store `{ runId, message }` and show it only while `loop.run?.id` is that completed run, or clear `late`
  when the loop's run is no longer `completed`. Folding this into I1's fix is natural.

**m4. The copy-fault panel still says "Check your connection and try again".** `paywall-screen.tsx` 150–158 and
`paywall-body.tsx` 73–78.
- **The problem.** With the Retry gone, the copy-fault form shows the store panel's `noOfferingBody` ("Check your
  connection and try again. You can keep going in the meantime."), which points the user at a cause that is not the
  cause. The way through (Continue) is there, so nobody is trapped.
- **Fix.** This is a copy matter, not code. Raise a copy gap with Valentin for a neutral line, or accept it, since a
  copy fault is an editor's slip that `check:content` should catch before release. No string should be added in the
  component.

## Beyond the brief

| What | Judgement |
| --- | --- |
| C3's module store (`since`, `late`, `useSyncExternalStore`) and "a late success does not pan a user who left" | **Keep, with I1 fixed.** It keeps a returning user from starting twice and shows the pending state correctly. The not-panning rule is right for a user who left. Only the settle path is wrong for a user who came back. |
| `revoke all` on the two cap tables | Keep (defence in depth beyond the schema revoke). |
| `errors.check.mjs` `RETIRED` set and the drop assertion | Keep. |
| `letterLimit` NaN, fraction and gate-seal agreement cases | Keep. |
| The gallery's replayable pulse entry | Keep. |
| `chore(capture)` commit type | Fine. |

## Could not verify without a device or the hosted project

- **The edge function against the migrated database.** The local Kong gateway is down, so `functions serve` was never
  run. Still unmeasured:
  - the function's real round trip through `take_analysis_call`
  - the model's shortened timeout
  - that the hosted `service_role` can execute the function over PostgREST
- **Concurrency of the cap under real parallel calls.** The lock argument above is by reading. The smoke test runs on
  one session.
- **`supabase db push` of migration 2 on the hosted project.** The drop order is fine by reading. That the cron job
  still runs the next night needs the hosted `cron.job_run_details`.
- **The pulse's look against the lab.**
  - that the 3 px border at 1.22 scale matches
  - that the track container does not clip it on Android
  - its timing, counted from the header's mount and not the deal's clock
  - the One more today cue at contact + 10
- **C3 on Android.**
  - back is swallowed for 10 s and then pans
  - the close re-enables
  - I1's re-entry path, once fixed: stall a start behind a captive portal, back after 10 s, re-enter, let it fail and
    then let it succeed
- **B3 on a device.** That `getSession()` after the native prompt already reflects a link adopted during it, and how
  the account step looks in both event orders.
- **E with a deliberately broken `body.annualPrice` in a staging dataset.** The panel shows without Retry, and
  Continue closes.
