---
name: inner-app-build-ledger
description: The build ledger for feat/inner-app (2026-11-25/26) — every ruling made during the subagent-driven build, each task's commits and reviews, and every deferred minor finding with its triage. Read before picking up a follow-up on the inner-app features or reviewing the branch for merge.
---

# Inner app build ledger

Copied from the SDD workspace at the end of the build. Agent ids are session-internal and meaningless outside it.

# SDD ledger — plan: /Users/calumerskine/dev/apps/gp/.claude/worktrees/inner-app/docs/superpowers/plans/2026-11-25-inner-app-extensions.md

Spec: docs/superpowers/specs/2026-11-25-inner-app-extensions-design.md (reachable). Worktree branch feat/inner-app. Start HEAD 4161710. Baseline: lint/typecheck clean, check 224/224.

## Pre-flight scan

| Tasks | Shared file / interface | Finding |
|---|---|---|
| 3 → 7, 14 | `TodayController.busy` | consistent |
| 5 → 10, 14 | `useDoneArrival` block slots | consistent |
| 4 → 7, 14 | `DiaryRow.hasLine/extra` (false until filled) | consistent |
| 4 ↔ 10 | `boardWeeks(..., pendingCheckIns)`; T4 passes [] until T10 | consistent |
| 12 → 5 | `computeCurrentDayInfo(day, program, swaps?)`; tomorrowInfo goes through it | consistent (optional 3rd param) |
| 12 → 13, 14 | `assignSwaps`, `LibraryAction`, `useLibrary` | consistent |
| 9 → 10, 11 | `scoreDimension`, `currentScores`, `checkInOffers` | consistent |
| 1, 2, 12 | `dealt-card.tsx` front (T1), back sources (T2), back swap note (T12) | sequential edits, ok |
| 2, 7 | `kept-day-sheet.tsx` props | sequential, ok |
| 8, 10, 11 | `profile-region.tsx` | sequential, ok |
| 4, 5, 10, 14 | `today-region.tsx`, `board-region.tsx` | sequential, ok |
| all | `constants/copy.ts`, `pages.ts` | sequential, ok |
| T3 self | test imports KEPT from TSX | plan already says move to `region-kept.ts` — ok |
| T5 self | step 4 test location "today-kind.check or controller pure part" | loose; implementer picks |
| T7 vs spec §6.4 | spec assumes native formSheet; code's `sheet.tsx` is custom Reanimated | plan's KeyboardAvoidingView wins |
| T12 self | library path in test `../../../studio-gp` is wrong from src/utils/program | ruling below |
| T13, T15 | haiku on prose tasks | ruling below |

