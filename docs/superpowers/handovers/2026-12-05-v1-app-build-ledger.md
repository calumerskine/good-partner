---
name: v1-app-build-ledger
description: The running record of the overnight v1 revision app build (2026-12-05): slices, branches, worktrees, what each agent was given and returned, rulings made without the owner, and what is blocked. Read first when picking this build up, or to see why something was decided.
---

# v1 revision app build: ledger

Started 2026-12-05 by Calum's word: fold Valentin's final lab notes in, write the build specs in
parts, have them reviewed, build each slice with agents (worktrees where the split is clean),
merge down, tidy. Full authority given; no production service is in public use.

## Where things are

| Thing | Where |
| --- | --- |
| Integration branch | `feat/v1-app`, worktree `.claude/worktrees/v1-app`, cut from `master` at `7243d16` |
| Round 4 of lab feedback | `feat/v1-round4`, worktree `.claude/worktrees/v1-round4` |
| Build architecture (slices, ownership, contracts) | `docs/superpowers/specs/2026-12-05-v1-app-build-00-architecture.md` |
| Per-slice specs | `docs/superpowers/specs/2026-12-05-v1-app-build-NN-<slice>.md` |
| Blocked items | `docs/superpowers/handovers/2026-12-05-v1-app-build-blocked.md` |
| New worktree helper | copies `node_modules`, env files, `.vercel`; sets the app's dataset to `revision` |

Baseline on `feat/v1-app` before any change: typecheck 0, lint 0, `npm run check` 471 pass.

## Rulings

Format: what was decided, why, what it costs if wrong.

1. **The "next device build" is the whole v1 revision in the app** (design §15, phases 0 to 6), plus
   round 4. Why: the lab is finished and the app is untouched. Cost if wrong: scope larger than
   wanted, but each slice merges on its own and can be left out.
2. **Parallel slices over the serial phase order.** A foundation in two waves (database, rules,
   content; then the shell with stubs), then feature slices in separate worktrees meeting at typed
   contracts. Why: one night. Cost: the app does not run between waves, only at the end of each.
3. **Nothing is sent to Valentin.** The round 4 resolve commands are written out for Calum to run.
   Why: replies and resolves are messages in the team's name, and were held for Calum before.
4. **The app reads Sanity `revision`;** `production` is not written. Why: installed builds read it.
5. **Round 4 readings:** the soft offer waits 4 s ("halfway" between at once and 8 s) and becomes a
   CMS number; the new free-block line on the program screen is taken as the "word in the
   onboarding" that replaces Today's first-time line; two threads left open without a reply
   (Done pins nothing, the number pad for times) are as built.

## Log

- 00:35 Pulled the lab notes: 6 open, 14 closed by Valentin, 2 new. Committed on `feat/v1-app` (`f8dad0d`).
- 00:50 Dispatched: the architect (build architecture doc) and round 4 (spec, CMS, lab).
- 01:00 Round 4 built and merged into `feat/v1-app` (`aad1c83`, `1478b8b`): the free-block line, the
  first-time line retired, Done's order, `paywallPage.variants.soft.waitSeconds` (4). Lab checks
  pass. Not deployed; nothing sent. Resolve commands: round 4 spec, "Ready to send".
- 01:15 Architecture written (`7ab6b01`): D0, then F1 F2 F3 F5, then F4, then S1 S2 S3a S3b S4 S5 S6
  S7, then integration. Changes from the first proposal are in its §1.
- 01:20 Dispatched fourteen spec writers, one per slice (specs 01 to 14), all reading `feat/v1-app`.
- 01:45 Thirteen of fourteen specs in (06 shell still being written). Requested contract amendments
  collected for one reconciliation pass; they become
  `docs/superpowers/specs/2026-12-05-v1-app-build-contract-amendments.md`, which wins over the
  architecture's §6 where they differ.
- 01:50 D0 Ground built on `feat/v1-ground` and merged (`6a6efe3`): 214 files deleted, 9 trimmed,
  placeholder shell, `types/domain.ts`. Typecheck 0, lint 0, `npm run check` 162 pass,
  `check:content` passing against `revision`. Its spec was proven in a scratch copy first.
- 01:55 Three spec reviewers dispatched (foundations 02 to 05; features 07, 08, 11, 12; features 09,
  10, 13, 14). They write `docs/superpowers/reviews/2026-12-05-v1-app-build-spec-review-*.md`;
  builders treat "must fix" and "should fix" as binding.
- 02:00 F1 Database (`feat/v1-db`) and F2 Rules (`feat/v1-rules`) builders dispatched. F3 Content and
  F5 Parts wait for the contract reconciliation, which waits for spec 06.

## Rulings (continued)

6. **D0 was built before the spec review.** Why: its spec was proven end to end in a scratch copy,
   and everything else waits on it. Cost if wrong: none seen; the merge is green.
7. **F1 and F2 builders start while their review is still being written;** the review is forwarded
   to them when it lands. Why: neither has a contract dispute, and both are long. Cost: a builder may
   redo a module the review corrects.

## Log (continued)

- 02:05 **The account's usage limit was reached.** Six agents stopped mid-work: the shell spec
  writer, the F1 and F2 builders, and all three spec reviewers. Nothing was lost: uncommitted work
  stayed in the worktrees (`v1-db`: the migration and smoke test; `v1-rules`: one commit and four
  modules).
- 06:21 The limit reset. Resumed, each from where it stopped: the shell spec (06), F1, F2, and the
  foundations review. The two feature reviews are resumed once the first builders report, to spread
  the load.

## Rulings (continued)

8. **Fewer agents at once from here.** The first window was spent in ninety minutes by fourteen
   spec writers running together. Why: a stalled night helps nobody. From now the critical path
   runs first (06, the reconciliation, F1 to F5, F4) and reviews are staggered. Cost: slower wall
   clock inside a window, but less chance of every agent stopping at once.
- 06:40 All three spec reviews are in and committed (`docs/superpowers/reviews/2026-12-05-v1-app-build-spec-review-*.md`).
  Every spec is "ready" or "ready with fixes". Must-fix count: 07 one, 09 one, 10 four, 13 one,
  14 one; none in the foundations. Builders read their section as binding corrections. The
  corrections for 02 and 03 were sent to the two builders already at work.
- 06:55 F2 Rules built on `feat/v1-rules` (head `97a0377`) and merged (`a3ff1be`): 22 modules under
  `utils/loop/`, 75 exports, the lab's 56 cases plus the app's own. Typecheck 0, lint 0,
  `npm run check` 266 pass. Both review corrections applied. Its code review is running
  (`docs/superpowers/reviews/2026-12-05-v1-app-build-code-review-03-rules.md`); fixes, if any, go
  back to the same builder on the same branch and are merged again.

## Rulings (continued)

9. **A slice is merged when its own checks are green, and code-reviewed after the merge.** Why: the
   next wave is cut from the integration branch, and waiting for each review would hold it. Fixes
   land as a second merge from the slice's branch. Cost: a later slice may be cut from a tree with
   a defect the review then finds; it picks the fix up at its own merge.
