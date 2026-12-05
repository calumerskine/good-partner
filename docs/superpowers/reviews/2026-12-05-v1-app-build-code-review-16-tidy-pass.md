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

## Re-review of fix round 1 (ffe151d..cdb68d4)

Three commits: `cb0df9c` (I1 and m3), `b7ca983` (m2) and `cdb68d4` (m1). m4 was left for the product owner. Read:

- the builder's report and the whole package
- `use-loop.ts` (`buildLoop`, and the `days` and `swaps` queries)
- `hooks/loop/adapt.ts` (`pickRun`)
- `use-enrol.ts`
- `components/animation.tsx` (`ArrivalScope`, `useSnapOnTouch`)
- the account machine's `linking` and `reading` states

- **Spec compliance: fail.** I1 is not fixed. The new store drops the landing of a normal on-screen start (C1 below), so the
  success path that worked before this round no longer pans to Today.
- **Quality: changes needed.** 1 critical, 0 important, 1 minor.

### Per finding

| # | Status | From the code |
| --- | --- | --- |
| I1 | **Not fixed** (a regression on the happy path) | The reducer (`startStep`) is sound: start, a second start refused while pending, settle only while pending, taken. The failure path also holds. A screen that is showing, the original or one mounted on a return, sets the notice once during render (guarded by `took`), plays the haptic once in the effect, and then marks the outcome `taken`. The landing path is broken, though: see C1 |
| m1 | Fixed | `useSnapOnTouch([ringPulse])`. `ArrivalScope` only observes `onTouchStart` and never becomes the responder, so the control underneath gets its touch with no delay. The reaction is a `useAnimatedReaction`, removed on unmount. It ignores its first run (`before === null`), and it cancels a pulse that is still in its `withDelay` or already in flight. At 1, `ringPulseFrame` draws nothing. Later touches set an already-finished value to 1 again, which is harmless |
| m2 | Fixed | `linkStep` answers `settled` for the same id when it is no longer anonymous. `linkWith` then returns `signedInExisting` before calling `signInWithToken`, so the session is not touched. In both event orders the account step ends in `toRead("submit")`. If the link event comes first, `linking` gets `settled: true`, and any outcome leads to the read. If the outcome comes first, `signedInExisting` leads to the read, and `reading` ignores the later `signedInElsewhere`. The off-device case has no link event, and the outcome alone leads to the read. `readExisting` then reads the claimed account |
| m3 | Fixed for failures | A failure carries `from {runId, userId}`. It is shown only while the loop is on that run for that user, and dropped otherwise. An account switch without a reload is caught by `userId`, and sign-out and delete reload the app. A landing stored while the user is away is dropped at the next program's end, because its run is `completed` by then, so it never pans. See m5 for the one order where a failure is dropped too early |

**The orders asked about:**

| Order | Result |
| --- | --- |
| Settle while showing, failure | Correct |
| Settle while showing, success | Broken (C1) |
| Settle while away | Waits in the store, correctly |
| Return after a failure | Shown once, if the loop is ready (see m5) |
| Return after a success | Can only happen at the next program's end, where the landing is dropped. Correct |
| Second start while pending | Refused twice over, by `pending` and by `startStep` |
| Sign-out or account switch with something stored | Cleared by the reload, or dropped by `userId` |
| A success pans only from the screen the user is on | Yes: `startReaction` needs `active` |
| A success pans exactly once | Yes, when it pans at all. The `taken` dispatch makes the reaction `none` afterwards |

**The builder's stated dependency.** It is true that `enrolProgram` awaits
`qc.refetchQueries({ queryKey: runsQueryKey(userId) })` before it returns (`use-enrol.ts` 73). The `existing` path
returns without a refetch, but there the active run is already in the cache. The dependency does not hold, though:
a refetched runs list is not enough for the loop to show the new run. See C1.

### New defects

#### Critical

