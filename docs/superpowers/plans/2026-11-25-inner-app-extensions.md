# Inner app extensions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build options 1–8 of the inner-app spec (card tags, the swap, tomorrow face down, the kept day's line and sources, the side deck, the board as a place, the weekly check-in, Profile filled in) on the Ledge v2 Table.

**Architecture:** Pure rules live in `src/utils/**` with `.check.mjs` tests (node:test importing `.ts`). UI pieces are small files in `src/components/ui` and `src/components/table`; Today's states are wired through `today-controller.ts` / `today-region.tsx`; the board and Profile are stage regions. Copy is optional Sanity fields with fallbacks in `src/constants/copy.ts`. One Supabase migration carries every schema change.

**Tech Stack:** Expo SDK 56, React Native 0.85, React 19 (React Compiler on), Reanimated 4, NativeWind, @tanstack/react-query v5, Supabase, Sanity.

**Spec:** `docs/superpowers/specs/2026-11-25-inner-app-extensions-design.md` (read §1, §5, §6 for the task you hold). Option 9 is **not** in this plan: it waits for `feat/onboarding-rounds` (`onboarding_note*` columns).

**Worktree:** `/Users/calumerskine/dev/apps/gp/.claude/worktrees/inner-app`, branch `feat/inner-app`. Run app commands from `good-partner/`.

## Global Constraints