- 07:10 F1 Database built on `feat/v1-db` (head `e3efa19`) and merged (`23362fe`): the migration,
  seed, 21-case smoke test, `database.ts`, the typed api. Typecheck 0, lint 0, `npm run check` 297
  pass, `npm run check:db` 21 cases pass on the merged tree. Three review corrections applied.
  Email confirmations were turned on (a guest's email claim now waits for its code). Nothing pushed
  to the hosted project. Its code review is running.
- 07:20 F2 Rules code review: spec compliance pass, quality approved, 0 critical, 0 important, 5
  minor (carried to F4 and F3 as notes: guard a short sequence, pass completions filtered and
  sorted). **F2 complete** (`6a6efe3..a3ff1be`, review clean).
- 07:20 F3 Content builder dispatched (`feat/v1-content`); its spec asked for no contract change, so
  it does not wait for the reconciliation.
- 07:35 The shell spec (06) is in (`a8c070a`), 1039 lines: all fourteen specs are written. The
  contract reconciliation and a review of spec 06 are running. F5 Parts waits on the
  reconciliation; F4 Shell waits on both, and on F3 and F5 being merged.
- 07:50 F1 Database code review: spec compliance pass, quality **changes needed**: 0 critical, 3
  important, 3 minor. Fix round 1 sent to the builder with rulings: (a) `email_in_use` gets a second
  cap keyed on a hash of the caller's IP, because a fresh guest session resets the per-user cap, and
  the owner flag is corrected (Supabase Auth's own `email_exists` reveals the same fact); (b) the
  "clients cannot update `user_programs`" assertion runs as the run's owner; (c)
  `DB_ERROR.notSignedIn` becomes `DB_ERROR.denied`, since `42501` is also a row-security refusal and
  nobody should be signed out on it. The three minors are fixed too.
- 08:05 F1 fix round 1 merged (`4b18050`, branch head `1704745`); checks green (298 offline, 21
  database cases). Scoped re-review: findings 2 to 6 fixed; finding 1 partly, with a new defect: the
  address cap read the first `x-forwarded-for` entry, which the caller sets. Fix round 2 sent: key
  on `cf-connecting-ip`, else the last forwarded entry; the sweep clears old address rows; S3b reads
  `GP301` as "unknown" and goes on, so a capped shared network blocks nobody.
- 08:20 F1 fix round 2 merged (`328685c`, branch head `3213a5b`); checks green; re-review approved.
  **F1 complete** (`6a6efe3..328685c`, review clean after two fix rounds). For the integration step
  on the hosted project: confirm `cf-connecting-ip` reaches the database (else many users may share
  one address cap), that pg_cron schedules the sweep, and that `delete_account` can delete from
  `auth.users`.
- 08:35 Review of the shell spec (06): **not ready**, 10 must fix, 10 should fix. The structure
  holds; the faults are narrow but real (completions not limited to one run or sorted; the main
  screen unmounting partway through onboarding; three ways a user gets stuck; old accounts landing
  on a home with no program). Its contract clashes went to the reconciler.
- 08:35 Worktrees and branches `v1-ground`, `v1-rules`, `v1-db` removed: each fully merged and its
  slice complete.

## Rulings (continued)

10. **Spec 06 goes back to its author for one revision,** applying its review and the contract
    rulings, before the shell is built. Why: every feature slice compiles against the shell, and
    twenty corrections read beside a thousand-line spec is how a builder misses one. The other
    specs keep the lighter rule (the review is read as binding corrections). Cost: about ten
    minutes before F4 can start; F3 and F5 are not held by it.
- 08:50 F3 Content built on `feat/v1-content` (head `cf1c151`) and merged (`36f6f23`). Typecheck 0,
  lint 0, `npm run check` 327 pass, `check:content` 9318 checks pass against `revision` (none of the
  8 lab-era failures remain), `check:db` passes, lab checks 56 of 56. The `revision` dataset was
  restructured in one transaction (`crIbKs2KKed2zpDi7TiTiN`) after a clean dry run; `production`
  was never named. Backup of `revision` from before: 
  `.backup-pre-monorepo/sanity-revision-2026-12-05/revision-before-f3.tar.gz` (main checkout,
  gitignored). Schema deployed for `revision`; the hosted Studio was **not** redeployed (wave 4).
  Its code review is running.
- 09:00 **Contract amendments ruled** (`docs/superpowers/specs/2026-12-05-v1-app-build-contract-amendments.md`,
  74 rows: of 47 requests 31 granted, 9 changed, 7 refused; 27 clashes settled). It wins over the
  architecture's §6 and every spec. Organised by the slice that must act. Left to the owner and
  written with a default: a deferred (Ask to Buy) purchase landing with no paywall up; `signOut()`
  scope `local`; whether `email_in_use` stays; a sealed letter opening straight after an upgrade
  purchase at the end of a run.
- 09:00 F5 Parts builder dispatched (`feat/v1-parts`). Spec 06 sent back to its author for revision.
- 09:15 F3 Content code review: spec compliance pass, quality **changes needed**: 0 critical, 2
  important (bad or missing content normalised to an empty success instead of the error state; both
  readers fall back to dataset `production`, whose shape the app no longer understands), 7 minor.
  Fix round 1 sent with rulings: throw `ContentError`; default to `revision`; the import refuses any
  dataset but `revision` without `ALLOW_DATASET=<name>`; all seven minors fixed.
- 09:35 F3 fix round 1 merged (`23baf3d`, branch head `b567fe2`); checks green (336 offline,
  `check:content` 9318). Re-review: all nine fixed, approved. **F3 complete** (`f776e67..23baf3d`,
  review clean after one fix round, 1 parked). Parked (minor, for wave 4's tidy): `mergeCopy`'s
  third argument is optional, and a caller that omits it loses CMS quotes and number bounds; make
  it required or default it. Note for F4 and S2: a published program with no sequence makes
  `useSequences` error; read it as "this program cannot start".
- 09:55 Spec 06 revised by its author (`d138279`, 1226 lines) and re-reviewed: **ready**, all twenty
  findings fixed, no new contradiction against the rulings or the built F1, F2, F3 code. One note
  carried to the builder: a session whose account turns out to be deleted should also wipe the
  local SQLite answers, as sign-out does.
- 09:55 F4 Shell builder dispatched (`feat/v1-shell`) before F5 is merged, to save the wait: it
  starts on the tasks that need no shared parts and merges `feat/v1-app` when F5 lands.

## Rulings (continued)

11. **F4 starts before F5 is merged.** Why: F4 is the longest slice and most of it (routing, hooks,
    rules, fixtures) needs no UI parts; F5's final props are fixed in the amendments. Cost if wrong:
    F4 waits a few minutes on a task that needs a part, or adapts a call at the merge.
- 10:15 F5 Parts built on `feat/v1-parts` (head `aade18a`) and merged (`b87f279`): the v1 type scale
  and every shared part, built to the amendments' props, importing F2's types and typing rules.
  Typecheck 0, lint 0, `npm run check` 363 pass. Nothing run on a device: its "As built" lists
  what the device pass must look at. Code review running. The F4 builder was told to merge it in.
  **All four foundations are merged.**
- 10:30 F5 Parts code review: spec compliance pass (every prop matches the amendments), quality
  **changes needed**: 1 critical (a spider whose draw or step already played on another mounted
  chart never plays or settles: invisible, or its point left at the old score), 1 important (the
  spider takes the full width of a row), 6 minor. Fix round 1 sent; exported names stay fixed
  because the shell is being built against them.
- 10:45 F5 fix round 1 merged (`02347ed`, branch head `54f9166`); `spider-geometry.check.mjs` 16 of
  16. Re-review: all eight fixed, no exported prop changed against amendments §3.2, approved.
  **F5 complete** (`6a6efe3..02347ed`, review clean after one fix round). For the device pass: the
  steppers' row is now one `adjustable` element, so VoiceOver no longer reaches the typed field on
  its own; `NumberStepper` speaks its figure while `unset` shows it muted.
- 10:50 **The session stopped** (07:30 by the wall clock; the log's times above run about three
  hours ahead of it). The F4 builder had committed tasks 1 to 6, task 8 and the nav's rules
  (`4bd1074..6a0e4d5` on `feat/v1-shell`) and left task 7's `NavProvider` uncommitted in `nav.tsx`
  and `app-shell.tsx`, with one type error (`enrol_failed` is not yet an `AnalyticsEvent`).

## Resumed 2026-12-05 14:00 (wall clock from here on)

- 14:00 Picked up by Calum's word ("resume the v1 revision build"). State read from this ledger and
  `git`: nothing had moved since 07:30, no agent was live. The F5 re-review was committed. Worktree
  and branch `v1-parts` removed (merged, complete). A fresh F4 builder was dispatched into
  `.claude/worktrees/v1-shell` to finish task 7 from the uncommitted work, then tasks 9 to 12.

## Rulings (continued)

12. **No `15-integration.md` spec is written.** Why: the architecture's §10 is already the wave 4
    runbook in order, and what it lacks (the copy gaps, the pending SQL, the device list) only
    exists once the slices hand back. Cost if wrong: wave 4 is run from a shorter document.
13. **Wave 3 runs at most three builders at once,** in the merge order of the architecture's §7,
    reviews staggered behind them. Why: ruling 8; two windows were already spent to the limit.
    Cost: a longer wall clock.
- 14:20 F4 Shell built on `feat/v1-shell` (head `f076572`) and merged (`cb283a1`): tasks 7, 9, 10
  and 11 finished by the second builder, "As built" written. Typecheck 0, lint 0, `npm run check`
  471 pass on the merged tree. **The walk (task 12) did not run:** no simulator has a development
  build installed, so by amendments A2 it moves to wave 4 (`maestro test maestro/shell-smoke.yaml`).
  The builder corrected the inherited task 7 work: the loop never became ready on stubs (the
  milestone replay now calls `useLoop()` so its queries stay live); the held notification tap now
  watches the query cache with a 10 s drop; `purchased()` goes through F2's `afterPurchase`. For the
  reviewer first: the dev door has never run against a real database; `useNextOffer`'s two defaults
  (`thriving` with no relationship state, level scores with no baseline). Its code review is running.
  **All five foundations are merged; wave 3 is cut from `cb283a1`.**
- 14:25 Wave 3, first three builders dispatched, largest first: S1 Today (`feat/v1-today`), S2
  Program screen (`feat/v1-program`), S3a Onboarding (`feat/v1-onboarding`). Then S3b, S4, S5, S6,
  S7 as each slot frees. The worktree helper is
  `/private/tmp/claude-501/s/076372438240/scratchpad/new-slice-worktree.sh` (scratch; it is ten
  lines: `git worktree add` from `feat/v1-app`, then clone-copy the three `node_modules`, the env
  files, `expo-env.d.ts` and `.vercel` from the `v1-app` worktree).
- 14:50 F4 Shell code review: spec compliance pass (contracts match the amendments; only its own
  paths changed), quality **changes needed**: 0 critical, 4 important, 7 minor. Important: Android
  back swallowed on the first full screen (the host's swallow registers after the screen's own
  handler); the nav reads home as not mounted on the commit where home appears (a cold-start
  notification tap can be dropped); the in-flight guard in `useLoopActions` is keyed by name only,
  so a second `saveFeedback`, `saveNote` or `remind` with new arguments is never written; a failed
  background refetch of the app config unmounts the stage. Fix round 1 sent to the builder on
  `feat/v1-shell`, all eleven findings, exported names fixed because wave 3 compiles against them.
- 15:05 S2 Program screen built on `feat/v1-program` (head `edae1eb`) and merged (`2bc87f3`).
  Typecheck 0, lint 0, `npm run check` 496 pass on the merged tree. Foreign edits, both in F5's
  parts: `stage-row.tsx` (a done tile in a locked row still opens its sheet, as spec 08 §4.2 and
  the lab have it) and `lined-field.tsx` (optional `autoFocus`, default false). Eight copy gaps in
  `copy-gaps/program.ts`. Extra export `DoneActionPanel` for one gallery scenario. Its code review
  is running. S4 Me builder dispatched (`feat/v1-me`), cut from `2bc87f3`.
- 15:20 F4 fix round 1 merged (`2591328`, branch head `36eef6b`); typecheck 0, lint 0,
  `npm run check` 502 pass. All eleven reported fixed, no exported shape changed. Its scoped
  re-review is running. Carried to later builders: **S5 must drain notification taps from a passive
  effect, not a layout effect** (the nav writes `home` in a layout effect, and a child's layout
  effect runs first); **`MilestoneReplay` stays mounted after S1 lands** (the cached loop is ready
  only while something observes the days and swaps queries); `useNextOffer` with an active run and
  no `state` passed stays at `loading` (S7 passes a state).
- 15:35 F4 re-review: spec compliance pass, quality **approved**. Ten of eleven fixed; finding 3
  partly, with one new minor defect: a feedback, note or reminder call that repeats the arguments of
  a call still running shares its promise even when another value was queued after it (Smiled,
  Talked, Smiled leaves Talked). Fix round 2 sent: share only with the newest call for that action,
  with the A, B, A case in `in-flight.check.mjs`.

## Rulings (continued)

14. **A fix round of one pure function with its own failing-first check case is closed by the
    controller,** who reads the diff and runs the check, without a third reviewer pass. Why: the
    review already approved the slice and named the exact case. Cost if wrong: a defect in a
    twenty-line guard, which wave 4's final review still reads.
- 15:45 S2 Program screen code review: spec compliance pass, quality **changes needed**: 0
  critical, 1 important, 4 minor. Both foreign edits and `DoneActionPanel` accepted. Important:
  "Continue my program" does nothing for a free user on actions 1 to 4, because the screen pins the
  button whenever a stage is locked (spec 08, D §9, the lab) and F4's gate rule opens only when the
  next slot is locked. The four minors went back to the S2 builder as fix round 1.

## Rulings (continued)

15. **The gate paywall opens whenever a locked stage is ahead,** not only when the next slot is
    locked: `planPaywall`'s `gate` case falls back to the first locked stage-opening slot. Sent to
    the F4 builder with its fix round 2. Why: D §9 and the lab pin "Continue my program" from action
    1, and a pinned button that does nothing is the worse reading. Nothing else calls `gate` from a
    view that should stay closed. Cost if wrong: a free user who taps it at action 2 gets the
    paywall's first-seen date stamped then, which starts the "return" variant a few days earlier.
- 15:55 F4 fix round 2 merged (`80737a0`, branch head `de9f975`); typecheck 0, lint 0,
  `npm run check` 504 pass. The guard fix read by the controller (ruling 14): a call shares only
  the lane's newest call with the same arguments; the A, B, A case failed before it and passes now.
  The gate rule as ruling 15, its check case failing first too. **F4 complete**
  (`02347ed..80737a0`, review approved after two fix rounds). Worktree `v1-shell` kept until wave 3
  is merged, in case a feature slice's review sends a shell fix back. Still for wave 4: the walk
  (`maestro test maestro/shell-smoke.yaml`), which has never run.
- 16:05 S2 fix round 1 merged (`65fef68`, branch head `a613de9`); typecheck 0, lint 0,
  `npm run check` 507 pass. Four minors reported fixed; a new file of the slice's own,
  `components/program/text-action.tsx` (a text control announced as a button, with `disabled`),
  so F5's `Link` is untouched. Scoped re-review running, covering the gate rule too.
- 16:20 S3a Onboarding built on `feat/v1-onboarding` (head `78a8dd7`) and merged (`f1000e3`).
  Typecheck 0, lint 0, `npm run check` 535 pass on the merged tree. No foreign edits; seven copy
  gaps. One rule changed from the spec: `firstGap` with every answer in returns the account step,
  not Results (the spec's own check 4 needs it). The flow saves nothing while the camera is off the
  wizard (F4 calls the scene's hook on home too). Its code review is running. S3b Account builder
  dispatched (`feat/v1-account`), cut from `f1000e3`, with S3a's seam notes.
- 16:25 S2 re-review: spec compliance pass, quality approved; all five fixed, no new defect, the
  contract unchanged. **S2 complete** (`70f46c7..65fef68`, review clean after one fix round).
  Notes for wave 4: `TextAction` has no navy form (every use today is on paper). Worktree and
  branch `v1-program` removed.
- 16:40 S4 Me built on `feat/v1-me` (head `b8544a5`) and merged. Typecheck 0, lint 0,
  `npm run check` green on the merged tree (count in the next entry). No foreign edits; eleven copy
  gaps. Three clock words (`clockEarlier`, `clockLater`, `clockField`) are shared with S1 and S5:
  wave 4's content pass makes the three slices use one set. `Copy.me.kept.loadError` has no reader.
  Three buttons work only once S3b and S5 land (resend the link; turn on notifications; open
  settings). Its code review is running. S5 Notifications builder dispatched
  (`feat/v1-notifications`).
- 16:55 S4 Me merged as `c14b36a`: `npm run check` 557 pass on the merged tree.
- 16:55 S3a Onboarding code review: spec compliance pass, quality **changes needed**: 0 critical,
  2 important, 6 minor. Important: the wizard shows its error screen on a failed background refetch
  with data still cached (a user back offline mid-onboarding loses their step; the same fault F4's
  config gate had); the step guard covers only the HUD's buttons, so a double tap on Results'
  Continue can land on the program screen's Start and skip the matched program. The builder's
  `firstGap` change and its save timing were confirmed. Fix round 1 sent, the seam with S3b held
  fixed.
- 17:05 S4 Me code review: spec compliance pass, quality **changes needed**: 0 critical, 1
  important, 4 minor. Important: on iOS, typing a time in the clock sheet traps the user (the sheet
  does not rise with the keyboard and the stepper has no Done bar, so the pad covers the field and
  Save). The builder's five choices and the tests for #42/#51 and "120 years" were confirmed. Fix
  round 1 sent. Worth checking in S1 and S5 at their reviews: any other sheet that holds a typed
  field needs `field` on `Sheet` and a Done label.
- 17:20 S1 Today built on `feat/v1-today` (head `e881a08`) and merged (`7fe1e3f`). Typecheck 0,
  lint 0, `npm run check` 601 pass on the merged tree. No foreign edits; fourteen copy gaps (the
  three tile words and the three clock words under the shared keys). Builder's concerns, for its
  review and wave 4: the ring pulse on today's tile is not built (`StageTiles` has no prop for it);
  the tile's `justDelay` is 250 / 150 so it lands on the beat's cue at 340 / 240; the Feedback
  rises sooner under Reduce Motion; one `ScreenShell` shared by every program body; the corner
  piece in the lab's `action-soft` colours; two approximate scenarios. Its code review is running.
  S6 Paywall builder dispatched (`feat/v1-paywall`).

## Rulings (continued)

16. **S6 does not create the RevenueCat dashboard objects;** it builds against the fake offering
    and writes the exact objects out. They are created at wave 4 with the other hosted services,
    after Calum confirms. Why: the authority for hosted changes was given to the first session and
    is recorded here by an agent; a resumed session re-asks before changing a hosted service. Cost:
    one step moves from S6 to wave 4.
- 17:30 S4 fix round 1 merged (branch head `52b9d45`); typecheck 0, lint 0, `npm run check` 601
  pass. All five reported fixed, all at component level (no rule changed, so no new check case);
  one new copy gap, `clockDone`. Scoped re-review running.
- 17:40 S4 re-review: spec compliance pass, quality **approved**. Four of five fixed; Retry partly
  (it picks what to refetch from the whole query cache, so an unrelated failed query hides the
  profile and config). One-line fix sent back as round 2, closed by the controller as ruling 14.
- 17:50 S3a fix round 1 merged (branch head `dc8ad8e`); typecheck 0, lint 0, `npm run check`
  green on the merged tree. All eight reported fixed; finding 4 without the suggested focus
  fallback (it would need a ref on F5's `IconButton`): the program, account and sign-in steps
  leave arrival focus to the platform. Every arriving step now ignores touches for the step guard
  (250 ms), which covers S2's and S3b's screens inside the wizard. Scoped re-review running.
- 18:00 S4 fix round 2 merged (branch head `a92b17b`); checks green (603). Retry now always
  refetches the profile and the config, plus the tab's own failed queries; read by the controller.
  **S4 complete** (review approved after two fix rounds). Worktree and branch `v1-me` removed.
- 18:05 S3a re-review: spec compliance pass, quality approved; seven of eight fixed, finding 4
  partly (parked: nothing takes screen-reader focus when the program, account or sign-in screen
  arrives in the wizard; a fallback needs a ref on F5's `IconButton`). **S3a complete** (review
  clean after one fix round, 1 parked). For the device pass and wave 4: arrival focus on those
  three steps; the analysis is announced only when its text follows the skeleton, so if S3b's
  `useAnalysis` returns text on its first render it is never announced (to check when S3b lands);
  a screen-reader activation is dropped for 250 ms after a step mounts. Worktree and branch
  `v1-onboarding` removed.
- 18:20 S5 Notifications built on `feat/v1-notifications` (head `f003e82`) and merged. Typecheck
  0, lint 0, `npm run check` green on the merged tree. No foreign edits; four copy gaps
  (`channelName`, and the three clock words under Me's keys). Builder's points for its review:
  `cancelAllScheduledNotificationsAsync` has two callers through one helper; sign-out sets a halt
  flag that lifts only when the host mounts again; how a stored "Not today" is sent (once per
  drain, again on each foreground while it stands). Its code review is running. S7 Letter and
  ending builder dispatched (`feat/v1-ending`): the last slice.
- 18:25 S5 merged as `40d2753`: `npm run check` 650 pass.
- 18:30 S3b Account built on `feat/v1-account` (head `e176c44`) and merged. Typecheck 0, lint 0,
  `npm run check` green on the merged tree. **The spike's answer:** on the local stack a guest's
  `updateUser({ email })` on a taken address returns `422 email_exists`, sends no mail and ignores
  case, so Branch A is built and `email_in_use()` has no caller (wave 4 may drop it; the blocked
  list's product question 4 falls away with it). `resend({ type: 'email_change' })` sends nothing
  for a guest, so the resend re-runs `updateUser`. The function served locally with no key: a
  guest gets the fallback, the anon key gets 401. No foreign edits; eight copy gaps. `signOut()`
  is now this device only. Two machine properties are read more loosely than the spec's text, and
  the shell may route an existing account home before `AccountStep.onDone` runs (answers then stay
  in SQLite until sign-out): both for its review. Its code review is running.
- 18:35 S3b merged as `923ee0c`: `npm run check` 694 pass.
- 18:35 S1 Today code review: spec compliance pass, quality **changes needed**: 0 critical, 2
  important, 11 minor. Important: the When sheet's Custom page has the same iOS keyboard trap as
  S4's clock sheet (no `field` on `Sheet`, no Done label, the button not following the typed time);
  the header tile lands before the card slams on a real network, because `StageTiles` starts its
  delay when the completion enters the cache and the beat's gate opens after the refetches (the
  builder's 250 / 150 departure was not accepted). Fix round 1 sent, all thirteen.
- 18:35 Reviews of S5 and S3b dispatched; S7 Letter and ending builder dispatched
  (`feat/v1-ending`). Every slice is now built or building.
- 18:55 S1 fix round 1 merged (branch head `1b0fd7e`); typecheck 0, lint 0, `npm run check` green
  on the merged tree. Twelve of thirteen reported fixed. The tile is now driven from the beat (held
  at the press, released on the `tile` cue), and the 250 / 150 departure is withdrawn. Foreign
  edit: `components/ui/ledge.tsx` takes an optional `accessibilityHint` on its pressable form.
  **Parked for wave 4 (a kit gap):** the ring pulse on today's tile needs
  `StageTiles.pulse?: number`. To re-check now that S5 is merged: the scenario
  `today.active · notifications refused` seeds only the notice. Scoped re-review running.
- 19:10 S6 Paywall built on `feat/v1-paywall` (head `f378221`) and merged. Typecheck 0, lint 0,
  `npm run check` green on the merged tree. No foreign edits; three copy gaps. The RevenueCat
  dashboard objects were not created (ruling 16): "As built" lists them in order (the eight
  program entitlements, Test Store products, prices, attachments, the `launch` and `standard`
  offerings with metadata, their packages; `default` untouched). The dev `.env.local` needs the
  Test Store app's `test_` key before the paywall shows anything but its no-offering form. A
  deferred (Ask to Buy) purchase still opens no letter; a fix is recorded, not built. Its code
  review is running.
- 19:20 S1 re-review: spec compliance pass, quality approved; twelve fixed, one parked, no new
  defect. The tile's hold and release and the read-after-failure path were traced and hold.
  **S1 complete** (review clean after one fix round, 1 parked). **Parked for wave 4:** the ring
  pulse on today's tile (`StageTiles.pulse?: number`, F5's part). Worktree and branch `v1-today`
  removed.
- 19:30 S3b Account code review: spec compliance pass, quality **changes needed**: 0 critical, 3
  important, 6 minor. Important: (1) login CSRF through the deep link: `useAuthLink` honours any
  session or `token_hash` link, so an attacker's link can put a victim inside the attacker's
  account with the victim's answers written into it; (2) nothing limits what the edge function can
  spend: one guest token can call the model without end, and the public key mints guests; (3) on
  iOS the code screen's Verify button sits under the number pad with no way to submit. The
  builder's looser machine properties were confirmed. Fix round 1 sent with rulings 17 and 18.

## Rulings (continued)

17. **A sign-in link is honoured only on the device that asked for it.** A pending sign-in or
    claim is recorded on the device; a link's session is adopted only if its `sub` is the user
    already held or its email matches the pending record; a `token_hash` link with no pending
    record is ignored without a server call. Why: D §7 has the link opened on the phone and the
    code typed from anywhere else, so nothing is lost. Cost if wrong: a link opened on a second
    device does nothing, and that user types the code instead.
18. **The analysis function is capped: 5 model calls per user per day and 500 in all,** counted in
    a table (`supabase/pending/account-analysis-calls.sql`, applied by wave 4's second migration),
    failing to the authored fallback when the cap is reached or the count cannot be read. Why: the
    anon key ships in the app and mints guests, so without a cap the owner's model key can be spent
    by anyone. Cost if wrong: on a day with more than 500 new users, the later ones see the
    fallback analysis; the numbers are two constants in the function.
- 19:40 S5 Notifications code review: spec compliance pass, quality **changes needed**: 0
  critical, 1 important, 5 minor. Important: sign-out, delete and the other-user clear cancel only
  scheduled notifications; one already delivered stays in the shade with no user id in its payload,
  so the next user's day can be closed by the last user's "Not today". The builder's seven flagged
  points were judged sound. Fix round 1 sent.
- 19:55 S5 fix round 1 merged (branch head `9baad9f`); typecheck 0, lint 0, `npm run check` green
  on the merged tree. All six reported fixed: the clear dismisses delivered notifications, each
  carries `data.uid`, and `routeTap` ignores a tap or action for anyone but the signed-in user.
  Scoped re-review running.
- 20:05 S5 fix round 1 merged as `7046d0d`: `npm run check` 761 pass.
- 20:05 S6 Paywall code review: spec compliance pass, quality **changes needed**: 0 critical, 2
  important, 6 minor. The money paths were traced: no way found to charge a user and leave them
  locked, or to unlock without the store's answer. Important: (1) the screen can sell one product
  while showing another, or sell with no price on screen, when a CMS line or price template cannot
  be filled; (2) `paywall_viewed` and `paywall_dismissed` are sent by both the nav and the screen,
  so views double and the conversion rate reads half. Fix round 1 sent with ruling 19. One minor is
  F4's (`useStoreOffer` drops cached offerings after a failed refetch): sent to the F4 builder as
  its fix round 3, with a sweep of the shell's paths for the same stale-data pattern (now seen
  three times: the config gate, the onboarding scene, the store offer). For wave 4: the
  written-price rule should also run over the Sanity copy in `check:content`.

## Rulings (continued)

19. **A buy control exists only when the price it charges and its own label are on screen;** a
    paywall form that cannot be drawn whole sells nothing. And **the nav owns `paywall_viewed` and
    `paywall_dismissed`;** the screen owns purchase and restore events. Why: a CMS typo must never
    sell the wrong product, and one event needs one sender. Cost if wrong: a bad CMS line shows the
    way-through form instead of a paywall until it is fixed.
- 20:15 S5 re-review: spec compliance pass, quality approved; all six fixed, no new defect.
  **S5 complete** (review clean after one fix round). For the device pass: a cold start whose
  loop takes longer than 10 s to be ready loses a Did it or a plain tap (the nav's own rule).
  Worktree and branch `v1-notifications` removed.

## Resumed 2026-12-05 18:50 (the second resume)

- 18:50 Picked up by Calum's word ("resume the v1 rebuild"). State read from this ledger and `git`:
  the session had stopped at about 15:15 by the commits' own clock (the entries above from 14:00 on
  run ahead of the wall clock again; the order is right, the times are not). No agent was live.
  Found: F4's fix round 3 finished on `feat/v1-shell` (`8144c02`); S6's fix round 1 finished on
  `feat/v1-paywall` (`244527f`); S3b's fix round 1 cut off after six commits on `feat/v1-account`
  (`fcf8f33`, no cap on the analysis function yet, no "As built" entry); S7 cut off after eight
  commits on `feat/v1-ending` (`9a64789`) with `next-program-region.tsx` uncommitted.
- 18:55 F4 fix round 3 merged (`284f57c`) and S6 fix round 1 merged (`9325796`); typecheck 0, lint 0,
  `npm run check` 772 pass on the merged tree. F4's round 3 read by the controller (ruling 14; one
  pure function, `storeOfferFromQuery`, with its failing-first cases, and `useNextOffer` counting an
  error only with no data): sound. **F4 complete through round 3** (`80737a0..8144c02`).
- 19:00 Dispatched: a fresh S3b builder to finish fix round 1 in `v1-account`; a fresh S7 builder
  to finish the slice in `v1-ending`; the scoped re-review of S6's fix round 1. Both builders merge
  `feat/v1-app` into their branch first.

## Rulings (continued)

20. **Ruling 16 stands for this session too:** nothing hosted is changed (the remote Supabase
    project, the function deploy, RevenueCat, EAS, and the `revision` dataset's content pass) until
    Calum says so in this session. Wave 4 runs everything local first (the merge check, the copy
    gaps into the schema and the import script, the pending SQL into a second migration on the
    local stack, the simulator pass, the reviews, the docs) and asks once for the rest. Why: "resume"
    is a word to continue the build, not a fresh grant over hosted services. Cost: `check:content`
    stays red on the gap fields until the dataset is written.
- 19:15 S6 Paywall re-review: spec compliance pass, quality **approved**; six fixed, one partly
  (the full form's close icon stays live while a purchase runs: it is F4's `FullScreenFrame`, which
  takes no `disabled`; recorded in the spec as left alone), no critical or important defect. The
  money paths were traced again and hold. **S6 complete** (review clean after one fix round, 2
  parked). **Parked for wave 4 (minor):** N1, a copy fault that makes the model read `none` shows
  store trouble with a Retry that changes nothing; N2, the written-price guard covers only text
  that goes through `fillPrice`, so a price typed into `body.cta`, the caption, a bullet, the badge
  or `oneShotNote` in the CMS would show (the `check:content` rule already listed for wave 4 closes
  it). Notes: a showing that ends in a purchase sends `paywall_viewed` and no `paywall_dismissed`;
  `paywall_viewed` is not paired when `openPaywall` replaces an open paywall; the soft variant in
  `none` draws two close links. Worktree and branch `v1-paywall` removed.
- 19:30 S7 Letter and ending built on `feat/v1-ending` (head `9a2f76f`) and merged (`c1581a6`): the
  second builder committed the cut-off `next-program-region.tsx` as sound (`7e7ef71`), merged
  `feat/v1-app` in with no conflict, then built the gallery stills and "As built". Typecheck 0, lint
  0, `npm run check` 779 pass on the merged tree. No foreign edits declared. Builder's points for
  its review: Retry refetches every active query; the "nothing left that fits" still needs program
  7 in the CMS and throws without it; the moment's Continue reads `today.programEnd.continueCta`;
  it ran `npm install` by mistake in `v1-ending` (lock file deleted; that worktree's `node_modules`
  may differ, the integration tree's do not). Its code review is running. **Every slice is merged.**
- 19:40 S3b fix round 1 finished by the second builder (branch head `8f5554f`) and merged
  (`adf8d45`); typecheck 0, lint 0, `npm run check` 795 pass. Seven findings were already fixed by
  the inherited commits and verified; the spend cap (ruling 18) and the token check are `f290e3b`,
  with the table in `supabase/pending/account-analysis-calls.sql`. For wave 4: until the pending
  SQL is applied the function cannot read its count and always answers the fallback (failing
  closed); the function needs the platform's `SUPABASE_URL`, `SUPABASE_ANON_KEY` and
  `SUPABASE_SERVICE_ROLE_KEY`; it was not served locally this round, so the two added requests are
  untimed against the app's 4 s limit. Its scoped re-review is running.
- 19:55 S3b re-review: spec compliance **fail**, quality **changes needed**. Seven of nine fixed,
  two partly. One important new defect: N1, the link rule reads the link's access token unverified
  while `setSession` adopts whatever the link's refresh token returns (auth-js does not verify a
  token whose `exp` is missing or past, it refreshes), so a forged token with the victim's address
  and the attacker's refresh token signs the device into the attacker's account inside the hour a
  pending record lives. Five minors (N2 to N6). The cap was attacked and holds: it fails closed on
  every path, counts before the call, locks the day's row, and only `service_role` can run it. Fix
  round 2 sent to the same builder with rulings 21 and 22.

## Rulings (continued)

21. **A `token_hash` link is never honoured;** only the implicit session link the two templates
    send is, and only after its token is one the server will verify (an `exp` in the future) and
    the user the server returns is the one the rule expected. Ruling 17's "ignored without a
    server call" now covers every `token_hash` link, pending record or not. Why: no template
    produces one, so one that arrives is hand-made, and `verifyOtp` replaces the session before
    anything can be checked. Cost if wrong: a template later changed to `token_hash` links opens
    nothing until this rule is changed with it.
22. **A user who already has a run enters without `enrol`** (the builder's fix to finding 6), and
    `enrolPlan` says so itself. This amends the amendments' `machine.ts` note ("a run without a
    stamp goes through `enrol`"): the shell writes the stamp in the background (§4.5), so nothing
    is lost. `pending-auth.ts` under `utils/supabase/api/` is accepted as a foreign edit. Why: the
    step and its exported plan must agree, and the behaviour reviewed safe. Cost if wrong: none
    for the user; one contract line differs from the amendments' text.
- 20:05 S7 Letter and ending code review: spec compliance pass, quality **changes needed**: 0
  critical, 1 important, 6 minor. Important: the program moment strands the user when its queries
  have settled but the scene cannot be drawn (the run's program unpublished, a null baseline or
  scores, a run id not found): Continue spins for good, there is no close, back is swallowed, and
  Today's "Choose your next program" reopens it. The builder's concerns were judged sound (Retry
  refetching every active query; the `components/table/` rewrites were S7's to make; no foreign
  edits). Fix round 1 sent to the same builder, all seven; the two that sit in F4's files (the
  letter's seal checked against the raw CMS limit in `use-letter.ts`; Android back during a pending
  start) go to it as minimal, declared foreign edits.
- 20:20 S3b fix round 2 merged (`fd9537c`, branch head `3e10964`); typecheck 0, lint 0,
  `npm run check` 804 pass. Re-review: spec compliance pass, quality **approved**; N1 to N6 all
  fixed. N1 was attacked again: a forged or unsigned token now fails at the server whatever its
  expiry, and nothing is stored. **S3b complete** (review clean after two fix rounds, 4 parked).
  The amendments carry ruling 22's wording now. **Parked for wave 4 (minor):** M1, `tokenLive`
  should want `exp` at least 60 s ahead (an expiry a second away can lapse while the call waits
  for the auth lock; the post-check catches it but signs the device out, losing a guest); deleting
  an account leaves the pending sign-in record (it expires in the hour); `linkApple` and
  `linkGoogle` do not pin the guest id; the code screen's footer on Android edge-to-edge assumes
  the window resizes (device pass).
- 20:30 S7 fix round 1 merged (`f3f2c84`, branch head `8d81d63`); typecheck 0, lint 0,
  `npm run check` 810 pass. Re-review: spec compliance pass, quality **approved**; all seven
  fixed, no critical or important defect. One declared foreign edit: `hooks/use-letter.ts` checks
  the seal against `letterLimit` from `components/ending/rules.ts`. **S7 complete** (review clean
  after one fix round, 3 parked). **Parked for wave 4 (minor):** the region imports S2's
  `TextAction` (move it to `components/ui/` as a shared part); Android back is held for as long
  as a start is pending, with no cap (cap it at the nav's 10 s); `letterLimit` belongs in
  `utils/loop/` so a hook does not import from a slice's folder.
- 20:30 **Wave 3 is complete: every slice is merged and its review is clean.** Worktrees and
  branches `v1-account`, `v1-ending`, `v1-shell` removed. Wave 4 step 1 (the merge check) ran on
  the merged tree before the last two fix rounds: `check:db` 21 cases pass, `check:content` 9318
  pass against `revision`, the lab's checks 56 of 56; the three offline checks are green at
  `f3f2c84` (810).
- 20:30 **The simulator.** A development build was made from this tree (`npx expo run:ios`, Metro
  on port 8082, because a Metro from 24 November still holds 8081 in the main checkout; it was
  left alone). **On the iOS 27.2 simulator the app does not launch:** UIKit ends it at start with
  "UIScene life cycle is required for apps built with this SDK" (Xcode 27.2). The same build
  installed on an iOS 26.3 simulator (iPhone 17e) opens. Wave 4's captures run there. This is a
  release blocker for any build made with Xcode 27 and is on the blocked list.

## Wave 4 (integration), from 20:40

- 20:40 Step 1 (the merge check) is done (above). Three agents dispatched, each on its own ground:
  the **content pass** (`feat/v1-copy`: the 53 gap lines into the Studio schema, the generated
  fallbacks and the import script; the gap files end empty; `mergeCopy`'s third argument; the
  written-price rule in `check:content`; dry run only, nothing written to the dataset); the
  **schema pass and the parked fixes** (`feat/v1-tidy`: the pending SQL as the second migration on
  the local stack, and every "Parked for wave 4" item above); the **capture run** (in `v1-app`
  itself, on the iOS 26.3 simulator: every gallery scenario, light and dark, into
  `docs/design/screenshots/`, fixing the capture flows where the new gallery outgrew them).
  The first capture attempt failed before any frame: the Expo dev menu's sheet sits over the app
  after a launch and swallows the tap on the gallery's chip.

## Rulings (continued)

23. **`email_in_use()` is dropped** in the second migration, with its caps, its wrapper and its
    cases. Why: the S3b spike showed Supabase Auth answers a taken address itself, so it has no
    caller, and it is one more way to ask whether an address has an account. The blocked list's
    product question 4 falls away. Cost if wrong: a later flow that wants the pre-check writes it
    again.
24. **The three review passes over the screenshots (UI, UX, copy) run once the capture is in,**
    against the lab's stills, and their findings are fixed on `feat/v1-app` in one wave before
    the final review. The by-hand walk through the dev door (architecture §10 step 4) is done by
    an agent with Maestro on the same simulator, against the local stack, with the paywall on its
    no-offering form unless a Test Store key is present (ruling 16: the RevenueCat objects wait
    for Calum).
- 21:20 **Content pass** built on `feat/v1-copy` (head `5b2b41e`, review committed as `324f530`):
  the 53 gap keys became 52 CMS fields (onboarding's `setup.typingDone` and `clockDone` are one
  word, `chrome.keypadDone`), every reader moved to `useCopy()`, the gap files left as empty
  exports (the copy check still scans them), `mergeCopy`'s shape required,
  `profilePage.kept.loadError` removed (no reader; the Me tab's error is the generic state), and
  `check:content` rule B6 fails on a price written into `paywallPage` copy. App typecheck 0, lint
  0, `npm run check` 816; Studio tsc and schema validate clean. Code review: spec compliance pass,
  quality **approved**, 0 critical, 0 important, 4 minor (two unasked description edits; the
  price detector misses currency words and reads uppercase "5 TRY" as a price; one dev-only
  literal). All 63 old entries compared byte for byte with the fallbacks: identical.
  **Not written:** the dataset. `check:content` fails on exactly 52 empty new fields and the one
  removed field until Calum says go; the order is in the content report and on the blocked list:
  back up `revision`, dry run, `APPLY=1`, dry run again, `npx sanity schema deploy`,
  `npx sanity deploy`, `check:content`. Note: `todayPage.programScreen.feedbackLabel` has no
  reader. Studio `npx eslint .` crashes inside `ts-api-utils` (the TypeScript 7 tooling; no lint
  script is defined there).
- 21:25 **Schema pass and parked fixes** built on `feat/v1-tidy` (head `4dde9f6`): the second
  migration `20261205000002` (the analysis spend cap; `email_in_use()` dropped with its caps,
  wrapper and cases, ruling 23) applied to the local stack with `supabase migration up`,
  `check:db` 21 cases pass (case 19 is the cap); the token's 60 s margin, the pending record
  cleared on delete, Apple and Google links pinned to the guest; `TextAction` in `components/ui`,
  `letterLimit` in `utils/loop`, the back hold capped at 10 s; `StageTiles.pulse` and the ring
  pulse on today's tile; the paywall model telling a copy fault from store trouble. Code review:
  spec compliance pass, quality **changes needed**, 1 important (a start that settles after the
  user left and came back was lost on the new mount) and 4 minor.
- 21:40 Tidy fix round 1 (`cdb68d4`): re-review **failed it**. Critical: the round broke the
  ordinary path, a successful Start no longer went to Today (the rule dropped a landing while the
  loop was loading the new run). It never reached `feat/v1-app`. Round 2 sent with ruling 25.
- 21:55 Tidy fix round 2 (`798419c`): typecheck 0, lint 0, `npm run check` 821. Re-review: spec
  compliance pass, quality **approved**; the ordinary path traced through the real code by the
  reviewer; the builder's one departure kept (a landing is also dropped when the loop is ready on
  the new run and that run is already completed). **The tidy pass is complete** (review clean
  after two fix rounds). Left open: m4, the copy-fault paywall panel still says "Check your
  connection and try again" with no Retry (a line for Valentin); the edge function was never
  served locally (the stack's gateway container is stopped), so its round trip and timing are
  unmeasured; the local database now holds migration `20261205000002`.
- 21:55 Both branches wait for the capture run to finish before they merge, so the tree does not
  change under it.

## Rulings (continued)

25. **A same-user landing goes to Today at once,** unless the loop is ready on a run that is
    neither the finished one nor the new one; a loading loop is never a reason to drop a result.
    Why: right after enrolling, the loop is loading the new run, and that is the ordinary case.
    Cost if wrong: a stale landing in a long-lived session could pan to Today once.
- 22:30 **The capture run is in** (`d01d359` the tooling, `3f84b14` the frames): 118 of 120
  scenarios in light and 118 in dark, in `docs/design/screenshots/`. The dev menu is kept shut by
  five `EXDevMenu*` defaults, a terminate and a reopen through the dev-client link; the script
  does it itself now (`METRO_PORT=8082`) and takes `PASS`, `START` and `NAME` for a partial run.
  **It found what no offline check could:**
  1. the six-digit code screen throws on render (`CodeField`, `undefined is not a function`):
     scenarios 60 and 61 have no frame, and in the app the sign-in code cannot be typed at all;
  2. the burst on Did it throws in its worklet (`Property 'BURST' doesn't exist`, a default
     parameter reading a module constant);
  3. the done-action sheet captured blank (35, 36), with the keyboard left up;
  4. the evening-time sheet's stepper laid out as two full-height columns (72);
  5. the notification plan for lapsed and finished near-blank, text under the status bar (94, 95);
  6. "nothing left that fits" a tall empty column (120);
  7. the paywall's modal layer hides the gallery's chrome from the accessibility tree, so the
     loop could not walk about 25 scenarios (captured one launch each instead).
- 22:35 `feat/v1-copy` and `feat/v1-tidy` merged (`f9400bf`; one conflict, `capture-ui.sh`, kept
  as the capture run left it). Typecheck 0, lint 0, `npm run check` 827 pass, `check:db` passes.
  Worktrees and branches `v1-copy` and `v1-tidy` removed. Metro restarted on 8082 with file
  watching (the first ran in CI mode and did not reload).
- 22:40 Dispatched: a builder to fix the seven runtime defects on `feat/v1-app` itself, each
  reproduced and verified on the simulator, each pattern searched for across `src`, then the
  affected frames captured again; and an agent rendering the lab's stills to images, named after
  the app's frames, for the reviews.

## Rulings (continued)

26. **The screenshot reviews are split by screen area, not by lens:** four agents (onboarding and
    account; Today and its sheets; program screen, Me and notifications; paywall, letter and
    ending), each reading its frames against the lab's stills for UI, then UX, then copy. The
    architecture's §10 has three agents, one per lens, over all 240 frames. Why: one agent cannot
    hold 240 images; thirty frames and their lab stills fit. They start when the runtime fixes and
    the lab stills are in. Cost: a fault that runs across areas (a type role used wrongly
    everywhere) is reported four times, or seen by none; the final review reads for it.
- 23:10 The lab's stills rendered to images (85 screens, light and dark, named after the app's
  frames; scratch only, regenerated by a script in two minutes; 31 app scenarios have no lab
  still, the notifications among them).
- 23:30 **The four screen reviews are in** (`docs/superpowers/reviews/2026-12-05-v1-app-build-screens-*.md`,
  committed `c811d9c`). Totals: 5 critical, 17 important, 31 minor. Copy matched word for word in
  every area; every notification's text, time and tap destination matches the lab. What they
  found, by cause:
  - **Runtime faults the first capture list missed** (sent to the runtime builder as they came
    in): the stepper fault is the whole stepper family (70, 72, 79 and onboarding's setup 39 to
    41, where the number and unit are not drawn at all); the tall close capsule is every
    full-screen close row, and on the next-program screen (116 to 120) it takes the whole screen;
    the Feedback sheet never appears after Did it (20, 21); the charts on Done stay undrawn (22,
    23, 25, 26). Dark frames 20 to 36 were captured in the light scheme.
  - **Line heights never reach the native style, anywhere** (`leading-[24px]` is asked for and
    lost below `cn`): body lines 19 pt apart for the lab's 24, cards short, and every lined field
    and letter with its words across the rules. Held for a builder with the simulator, after the
    runtime builder.
  - **The dimensions' order** comes from the CMS and differs from the lab's (every spider; ties
    for Strongest and Where to grow).
  - Per area: Me's stat tiles, the white letter paper in dark, the destructive actions not
    reading as red; the opened letter centred instead of stacked; Today's corner piece in the
    wrong colour, the card's back face drawn soft, Done's lower blocks under the fold; the
    account form looking live while a request runs; the 2 pt rule above every pinned footer.
- 23:35 Dispatched the review fix wave in two worktrees, with no simulator: `feat/v1-fix-a`
  (Today, program screen, onboarding, account) and `feat/v1-fix-b` (Me, notifications, paywall,
  letter and ending, and the dimensions' order). Both keep off the files the runtime builder is
  changing and merge after it. Then: the line-height builder with the simulator, a full
  capture again, and a look at every frame that had a finding.

## Rulings (continued)

27. **The dimensions' order is fixed in content:** the import puts `config.dimensions` in the
    design's order (Presence, Expression, Initiative, Resilience, Curiosity, Reliability) and
    `check:content` fails on any other. Why: the app is built to draw the CMS's order, and the
    order also settles ties. Cost: the app shows the old order until the dataset is written.
28. **The kit's sheet keeps its close control,** which the lab's sheets do not have. Why: spec 05
    gives the sheet its own close, and it is the one way out that works for every input method.
    Recorded as a declared departure; where it crowds a title the padding gives.
29. **Five agents ran at once for the screen reviews** (four readers and the runtime builder),
    over ruling 13's three. Why: the readers write nothing and the wait was the simulator's.

## 2026-12-06

- 00:10 **The runtime fixes are in** (`feat/v1-app`, head `036117f`): 120 of 120 frames in each
  theme. Typecheck 0, lint 0, `npm run check` 836, with three new checks that would have caught
  what the simulator found (`native-style-mapping`, `worklet-defaults`, `ledge-fit`). Causes:
  - the code field: a class that sets `textAlign` on a `TextInput` crashes the render inside
    `react-native-css` (its mapping calls `true.split`); the centring moved to `style`;
  - the burst: a worklet's default parameter read a module constant the worklet runtime cannot
    see; it reads its timing in the worklet's body now;
  - the steppers and the close and back buttons were one fault: a `Ledge` piece with
    `self-center` or `self-start` and no `fit`, whose face's `flexGrow` took the full height on
    offer; both pass `fit`;
  - the Feedback sheet not appearing, the charts not drawn on Done, and dark frames 20 to 36
    coming out light were all knock-on effects of the burst's crash;
  - the done-action sheet was never broken (the capture read it too soon, and the gallery's
    chrome sat under the keyboard);
  - the gallery now walks the modal paywall states (the scenario renders in its own view; the
    real screens' modal setting is unchanged).
  Not done by it: Did it through the real app, because the local stack's gateway was down.
- 00:15 `feat/v1-fix-a` (13 findings fixed, head `1086ceb`) and `feat/v1-fix-b` (13 fixed, head
  `e9364fc`) merged (`a2b60d8`; two conflicts, both additions on both sides, both kept).
  Typecheck 0, lint 0, `npm run check` 850. Worktrees and branches removed. Their commits carry
  the attribution line their own sessions gave them (Opus 5.5), which is what wrote them.
  `check:content` now has 54 expected failures until the dataset is written: 52 empty new
  fields, one removed field, and the dimensions' order (ruling 27).
- 00:20 **The local Supabase stack was restarted from this worktree** (`supabase stop`, then
  `supabase start`; data kept, `check:db` passes, the gateway answers). Cause of the dead
  gateway: the stack had been started from the `v1-db` worktree, and its gateway mounted the two
  email templates from that path, which went when the worktree was removed. **After the merge to
  `master`, restart the stack from the main checkout,** or the same happens when `v1-app` goes.
  The empty folders Docker left at `.claude/worktrees/v1-db` are removed.
- 00:25 Dispatched: the line-height builder, with the simulator (the root cause of the lost
  line heights, the lined fields and letters on their rules, the 2 pt footer rule, `Link`'s role,
  the email field's disabled state, four gallery scenarios, the capture loop's skipped states,
  then all 240 frames again and a look at 36 of them against the lab); and the docs pass in
  `feat/v1-docs`.
- 00:40 **The analysis function, served by the local stack, round trip as a guest:** 200 with the
  authored fallback in 53 ms cold and under 10 ms warm, with no key set (`outcome: nokey`). The
  anon key as bearer is refused (401), a bad body is 400, a GET is 405; each writes its one log
  line. What this does not measure is the model's own time against the app's 4 s limit: that
  needs the key, which is the owner's to set (blocked list, row 2). The three throwaway guests
  the test made were deleted.
- 03:55 **Line heights fixed at the root, and every frame captured again** (head `dcc7b5f`).
  Cause: `react-native-css` 3.0.7 compiles `leading-[24px]` to a descriptor its own runtime
  resolver cannot read (an array where it tests for a number), and drops the style, so the whole
  app set text at the font's natural 1.2 em. Fix, in one place: `global.css` re-emits
  `leading-*` as a `calc()` form, which survives; no package version changed.
  `theme/line-height.check.mjs` compiles the CSS as Metro does and asserts every role's line
  height reaches the native style (all 31 roles failed before). Measured after: body 24, meta 18,
  subhead 26, letter 34. A multiline `TextInput` on iOS puts the extra leading above the glyphs,
  so the lined field and the letter field carry one named offset each; words sit 1 pt above
  their rules, as in the lab. Also in: the 2 pt rule above every pinned footer; `Link` is a
  button unless it leaves the app; the email field says it is disabled; the gallery's scenarios
  have unique ids (frames 53 to 56 renamed) and show the state they exist for; the capture loop
  waits for the label to change. 120 light and 120 dark frames, none skipped, each in its scheme.
  Left differing from the lab, for the last fix wave to judge: the account screens have no back
  row; the paywall's body scrolls under its pinned button where the lab scrolls the page; frame
  96's program row has no progress dots; the card back's body is 15/22 by the lab's rule and
  16/24 in the lab's own render.
- 04:00 The docs pass merged (`feat/v1-docs`, 18 files: flows, commands, status, the device
  checklist, design system, product gaps, `CLAUDE.md`, and "As built" in specs 03 and 05 to
  14), and `CLAUDE.md`'s overview corrected (SDK 57, the program's shape). Typecheck 0, lint 0,
  `npm run check` 854, `check:db` passes. Worktree and branch removed. **The owner's main
  checkout has an uncommitted edit to `CLAUDE.md`; the merge to `master` will stop on it** until
  it is committed or set aside (the docs pass kept off the lines it changes).
- 04:05 Dispatched, together: the by-hand walk through the real app with Maestro against the
  local stack; a review of the four fix waves' code, which no reviewer has read
  (`5832e67..HEAD`); and the final whole-branch review. One fix wave follows all three.
- 05:10 **The fix waves' code review** (review 17, `5832e67..HEAD`): spec compliance passes with
  two fixes, quality good; 0 critical, 2 important (the Me stat row at large text sizes; the
  red links in the sign-out and delete sheets announce no state while they run), 7 minor, 10
  items only a device can judge. It read the line-height rule and the dimensions' reorder and
  found both sound.
- 05:25 **The final whole-branch review** (`docs/superpowers/reviews/2026-12-06-v1-app-build-final-review.md`):
  **ready with the listed fixes.** The seams hold: types, day keys, query keys, retries and who
  owns each transition, on every path it followed. 1 critical, 4 important, 6 minor, 8
  release-readiness items the lists did not carry.
  - **C1, the email claim.** A guest can claim any address and is let in; the genuine mail's link
    confirms it on the server with one click (or a mail gateway's), and the device that claimed
    keeps its session. A partner who types the other's address ends up able to read their notes
    and sealed letter once they confirm and sign in. Rulings 17 and 21 guard the app's handling
    of links; this is the server's. No slice review could see it: it needs the template, the
    claim, Me's row, ruling 22 and the sign-out scope read together.
  - I1: an unconfirmed claim is a dead end (the mail asks for a code the app has no field for; a
    mistyped address can never be changed). I2: signing out offline with an expired token does
    not sign out. I3: a Sanity write token is in `origin`'s history. I4: the quiz answers and the
    free text go to a model provider with nothing said to the user.
- 05:35 Dispatched the last fix wave, two builders: `feat/v1-claim` (C1, I1, I2, and review 17's
  I2 in the same files; phase A changes nothing in the shared stack, phase B applies the
  migration and proves the flow once the walk has let go of the stack and the simulator) and
  `feat/v1-last` (review 17's I1 and minors, the final review's minors, and three differences
  from the lab the last capture left). The walk is still running. The blocked list gained rows
  9 to 16 for Calum and 8 to 10 for Valentin.

## Rulings (continued)

30. **A claim is confirmed only by its code, typed in the app on the device that claimed.** No
    link confirms a claim (the mail carries the code alone); confirming ends that user's other
    sessions; Me offers "sign out of other devices"; an unconfirmed claim can be confirmed later
    from Me, and its address changed. The user is still let in at once. Why: C1. This amends
    spec 10 §4.6, which relied on a link opened on a laptop confirming for the phone, and settles
    product question 6 as "both". Cost: a user who reads the mail on a laptop types six digits;
    a third migration.
31. **Access is open with an unreadable store only on a device that has ever cached a customer**
    (final review M1, narrowing design M §4.7). With none, a locked stage shows the store-trouble
    panel with Retry. Why: a first launch behind a filtering network gave every stage to someone
    who never paid. A build with no RevenueCat key stays open (development) and warns.
32. **The notice that answers go to an AI service is not built tonight, and the key waits for
    it.** Why: the words and the form of the choice are Valentin's, and with no key nothing goes
    to a model, so holding the key holds the disclosure problem. Cost: Results shows the authored
    fallback until both exist.
33. **The claim's fix lands before the merge to `master`,** as the final review advises: it
    amends a spec and adds a migration, and both are cheaper before `master` moves.
- 06:20 `feat/v1-last` done (head `6cf82dc`): 20 of 21 items fixed, one skipped because the app
  already matches the lab (the lab's live phone pins the paywall's foot too); the account
  screens already draw Back, and only the gallery's stills lacked it. `npm run check` 876.
- 06:40 `feat/v1-claim`, phase A done (head `8912134`). **The spike ran C1's premise against the
  local auth server and it holds:** after an address is confirmed, the claiming device's access
  and refresh tokens both still work; a verify with only the address and the code confirms, with
  no session at all; the server updates the user first and inserts the confirming session about
  3 ms later in the same transaction, so a trigger on the update ends the others and cannot
  touch the new one. Built: the claim by code from Me (`ClaimSheet`: enter the code, send a new
  one, use a different address), "sign out of other devices", the offline sign-out fix, the mail
  with no link, the migration `20261206000001_claim_ends_other_sessions.sql` (not yet applied;
  `check:db` case 22 skips until it is), 17 new lines of copy as CMS fields, all drafts for
  Valentin. `npm run check` 864. Accepted and recorded: another device's access token can still
  read the database until it expires (an hour at most) after its session is ended, because RLS
  does not look at sessions; the auth server refuses it at once and it cannot be refreshed.
- 07:10 **The by-hand walk is done** (`/private/tmp/claude-501/s/948040630899/scratchpad/walk-report.md`;
  `shell-smoke.yaml` rewritten against the real screens and passing, `67319ba`): 46 steps
  passed, 2 failed, 3 not reachable; no red box, no JS exception, nothing that blocks a user.
  Failed: confirming a claim by its code (the same hole the final review found, from the user's
  side), and a spent or expired auth link landing on expo-router's "Unmatched Route" page. Seven
  smaller defects (Continue under the keyboard on the free-text step; the no-offering paywall's
  words to a locked user; Done's lower blocks under the tab bar; the difficulty word clipped on
  the program screen; two time formats; the cursor in dark; a double full stop in a spoken
  label). Not reachable: the upgrade paywall at the end of a free run (no fixture), the soft
  paywall (nothing to sell locally), and enrolling as a guest (the account step comes first, by
  design).
- 07:15 Both branches merged into `feat/v1-app` (`9df4aaf`; one conflict, two "As built"
  sections in spec 11, both kept). Typecheck 0, lint 0, `npm run check` 886, `check:db` passes.
  Worktrees and branches removed.
- 07:20 The claim's builder resumed for phase B on `feat/v1-app`, with the stack and the
  simulator: apply the migration, restart the stack for the mail, prove the claim end to end
  with Mailpit and through the app, fix the walk's defects D2 to D9, look at what the last
  builder changed blind, and capture every frame again. A reviewer reads the last wave's code
  (`6437b48..9df4aaf`) meanwhile.
- 07:55 **Review 18** (the claim and the last wave, `6437b48..9df4aaf`): the final review's I1
  and I2 are closed; **C1 is closed for its two scenarios and not against ruling 30**: the
  server confirms an email change for anyone who sends the address and the code, so a code typed
  on another guest's phone confirms the other guest's claim before the app's check refuses it
  (two partners claim one address, one types the other's code, and later lands in the other's
  account). 1 critical, 1 important (an ended session still passes RLS until its token expires,
  up to an hour, so "sign out of other devices" is not yet true: this overturns my acceptance of
  that window at 06:40), 10 minor. Rulings 17, 21, 22, 25, 31 and every other finding of review
  17 and the final review hold. Sent to the claim's builder, who is in phase B, ahead of the
  capture.

## Rulings (continued)

34. **A claim is armed by the claimer's own session, on the server.** The held guest calls
    `arm_claim()` just before it verifies, and a trigger refuses the confirmation of an email
    change on a user with no live arm, so nothing is confirmed and no session ends. Why: review
    18's C1; ruling 30's "on the device that claimed" was held only by the app. Cost: one more
    round trip before a verify, and a trigger on `auth.users` that must refuse exactly this and
    nothing else.
35. **RLS checks that the session is alive** (`private.session_alive()`, one restrictive policy
    per table). Why: review 18's I1; ending a session must end its access at once, or the claim's
    fix and "sign out of other devices" both leave an hour open. Cost: an indexed lookup on every
    request; an ended session sees empty results until the client notices.
- 08:10 **Phase B is in** (`9df4aaf..1281f19`, sixteen commits on `feat/v1-app`; the builder's
  report was in the session's scratch folder and is summarised here). The three claim migrations
  are applied to the local stack (`20261206000001` ends other sessions, `…02` the arm, `…03` live
  sessions). Review 18's C1 and I1 are fixed as rulings 34 and 35 word them, and M1 to M10 with
  them (M6 in part: a keyless release logs an error at start, since app code cannot fail a
  build). Proved over HTTP against the real auth server and kept as `npm run check:auth` (five
  cases, in `check:all`): the claim mail has a code and no link; the confirming session works and
  every other is refused; another guest's code, or a code with no arm, confirms nothing and ends
  nothing; an arm two minutes old is refused; "sign out of other devices" leaves the others
  reading and writing nothing at once. `check:db` has cases 22 to 24 for the same. Walked in the
  app on the simulator: a first run with an email, a wrong code, another guest's code (the
  wrong-code line, one `claim_not_armed` in the auth log, that guest unchanged), the device's own
  code, a different address, sign out other devices, and being signed out from elsewhere (the
  app lands on Welcome at its next foreground). The walk's defects: D2 (a spent link no longer
  reaches the router), D3 (Continue above the keyboard), D4 (the no-offering card), D7 (one time
  format), D8 (the caret) and D9 (spoken labels) fixed; D5 and D6 left as they are, because the
  app matches the lab in both (the walk's missed tap was Maestro pressing a button at rest under
  the tab bar). One new fault found in the stills and fixed, S1: iOS reuses a text field's native
  view, so the code field's letter spacing came back on the email field after it ("E m a i l");
  every `TextInput` now names its spacing, with a check. Not reproducible on the simulator: the
  offline sign-out with an expired token (proved in Node in phase A). For Valentin: the account
  step still reads "We'll email you a sign-in link" until the dataset is written (the import
  source and the fallback say "a 6-digit code").
- 08:15 The last capture was started, and **the session stopped: the machine's disk was full.**
  Maestro died at dark frame 100 with "No space left on device". Every code change was already
  committed; only the frames were left half written in the working tree.

## Resumed 2026-12-06 13:45 (the third resume; wall clock from here on)

- 13:45 Picked up by Calum's word ("the v1 rebuild processes stopped from disk space, resume the
  rebuild"), with about 22 GB free. State read from this ledger, `git` and the old session's
  scratch folder. No agent was live. The tree at `1281f19` was clean apart from the frames:
  typecheck 0, lint 0, `npm run check` 902.
- 13:55 **What the full disk broke, and how it was put right.** The Docker VM (Colima) had taken
  write errors on both its disks: the database container had exited, Docker could not write its
  own records, and `supabase start` failed on unreadable image layers. `colima stop` and
  `colima start` brought it back (the data disk replayed its journal; the kernel still marks it
  "mounted with errors, running e2fsck is recommended", which is the owner's to run, since the
  same VM holds his other projects' containers). The local stack was then stopped and started
  from this worktree: all ten migrations are present, the gateway mounts this worktree's mail
  templates, `check:db` passes all 24 cases and `check:auth` all five. Nothing in the database
  was lost that the checks can see. Metro on 8082 had survived.
- 14:05 **The capture is finished** (`b013666`): the dark pass from frame 100 was taken on the
  same simulator (iPhone 17e, iOS 26.3), and dark 99, which the full disk had cut short at a
  block boundary, was retaken. 124 light and 123 dark frames, every file a whole PNG, light and
  dark holding the same scenarios, numbers unbroken. Three new scenarios (`sheet.claim-code`,
  `sheet.claim-address`, `sheet.sign-out-others`) move every frame from 76 on up by three. All
  247 were looked over as contact sheets: none blank, none in the wrong scheme, no red screen.
- 14:05 Review 19 dispatched: phase B's code (`9df4aaf..1281f19`), which no reviewer has read,
  with the two migrations, the order of arm, verify and adopt, the dead-session path and the
  link handling named as where to read hardest.
- 14:15 **Review 19** (phase B, `9df4aaf..1281f19`; `docs/superpowers/reviews/2026-12-06-v1-app-build-code-review-19-phase-b.md`):
  spec compliance yes, quality **changes needed**: 0 critical, 1 important, 9 minor. The two
  migrations were attacked (another guest's arm, an expired arm, an arm used twice, arm against
  verify) and no way round the arm was found; the trigger refuses nothing it should not; ruling
  35 holds on all six tables. Important, 19-I1: the shell could sign a live user out and wipe the
  device in the one round trip in which its own claim is confirmed (the server ends the old
  session before the verify answer brings the new one, and a profile read in that gap is empty).
  Minors: the kept claim session outlived sign-out; a lost verify answer was still unhandled; the
  arm outlived a wrong code for two minutes; any 500 from the confirmation read as a wrong code;
  the per-user paid mark had no carry-over from the old device flag; a second spent link showed
  nothing; the handled-links list kept whole URLs, tokens included; four checks did not prove
  their wiring; the hosted auth server is the unknown the trigger depends on.
- 14:25 Fix round 1 for review 19 (`8d1d54c..a2f8f93`, nine commits, on `feat/v1-app` itself): all
  ten fixed. A fourth claim migration, `20261206000004` (the arm lasts thirty seconds), applied
  to the local stack. One new copy field, `profilePage.identity.confirmedSignIn` ("That address is
  confirmed. Sign in with a code.", a draft for Valentin). `npm run check` 914.
- 14:35 The re-review (appended to review 19): **not yet.** Two important defects in the round
  itself: 19-N1, the lost-answer detection never matched, because auth-js gives
  `AuthSessionMissingError` with no code (seen with the real client against a deleted session),
  and its check fed a shape the client never produces; 19-N2, migration `…04` re-created
  `arm_claim()` from migration 2's text and so dropped the live-session check migration 3 had
  added (an ended session could arm again, against ruling 35). Three minors (a verify that never
  settles; the paid-mark carry from another payer's cached customer; no local wipe when auth-js
  had already removed the session).
- 14:45 Fix round 2 (`7cd6325..8fc3e5a`): all five fixed. A fifth claim migration,
  `20261206000005` (`arm_claim` asks for a live session again), with a `check:db` assertion that
  failed before it and passes after; the lost-answer rule proved with the real client against the
  local stack. Closed by the controller under ruling 14 (each fix is a few lines with its own
  case; the diffs were read and every check run): typecheck 0, lint 0, `npm run check` 915,
  `check:db` 24 cases, `check:auth` 5, Studio `tsc` clean. `check:content` fails 72 of 9389 by
  design (70 empty new fields, one removed field, the dimensions' order) until the dataset is
  written. **Review 19 is closed.**
- 14:50 **`maestro/shell-smoke.yaml` failed two runs in three, and the fault was the flow's.** It
  tapped a chip in the dev panel while the sheet was still rising, and the tap landed one row
  down: "moment" for "paywall full" (the failure's screenshot is, pixel for pixel, the forced
  moment with a run that does not exist). The flow now waits for the sheet to settle after each
  tap that opens the panel (`6463252`), and passed three runs in
  three on the final code against the local stack.

## Rulings (continued)

36. **Review 19's fixes went to one builder on `feat/v1-app` itself, and its second round was
    closed by the controller** (ruling 14), not by a third reviewer pass. Why: every slice
    worktree is gone, nothing else writes to the branch, and the second round is five small
    fixes each with its case. Cost if wrong: a defect in one of them reaches `master`; the two
    that matter most (the session check in `arm_claim`, the lost-answer rule) were each proved
    against the running stack, not only read.
37. **Claim migrations are never rewritten, even though none has left this machine:** each
    correction is a new file (`20261206000004`, `…05`). Why: the earlier builder set the
    convention, the local history already holds them, and a rewrite would need a database reset
    on a stack that had just been recovered from a disk failure. Cost: five small migrations
    where two would do; they can be squashed before the first `supabase db push` if wanted.
- 15:10 **The claim by code, walked through the app on the simulator after review 19's fixes**
  (an agent with Maestro, the local stack and Mailpit; its frames were scratch). Through the real
  first run to an account step with an email, then: Me shows the confirm row; a wrong code shows
  "That code didn't match. Check it and try again." and the app stays signed in; the right code
  closes the sheet, Me shows "Your email is confirmed.", and Today still holds the run (as it
  happened, a second guest was pending on the same address, so this was ruling 34's two-guest
  case with the app's own code); the app sent to the background and brought back is still signed
  in; "sign out of other devices" sent from a second session over HTTP lands the app on Welcome at
  its next foreground, with no error screen; signing in again by code brings the run back. **Not
  seen:** the instant of the confirmation itself (the frames taken fast ended before the tap
  landed), so "no flash of a signed-out state" rests on the planner's cases and on every frame
  before and after showing the signed-in app. No JS error in Metro's log from the walk. One
  warning to look at on a device, not chased here: `[onboarding] Failed to save the onboarding
  row … Access to closed resource` (the local SQLite save running after the database was closed,
  most likely at sign-out or relaunch; nineteen times in a log that spans two days, and it broke
  nothing). The walk's throwaway users are still in the local database (the agent's delete was
  refused by the session's permissions and was not retried): one confirmed
  `walk-…@example.com`, one guest pending on the same address, and a few door guests. They harm
  nothing; `supabase db reset` clears them.
- 15:15 **Where the build stands.** `feat/v1-app` is clean and every check is green at its head:
  typecheck 0, lint 0, `npm run check` 915, `check:db` 24 cases, `check:auth` 5, the shell smoke
  three runs in three, 247 frames current but for nothing drawn since (review 19's fixes add one
  line to an error state and change no still). Every review is closed. What is left is the
  owner's: the merge to `master` (blocked row 15: the uncommitted `CLAUDE.md` edit in the main
  checkout stops it), then the stack restarted from the main checkout (row 16), the hosted steps
  (row 8), and the rest of the blocked list.

## Merged and deployed, 2026-12-06 from 15:00

The owner's message in this session: "merge all to master, deploy everything fully to prod, resolve
ios build". That is the go rulings 16 and 20 wait for, and it clears blocked row 8. (The two entries
above stamped 15:10 and 15:15 were written at about 14:55; the times below are the wall clock.)

- 15:01 **Merged.** The owner's pending `CLAUDE.md` edit committed on `master` as `4845399`, then
  `git merge --no-ff feat/v1-app` as `dec7e5f`, no conflicts. No other branch was unmerged. Nothing
  is pushed to `origin` (ruling 43).
- 15:02 **Sanity `revision` written.** Backup first
  (`.backup-pre-monorepo/sanity-revision-2026-12-06/revision-before-wave4.tar.gz`, in the main
  checkout, gitignored); the dry run listed the copy fills in five singletons, the dimensions'
  order and the removal of `profilePage.kept.loadError`; `APPLY=1` committed transaction
  `lKqDzsYlHtb2ygXHAhOTqK`; the second dry run printed "Nothing to do."; `npx sanity schema deploy`
  deployed 1 of 1. **`check:content` is clean for the first time: 9500 of 9500.** `production` was
  not touched. No hosted Studio was deployed (ruling 42).
- 15:04 **Hosted Supabase (`lnqlcvijfccdikyojdct`): the seven pending migrations pushed**
  (`20261205000001` to `20261206000005`), no seed. Backup first:
  `.backup-pre-monorepo/supabase-hosted-2026-12-06/{schema,data,roles}.sql`. The project held 15
  users from the earlier app; ruling 39 says what the push did to them. Read back afterwards: no
  migration unapplied; `claim_needs_arm`, `on_claim_confirmed` and `on_auth_user_created` are on
  `auth.users` (so `postgres` may create a trigger there, blocked row 6); `pg_cron` is installed
  and `gp-sweep-anonymous-users` is scheduled at 03:17; 20 policies; `arm_claim`, `delete_account`
  and `session_alive` are security definer with an empty `search_path`.
- 15:07 **Hosted auth settings pushed, the three mail templates not** (ruling 40). Now on: anonymous
  sign-ins, manual linking, email confirmations, six-digit codes, `goodpartner://**` as a redirect;
  SMS confirmations off. `supabase config diff` still reports three differences, the templates'
  subjects.
- 15:08 **`results-analysis` deployed** (version 1, active, `verify_jwt` on). No `ANTHROPIC_API_KEY`
  is set (blocked row 2 stands), so it answers the authored fallback.
- 15:09 **The EAS `production` environment pointed at `revision`** (it said `production`, which the
  v1 app cannot read). Its other eight values were already there and were left: the hosted
  Supabase URL and anon key, the Sanity project and API version, the Google iOS client id, the two
  RevenueCat keys and the entitlement id. Nothing was pushed from `.env.local`. `preview` and
  `development` already said `revision`. `.env.production.local` (gitignored) was brought in line
  in both checkouts. Not in any EAS environment: `EXPO_PUBLIC_POSTHOG_KEY` (so a production build
  sends no analytics and records no session; blocked row 10 is still the owner's to decide).
- 15:12 **The RevenueCat objects of spec 13 created** (project `projf019a934`, by an agent with the
  RevenueCat tools, nothing existed before): entitlements `program_1` to `program_8`; Test Store
  products `gp_annual_launch` (USD 34.99), `gp_annual_standard` (49.99) and `gp_program_1` to
  `gp_program_8` (14.99 each), prices applied by store-state plan
  `eec7b9c0-134e-435c-a243-4417c5130993`; the two annual products attached to `premium`, each
  program product to its entitlement; offerings `launch` (`ofrngedc069f873`) and `standard`
  (`ofrng840ff342e0`) with their metadata and nine packages each, verified with
  `get-offering-prices`. `launch` is now the current offering (ruling 41). `default`, its two
  packages and its paywall are as they were (read back: the paywall is still attached). One
  difference from the runbook: the API stored `program_1` at position 1, tied with `$rc_annual`,
  and the rest at 2 to 8; the app finds packages by identifier and never by position, so nothing
  reads it.
- 15:20 **Hosted, smoked as a throwaway guest over HTTP:** an anonymous sign-in returns a session;
  the guest reads its own profile and nobody else's rows; the function refuses a call with no
  token (401) and answers a signed one; `arm_claim` refuses with "no pending claim";
  `delete_account` removes the guest (204) and its token then reads nothing. Not run against
  hosted: the two-guest claim case and anything that sends mail (blocked rows 4 and 6).
- 15:35 **The iOS 27 launch blocker is cleared** (blocked row 7; `a0fb8f8`). Expo's own switch for
  SDK 57: `expo-build-properties` 57.0.24 with `ios.enableSceneSupport` (ruling 44). Prebuild now
  makes the app delegate an `ExpoReactNativeFactoryProvider`, leaves the window to
  `EXExpoAppSceneDelegate` and writes `UIApplicationSceneManifest` into `Info.plist`. Built with
  Xcode 27.2 and run on the iPhone 17e simulators: on iOS 27.2 it launches (it was ended at start
  before), loads from a cold start through its link, shows Welcome, and passes
  `maestro/shell-smoke.yaml`; on iOS 26.3 the same build passes the same flow. Typecheck 0, lint 0,
  `npm run check` 915. On a fresh simulator the dev client draws its floating tools button over the app's
  own "Dev" chip until the `EXDevMenu*` defaults are written, which `scripts/capture-ui.sh` does
  and a bare `maestro test` does not (the smoke's first run there failed on exactly that).
- 15:38 **The local stack runs from the main checkout again** (blocked row 16): `supabase stop` in
  `v1-app`, `supabase start` in `gp/`; the gateway mounts the main checkout's templates.
  `check:db` 24 cases and `check:auth` 5 pass against it. The `v1-app` worktree can now be removed
  without taking the stack with it. The main checkout's `good-partner/node_modules` is still the
  old app's; install there (`bun install`) before running anything from it.

## Rulings (continued)

38. **The hosted steps were run in the order of `docs/commands.md`, each behind a backup or a dry
    run, on the owner's one message.** Why: he asked for all of it, and each step has a way back
    (the Sanity export, the SQL dump, the RevenueCat ids, the EAS value). Cost if wrong: a step he
    would have held; every one is listed above with what to undo.
39. **The hosted database was migrated in place, and the 15 earlier users lost their runs.** The v1
    migration drops and recreates the loop tables on purpose ("nothing in them is worth keeping")
    and reshapes `profiles` in place. After the push: 15 users and 15 profiles remain, and
    `user_programs`, `user_action_completions`, `user_event_queue` are empty. Why go ahead: the
    migration says so, the ledger says no service is in public use, the old app cannot read the new
    schema whatever is kept, and the dump holds every row. Cost: an installed build of the 26
    November app no longer works against hosted, and a tester's old run exists only in
    `.backup-pre-monorepo/supabase-hosted-2026-12-06/data.sql`.
40. **The mail templates are not on hosted, and the repo's config was not changed to hide that.**
    Supabase refuses template changes on a free project that uses the built-in mailer
    (`entitlement_required`, `auth.email_templates`), and one refusal fails the whole auth push. So
    the settings were pushed from a scratch copy of `config.toml` without the template sections,
    and the repo's file still declares them. Hosted therefore still sends the earlier template
    (subject "Your sign-in link"), which most likely carries a link and no code, so **email sign-in
    and the claim by code will not complete on hosted until the templates are pushed.** That needs
    custom SMTP (blocked row 4) or a paid plan; then `supabase config push` from the repo root
    finishes it. Guest and Google sign-in do not depend on mail.
41. **`launch` was made the current RevenueCat offering now**, though spec 13 held that until no
    `master` build was with testers. Why: ruling 39 already ends those builds, and the v1 app reads
    the current offering. To put it back: `update-offering` on `ofrng59f2506883` (`default`) with
    `is_current` true. The products are Test Store only: a build with the App Store key sees an
    offering with nothing to sell and shows the paywall's no-offering form until the store products
    exist (blocked row 3).
42. **No hosted Studio was created.** `npx sanity deploy` needs a hostname and the project has
    never had one; a new public address is the owner's to name (`studioHost` in
    `studio-gp/sanity.cli.ts`, then `npx sanity deploy`). Editors use `bun dev` meanwhile; the
    deployed schema is current.
43. **Not done, on purpose:** no push to `origin` (not asked for, and blocked row 9's token is
    still to revoke); no `ANTHROPIC_API_KEY` (blocked rows 2, 2a and Valentin's row 8); no store
    products and no submission (blocked row 3); nothing sent to Valentin (blocked row 1).
44. **The scene life cycle comes from `expo-build-properties`, not from a move to SDK 58 or a
    hand-written scene delegate.** Why: it is Expo's supported path for SDK 57 (it needs expo
    57.0.23, the app has 57.0.25), it changes two generated files and no JS, and it is a no-op to
    remove at SDK 58. A hand-written delegate is reported to lose cold-start links with expo-router;
    this one rebuilds the launch options, and the cold start through a link was seen to work.
