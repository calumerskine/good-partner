# Next Program and Program Locks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the eight programs behave as the owner's sequence document describes. Matching respects locks and eligibility at onboarding. After day 20, a one-screen "Your next program" choice follows the owner's recommended transitions, skips programs already done, and asks only one question: how the relationship is now.

**Architecture:** One pure function decides what a user is offered: `programOffer`, built on the existing `rankPrograms`. It prefers the finished program's `nextPrograms` (the owner's recommended transitions, authored in Sanity) and falls back to score ranking. Both screens call it: the quiz's results step, and a new `next` stage region that Today's finished-program state opens. The lock becomes a typed Sanity field (`minCompletedPrograms`) in place of the free-text `unlockCondition`. Completed programs come from `user_programs`, and a new partial unique index stops anyone enrolling twice in the same program.

**Tech Stack:** Expo/React Native, `@tanstack/react-query` v5, Supabase (Postgres + RLS), Sanity v5 Studio, `node --test` `.check.mjs` checks (no test framework, by design).

**Spec:** No separate spec. This plan argues from:
- `docs/superpowers/handovers/2026-11-25-program-content-import.md` (the import and its matching section)
- `program_sequences_3_to_8_v2.md` (the owner's per-program "Available for / Gated for / Unlock condition", plus "1. Overlap between programs" and "1b. Overlap on recommended transitions")
- `docs/product-gaps.md` A2, A4, A5, B5
- The lab, `docs/design/ledge/next-program-lab.html`, which draws every screen below and runs the offer logic live.

## What the content says, and what the app must do

| Program | Dims | Eligible | Lock (owner doc) | → `minCompletedPrograms` | → `nextPrograms` (1b) |
| --- | --- | --- | --- | --- | --- |
| 1 Showing up fully | presence + initiative | thriving, drifting | none | 0 | 5, 6 |
| 2 Getting through this | resilience + presence | strained, drifting | state gate only | 0 | 3, 1 |
| 3 Saying it out loud | expression + presence | thriving, drifting | "Available from program 1" | 0 (see open question 1) | 5 |
| 4 Taking ownership | initiative + reliability | thriving, drifting | "Available from program 1" | 0 | 5 |
| 5 Staying curious | curiosity + expression | thriving, drifting | "Available from program 1" | 0 | 8 |
| 6 Someone they can count on | reliability + initiative | thriving, drifting | "Available from program 1" | 0 | none (open question 2) |
| 7 Warmth under pressure | resilience + expression | strained, drifting | state gate only | 0 | none (open question 2) |
| 8 Going further together | curiosity + reliability | thriving | "unlocks after 2 completed programs" | **2** | none (open question 2) |

**Why the transitions matter.** The day-1 scores do not move between programs (A1 is out of scope), so ranking on scores alone keeps chasing the same weakest dimension. After program 1 with presence and initiative lowest, it ties programs 3 and 4 and picks 3, which repeats 8 of program 1's 20 actions (program 4 repeats 9). The owner's transitions from 1 are 5 and 6, which repeat 2 and 5. Completion is real evidence that the user has *worked* those dimensions and *seen* those actions. It is not evidence that they *improved*, so it routes the next pick and never changes a score.

The owner's recommended transitions include **2 → 3** and **2 → 1**. Program 2 is for strained or drifting couples and 3 is for thriving or drifting ones, so the next-program screen **asks the relationship state again** before offering. The profile value from day 1 can be weeks old.

**Coverage at onboarding** (no programs done; lowest dimension only; `programId` breaks ties). Task 3 prints this on every `check:content`:

| Weakest | thriving | drifting | strained |
| --- | --- | --- | --- |
| presence | P1 (2) | P1 (2) | P2 (1) |
| expression | P3 (2) | P3 (2) | P7 (1) |
| initiative | P4 (2) | P4 (2) | **P2 (0)** |
| resilience | **P1 (0)** | P2 (2) | P2 (2) |
| curiosity | P5 (2); P8 no longer offered | P5 (2) | **P2 (0)** |
| reliability | P6 (2) | P6 (2) | **P2 (0)** |

The bold cells are content gaps. The app now tells those users the truth (Task 5's "none" subtitle), but it cannot fix the gap: see open question 3.

## Decisions (2026-11-25)

These close the holes the lab found. Each is the default the tasks build.

1. **No quiz retake for the next program.** The app already has none for a user with scores: "Take the quiz" appears only in Profile's no-scores state and Today's `no-program` kind. The next choice uses the day-1 scores as the baseline, the finished program as the routing signal, and one fresh answer: the relationship state.
2. **A filtered choice with one pick made for them, not direct enrolment.** Direct enrolment assumes the state hasn't changed (2 → 3 crosses states), that the user wants to start now, and that our pick is right with no input. One tap every four weeks costs little. The recommended program is the navy anchor with "Start this program" inside it, so the common path is still one tap after the state.
3. **One screen, not two phases.** The state is a three-way control at the top; the offer sits under it and re-deals when the answer changes. No state-then-offer phase machine, no "Change" chip, no back between phases.
4. **A way out.** A back icon top-left (the system's rule: back is a top-left icon) pans down to Today and writes nothing. Today still shows "Choose your next program".
5. **Transitions first, then scores.** `programOffer` takes the finished program's `nextPrograms`. Among those still available, the highest score wins; a tie keeps the owner's order. Other available programs follow as alternatives, by score. When none of the transitions is available (still strained after 2, or 5 → 8 before two are done), it falls back to score ranking.
6. **"From" is the most recently completed program,** by `user_programs.completed_at`.
7. **No completed programs on the quiz's results.** A user who reaches results has done none (decision 1), so the results step calls `programOffer` with `completedProgramIds: []` and no `nextPrograms`. It does not fetch completions. Locks and eligibility still apply, and Task 3's per-state availability check guarantees a best match exists.
8. **Locks are shown only on the next-program screen.** A first-time user sees what they can start. They see a lock only once they have finished a program, when "1 more program" means something.
9. **No Preview on the next-program card.** `ProgramHero`'s `previewLabel` and `onPreview` become optional. The home stage has no program overview to open.
10. **The empty state keeps the state control above it,** so changing the answer is in place. Its one action is "Back to Today".
11. **No Pro check.** Access is app-wide (`utils/paywall/access.ts`): seven free days, then only the entitlement opens the app. Anyone on day 20 is entitled, and a lapse is caught by the same gate.
12. **Still strained after program 2 → offer program 7.** It shares 12 of 20 actions with 2, but it is the only strained content, and a dead end is worse. Open question 4 asks the owner.
13. **The overline names the finished program** ("After {program}"), not "{done} of {total} programs done". A thriving user can never do 2 or 7, so "8" was never reachable.
14. **`matchReasonWeakest` fires only for the lowest dimension.** Today it fires when the primary dimension is either of the two lowest, so it can say "your lowest score" about the second lowest. Fixed in Task 5 when `matchReason` moves.
15. **The coverage report scores the lowest dimension only:** `dimensionScores: { [dim]: 0 }`. "Lowest at 0, others at 100" would make the next dimension in config order the second lowest. That changes three cells: initiative × thriving and drifting would print P1 (2), and resilience × thriving would print P1 (1), which hides that gap.

## Global Constraints

- Relationship-state vocabulary is `thriving` / `drifting` / `strained` only. Never `healthy/tension/crisis`.
- `programId` is the key in Supabase. Do not renumber programs.
- The `Database` type in `good-partner/src/utils/supabase/types/database.ts` is hand-written. Hand-apply any schema change; never regenerate over it.
- Lint and typecheck stay at zero errors and zero warnings. `npm run check` stays green.
- No test framework. Pure logic gets a sibling `*.check.mjs` run by `node --test`. Live content gets `scripts/content.check.mjs`. The DB gets `supabase/loop_smoke_test.sql`.
- Every user-visible string is CMS-authored with a fallback in `good-partner/src/constants/copy.ts`, and is listed in `content.check.mjs`'s required keys once it is backfilled.
- Schema changes are local-first in `studio-gp/schemaTypes`, then `npx sanity schema deploy` from `studio-gp/`. Never put a token in a file. Writes use `--with-user-token`.
- Take a dataset backup before the first content write: `cd studio-gp && npx sanity dataset export production ../.backup-sanity/<date>-pre-locks.tar.gz`.
- Hooks are called before any early return. Components are never resolved into render-scoped variables.
- No git worktrees in this repo. Branch in place (`feat/next-program`) once the uncommitted Ledge v2 work on `feat/ledge-v2` is committed.
- The strings in this plan have had a `game-design:game-ux-writer` pass (the string table in Task 6). Any further wording change goes through it again.

## Review Focus

1. **After program 1, the offer follows the owner, not the overlap.** Thriving, presence and initiative lowest, P1 done. Expected: best P5, first alternative P6. Without transitions it would be P3 (8 of 20 actions repeated). *(Task 2 check `transitions beat overlap`.)*
2. **A user who has done every program open to their state.** For example, strained with 2 and 7 done. The screen shows the empty state under the state control, with "Back to Today". It must not show a blank or ineligible card. *(Task 2 `programOffer` returns `best: undefined`; Task 7 renders `emptyState`.)*
3. **Today, still mounted from the finished program, re-entering first-run for the new one.** The new program has `completedActions === 0`, so `todayKind` returns `first-run`. The ruler, the eyebrow and "Begin day 1" must play for the new program, not show the old board. *(Task 7, device step.)*
4. **The state answer saved but the enrolment failed** (network drop between the two writes). A retry must not double-enrol, and Today must not go back to `program-complete` with a changed state but no program. *(Task 4: `startNextProgram` writes the profile first and is safe to call again; the region keeps its choice and retries.)*
5. **The tie that started this: thriving, weakest curiosity, nothing done.** Programs 5 and 8 both score 2. Program 8 must appear neither as best nor as "Or start with". *(Task 2 check `p8 locked at 0 completed`.)*
6. **A transition that is locked.** P5 done alone, thriving, curiosity lowest: 5 → 8 is locked at one program. Expected: the score fallback (P6) as best, and P8 as a locked row reading "Unlocks after 1 more program". *(Task 2 check `locked transition falls back`.)*

---

## File Structure

| File | Responsibility |
| --- | --- |
| `studio-gp/schemaTypes/program/program.ts` | `minCompletedPrograms` and `nextPrograms` fields; `unlockCondition` retitled as an internal note |
| `studio-gp/data/library-v4.json` | `minCompletedPrograms` and `nextPrograms` on programs 3–8 and in `programPatches` for 1 and 2 |
| `good-partner/src/utils/sanity/{types/program.ts,queries/programs.ts}` | Read `minCompletedPrograms` and `nextPrograms`; stop reading `unlockCondition` |
| `good-partner/src/utils/scoring/match-program.ts` (+ `.check.mjs`) | `rankPrograms` gains completed/lock flags; new `programOffer`, `matchCoverage` |
| `good-partner/scripts/content.check.mjs` | Lock and transition validity, per-state availability, the coverage report |
| `supabase/migrations/20261125000001_program_once.sql` + `supabase/loop_smoke_test.sql` | One enrolment per program per user |
| `good-partner/src/utils/supabase/api/next-program.ts` | `fetchCompletedPrograms`, `startNextProgram` |
| `good-partner/src/utils/supabase/api/onboarding.ts` | `enrollInProgram` swallows only the one-active violation |
| `good-partner/src/hooks/use-completed-programs.ts` | react-query wrapper |
| `good-partner/src/components/onboarding/steps/results-step.tsx` | Uses `programOffer`; partial-match subtitle; imports the moved parts |
| `good-partner/src/components/program/program-offer.tsx` | Moved `ProgramHero` (preview optional), `AlternativeRow`, `matchReason` (fixed); new `LockedRow` |
| `good-partner/src/components/stage/stage.tsx` | `next` region cell |
| `good-partner/src/components/scenes/home/next-program-region.tsx` | One screen: back, overline, title, state control, offer or empty state |
| `good-partner/src/components/scenes/home/today-controller.ts`, `home-scene.tsx` | The `program-complete` CTA; mounting `next` |
| `studio-gp/schemaTypes/pages/today/todayPage.ts`, `onboarding/resultsStep.ts`, `studio-gp/scripts/backfill-content.ts` | New copy fields and their backfill |

---

### Task 1: Locks and transitions are typed fields

**Files:**
- Modify: `studio-gp/schemaTypes/program/program.ts` (the `unlockCondition` field, ~line 63)
- Modify: `studio-gp/data/library-v4.json` (`programs[]`, `programPatches`)
- Modify: `studio-gp/scripts/import-library-v4.ts` (if its program patch does not already pass arrays of references through)
- Modify: `good-partner/src/utils/sanity/types/program.ts`, `good-partner/src/utils/sanity/queries/programs.ts`

**Interfaces:**
- Produces: `Program.minCompletedPrograms?: number` (absent is read as 0) and `Program.nextPrograms?: number[]` (programIds in the owner's order; absent is read as `[]`). `Program.unlockCondition` is removed from the app type.

- [ ] **Step 1: Schema.** Add `minCompletedPrograms`: type `number`, title "Unlocks after N completed programs", `initialValue: 0`, `validation: Rule.required().integer().min(0).max(7)`. Add `nextPrograms`: type `array` of `reference` to `program`, title "Recommended next programs", description "In order of preference. The app offers the first one that fits the user's state and is unlocked.", `validation: Rule.unique()`. Retitle `unlockCondition` to "Unlock note (internal)" and set its description to "Editors only; the app reads Unlocks after N completed programs."
- [ ] **Step 2: Deploy.** `cd studio-gp && npx sanity schema deploy`. Expected: success, no validation errors.
- [ ] **Step 3: Data.** In `library-v4.json`, set `minCompletedPrograms: 0` on programs 3–7 and `2` on program 8. Set `nextPrograms` as `{ "_type": "reference", "_ref": "program-<n>", "_key": "next-<n>" }` arrays: 3 → [5], 4 → [5], 5 → [8], and leave 6, 7 and 8 empty. Add `"program-1": {"minCompletedPrograms": 0, "nextPrograms": [5, 6 as references]}` to `programPatches`, and add `minCompletedPrograms: 0` and `nextPrograms: [3, 1 as references]` to the existing `program-2` patch.
- [ ] **Step 4: Back up, dry-run, write.** Take the backup from Global Constraints. Run `cd studio-gp && npx sanity exec scripts/import-library-v4.ts --with-user-token`. Expected: 8 program updates touching only `minCompletedPrograms` and `nextPrograms`, and no action changes. Show the owner the output, then rerun with `APPLY=1`.
- [ ] **Step 5: App type and query.** Replace `unlockCondition` with `minCompletedPrograms` and add `"nextPrograms": nextPrograms[]->programId`. Run `cd good-partner && npm run typecheck`. Expected: clean.
- [ ] **Step 6: Commit** `feat(content): program locks and recommended transitions`.

### Task 2: What a user is offered

**Files:**
- Modify: `good-partner/src/utils/scoring/match-program.ts`
- Test: `good-partner/src/utils/scoring/match-program.check.mjs`

**Interfaces:**
- Consumes: `Program.minCompletedPrograms`, `Program.nextPrograms` (Task 1).
- Produces:
  - `rankPrograms(params: { dimensionScores; relationshipState; programs; completedProgramIds?: number[] }): RankedProgram[]`
  - `RankedProgram` gains `completed: boolean` and `locked: boolean`. `locked` means `(program.minCompletedPrograms ?? 0) > completedProgramIds.length`. Score and sort are unchanged, so existing callers and checks still hold.
  - `programOffer(ranked: RankedProgram[], opts?: { alternatives?: number; after?: number[] }): { best?: RankedProgram; alternatives: RankedProgram[]; locked: RankedProgram[] }`.
    - `available` = `eligible && !locked && !completed`, in rank order.
    - `candidates` = the available entries whose programId is in `opts.after`, sorted by score descending, ties in `opts.after` order.
    - `best` = `candidates[0] ?? available[0]`.
    - `alternatives` = the remaining candidates, then the remaining available, first `opts.alternatives ?? 1`.
    - `locked` = every `eligible && locked && !completed`, in rank order.
  - `matchCoverage(program: Program, weakestIds: string[]): "both" | "one" | "none"`: how many of the two weakest ids are in `{primaryDimension, supportingDimension}`.

- [ ] **Step 1: Write the failing checks** (append to `match-program.check.mjs`, reusing its `program()` helper with added `minCompletedPrograms` and `nextPrograms` arguments, and the eight programs from the table above):
  - `p8 locked at 0 completed`: thriving, curiosity weakest. `best` is 5, `alternatives` does not contain 8, `locked[0]` is 8.
  - `p8 unlocks after two`: same input with `completedProgramIds: [1, 5]`, `after: [8]`. `best` is 8.
  - `completed programs are never offered`: `completedProgramIds: [1]`, presence weakest, thriving. `best` is not 1, and 1 appears in neither `alternatives` nor `locked`.
  - `alternative must be eligible` (A4): thriving, P1 and P2 only. `best` is P1 and `alternatives` is `[]`.
  - `nothing left`: strained, `completedProgramIds: [2, 7]`. `best === undefined`, `alternatives` is `[]`.
  - `transitions beat overlap`: thriving, presence then initiative lowest, `completedProgramIds: [1]`, `after: [5, 6]`. `best` is 5 and `alternatives[0]` is 6. Without `after`, `best` is 3 (the guard against regressing to score-only).
  - `2 → 3 when the state improves`: thriving, resilience then expression lowest, `completedProgramIds: [2]`, `after: [3, 1]`. `best` is 3.
  - `still strained after 2`: same as above but strained. `best` is 7 (the fallback).
  - `locked transition falls back`: thriving, curiosity then reliability lowest, `completedProgramIds: [5]`, `after: [8]`. `best` is 6 and `locked[0]` is 8.
  - `matchCoverage`: P1 (presence/initiative) with `['initiative','curiosity']` → `"one"`; with `['presence','initiative']` → `"both"`; with `['curiosity','reliability']` → `"none"`.
- [ ] **Step 2: Run** `cd good-partner && node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/match-program.check.mjs`. Expected: FAIL (`programOffer` is not exported).
- [ ] **Step 3: Implement** the three exports above in `match-program.ts`.
- [ ] **Step 4: Run** the same command. Expected: every check passes, old and new. Then `npm run check`. Expected: green.
- [ ] **Step 5: Commit** `feat(match): locks, completed programs, transitions and an eligible-only offer`.

### Task 3: Content guards and the coverage report

**Files:**
- Modify: `good-partner/scripts/content.check.mjs`

**Interfaces:**
- Consumes: `rankPrograms`, `programOffer` (Task 2), imported from `../src/utils/scoring/match-program.ts`.

- [ ] **Step 1: Failures.**
  - For each program, `minCompletedPrograms` must be an integer from 0 to `programs.length - 1`. Otherwise fail with `program-<n> can never unlock`.
  - Each `nextPrograms` id must be a published program and not the program itself. Otherwise fail with `program-<n> recommends <m>, which does not exist`.
  - For each of the three states, `programOffer(rankPrograms({ dimensionScores: { presence: 0 }, relationshipState: s, programs, completedProgramIds: [] })).best` must exist. Otherwise fail with `no program a new <state> user can start`. This is what guarantees the quiz's results always have a best match (Decision 7).
- [ ] **Step 2: Report (no failure).**
  - For each weakest dimension in `config.dimensions` × state, rank with **`dimensionScores: { [dim]: 0 }`**, a single entry, so there is no second lowest (Decision 15). Print a table of `best` name and score. Under it, print `score 0: <cells>`. This replaces the hand-built table in the handover.
  - Print `no transitions from: <programs>` for programs with an empty `nextPrograms` (today 6, 7, 8).
- [ ] **Step 3: Run** `npm run check:content`. Expected: pass, the printed table matches the coverage table at the top of this plan, and "no transitions from: 6, 7, 8". Mutate one program's lock to 9 locally (do not publish) by editing the fetched array in a scratch run. Expected: the run fails with "can never unlock".
- [ ] **Step 4: Commit** `chore(content-check): locks, transitions, per-state availability, coverage report`.

### Task 4: One enrolment per program, and the next-program writes

**Files:**
- Create: `supabase/migrations/20261125000001_program_once.sql`
- Modify: `supabase/loop_smoke_test.sql`
- Modify: `good-partner/src/utils/supabase/api/onboarding.ts` (`enrollInProgram`)
- Create: `good-partner/src/utils/supabase/api/next-program.ts`
- Create: `good-partner/src/hooks/use-completed-programs.ts`

**Interfaces:**
- Produces:
  - DB: `create unique index user_programs_once on public.user_programs(user_id, program_id) where status <> 'abandoned';`
  - `fetchCompletedPrograms(): Promise<{ ids: number[]; last?: number }>`: the signed-in user's `user_programs.program_id` where `status = 'completed'`, ordered by `completed_at desc`; `last` is the first. Returns `{ ids: [] }` with no session.
  - `completedProgramsQueryKey = ["completed-programs"] as const`; `useCompletedPrograms(): UseQueryResult<{ ids: number[]; last?: number }>`
  - `startNextProgram(input: { userId: string; program: Program; relationshipState: RelationshipState }): Promise<void>`. It updates `profiles.relationship_state`, then calls `enrollInProgram`. Calling it again is safe.
  - `enrollInProgram` treats a `23505` as "already enrolled" **only** when `error.message` names `user_programs_one_active`. Any other unique violation is thrown, which includes `user_programs_once`.

- [ ] **Step 1: Failing smoke assertions.** In `loop_smoke_test.sql`, after the existing 20-completion run: (a) inserting a second `user_programs` row for a *different* `program_id` with `status 'active'` succeeds; (b) inserting the completed `program_id` again raises `unique_violation`. Use the file's existing `do $$ … exception when unique_violation …` pattern.
- [ ] **Step 2: Run** `supabase db reset && cd good-partner && npm run check:db`. Expected: FAIL on (b).
- [ ] **Step 3: Add the migration** above. Run the same command. Expected: PASS.
- [ ] **Step 4: Implement** the `enrollInProgram` change, `next-program.ts` and the hook. Pass the state through the existing `toRelationshipState`, and throw on `null`.
- [ ] **Step 5: Run** `npm run typecheck && npm run lint`. Expected: clean.
- [ ] **Step 6: Commit** `feat(db): one enrolment per program; next-program writes`.

### Task 5: The quiz's results honour the offer

**Files:**
- Create: `good-partner/src/components/program/program-offer.tsx`. Move `ProgramHero`, `AlternativeRow` and `matchReason` here from `results-step.tsx` (lines ~75–250). Make `ProgramHero`'s `previewLabel` and `onPreview` optional; with no `onPreview` the Preview button is not rendered (Decision 9). Fix `matchReason` so the "weakest" template fires only when `program.primaryDimension === weakest[0].id` (Decision 14). Add `LockedRow({ program, label }: { program: Program; label: string })`: the primary dimension's token, the name, the label, and a lock `Icon`, in the system's existing `lockrow` (muted, `accessibilityState={{ disabled: true }}`, not pressable).
- Modify: `good-partner/src/components/onboarding/steps/results-step.tsx`
- Modify: `studio-gp/schemaTypes/onboarding/resultsStep.ts`, `good-partner/src/utils/sanity/types/onboarding.ts`, the onboarding query, `good-partner/src/constants/copy.ts` (`results`)
- Modify: `studio-gp/scripts/backfill-content.ts`, `good-partner/scripts/content.check.mjs` (required keys)

**Interfaces:**
- Consumes: `programOffer`, `matchCoverage` (Task 2).
- Produces: `ResultsStep.programSubtitleOne?: string` (variable `{dimension}`) and `programSubtitleNone?: string`. `program-offer.tsx` exports `ProgramHero`, `AlternativeRow`, `LockedRow`, `matchReason`.

- [ ] **Step 1: Wire the offer.** Replace `const [best, alternative] = rankedPrograms` with `const { best, alternatives: [alternative] } = programOffer(rankedPrograms)`. `rankedPrograms` passes no `completedProgramIds` (Decision 7), so there is no new fetch and no new loading state. Keep the hooks above the `if (!results) return null`. If `best` is somehow undefined (content broke after Task 3 passed), render the step's existing error state rather than throwing.
- [ ] **Step 2: Partial-match subtitle (A5).** Choose the template by `matchCoverage(best.program, weakest.map(w => w.id))`: `both` → `programSubtitle`; `one` → `programSubtitleOne` with `{dimension}` = the matched weakest's name; `none` → `programSubtitleNone`. Strings are in Task 6's table.
- [ ] **Step 3: Schema, deploy, backfill.** Add the two string fields after `programSubtitle` with those `initialValue`s. Run `npx sanity schema deploy`. Add both to the `resultsStep` `setIfMissing` in `backfill-content.ts`, run it, then add them to `content.check.mjs`'s required keys.
- [ ] **Step 4: Verify.** Run `npm run typecheck && npm run lint && npm run check && npm run check:content`. Expected: all green. In the dev build, answer so that Curiosity is lowest and the state is thriving. Expected: "Staying curious" is the best match and "Going further together" is not on screen.
- [ ] **Step 5: Commit** `feat(results): offer only available programs; partial-match subtitle`.

### Task 6: Today's finished program points forward

**Files:**
- Modify: `studio-gp/schemaTypes/pages/today/todayPage.ts`, `good-partner/src/utils/sanity/types/pages.ts`, `good-partner/src/utils/sanity/queries/pages.ts`, `good-partner/src/constants/copy.ts`
- Modify: `good-partner/src/components/scenes/home/today-controller.ts` (the footer action, ~line 390)
- Modify: `studio-gp/scripts/backfill-content.ts`, `good-partner/scripts/content.check.mjs`

**Interfaces:**
- Produces:
  - `TodayPage.nextProgram?: { overline; title; stateLabel; chooseCta; lockedLabelOne; lockedLabelOther; startError; backA11y; emptyState: ScreenState }`. Every value is a string except `emptyState`.
  - `useTodayController` takes `onChooseNext: () => void`. When `kind === "program-complete"`, the footer is `{ label: copy.programCompleteState.cta, state: "ready", haptic: "tap", onPress: onChooseNext }`.

**Strings** (`game-ux-writer` pass, 2026-11-25; terms: program, day, Today, the CMS's state labels):

| Key | Shown when | String | Placeholders |
| --- | --- | --- | --- |
| `todayPage.programCompleteState.cta` | Today, program complete, footer | Choose your next program | |
| `nextProgram.overline` | Next-program screen, above the title | After {program} | `{program}`: the finished program's name |
| `nextProgram.title` | Title | Your next program | |
| `nextProgram.stateLabel` | Label over the three-way state control | Your relationship now | |
| `nextProgram.chooseCta` | The best match's button | Start this program | |
| `nextProgram.lockedLabelOne` | A locked row, 1 program to go | Unlocks after 1 more program | |
| `nextProgram.lockedLabelOther` | A locked row, 2+ to go | Unlocks after {count} more programs | `{count}`: `minCompletedPrograms − done` |
| `nextProgram.startError` | Under the card, when the start fails | Couldn't start {program}. Try again. | `{program}` |
| `nextProgram.backA11y` | The back icon's accessibility label | Back to Today | |
| `nextProgram.emptyState.heading` | Nothing available for that answer | Every program that fits is done | |
| `nextProgram.emptyState.cta` | Its action | Back to Today | |
| `results.programSubtitleOne` | Results, best match works one of the two lowest | Built around {dimension}, one of your two lowest. | `{dimension}` |
| `results.programSubtitleNone` | Results, best match works neither | Matched to your relationship now, not your two lowest. | |

**Reused, not new:** "Or start with" (`results.alternativesLabel`) heads the alternatives on both screens, because one thing gets one term. The state options are the onboarding question's own labels (Thriving / Drifting / In Difficulty).

**Cut:**
- The state subtitle ("First, how are things between you now?"): the label and the preselected control do the job.
- "See programs": there is no second phase.
- The empty state's body ("New programs are on the way."): it is a promise nobody has made, and the state control above already shows the way to other programs.
- `{done} of {total} programs done`: never reachable for most users (Decision 13).

- [ ] **Step 1: Copy fields.** `programCompleteState.cta` already exists in the `screenState` type; give it the fallback above. Add the `nextProgram` object (group `progress`) with the strings above. Deploy, backfill, and add `nextProgram` to the `todayPage` required keys.
- [ ] **Step 2: The CTA.** Add the `onChooseNext` parameter. `useHomeScene` passes `() => {}` for now. Task 7 replaces it with the move to `next`, once that region exists.
- [ ] **Step 3: Verify.** Run `npm run typecheck && npm run lint && npm run check && npm run check:content`. Expected: green. Open the capture gallery's `program-complete` scenario. Expected: the footer shows "Choose your next program".
- [ ] **Step 4: Commit** `feat(today): the finished program offers what's next`.

### Task 7: The `next` region

**Files:**
- Modify: `good-partner/src/components/stage/stage.tsx`. Add `"next"` to `RegionId` and `next: { col: 0, row: -1 }` to `CELLS` (the next deck sits above Today; reaching it is a pan up, the opposite move from the board below).
- Create: `good-partner/src/components/scenes/home/next-program-region.tsx`
- Modify: `good-partner/src/components/scenes/home-scene.tsx` (mount `<Region id="next">`; `onChooseNext` becomes `() => controller.go("next", { kind: "pan", ...Motion.camera.tabPan })`)
- Modify: `good-partner/src/components/dev/capture-scenarios.tsx` (scenarios `next-offer`, `next-locked`, `next-empty`, `next-error`)

**Interfaces:**
- Consumes: `programOffer`, `rankPrograms` (Task 2); `useCompletedPrograms`, `startNextProgram`, `completedProgramsQueryKey` (Task 4); `ProgramHero`, `AlternativeRow`, `LockedRow`, `matchReason` (Task 5); `TodayPage.nextProgram` (Task 6); `useProfileRow` (scores, current state); the onboarding flow's question with `key === "relationship_state"` (its options are reused; no new question content).
- Produces: `NextProgramRegion({ onDone }: { onDone: () => void })`.

- [ ] **Step 1: One screen** (Decision 3). From the top:
  - A back icon, which calls `onDone` and writes nothing.
  - The overline `fill(overline, { program: <last completed program's name> })`, then the title.
  - A three-way segmented control under `stateLabel`, built from the `relationship_state` question's options and preselected from the profile. It holds a local `chosen` state and does not write.
  - The offer: `programOffer(rankPrograms({ dimensionScores: profile.dimension_scores, relationshipState: chosen, programs, completedProgramIds: completed.ids }), { alternatives: 2, after: programs.find(p => p.programId === completed.last)?.nextPrograms ?? [] })`. Render `ProgramHero` (best, `bestMatch`, no Preview, `chooseCta`), up to two `AlternativeRow`s under `results.alternativesLabel`, then a `LockedRow` per locked program. Each locked row's label is `lockedLabelOne` or `lockedLabelOther` with `{count} = program.minCompletedPrograms − completed.ids.length`.
  - With no `best`, render `StateView` with `emptyState` in the offer's place. The state control stays above it, and its CTA calls `onDone`.
- [ ] **Step 2: Motion.** On entry, the offer is dealt with the results step's program-part `Rise` order: it happens once per program, so it gets the full show. Changing the state re-deals only the offer, quickly (at most 300 ms, no landing beat), because a user may flip it several times. The control uses `select-mark` and the `select` haptic.
- [ ] **Step 3: Choose.** Call `startNextProgram`, then invalidate `userProgressQueryKey`, `latestProgramQueryKey`, `completedProgramsQueryKey` and the profile row key. Then call `onDone`, which does `controller.go("today", { kind: "pan", ...Motion.camera.tabPan })`. While the write is pending, the button is `loading` and the state control is disabled. On failure, keep the choice and show `fill(startError, { program })` under the card; a second press retries. The chosen state resets to the profile's value each time the region is entered from Today.
- [ ] **Step 4: Gallery scenarios** for offer, locked, empty and error, with fixture programs and no writes (follow the `today("no-program", …)` pattern).
- [ ] **Step 5: Verify.** Run `npm run typecheck && npm run lint && npm run check`. Expected: green. Device pass on the local stack:
  1. Seed a profile with curiosity lowest and presence second, enrolled in program 1. Complete it (seed 19 completions with SQL, keep day 20 in the app), then finale → Today → "Choose your next program".
  2. Choose thriving. Expected: best is "Staying curious" (P5), "Someone they can count on" (P6) leads "Or start with", and "Going further together" shows as a locked row reading "Unlocks after 1 more program".
  3. Press back. Expected: Today, nothing written.
  4. Go up again and start P5. Expected: Today shows **first-run** for the new program (the ruler draws, "Begin day 1"), not the old board.
  5. Mark P5 complete in SQL and go up again as thriving. Expected: "Going further together" is the best match (5 → 8, two done).
  6. As strained with 2 and 7 done, expect the empty state under the state control.
- [ ] **Step 6: Commit** `feat(next): choose and start the next program`.

### Task 8: Docs

**Files:** `docs/flows.md` (flow 3), `docs/product-gaps.md`, `docs/status.md`, `docs/release-smoke-checklist.md`, `docs/superpowers/handovers/2026-11-25-program-content-import.md`, `docs/design/ledge/screens-v2.js` (move the lab's shipped screens in, then delete the lab per its header)

- [ ] **Step 1:** In flow 3, add the next-program path and its guards: `match-program.check.mjs` for the offer, `check:content` for locks, transitions and availability, `check:db` for `user_programs_once`.
- [ ] **Step 2:** Tick A2, A4, A5 and B5 in `product-gaps.md` with one line each. Add the score-0 coverage cells under A3. Add the next-program device pass (Task 7 Step 5) to the smoke checklist.
- [ ] **Step 3:** In the handover, replace the empty coverage table with a pointer to `check:content`'s report.
- [ ] **Step 4: Commit** `docs: next program, locks and coverage`.

---

## Open questions for the owner (defaults are what the plan builds)

1. **"Available from program 1"** on programs 3–6. Default: it means *startable from the first program* (lock 0). If it means "unlocks after program 1", the quiz could only ever offer 1, 2 and 7, and set it to 1.
2. **Transitions out of 6, 7 and 8.** "1b" lists none. Default: score ranking. Draft for the owner to confirm or replace: 6 → 5 (curiosity; neither shares a pool), 7 → 3 (the doc's "toward Expression once their state improves"), 8 → none (the last program).
3. **Strained users whose weakest is initiative, curiosity or reliability** (and thriving users whose weakest is resilience) match at score 0. That needs content, not code: either strained-eligible programs on those dimensions, or wider eligibility on existing ones. The report in Task 3 tracks it.
4. **Still strained after program 2.** The default offers 7, which repeats 12 of 2's 20 actions. The alternative is to separate them with about 6 more Resilience actions, as the doc's section 4 suggests.
5. **Moving scores (A1)** are out of scope. When weekly check-ins land, `programOffer` needs no change; only its input moves. Until then, "See how you've changed" on the finale cannot point to score changes.
6. **LDR, drifting and separated variants** (B2) stay out of scope. The canonical sequences are what get enrolled.