- Lint and typecheck stay at **zero errors and zero warnings**; `npm run check` stays green (224 at the start). Run all three before every commit.
- No test framework: tests are `*.check.mjs` beside the code, `import assert from 'node:assert/strict'`, `import test from 'node:test'`, importing the `.ts` module directly.
- Files kebab-case; imports via `@/`; styling NativeWind with the semantic tokens and `dark:` pairs; raw styles only for Reanimated/Skia.
- React rules: every hook before any early return; never hold a component in a render-scoped variable; Reanimated shared values `.get()`/`.set()`, never read during render.
- **Motion:** every duration, delay, spring, distance comes from `src/constants/motion.ts`. **No new haptic tokens, springs, camera move kinds or clips** (spec Goal 5). Haptics only via `src/utils/haptics.ts`; arrivals are silent; one haptic per touch.
- **Reduce Motion:** every new effect has its spec §7 form (Snap, Fade 100 ms via `Motion.reduce.fade`, or Static); same end state.
- **Inert while busy** (spec §6): every new pressable ignores presses while the stamp holds, a write is pending, a deal is in flight, a celebration is up, or the camera moves.
- Copy: each new string is an optional field on the Sanity page type (`src/utils/sanity/types/pages.ts`) with its fallback in `src/constants/copy.ts`, the drafts in spec §10. Moment labels: `solo` "On your own", `presence` "Together", `conversation` "A conversation"; `all` is omitted.
- Privacy: a line's text and the check-in answers never go into notifications, analytics events or logs. Lines are shown only inside a kept-day sheet.
- Supabase `Database` type is hand-written: hand-apply schema changes to `src/utils/supabase/types/database.ts`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **The day rolls over while Today shows the done state** (tomorrow card, side deck, check-in offer on screen): the shipped rollover fade must still run and the new blocks must not survive into the next day. → Task 5 step 4.
2. **Profile has no `living_situation`, or no reflections, or no check-ins**: every new section and the swap fall back to "absent", never to an error or a zero. → Tasks 8, 9, 13 tests.
3. **The library query fails or is offline**: the side deck block is absent and the check-in still works (its questions come from the onboarding flow, not the library). → Task 14 step 1.
4. **A press during the commit** (stamp holding, write pending) on the Board piece, "Add a line" or the side deck does nothing. → Tasks 4, 7, 14 (each asserts its `disabled` from the controller's `busy`).
5. **Font scale 1.15 at 360 dp**: the tag line stays one line; the done state's first viewport holds masthead and kept card. → Task 1 step 1 width test; manual check in Task 16.

---

## Models

Each task names the subagent model. **haiku**: mechanical data/copy/docs. **sonnet**: ordinary components, pure rules with tests, data plumbing. **opus**: anything touching the stage, camera, HUD, Today's controller timing, or a new motion. Reviews: the per-task spec/quality reviewer runs on **sonnet**; the final whole-branch review on **opus**.

---

## Phase 1 — no schema

### Task 1: Card tags (`ActionTags`) · model: sonnet

**Files:**
- Create: `good-partner/src/utils/action/action-tags.ts`, `good-partner/src/utils/action/action-tags.check.mjs`, `good-partner/src/components/ui/action-tags.tsx`
- Modify: `good-partner/src/components/ui/dealt-card.tsx` (front: tag line under the body; minutes leave the footer row), `good-partner/src/components/ui/icon.tsx` (add `chat`, Phosphor ChatCircle bold), `src/constants/copy.ts` + `src/utils/sanity/types/pages.ts` (`momentLabels`)

**Interfaces:**
- Produces: `actionTags(action: Pick<Action,"estimatedMinutes"|"momentTag"|"intensityLevel">, labels: { minutesUnit: string; moments: Record<"solo"|"presence"|"conversation", string>; effort: Record<"easy"|"moderate"|"vulnerable", string> }): { minutes: string | null; moment: { icon: "user"|"pair"|"chat"; label: string } | null; effort: { level: 1|2|3; word: string }; a11y: string }`
- Produces: `<ActionTags tags={…} tone="navy" | "paper" | "back" />` (one line, `flex-wrap`, caption type, effort bars without the word; `tone` picks the colour set).

- [ ] **Step 1: Write the failing tests** in `action-tags.check.mjs`: `moment "all" is omitted`; `missing minutes is omitted`; `effort maps easy→1 moderate→2 vulnerable→3`; `a11y reads ", 15 minutes, A conversation, Vulnerable"` for `{estimatedMinutes:15, momentTag:"conversation", intensityLevel:"vulnerable"}`; `the widest visible text is "15 min" + "A conversation"` (assert `minutes.length + moment.label.length <= 22`, the 360 dp/1.15 budget from spec §6.1).
- [ ] **Step 2: Run** `npm run check` → the new tests FAIL (module not found).
- [ ] **Step 3: Implement** `actionTags` and the component; wire the dealt card front (navy tone: bars `stage-track`, lit bars white, text `stage-muted`). The card's accessibility label appends `tags.a11y`. No motion of its own.
- [ ] **Step 4: Run** lint, typecheck, check → all pass.
- [ ] **Step 5: Commit** `feat(today): the card says when and how hard`

### Task 2: Sources on the card back and in the sheet · model: sonnet

**Files:**
- Create: `good-partner/src/utils/action/source-forms.ts`, `.check.mjs`
- Modify: `src/components/ui/dealt-card.tsx` (back: one line "From {first} +{n}", `numberOfLines={1}`), `src/components/ui/kept-day-sheet.tsx` (full citations under "Why it works"; new optional props `why?: string`, `sources?: string[]`), `src/utils/sanity/queries/action.ts` (`actionSummariesQuery` adds `rationale, sources`), its type, `today-controller.ts` (fill the sheet's new props), copy (`sourcesLine` "From {source}", `sourcesMore` "+{n}", `keptSheetWhyLabel` "Why it works")

**Interfaces:**
- Produces: `sourceShortForms(sources: string): string[]` — split on `;`, trim, each segment up to and including its first `(yyyy)`, else up to its first comma, else the whole segment; empty segments dropped.

- [ ] **Step 1: Failing tests:** `"Gottman & DeClaire (2001), The Relationship Cure; Misra et al. (2016), Environment…"` → `["Gottman & DeClaire (2001)", "Misra et al. (2016)"]`; `"Pennebaker (1997), Opening Up on…"` → `["Pennebaker (1997)"]`; `"Gottman (1999) on rituals of connection"` → `["Gottman (1999)"]`; a segment with no year `"Stafford, Maintaining LDRs"` → `["Stafford"]`; `""` → `[]`.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement** the function and the two UI changes. The back's line sits under the why; both faces still take the taller height (as shipped).
- [ ] **Step 4: Run** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(today): sources on the card back and in the kept-day sheet`

### Task 3: The board as a place — region, piece, pan, HUD · model: opus

**Files:**
- Modify: `src/components/stage/region.tsx` (`KEPT` gains `"board"`), `src/components/ui/week-track.tsx` (the pips become the **Board piece**: a 24 dp slab chip holding the pips and a chevron, `hitSlop` to 44 × 44, `accessibilityRole="button"`, label "Board, week {n} of 4"; new props `onPressBoard?: () => void; boardDisabled?: boolean`), `src/components/scenes/home/today-masthead.tsx` (S5: the piece beside the masthead board), `src/components/scenes/home-scene.tsx` (`openBoard` → `controller.go("board", { kind: "pan", ...Motion.camera.tabPan })`; on the board the HUD shows the back icon, no footer, tab bar with Today selected; back / Today tab / Android `BackHandler` pan up with the same move), `src/components/scenes/home/today-controller.ts` (expose `busy: boolean` = stamp holding ∨ write pending ∨ deal in flight ∨ celebration up; and `openBoard`)

**Interfaces:**
- Produces: `TodayController.busy: boolean`, `TodayController.openBoard(): void`. Later tasks use `busy` to disable their pressables.

- [ ] **Step 1: Failing test** `src/components/stage/region-kept.check.mjs`: import the kept set (export `KEPT` from `region.tsx` or move it to `region-kept.ts` so a `.mjs` can import it without JSX) and assert it has `today`, `profile`, `board`.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement.** The press: `ledge-press` (`press-sm`) + `haptics.tap()`, then the pan. The board's back icon fades in (`Motion.duration.fast`) when the pan lands and out as the pan back starts; Snap under Reduce Motion. The camera move never uses `drop`. Focus moves to the board's heading when the move lands, to Today's day numeral after the pan back. The piece is inert when `busy`.
- [ ] **Step 4: Run** lint, typecheck, check → pass. Note in the commit body: the caption row grows by 8 dp; `[cascade-geom]` must be re-read on device (spec §14 assumption).
- [ ] **Step 5: Commit** `feat(board): a piece in the masthead pans down to the board`

### Task 4: The board's content and the diary · model: sonnet

**Files:**
- Create: `src/components/ui/future-week-sheet.tsx`, `src/components/ui/diary-list.tsx`, `src/utils/program/board-weeks.ts`, `.check.mjs`
- Modify: `src/components/ui/board.tsx` (new optional props: `weeks?: BoardWeek[]` drawn as a full-width theme line **above** each row; the 24 dp "W{n}" column and the tile sizes **unchanged**), `src/components/scenes/home/board-region.tsx` (header: overline program name, display "The board", meta; the board with weeks; "The diary"; the future week sheet), `src/components/scenes/home/today-region.tsx` (remove `HistoryList` from the active and done states), copy (`boardTitle`, `diaryLabel`, `futureSheetNote`, `checkInRow`)

**Interfaces:**
- Produces: `type BoardWeek = { week: number; theme: string; outcome: string | null; state: "kept" | "now" | "future"; firstDay: number; dimensionId: string | null; checkIn: boolean }` and `boardWeeks(program: Program, day: number, keptToday: boolean, pendingCheckIns: number[]): BoardWeek[]` (outcome only for `now`).
- Produces: `DiaryRow = HistoryRow & { hasLine: boolean; extra: boolean }`; `<DiaryList rows onPress(day) />` (glyph `note` when `hasLine`, never the text; "+1 extra" after the word). Tasks 7 and 14 fill `hasLine` / `extra`; until then both are `false`.

- [ ] **Step 1: Failing tests** for `boardWeeks`: day 8 of a 4-week program → states `[kept, now, future, future]`, outcome present only on week 2; day 21 (complete) → all `kept`; `pendingCheckIns: [1]` → week 1 `checkIn: true`.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement.** Future weeks' theme lines are slab chips with a chevron (`tap`) opening the future week sheet (shipped `Sheet`): theme heading, outcome body, five small card backs in a row (dimension token + minutes, one `content-rise` block), note "The cards turn over on their day." Kept tiles still open the kept-day sheet. While `celebration` is set, `BoardRegion` renders it as today (unchanged).
- [ ] **Step 4: Run** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(board): week themes, the diary, and what's ahead`

### Task 5: Tomorrow, face down, and the done state's arrival · model: opus

**Files:**
- Create: `src/utils/program/tomorrow.ts`, `.check.mjs`, `src/components/ui/tomorrow-card.tsx`
- Modify: `today-controller.ts` (expose `tomorrow: TomorrowInfo | null` and `doneArrivalT0` gating), `today-region.tsx` (done state blocks: kept card, [slot for the check-in offer], tomorrow card, [slot for the side deck]; arrival per spec §6.3), copy (`tomorrowLabel`, `tomorrowOverline` "Day {day} · tomorrow", `lastDayOverline` "Last day", `newWeekBand` "New week · {theme}")

**Interfaces:**
- Produces: `tomorrowInfo(day: number, totalDays: number, program: Program): { day: number; actionId: string; overline: "tomorrow" | "last"; newWeekTheme: string | null } | null` — `day` is the day just kept; null when `day >= totalDays` or the next action id is missing; `overline: "last"` when `day + 1 === totalDays`; `newWeekTheme` when `day % 5 === 0` (the next week's theme). Uses `computeCurrentDayInfo(day + 1, program)` so Task 12's swaps apply automatically.
- Produces: `<TomorrowCard info action tags />` — the shipped `CardBack` material (periwinkle), about 104 dp tall, flat (no slab, not pressable), one accessibility element "Tomorrow: {dimension}, {minutes} minutes, {moment}, {effort}".
- Produces: the done state's arrival hook `useDoneArrival(visibleAndUncovered: boolean)` returning per-block `{ at: number }` (0 kept card, 200 streak roll as shipped, 600 + 80·i for the following blocks). Tasks 9 and 14 add their blocks to it.

- [ ] **Step 1: Failing tests** for `tomorrowInfo`: day 7/20 → day 8, overline `tomorrow`, no band; day 10/20 → band = week 3 theme; day 19/20 → overline `last`; day 20/20 → null; missing action → null.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement.** T0 = Today visible and uncovered: Continue's finger-up on an ordinary day; the week celebration's pan back landing on days 5/10/15; the paywall dismissed when it follows. Covered → blocks mount at rest, nothing plays. Blocks use `content-rise` (no flight, no deck change). Cold launch / re-open / tab return → at rest. A touch-down snaps every beat.
- [ ] **Step 4: Rollover check (Review Focus 1).** Add to `today-kind.check.mjs` (or the controller's pure part): when the day key changes from done to a new active day, the done blocks are not part of the next state. Run lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(today): tomorrow's card waits face down`

---

## Phase 2 — one migration

### Task 6: The migration and C2 · model: sonnet

**Files:**
- Create: `supabase/migrations/20261125000001_inner_app.sql`
- Modify: `good-partner/src/utils/supabase/types/database.ts`, `src/utils/supabase/api/onboarding.ts` (`saveOnboardingResults` writes `relationship_age_months` from `answers.relationship_age_months`), `src/utils/supabase/api/completions.ts` + `src/utils/supabase/types/completions.ts` (`CompletedAction.note: string | null`, selected)

**Interfaces:**
- Produces (SQL, exactly as spec §10): `user_action_completions.note text null check (char_length(note) <= 140)`; `freeze_completion_columns` message → `'only reflection and note may be updated on user_action_completions'`; `user_programs.swaps jsonb null`; `profiles.relationship_age_months smallint null check (relationship_age_months >= 0)`; `user_extra_completions (id uuid pk default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade, action_id text not null, day date not null, done_at timestamptz, created_at timestamptz not null default now(), unique (user_id, day))` with RLS select/insert/update `user_id = auth.uid()`; `user_check_ins (id uuid pk, user_id uuid not null references profiles(id) on delete cascade, program_id smallint not null, week_number smallint not null, dimension text not null, answers jsonb not null, score smallint not null check (score between 0 and 100), created_at timestamptz not null default now(), unique (user_id, program_id, week_number))` with RLS select/insert own.

- [ ] **Step 1:** Write the migration. If `supabase status` shows a local stack, run `supabase db reset` from the repo root and `npm run check:db`; otherwise note in the commit body that the migration is unapplied locally.
- [ ] **Step 2:** Hand-apply the types (generate to a temp file with `supabase gen types typescript --local > /tmp/db.ts` when the stack is up, diff, then hand-edit; never overwrite).
- [ ] **Step 3:** C2: map `relationship_age_months` (number or numeric string → integer ≥ 0, else null). Add a case to an existing onboarding check if one covers the mapper; otherwise extract `toMonths(value: unknown): number | null` into `src/utils/supabase/api/to-months.ts` with `.check.mjs` (`"18"`→18, `18.6`→18, `-1`→null, `"x"`→null, `undefined`→null).
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(db): lines, swaps, extras, check-ins; save years together`

### Task 7: A line on a kept day · model: sonnet

**Files:**
- Create: `src/components/ui/card-line.tsx`, `src/utils/supabase/api/notes.ts`
- Modify: `src/components/ui/kept-day-sheet.tsx` (edit mode), `src/components/sheet.tsx` (wrap content in `KeyboardAvoidingView` when the sheet holds a field: field and Save stay above the keyboard), `src/components/ui/kept-card.tsx` (a text button "Add a line" / "Your line"), `today-controller.ts` (`openLine(day)`; the sheet's edit state), `board-region.tsx` (diary `hasLine`), copy (`addLine`, `yourLine`, `lineField`, `lineSave`, `lineDelete`, `lineCounter` "{n} left", `lineSaveFailed` "Couldn't save your line. Try again.")

**Interfaces:**
- Consumes: Task 6 `note` column; Task 4 `DiaryRow.hasLine`.
- Produces: `saveNote({ programId, dayNumber, note }: { programId: number; dayNumber: number; note: string | null }): Promise<void>` (an `update` on the owner's completion row; `null` deletes); local draft key `line:<userId>:<programId>:<day>` in `expo-sqlite/kv-store`.

- [ ] **Step 1:** Implement `saveNote` and the draft helpers (`readLineDraft`, `writeLineDraft`, `clearLineDraft`) — the draft is written on every change and cleared on a successful save.
- [ ] **Step 2:** Edit mode: the card line (lined card stock, `maxLength={140}`, counter visible in the last 20) under "How it felt"; footer "Save" (`button-loading` after `Motion.delay.spinner`) and "Delete line" when one exists (no confirm). Success → `sheet-dismiss`, kept card reads "Your line". Failure → `inline-notice` + `haptics.warn()`, text stays. No prompt anywhere to write a line.
- [ ] **Step 3:** The "Add a line" button is inert when `busy`; any kept tile's sheet offers "Add a line" or the line with "Edit".
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(today): a line on a kept day, written in its sheet`

### Task 8: Profile filled in (years, felt, blind spot) · model: sonnet

**Files:**
- Create: `src/utils/profile/profile-facts.ts`, `.check.mjs`
- Modify: `src/components/scenes/home/profile-region.tsx` (identity line, "How it's felt", "Your blind spot", "{n} lines written"), `src/hooks/use-lifetime-stats.ts` or a new `use-reflection-counts.ts` (counts of reflections and lines across the user's completions), copy (`feltLabel`, `feltPattern` "Mostly {word} on {dimension} days.", `linesWritten`, `blindSpotDiffer` "You named {picked}. Your lowest score is {lowest}.", `blindSpotMatch` "You named {picked}, and it's your lowest score too.", `yearsTogether` "{n} years")

**Interfaces:**
- Produces: `yearsTogether(months: number | null, onboardedAt: string | null, now: Date): number | null` (months + whole months since onboarding, floored to years; null if either is null; `< 1` year → null).
- Produces: `feltSummary(rows: { reflection: string | null; dimensionId: string | null }[]): { counts: Record<"insightful"|"easy"|"challenging", number>; pattern: { word: string; dimensionId: string } | null } | null` — null under 5 reflections; `pattern` only when on one dimension one word leads the next by ≥ 2.
- Produces: `blindSpotFact(picked: string | null, scores: Record<string, number> | null): { kind: "differ" | "match"; picked: string; lowest: string } | null` (lowest = min score, ties by config order passed in).

- [ ] **Step 1: Failing tests:** `yearsTogether(18, "2026-05-25", new Date("2026-11-25"))` → 2; `(6, same, same)` → 1; `(null, …)` → null. `feltSummary` with 4 rows → null; 5 rows → counts; pattern case and no-pattern case. `blindSpotFact` differ, match, null picked → null, null scores → null.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement** and render per spec §6.8 (sections static; new blocks join `profile-arrival`'s stagger with its 320 ms cap; stat tiles unchanged).
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(profile): years together, how it's felt, the blind spot`

---

## Phase 3 — check-ins

### Task 9: Check-in scoring, data and offers · model: sonnet

**Files:**
- Modify: `src/utils/scoring/calculate-scores.ts` (export `scoreDimension`)
- Create: `src/utils/scoring/check-in.ts`, `.check.mjs`, `src/utils/supabase/api/check-ins.ts`, `src/hooks/use-check-ins.ts`

**Interfaces:**
- Produces: `scoreDimension(params: { questions: OnboardingQuestion[]; answers: Record<string, unknown>; dimension: string; blindspotDimension: string | null }): number | null` — the same average-and-round as `calculateScores` for that dimension's scored questions, then the same penalty (`max(10, s − 15)`) when `dimension === blindspotDimension`. `calculateScores` is refactored to use it, unchanged in behaviour.
- Produces: `currentScores(baseline: Record<string, number>, checkIns: { dimension: string; score: number; created_at: string }[]): Record<string, number>` (latest per dimension wins).
- Produces: `checkInOffers(p: { day: number; totalDays: number; keptToday: boolean; program: Program; taken: number[] }): { today: { week: number; dimension: string } | null; board: number[]; profileWeek4: { week: number; dimension: string } | null }` — `today` only on the day a week (1–3) was just kept and untaken; `board` = kept weeks (1–3) not taken while the program is active; week 4 offered after day 20 (Today S5 and Profile) until taken.
- Produces: `insertCheckIn(...)`, `useCheckIns(programId)` returning `{ data, taken: number[] }`.

- [ ] **Step 1: Failing tests:** `scoreDimension` with the same answers as onboarding on the blind-spot dimension equals `calculateScores(...).dimensionScores[dim]` (spec AC 10); a non-blind-spot dimension has no penalty; `calculateScores` outputs unchanged on the existing fixtures (run the existing check). `currentScores` latest wins. `checkInOffers`: day 5 kept → today week 1; day 6 → today null, board [1]; taken [1] → board []; day 20 complete → profileWeek4 week 4; day 15 kept → today week 3.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement**; the questions come from the onboarding flow (`useOnboardingSteps` flattened, `dimension === dim && !isBlindSpot && !isOpenText`), never from the action library (Review Focus 3).
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(check-in): score a week's dimension like day 1`

### Task 10: The check-in flow · model: opus

**Files:**
- Create: `src/components/scenes/check-in.tsx` (region-agnostic), `src/components/ui/check-in-offer.tsx`, `src/components/ui/score-delta-row.tsx`
- Modify: `today-region.tsx` (done state offer slot from Task 5; S5 week-4 offer), `board-region.tsx` (row "Check in" text button → plays the check-in in the board region), `profile-region.tsx` (week-4 offer above the spider), `home-scene.tsx` (HUD back icon during a check-in; Android back leaves without saving), copy (`checkIn` block per spec §10)

**Interfaces:**
- Consumes: Task 9 (`checkInOffers`, `scoreDimension`, `insertCheckIn`, `currentScores`); Task 5 `useDoneArrival` (offer block at 600 + 80·i).
- Produces: `<CheckIn week dimension onDone onLeave />`.

- [ ] **Step 1:** The hand: the two questions as `QuestionCard`s from a small deck with the shipped quiz move (`Motion.table.draw` in, `Motion.table.throw` out), overline "This week", original wording; auto-advance `Motion.delay.advance` (none with a screen reader on: Continue instead); `haptics.select()` per pick. The region's own content fades (`Motion.duration.fast`) when the hand is dealt and returns on Done or leave.
- [ ] **Step 2:** Result beats per spec §6.7 table: throw at 0; insert (never optimistic; failure returns card 2 with `inline-notice` + `warn`); score row at 200 with the bar **at the day-1 value** and a tick there; at 420 up → `score-bars-grow` + `count-up`, same/down → snap; heading at 600; "Done" at ~1040. No `success`, no extra haptic.
- [ ] **Step 3:** Copy for up / same-or-down per spec §6.7 drafts; never animate a loss.
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(check-in): two cards, and the score moves`

### Task 11: The spider's ghost · model: sonnet

**Files:**
- Modify: `src/components/onboarding/spider-graph.tsx` (new prop `baseline?: Record<string, number>`; drawn dashed, at rest, under the live polygon), `profile-region.tsx` (pass `profiles.dimension_scores` as baseline and `currentScores(...)` as the live scores once any check-in exists; legend "Now" / "Day 1"), copy (`legendNow`, `legendDay1`)

- [ ] **Step 1:** In the tab form only the live line draws (`spider-draw`, 1.0 s); in the finale form (`replayDelay`) the shipped baseline → now draw uses this same baseline, not a second polygon. Under Reduce Motion the ghost is static as everything else snaps.
- [ ] **Step 2:** lint, typecheck, check → pass.
- [ ] **Step 3: Commit** `feat(profile): the day-1 shape under today's`

---

## Phase 4 — fitting the player

### Task 12: The swap · model: sonnet

**Files:**
- Create: `src/utils/program/assign-swaps.ts`, `.check.mjs`, `src/utils/sanity/queries/library.ts` (+ type `LibraryAction` = id, primaryDimensionTag, livingSituationTags, relationshipStateTags, momentTag, intensityLevel, estimatedMinutes), `src/hooks/use-library.ts`
- Modify: `src/utils/program/compute-day.ts` (`computeCurrentDayInfo(currentDay, program, swaps?: Record<string, string> | null)` applies `swaps[String(day)]`), every caller (pass the active enrolment's `swaps`), `src/utils/supabase/api/onboarding.ts` (after `enrollInProgram`, `assignAndStoreSwaps(userId, program, livingSituation)` — fetch the library once, compute, `update user_programs set swaps`; failure leaves swaps null, never blocks enrolment), `dealt-card.tsx` (back: swap note above the sources line when `action.id !== authored id`), copy (`swapNote` per situation: ldr "Picked for long distance. Day {n} was written for couples who live together.", separated "Picked for living apart. Day {n} was written for couples who live together.")

**Interfaces:**
- Produces: `assignSwaps(programDays: string[], livingSituation: "cohabitants" | "separated" | "ldr" | null, library: LibraryAction[]): Record<string, string>` — keys are 1-based day numbers as strings. The rule (spec §6.2), as code because ranking order matters:

```ts
const fits = (a, ls) => a.livingSituationTags.includes("all") || a.livingSituationTags.includes(ls);
const R = { easy: 1, moderate: 2, vulnerable: 3 };
// walk days in order; used = new Set(programDays)
// candidates: same primaryDimensionTag, fits(ls), R[i] <= R[authored.i], !used.has(id)
// sort: (momentTag !== authored.momentTag), |minutes − authored.minutes|, (tags include "all" ? 1 : 0), id
// take [0], add to used; none → no entry for that day
```

- [ ] **Step 1: Failing tests** with a small fixture library: a cohabitants-only day gets a same-dimension `ldr` sibling; a sibling is never used twice; a sibling never comes from the program's own days; effort never rises; `livingSituation: null` → `{}`; a day that already fits → no entry; no candidate → no entry. Plus one test against the real library file (`../../../studio-gp/data/library-v4.json`, program 3's 20 ids from its weeks): `ldr` covers exactly 6 of its 8 misfit days (spec AC 2).
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement** the function, the query, the enrolment hook-up, `computeCurrentDayInfo`'s third parameter, and the back's note.
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(program): days a couple can't do are swapped at enrolment`

### Task 13: Swap coverage in `check:content` · model: haiku

**Files:**
- Modify: `good-partner/scripts/content.check.mjs`

- [ ] **Step 1:** Add: fail when a program week lacks `focusDimension` or `outcome`, or an action lacks `sources`; **warn** (print, don't fail) the coverage table — per program, misfit/unswappable days for `ldr` and `separated` — computed with `assignSwaps` from Task 12.
- [ ] **Step 2:** Run `npm run check:content` (needs network) → passes, prints program 1 as 13/7 (ldr) and 7/5 (separated). If offline, say so in the commit body.
- [ ] **Step 3: Commit** `chore(content-check): week fields, sources, swap coverage`

### Task 14: The side deck · model: opus

**Files:**
- Create: `src/utils/program/side-deck.ts`, `.check.mjs`, `src/components/table/side-deck.tsx` (a new pressable stack of three card backs, 52 × 72 dp, on a slab — **not** the decorative `Deck`), `src/components/ui/extra-card.tsx`, `src/utils/supabase/api/extras.ts`, `src/hooks/use-extras.ts`
- Modify: `today-region.tsx` (done state's last block, via `useDoneArrival`), `board-region.tsx` (diary `extra`), copy (`extraLabel`, `extraNote`, `extraDone`, `extraPutBack`, `extraNotToday`, `extraEmpty`, `extraFailed`, `diaryExtra`)

**Interfaces:**
- Consumes: Task 12 `useLibrary` / `LibraryAction`; Task 6 `user_extra_completions`; Task 5 `useDoneArrival`.
- Produces: `extrasDay(now: Date, lastCompletedAt: string | null): string` (`YYYY-MM-DD` — the completion's local date while `isTodaysActionDone` holds by the 4-hour grace, else today's); `sideDeckPool(library, profile: { livingSituation, relationshipState }, programActionIds: string[]): string[]`; `seededOrder(ids: string[], seed: string): string[]` (deterministic shuffle); `sideDeckStep(state: { draws: number; done: boolean; current: string | null }, event: "draw" | "putBack" | "notToday" | "done", order: string[]): state` (≤ 3 draws; the third offers "Not today", not "Put it back").

- [ ] **Step 1: Failing tests:** `extrasDay(00:30 next day, completed 23:50)` → the previous date; `extrasDay(10:00, completed yesterday 09:00)` → today. Pool excludes the program's ids and misfits; `null` living situation → no living filter. `seededOrder` same seed → same order, different seed → different. `sideDeckStep`: draw, putBack, draw, putBack, draw → `draws: 3` and a fourth draw is a no-op; `done` sets `done: true` and keeps `current`.
- [ ] **Step 2: Run** check → FAIL.
- [ ] **Step 3: Implement** per spec §6.5: press the stack (`press-sm`, `haptics.tap()`) → the card drawn with `Motion.table.draw.shape`, face up by 55%, no landing beat; buttons rise at ~450. Put back → `Motion.table.throw`. Did it → insert (never optimistic; `button-loading` after `delay.spinner`); on success spine to mint + check cross-fade over `Motion.duration.base` (no scale, no pop); failure → `inline-notice` + `warn`. State persisted in `kv-store` at `extra:<userId>:<day>`. **Library not loaded, offline or pool empty → the block is absent** (Review Focus 3). Inert when `busy`.
- [ ] **Step 4:** lint, typecheck, check → pass.
- [ ] **Step 5: Commit** `feat(today): an extra card, when one isn't enough`

---

## Wrap-up

### Task 15: Studio schema and docs · model: haiku

**Files:**
- Modify: `studio-gp/schemaTypes/**` (every new optional copy field on `todayPage` and `profilePage`, grouped as in spec §10), `docs/design/ledge/feel/flows/today.md` (§2 states: done state blocks; §3.3c: the done arrival; §5 interactions: Board piece, Add a line, side deck), `docs/design/ledge/feel/feel-profile.md` §6 (the new rows from spec §5), `docs/design/ledge/feel/effects-catalog.md` (`profile-arrival`: the baseline polygon outside the finale form), `docs/product-gaps.md` (tick A1, B2 (partial: program 1 gap), B3, B4, C2, C3, D1, D2 with one line each), `docs/status.md`

- [ ] **Step 1:** Edit the schema (`studio-gp`: `bun run build` or `npx sanity schema validate` passes) and the docs.
- [ ] **Step 2: Commit** `docs: the inner app on the board, in the flows and the gaps`

### Task 16: Whole-branch verification · model: opus (reviewer)

- [ ] **Step 1:** `npm run lint`, `npm run typecheck`, `npm run check` → zero warnings, all green; `npm run check:content` if online.
- [ ] **Step 2:** Walk spec §12's acceptance criteria and mark each PASS (code/tests), DEVICE (needs a phone), or FAIL. List §9's layout checks for the owner's device pass.
- [ ] **Step 3:** Report; no commit unless fixes were made.