**C1. A successful start is dropped, not panned, because the loop is still loading the new run.**
`good-partner/src/components/ending/rules.ts` 154–165 (`startReaction`'s last line) and `next-program-region.tsx`
171–188 and 243, with `hooks/use-loop.ts` 121–124 and `hooks/loop/adapt.ts` 95.

- **Why.** Once the runs refetch lands, `pickRun` makes the new active run the run in hand. `useLoop`'s `days` and
  `swaps` queries are keyed by that run's id (`['db','days',runId]`), so they have no data yet. `buildLoop` then
  counts them as missing and returns `status: "loading", run: null`.
- **What happens.** The `landed` settle is dispatched in the microtask straight after `enrol` resolves, before any
  network fetch can finish. The settle's render therefore sees `at.run === null`. `startReaction` falls through to
  `{ kind: "drop" }`, and the effect dispatches `taken`.
- **Scenario.** This needs no stall.
  1. A subscriber taps "Start this program". The run is created and the spinner stops.
  2. The screen stays on the next-program region with the held card. When the days query arrives, the loop shows the
     new active run, but the outcome is already gone, so nothing pans.
  3. The Start button is live again. A second tap resolves to `existing`, settles `landed`, and pans this time,
     because the loop is ready. The close also works.
- **Severity.** Nothing is lost, but every successful next-program start leaves the user on a stale screen that asks
  them to start again. This was the one success path that worked before the round.
- **Check gap.** The check has no case for `landed` with `run: null`. Its `run: null` case covers only a failure.
- **Fix.**
  1. In `startReaction`, treat `at.run === null` as `none` (wait) for both kinds, not as `drop`.
  2. Better still, for a `landed` outcome with the same user, go to Today when `at.run` is null, is the new run, or
     is still the `from` run. Drop only when the loop is ready on a third run, or on the new run `completed`. Today
     already copes with a loading loop.
  3. Add cases: landed with `run: null` gives `today` (or `none`), and landed on `from.runId` while loading.
  4. Add to the device pass: an unstalled start reaches Today on the first tap.

#### Minor

**m5. A failure seen while the loop is briefly not ready is dropped, not kept.** `rules.ts` 162.
- **Why.** A `failed` outcome with `at.run === null` reads `drop`. The loop can be `loading` or `error` with
  `run: null` on a return, for example after a cold cache miss on days or swaps, or a refetch error on any needed part.
- **Scenario.** A start fails while the user is away. They come back while the loop is momentarily loading. The
  failure is marked taken and never shown, which is the I1 symptom again for this order.
- **Fix.** This is the same change as C1: `run === null` waits (`none`). Add the case.

## Re-review of fix round 2 (e070750..798419c)

One commit, `798419c`. I read the package and traced the ordinary path through the real code: `use-enrol.ts`,
`use-loop.ts` (`buildLoop`, and the `days` and `swaps` queries keyed by run), `adapt.ts` (`pickRun`), and
`next-program-region.tsx` 168–190. I also ran `rules.check.mjs`: 19 pass.

- **Spec compliance: pass.** C1 and m5 are fixed, as the ruling asked.
- **Quality: approved.** There are no new defects. The builder's departure should stay.

### The ordinary path, traced

1. **The tap.** `start` dispatches `start`, and the record becomes `{since, from: {r1, u}, outcome: null}`. Start
   shows its spinner, and `starting` holds the card.
2. **`enrolProgram` inserts the run and awaits `refetchQueries(runs)`.**
   - The runs observer re-renders, and `pickRun` now names the new active run `r2` as the run in hand.
   - `days` and `swaps` switch to keys for `r2`, which have no data, so `buildLoop` returns `status: "loading"` with
     `run: null`.
   - `enrol` resolves in a microtask after that, and no network fetch can finish in between.
3. **The settle.** The record becomes `{since: null, from, outcome: landed r2}`.
4. **The render that follows.** Its input is `ready: false`, so `run` reads null. The outcome is a landing for the
   same user, so the answer is `today` (`rules.ts` 171). Even if the days had already arrived, `ready` on `r2 active`
   also gives `today` (line 172).
5. **The effect** (`next-program-region.tsx` 185–190):
   1. `nav.goToday()` runs once.
   2. `taken` follows, because the store's outcome is still this same object.
   3. The store is now `{since: null, from, outcome: null}`, with nothing pending and nothing to act on.
   4. The next render reads `none` and the effect returns early, so there is no second pan.

   `from` is left behind, but it is inert. The next `start` replaces it.
6. **m5.** When a failure settles, the runs did not change, so the loop is still `ready` on `r1` and the failure is
   shown. If the loop is not ready (loading, or an error with no run), the failure waits (`none`, line 168). It then
   shows on `r1` or is dropped on any other run. Another user's outcome is dropped before anything else (line 165).

### The builder's departure: keep

A landing is dropped when the loop is `ready` on the new run and that run is already `completed`.

- **Scenario.**
  1. A start stalls, and the user backs out after 10 s.
  2. It then succeeds while they are on Today. Nothing is showing `next`, so the landing stays in the store.
  3. The JS context lives on through the whole new program. Its end opens `next`, where the loop is ready on `r2`,
     now `completed`.
- **Without the departure,** the line 171–172 rule would answer `today`, and the user would be panned off the screen
  they had just opened for their next choice.
- **With it,** the stale landing is dropped and marked taken.
- **The cost:** none. A real, fresh landing can never see its own new run as completed.

**A residual, not graded.** In that same scenario, if the loop were not `ready` the moment `next` opened, the stale
landing would read `today`. On that path every part the loop needs is already cached (the run id does not change at a
program's end), so the loop is ready on the first render. A cold relaunch empties the module store anyway. If you want
to close it completely, clear any `landed` outcome when a Today screen sees its run active. That is not needed for v1.

### New defects

None.
