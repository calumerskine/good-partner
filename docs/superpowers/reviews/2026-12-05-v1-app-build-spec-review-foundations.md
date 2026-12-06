# v1 app build: spec review, the foundation slices (02, 03, 04, 05)

5 December 2026. Reviewed against the architecture (A), the design (D), the data model (M), rounds 2 to 4,
the lab files and the existing code. Builders read the corrections below as binding. Sections 02 and 03
come first because their builders have started.

---

## 02 Database (F1)

**Verdict: ready with fixes.** Must fix: 0. Should fix: 3.

Checked and sound: every table, check and index of M §3.1 to §3.7; the completion trigger's rules
against M §3.3 (active run, slot = count + 1, action = `sequence[slot]`, two a day, second pulled,
events at 5/10/15 and 20, run completed at 20, column freeze); the swap trigger against M §3.5 (third
swap refused, done slot refused, sequence rewritten); `user_days` and its RLS against M §3.4; RLS on all
six tables; the smoke test covers every case of M §5's last row plus `enrolled_on`, `delete_account`
and the sweep's condition; the seed's program 1 sequence and slot dimensions match `revision`
(`v1-revision-lab-data.js`, `1-canonical` = `1-drifting`); `[remotes.production]` already has its
`project_id`, so the added keys will push.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §4.10 `email_in_use`; §12 row 9 | "Authenticated callers only" does not limit who can ask. Anonymous sign-ins are on (§4.13), so anyone with the anon key gets an `authenticated` JWT in one request (30 an hour per IP) and can then call `email_in_use` without limit: an open email-enumeration endpoint. | `supabase/config.toml` `[auth.rate_limit] anonymous_users = 30`; A §12 row 3 asks for "the owner's eye" | Add a per-caller cap. In the migration: `create table private.email_checks (user_id uuid primary key references auth.users on delete cascade, day date not null, n int not null)`; `email_in_use` upserts the caller's row for `current_date` and raises `GP301` (`email_in_use: too many checks`) once `n > 10` that day. Add `emailChecksSpent: 'GP301'` to `DB_ERROR`, and to smoke case 19: the 11th call in one transaction raises `GP301`. Keep the hand-back's flag for the owner, and say plainly there that any app install can still learn whether ten addresses a day have accounts. |
| 2 | should fix | §4.9 rule 1 and rule 2 (completions); rules 0 and 1 (swaps) | The repeat check runs before the run lock. Two racing inserts of the same slot (a double tap on Did it) both pass rule 1, serialise on the lock, and the second then fails rule 3 with `GP002`, not `23505`, so `insertCompletion` throws instead of reading the row back. Same shape for swaps (second gets `GP105` or `GP104`). | §4.9 says "rule 2's lock serialises two racing inserts" but rule 1 is not re-run after it | Keep rule 1 where it is (so a retry on a completed run still reads as a repeat) and run it again immediately after taking the lock in rule 2, raising `23505`. Same for the swap trigger: rule 0 again after rule 1's lock. Add to smoke case 6 nothing new (a race cannot be shown in one transaction); state the double check in the function's comment. |
| 3 | should fix | §4.5 RLS; §5.4 case 17 | The completion insert policy checks only `user_id = auth.uid()`, unlike `user_days` and `user_swaps`, so the definer trigger's rule 2 is the only thing stopping a user writing a completion on another user's run, and no case proves it. | §4.5 vs §4.6, §4.7 | Give `user_action_completions` insert the same `with check` as `user_days` (`user_id = auth.uid() and exists (select 1 from public.user_programs p where p.id = user_program_id and p.user_id = auth.uid())`). Add to case 17: as u2, insert a completion with `user_id` u2 on u1's run: `42501`. |
| 4 | note | §5.1 case 6 | "all 23 fields of `ProfileRow` (21)" | A §6.2 `ProfileRow` has 21 fields | Read it as 21. |
| 5 | note | §5.4 case 12 | "a swap on a done slot: `GP103` (fresh run for this one)": u1 cannot get a fresh active run (one active run, and programs 1 and 2 already used) | `user_programs_one_active`, `user_programs_once` | Make that run on a third test user. |
| 6 | note | §5.4 case 14 | The frozen-column list omits `user_id` and `user_program_id` | §4.9 freeze rule covers them | Add both to case 14. |
| 7 | note | §4.13, §4.14 | The templates say the code works for an hour, but only local `otp_expiry` is 3600; the remote value is not pinned | `config.toml` line 230 (local only) | Add `otp_expiry = 3600` to `[remotes.production.auth.email]`. |