Ruling: T12's real-library test resolves the file with `new URL('../../../../../studio-gp/data/library-v4.json', import.meta.url)` (from good-partner/src/utils/program/) — the plan's relative path was off by levels — cost if wrong: one test fails loudly.
Ruling: T13 and T15 run on sonnet, not haiku — skill sets mid-tier as the floor for prose-described implementers; haiku would take more turns — cost: slightly higher per-task price.
Ruling: T7 uses the custom `sheet.tsx` with KeyboardAvoidingView (spec §6.4's native formSheet line is factually wrong about this code) — cost if wrong: Android keyboard overlap, caught on device.
Ruling: Option 9 excluded (needs onboarding-rounds columns), per plan header.

## Tasks
Task 1: dispatched (sonnet), BASE 4161710
Ruling: T1 additions (todayPage GROQ projection + studio field for momentLabels; navy-* tokens since stage-* don't exist; EffortBars extracted) accepted — needed for the field to reach the app / match real tokens — cost if wrong: small revert. Implementer agent a0e2b46a86d288432, HEAD 91b43d7.
Task 1: review → Needs fixes (1 Important: missing momentTag/intensityLevel → ", undefined" / empty icon). Reviewer a328fcab11a98b8b0.
Task 1: minor (deferred): bridge-step passes Copy.today.momentLabels instead of CMS labels
Task 1: minor (deferred): width test uses fixture strings, not shipped copy
Task 1: minor (deferred): "minutes" spoken word hard-coded (plan-mandated) — Ruling: keep; a11y unit can be a CMS field later
Task 1: minor (deferred): ActionTags iconColor split from TEXT map
Task 1: fix round 1/5 (2 addressed, 0 open — missing tag fields; bridge CMS labels; commits 91b43d7..700032f)
Task 1: minor (deferred): dealt-card wrapper/gap around ActionTags when it returns null — device check
Task 1: complete (commits 4161710..700032f, review clean)
Task 2: dispatched (sonnet), BASE 700032f
Task 2: implementer a74a47535b30796fb DONE_WITH_CONCERNS HEAD dc09d98 (concerns are observations: bridge card no sources; extra helpers; studio untypechecked) → review
Task 2: minor (deferred): source-forms.ts uses String.replace with string (special $ patterns) — use function replacer
Task 2: minor (deferred): kept-day-sheet key={citation} duplicate-key risk
Task 2: minor (deferred): +n hint clipped when first citation long (device check)
Task 2: minor (deferred): bridge-step DealtCard has no sources line
Task 2: complete (commits 700032f..dc09d98, review clean)
Task 3: dispatched (opus), BASE dc09d98
Task 3: implementer abd930f740eb3c0ef DONE_WITH_CONCERNS HEAD 23d5397
Ruling: Board piece stays on screen but inert during the cascade (spec §6.6 said "not on screen during a celebration") — removing it would shift the cascade's slot by 8 dp at T0; inert keeps geometry stable — cost if wrong: a visible-but-dead piece for ~1.6 s, cosmetic.
Carry to Task 4: BoardRegion must keep the `paddingTop: HUD_ROW` wrapper and register "The board" with `useRegionHeading()`.
Task 3: review (opus aa787d8a5a19ba4d1) → Needs fixes: 1 Important (bridge→Today track carry stretches: bridge caption row 16 dp vs Today 24 dp). Focus-to-board-heading deferred to Task 4 (carried).
Task 3: minor (deferred): week-track boardLabel optional while onPressBoard set → unlabelled button possible
Task 3: minor (deferred): S5 recomputes weeks + label inline instead of boardLabelFor
Task 3: minor (deferred): S5 masthead grows 36 dp not 8 (device check)
Task 3: minor (deferred): region-kept test membership only; openBoard-while-busy untested
Carry to Task 4: replace BoardRegion's outer `paddingTop: HUD_ROW` wrapper with a scroll content inset (insets.top + HUD_ROW) so the scrolling board isn't clipped at y=64 (reviewer minor 4, load-bearing for Task 4).
Task 3: fix round 1/5 (1 addressed, 0 open — bridge track carry height; commits 23d5397..e095ce4)
Task 3: complete (commits dc09d98..e095ce4, review clean). Device: bridge→Today hand-off flight, [cascade-geom].
Task 4: dispatched (sonnet), BASE e095ce4
Task 4: implementer af4467628d8ddb5d5 DONE_WITH_CONCERNS HEAD c969888 (observations; onPressCheckIn + pendingCheckIns for Task 10)
Task 4: minor (deferred): diary a11y label starts with ledger number, spec says "Day {n}, …"
Task 4: minor (deferred): historyLabel copy now dead (only gallery uses HistoryList)
Task 4: minor (deferred): board-region setState during render (guarded)
Task 4: minor (deferred): long doc comment line in queries/action.ts
Task 4: minor (deferred): board content scrolls behind status bar/back icon with no ground (device check)
Carry to Task 10: board "Check in" text button hitSlop must reach 44 dp.
Carry to Task 14: diary feel text builds " · +1 extra" with a stray separator when reflection missing — build from non-empty parts.
Task 4: complete (commits e095ce4..c969888, review clean)
Task 5: dispatched (opus), BASE c969888
Task 5: implementer a6daa24619bdd3869 DONE_WITH_CONCERNS HEAD dc38b92
Ruling: on chained week days the kept card must not leave an empty slot while the camera drops away — the kept card sits at rest in the slot from the action's Continue; only the new blocks (offer, tomorrow, side deck) wait for T0 = pan back landed — spec §6.3 meant T0 for the arrival, not an empty Today — cost if wrong: one less rise on 3 days a program. (To apply in Task 5 fix round.)
Interfaces from Task 5 for Tasks 10/14: add `offer` / `sideDeck` to `doneBlocks(...)` in today-controller; render in the commented slots in `TodayDone` with `<RiseOnCue>`; timings at `today.doneArrival.at.<block>`.
Task 5: review (opus a25be53562de72f5c) → Needs fixes: Important 1 (kept card hidden on chained week days — matches ruling).
Ruling: reviewer Minor 1 (tomorrow fetch gates Today's first arrival, ~3 s on failure) is promoted into the fix round — spec §1 Goal 3 / §6.3 make the tomorrow card optional, and an optional block must never hold the screen — cost if wrong: none (card can appear later).
Ruling: reviewer Minor 2 (cue never decays play→rest) is promoted into the fix round — Tasks 10/14 add blocks that mount later (side deck after put-back, offer after a check-in), which would replay a rise — cost if wrong: a stray rise.
Task 5: minor (deferred): rollover test re-implements the controller gate instead of testing it
Task 5: minor (deferred): HUD/tab touch-down doesn't snap the beats (matches shipped arrivals)
Task 5: minor (deferred): tomorrow card a11y omits "Last day" / "New week · theme" — UX writer call
Task 5: minor (deferred): kept card body "Day {day} opens tomorrow." duplicates the tomorrow overline — copy pass
Task 5: minor (deferred): CardBack panel with no children draws a 96 px mark in a panel
Task 5: fix round 1/5 (3 addressed, 0 open — kept card cue, fetch gate, play→rest latch; commits dc38b92..963b3dc)
Task 5: minor (deferred): blocksNow from keptNow not rendered kind — tiny chance a block mounts in play
Carry to Tasks 10/14: new done blocks must use cue("offer") / cue("sideDeck") AND be listed in `blocks` (doneBlocks), else they rest silently.
Task 5: complete (commits c969888..963b3dc, review clean)
Task 6: dispatched (sonnet), BASE 963b3dc
Ruling: Task 6 must NOT run 'supabase db reset' — the local stack is shared with the main checkout and other worktrees (project gp), a reset wipes their local data. Validate the migration inside a transaction that rolls back: (echo 'begin;'; cat <migration>; echo 'rollback;') | psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 — cost: migration not left applied locally (owner applies when merging).
Task 6: implementer a7e2fda05d0bb2d34 DONE_WITH_CONCERNS HEAD 8c315ba (local DB lacks 20260727 migration; freeze fn only syntax-checked; no RED for to-months)
Task 6: minor (deferred): migration not applied end-to-end; check:db not run (owner applies on merge)
Carry to Task 14: user_extra_completions has no delete policy — draws/put-backs live in kv-store only; the row is inserted only on "Did it".
Task 6: complete (commits 963b3dc..8c315ba, review clean)
Task 7: dispatched (sonnet), BASE 8c315ba
Task 7: implementer a893076d3e62ec0d6 DONE_WITH_CONCERNS HEAD 5004852
Task 7: review (a25420bce41e498f7) → Needs fixes: Important 1 stale draft overrides newer saved line (reset() on close drops callbacks); Important 2 saved line unmasked in PostHog session replay.
Task 7: minor (deferred): zero-row update counts as success (matches saveReflection)
Task 7: minor (deferred): no check for busy-gating of "Add a line" / draft precedence (no hook harness)
Task 7: minor (deferred): KAV padding snaps to 0 on success while keyboard dismisses; iOS safe-area gap (device)
Task 7: minor (deferred): failure possibly announced twice (announce + InlineNotice)
Task 7: fix round 1/5 (2 addressed, 0 open — stale draft, replay masking; commits 5004852..2ded985)
Task 7: minor (deferred): text typed while a save is pending is lost on success
Task 7: minor (deferred): VoiceOver/TalkBack still read the line inside PostHogMaskView — device check
Task 7: complete (commits 8c315ba..2ded985, review clean)
Task 8: dispatched (sonnet), BASE 2ded985
Task 8: implementer a068928a2147a12a2 DONE_WITH_CONCERNS HEAD 75916c6 (profile-arrival not implemented in code → static; singular copy fields added)
Task 8: review (a6140a120f0ed0d8f) → Approved with one deviation: new Profile sections don't join profile-arrival stagger.
Ruling: accept static sections — profile-region.tsx has no profile-arrival/Rise wiring in code (the catalogue effect isn't built); spec's "join the blocks" has nothing to join — cost if wrong: sections appear without a rise; track for whoever builds profile-arrival.
Task 8: minor (deferred): reflection-counts query key has no user id (matches lifetimeStats); .limit(1000) undocumented
Task 8: minor (deferred): useActionSummaries keyed on up to 1000 ids refetches per reflection
Task 8: minor (deferred): no capture scenario for profile with <5 reflections / no blind spot
Task 8: complete (commits 2ded985..75916c6, review clean)
Task 9: dispatched (sonnet), BASE 75916c6
Task 9: implementer a2c540ce5882b716d DONE HEAD 25173b4
Carry to Task 10: questions = useOnboardingFlow().data.steps → quizSteps → flatMap questions (as wizard.tsx) → checkInQuestions(all, dim).
Carry to Task 11: needs an all-programs check-ins read for Profile's currentScores (not built in Task 9).
Task 9: review (a80a452b036478c58) → Needs fixes: Important 1 week-4 offer lost after grace (needs `complete`).
Ruling: board excludes the week offered on Today that same day (spec §6.7 Offer table: board is for "a later day, if skipped") — promoted from Minor 1 — cost if wrong: one fewer entry point on day 5/10/15.
Ruling: checkInQuestions must delegate to the exported scoredQuestions predicate (promoted Minor 2) — like-for-like scoring depends on one predicate — cost: none.
Ruling: useCheckIns must expose readiness (isPending/ready) so consumers never flash an offer for a taken week (promoted Minor 3; Task 10 depends on it) — cost: none.
Task 9: minor (deferred): PostgrestError details on check-constraint failure can include answers JSON — callers must not log error.details
Task 9: minor (deferred): currentScores NaN created_at edge
Task 9: fix round 1/5 (4 addressed, 0 open — week-4 after grace, same-day board, one predicate, readiness; commits 25173b4..c19b437)
Carry to Task 10: checkInOffers needs `complete` from todayDay()/program-complete state; gate offers on useCheckIns().isPending.
Task 9: complete (commits 75916c6..c19b437, review clean)
Task 10: dispatched (opus), BASE c19b437
Task 10: implementer ade5271fc06f71ac3 DONE_WITH_CONCERNS HEAD 2d883b5
Ruling: accept the check-in taking over the whole region (masthead/navy card fade too) and the tab bar hiding during it — a floating back icon would otherwise sit on the masthead; a focused two-card moment reads better — cost if wrong: one more fade on 3–4 check-ins a program.
Ruling: accept Reduce Motion "cut" for leave/throw (matches the quiz's shipped RM form) over spec §7's 100 ms fade — same end state — cost: none.
Task 10: review (opus a6bab806e48c48b6b) → Needs fixes: Important 1 duplicated logic (week→dimension rule; result heading; state reset).
Ruling: promote Minor 1 (result clock outlives close → stray announce/setState), Minor 2 (screen reader can read the old score as the result before the write lands), Minor 3 (null score → silent stall) into the fix round — each is a real behaviour bug on the a11y / failure path — cost: none.
Task 10: minor (deferred): celebration recovery racing a running check-in (narrow, launch only)
Task 10: minor (deferred): back icon live-but-inert during writing; top row swapped not faded on close
Task 10: minor (deferred): no focus move to a newly dealt card for screen readers
Task 10: minor (deferred): offer title/line fill duplicated in today-region and profile-region; ClockRise belongs in animation.tsx
Task 10: minor (deferred): retry mid-rewind snaps card to rest; "Two questions" copy fixed while hand may deal 1 (content fact); failed copy needs UX sign-off
Task 10: fix round 1/5 (4 addressed, 0 open — dedupe x3, clock halt, a11y hide, null score; commits 2d883b5..e8a0fb3)
Task 10: complete (commits c19b437..e8a0fb3, review clean)
Task 11: dispatched (sonnet), BASE e8a0fb3
Task 11: implementer aa66cd1abe7d63b50 DONE_WITH_CONCERNS HEAD ceaaf95
Ruling: the finale's catalogue "baseline → now" spider morph isn't built in code; the ghost is the only baseline polygon; no morph added — out of this plan's scope (spec §6.8 assumed it existed) — cost: finale's "how you've changed" still draws from centre; list as follow-up for the owner.
Task 11: review (ac2c03588506b97bf) → Needs fixes: Important 1 check-ins read held Profile skeleton.
Task 11: minor (deferred): spider has no per-vertex "never animate a loss" rule (pre-existing; whole polygon grows from centre)
Task 11: minor (deferred): ghost visible ~0.4 s before rings fade in (device)
Task 11: minor (deferred): double cast of dimensionScores
Task 11: fix round 1/5 (1 addressed, 0 open — check-ins read no longer holds Profile; commits ceaaf95..ee71af6)
Task 11: minor (deferred): a hung online check-ins read leaves the chart card empty until timeout
Task 11: complete (commits e8a0fb3..ee71af6, review clean)
Task 12: dispatched (sonnet), BASE ee71af6
Task 12: implementer af5e37b9da194c9e8 DONE_WITH_CONCERNS HEAD a5d4b2c (bridge day 1 unswapped; retake re-assignment not built; swaps applied to board future plans)
Task 12: review (ac28cdf7cf47a7a82) → Needs fixes: Important 1 bridge deals authored day 1 vs Today's sibling (breaks objects-persist); Important 2 unbounded library fetch can stall enrolment.
Ruling: promote Minor 1 — guard the swaps write with current_day = 1 (no kept days) so a future retake can't rewrite kept days — cost: none.
Task 12: minor (deferred): swap failure silent (comment only); cohabitants-with-ldr-only authored day gets swap but no note template; compute-day check count loose
Task 12: minor (deferred): quiz-retake re-assignment not built (spec §6.2 last bullet) — follow-up
Task 12: fix round 1/5 (3 addressed, 0 open — bridge day-1 swaps, bounded shared fetch, current_day guard; commits a5d4b2c..583830c)
Task 12: minor (deferred): residual bridge↔stored swap mismatch when one library read/write fails (cosmetic, rare); update's {error} unchecked in assignAndStoreSwaps
Task 12: minor (deferred): misplaced doc comment in sanity/api/library.ts; slow library holds bridge day-1 card up to ~8–9 s
Task 12: complete (commits ee71af6..583830c, review clean)
Task 13: dispatched (sonnet — ruling upgraded from haiku), BASE 583830c
Task 13: implementer acf84adda3957f5b5 DONE_WITH_CONCERNS HEAD aebffde (pre-existing check:content failure: todayPage.finaleBookCaption empty in Sanity — content, not code; report to owner)
Task 13: review (ac8d1baee6594295a) → Needs fixes: Important (a) raw library rows skip app normalisation → crash + diverging counts; (b) duplicated fits rule.
Task 13: minor (deferred): whitespace-only sources pass; null actionId prints "null"; >5 actions/week key collision (cosmetic)
Task 13: fix round 1/5 (2 addressed, 0 open — shared normalisation, swapCoverage; commits aebffde..85adc78)
Task 13: complete (commits 583830c..85adc78, review clean). Owner: fill todayPage.finaleBookCaption in Sanity (pre-existing check:content failure).
Task 14: dispatched (opus), BASE 85adc78
Task 14: implementer a55c188342830c15f DONE_WITH_CONCERNS HEAD f5fca40 (device checks; block ~96 dp; gallery has no side-deck scenario)
Task 14: review (opus a324a560ea0ea3057) → Approved.
Task 14: minor (deferred): no in-flight guard on draw — double press within a frame can leave the card invisible until re-open
Task 14: minor (deferred): kv write failure swallowed → relaunch reopens draws (slot-machine leak in failure mode)
Task 14: minor (deferred): draw order reshuffles if the library refetch changes the pool mid-day (store the day's order in kv)
Task 14: minor (deferred): extra:<userId>:<day> kv keys never pruned; useExtras no staleTime
Task 14: minor (deferred): extra card title is header not button (a11y); failure announced twice; 3rd copy of pose→transform code
Task 14: minor (deferred): 23505 read-back of another device's extra → kv/server disagree (server wins on render)
Task 14: complete (commits 85adc78..f5fca40, review clean)
Task 15: dispatched (sonnet), BASE f5fca40
Task 15: implementer a7b287627758f893c DONE HEAD c79425e (studio tsc + schema validate pass)
Task 15: review (a06e9122885beecaf) → Approved.
Task 15: minor (deferred): product-gaps.md stale prose (line 10 "Nothing here is fixed yet", Proposed features "none is designed yet", ticked items keep old problem text)
Task 15: minor (deferred): today.md §3.3(c) new day-number lands on wait during a celebration, rest otherwise (doc says rest)
Task 15: minor (deferred): docs omit rulings 118 (board excludes same-day week) and 129 (RM cut for check-in leave/throw)
Task 15: minor (deferred): status.md points to the gitignored .superpowers ledger for deferred minors
Task 15: complete (commits f5fca40..c79425e, review clean)
All build tasks complete. Next: final whole-branch review (Task 16).
Final review (opus ab9f8961d6251523c): ready with fixes. Important: (1) check-in scored without blind-spot penalty if profile row unread; (2) enrolment fetchQuery inherits retry:2 → ~15 s; (3) migration not run end-to-end + version 20261125000001 collides with both sibling branches.
Ruling: renumber this branch's migration to 20261126000001_inner_app.sql (unique, after both siblings' 20261125000001) — cost if wrong: owner reorders on merge.
Ruling: end-to-end migration run happens on the shared local stack ONLY inside a rolled-back transaction that first applies 20260727000001_action_reflection.sql (missing locally) then this migration, then exercises the freeze trigger, RLS-free inserts and the update of note — no `db reset` (shared stack) — cost: not a full chain reset; owner runs `supabase db reset` + check:all on an isolated stack before deploy.
Ruling: fold these final-review minors into the one fix wave (cheap, real): Save haptic press→tap; side-deck in-flight guard; mask check-in HandCard in PostHogMaskView (answers are private; replay is analytics); queryClient.clear() on sign-out; void check-in invalidations; NO_SESSION code in notes.ts; fix stale today-controller comment / dead enabled option; source-forms replace → function replacer; kept-day-sheet citation key with index; delete unused BoardWeek.dimensionId; move ClockRise (duplicated in check-in + side-deck) into animation.tsx. Pose→transform dedupe left as follow-up (larger refactor) — cost: duplication persists.
Final fix wave: dispatched (opus), FIX_BASE c79425e
Final fix wave: agent ab44e13eece206400 DONE_WITH_CONCERNS HEAD 457ca37 (fd52f60, 457ca37); 360/360; migration ran in rolled-back txn clean
Final fix wave: re-review a31b0aa4942bf1ed0 → all 14 addressed, no new Critical/Important. Branch complete.