---

## 03 Rules (F2)

**Verdict: ready with fixes.** Must fix: 0. Should fix: 2.

Checked against `v1-revision-loop.js` and its check: 75 `LOOP` exports and 56 `test(` titles, both
as the spec says; §4.2 places all 75. Spot-checked `today`, `dayKey`, `nextMorning`, `position`,
`notificationPlan`, `purchaseSequence`, `celebrationLine`, `rankPrograms`, `programReason`,
`softOfferWait`, `quizScores`: the spec ports them faithfully. Each stated difference from the lab
holds up: the two-done `opensPaywall` fix is right (the lab sets mornings for a day that will be
locked and starts no purchase sequence; `run(5, { sameDay: 2 })` does put actions 4 and 5 on
4 December); `upTo(plan, n)` reproduces every `mornings: 1` assertion, including the dropped
`stillHere`; the `isOpenText` skip matches F3's question list (04 §4.5); `letterOk` counting code
points matches Postgres `char_length`. The `toWall`/`fromWall` cases are correct (London gap and
overlap, Chatham +12:45 in July, `mondayOf('2026-12-06')` is 30 November). Every copy input F2 takes
exists in F3's `Copy` (`whenSheet.thisEveningTime`, `tonightTime`, `celebrationLines.noRepeatWithin`,
`programScreen.scoreReason`, `otherReason`, `results.analysisFallback*`).

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §4.6 `celebration-line` row | "A missing or empty pool reads as `[]`; when every candidate list is empty the line is `''`" does not say the random `pick` is never called on an empty list. With F4's random pick, `pick([])` returns `undefined`, and the dry-pool branch sorts nothing, so the line is `undefined` and the `celebration_line` write fails its type. | Lab lines 121 to 131 call `pick(pools.x)` unguarded | In `celebrationLine`, before every `pick(list)`: if `list.length === 0` return `{ pool, line: '' }`. The added case asserts this with a `pick` that throws on an empty array, for slot 20, slot 5 and a plain slot. |
| 2 | should fix | §5.2 `coverage.check.mjs` | Titles are extracted with `/^test\("(.+?)", /gm` "and the same way (single or double quotes)" for app checks. Eleven lab titles contain an apostrophe (`day's`, `hour's`, `app's`, `program's`, `today's`, `offer's`, `setting's`); written in single quotes they need `\'`, and a regex over the raw text then fails to match the lab title. | Lab check lines 55, 184, 226, 237, 317, 375, 436, 555, 652 | Every app check writes its `test(` title in double quotes, exactly as the lab does, and `coverage.check.mjs` extracts app titles with the same double-quote regex as the lab's. |
| 3 | note | §2, §5.1 `quiz-scores` | "its 18 old cases": the old `calculate-scores.check.mjs` is assertion-based, and §5.1 lists 16 messages | `git show master:good-partner/src/utils/scoring/calculate-scores.check.mjs` | Carry every assertion message in that file, one `test()` each; the count is what the file holds, not 18. |
| 4 | note | §3 rule 5 | `process.env.TZ = …` "on line 1" runs after the hoisted `import`s. It still works (Node re-reads `TZ` on assignment and nothing computes a date at import time), so no change; do not move date work to module scope in those checks. | | |

---

## 04 Content (F3)

**Verdict: ready with fixes.** Must fix: 0. Should fix: 3.

Checked: the runbook backs up first, dry-runs before every write, and cannot reach `production`
(`sanity.cli.ts` and `sanity.config.ts` default to `revision`; `import-revision.ts` refuses
`production` without `ALLOW_PRODUCTION=1`; `export-lab-data.mjs` is read-only and defaults to
`revision`). Moves run before seeding and the removals are planned and printed, with the backup as
the safety net. `check:content` holds every rule of M §5 (D1, F1, F2, G1, B5, E1) and D §5. Round 4's
three CMS changes are carried: `programScreen.freeBlock` reads the owner's exact line in the schema
and `revision`; `position.firstTimeIntro` has no schema field and B2 catches a leftover; `waitSeconds`
is a number with `initialValue` 4. `revision` today has no retired word or em dash in the exported
copy, its `stageEnd` line carries `{n}`, the quiz is 12 scored cards (4 options each) plus a six-way
blind spot, and the bands cover 0 to 100, so the zero-failure target is reachable.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §4.5 `toAppConfig`; §5.3; §5.4 | `normalise.ts` needs `CONFIG_FALLBACK` as a value, and `normalise.check.mjs` and `content.check.mjs` import `normalise.ts` under Node, which cannot resolve `@/`. Acceptance 3 also requires `import type` only for `@/`. The spec does not say how the value is imported. | A §3.3; 04 §11 acceptance 3 | `normalise.ts` imports `CONFIG_FALLBACK` by relative path with the extension: `import { CONFIG_FALLBACK } from '../../constants/copy/generated.ts'`. Same rule for `merge-copy.check.mjs` and `content.check.mjs` importing `COPY_FALLBACK`. |
| 2 | should fix | §6 step 8 | The schema is deployed but the hosted Studio is not (`npx sanity deploy` is not run), so an editor on the hosted Studio keeps the old schema after F3 applies: the old step types and the moved fields stay editable there, and anything written to them is invisible to the app and fails `check:content` A1. | `studio-gp/package.json` `deploy`; `sanity.cli.ts` `autoUpdates` | F3 does not deploy the Studio (A §9 does not list it). In the hand-back, under "for wave 4 and the owner": the hosted Studio must be redeployed with `npx sanity deploy` before anyone edits `revision`; until then edits go through the import only. |
| 3 | should fix | §6 step 2 | If the baseline dry run is not "Nothing to do." the builder has no instruction. | | If step 2 plans changes, do not apply on the old schema. Record the plan in the hand-back, then go on: step 5's plan must then also show those changes, each listed and explained. If the plan holds a draft error, stop and report blocked (never discard a draft). |
| 4 | note | §4.1 vs A §4.1 | `utils/content/**` is frozen kit in A §4.1, but A §5 F3 owns `utils/content/format.ts`. The spec follows §5; correct. `format.check.mjs` is inside the same grant. | | |
| 5 | note | §4.4 merge and F2 | `Copy.today.celebrationLines` also holds `noRepeatWithin` (number) and `programEndStats` (string), so it is not F2's `pools: Record<string, string[]>` as is. F4 picks the eight pools out. One line in the hand-back for F4. | `loop.ts` lines 128 to 141 | |

---

## 05 Parts (F5)

**Verdict: ready with fixes.** Must fix: 0. Should fix: 1.

Checked: the six text styles match D §6 and the lab's r1 rules line for line (`ledge.css` 565 to 576:
sizes, line heights, weights, tracking, overline and meta muted). Every Gabarito class the spec names
exists. The spider's props cover every use in the lab: Results (330, labels, printed, mark, draw);
Today's Done strip (92, no labels, step); the stage moment (290, printed, ghost, draw); Me (330,
printed, ghost and legend, gains); the paywall's Return baseline (84, no labels); the program moment
(330, printed, ghost, step, on night). The size correction in amendment 4 (92, not 160) is right per
`v1-revision-lab.js` 266 to 267.

| # | Severity | Where in the spec | What is wrong | Evidence | The correction |
| --- | --- | --- | --- | --- | --- |
| 1 | should fix | §5.2, amendment 3 | `typing.ts` duplicates F2's rules, and §5.2 signs `parseClock(typed: string)` where F2 (03 §4.5) and the lab accept `string \| null \| undefined`. When wave 4 swaps the body for re-exports the types differ; harmless one way, but callers written against F5's narrower type must not rely on it. | 03 §4.5 `clock.ts`; lab line 452 | Give `typing.ts` exactly 03 §4.5's signatures (`parseClock(typed: string \| null \| undefined)`), so the wave 4 swap is a pure re-export. |
| 2 | note | §9 amendments 1 to 3 | Contract additions (`PickRow`, `ChoiceRow`, `MetaRow`, `Link.tone`, `TileState` copy) are for the contracts reviewer; the spec already makes task 8 droppable. | | |

---

## Across the four specs

- F2 and F5 each hold the clock and number typing rules in wave 1 (03 `clock.ts`, `setup.ts`; 05
  `ui/typing.ts`). Wave 4 must make F5's a re-export and run 05's `typing.check.mjs` against F2's
  port; keep both cases lists until then.
- F1's `MilestoneEvent`, F2's `TodayView` and F3's `Copy` all meet in F4. Nothing in the four specs
  contradicts another; the only shape seams found are 04 note 5 (pools) and 05 finding 1 (signature).
- Safety: nothing in the four specs writes to Sanity `production`, sends mail outside Mailpit, or
  puts a secret in an `EXPO_PUBLIC_*` value; destructive database work stays in F1.
