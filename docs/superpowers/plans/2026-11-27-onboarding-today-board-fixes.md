# Onboarding, Today and Board Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix nine reported problems across onboarding, Today, the board and Profile: two data/flow bugs, five motion problems and two layout problems.

**Architecture:** Nine small, mostly independent changes on `feat/ledge-v2`. Pure logic (the retake's step list, the note write, the card slide's pose) goes in the existing pure modules and is pinned by `.check.mjs` files; UI and motion changes are verified by lint, typecheck and a named simulator pass. Three ordering constraints: Task 1 before Task 2 (both edit `handleComplete`), Task 3 before Task 4 (both edit `TodayActive`), Task 6 before Task 7 (the slide relies on the first-frame gate).

**Tech Stack:** Expo SDK 56, React Native 0.85, React 19 with the React Compiler, Reanimated 4 + `react-native-worklets`, NativeWind, `@tanstack/react-query` v5, Node's built-in `--test` runner for `*.check.mjs`.

**Spec:** There is no spec document. The spec is the request, verbatim:

1. fix animation in onboarding where cards are supposed to be tucked behind. its too janky, use something else thats smoother
2. fix commit button in today screen. it should be fixed below the app area but not to the layout so its sticky, only below the area.
3. remove the animation when previewing your best match program. dont have it move over to the next screen, just keep it where it is
4. fix flash of header/content between "first week free" and "your first action" screens. going back and forward between shows a flash of the screen content underneath
5. fix the layout of the board area. its too cramped and needs some breathing room
6. fix the styles in the board when viewing week bottomsheet. dont add the task title for completed, just show a check
7. fix animations when moving to today screen from onboarding. instead of animating from the previous screen, just start a fresh one and stagger elements in instead.
8. fix issue where no data is shown in profile tab after completing onboarding
9. fix issues around entering the quiz after completing onboarding the first time (cannot go back, cannot ever escape, etc)

## Decisions this plan makes

The request leaves these open. Each is decided here; say so before execution if one is wrong.

| Item | Decision |
| --- | --- |
| 1 | The tuck becomes **the slide**: card 1 leaves off the left edge as card 2 comes forward from its peek; back, card 1 comes in from the left over card 2. No cross-fade, no stand-in card, no z-order swap. Card 2 no longer shows a card behind it. |
| 2 | "Mark as done" moves **into the scroll content, directly under the card** (above Shuffle). It scrolls with the card. The other Today states (error, no program, program complete) keep their button pinned under the scroll area. |
| 3 | Preview is a **plain pan**: the program card stays on the results screen and leaves with it. The overview's header card arrives with the overview. |
| 7 | The hand-off is a **cut** to Today, whose blocks rise in order (masthead, week track, card, button, Shuffle) and whose tab bar rises. Nothing is carried from the bridge. |
| 9 | A retake gets a **close (×) icon** on every screen, returns to the tab it was started from, **skips the "first week free" screen**, and **ends on the scores** when the player already has a program (no second program pick, no second commit). |

## Root causes found while planning

- **Item 8.** `useTodayController` (mounted with the app, `today-controller.ts:454`) calls `useProfileRow()` as soon as a session exists, which is on the account step, before `saveOnboardingAnswers` has written `dimension_scores`. The `["profile-row", userId]` cache then holds null scores under the 5-minute `staleTime`. `Wizard.handleComplete` invalidates `userProgressQueryKey` and `latestProgramQueryKey` but not the profile row, so Profile draws `noScoresState` ("Take the quiz").
- **Item 9.** That false "Take the quiz" is the main way into a retake. In it: the trail hydrates to one step, so there is no back icon on the first question; the scores never show a back icon; nothing else leaves the wizard. `retakingQuiz` only clears on completion, and completion runs the whole first-run flow (trial promise, program pick, "Commit to day 1") even for a player who already has a program.
- **Item 4.** Two candidates, both fixed in Task 6. (a) `clip.t` rests at the previous move's end (560 after a pan); the incoming `StepLayer`'s initial animated style is computed during render, before the layout effect that resets the clock, so its first frame can be drawn at rest. (b) `ScreenShell` stops clipping its scroll view during every move, so a scrolled bridge shows its content over the HUD's top row while it pans away.

## Global Constraints

- `npm run lint` and `npm run typecheck` (from `good-partner/`) stay at **zero errors and zero warnings**.
- **No test framework.** Pure logic is pinned by `*.check.mjs` run with `npm run check`. A module under check may import `@/…` paths only as `import type`.
- Every hook runs before any early return. Never resolve a component into a render-scoped variable.
- NativeWind classes with the semantic tokens and their dark variants (`bg-card dark:bg-card-dark`). Raw styles only where NativeWind can't (Reanimated worklets).
- Every duration, distance and curve lives in `good-partner/src/constants/motion.ts` or `motion-rounds.ts`, never inline in a component.
- Every motion keeps its Reduce Motion form: no travel, `Motion.reduce.fade`.
- Spacing stays on the 8px grid plus the existing half-steps already in the file being edited (2, 4, 6, 12).
- Data fetching goes through hooks in `good-partner/src/hooks/`; screens do not call clients.
- File names are kebab-case. Imports use `@/`.
- Commits: `fix(scope): …` / `feat(scope): …`, ending with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Work in a worktree at `.claude/worktrees/<name>` (copy `node_modules`, `.env.local`, `expo-env.d.ts` into it).

## Review Focus

Conditions the request implies but no check exercises, most likely first. Each is pinned by a named step in its owning task.

1. **A retake finished with the note skipped** must leave the note sealed at first onboarding in place, not null it. (Task 2, Steps 3–4: a check.)
2. **Sign out after leaving a retake halfway**: the next person on the device starts onboarding at welcome with no saved answers. (Task 2, Step 12.)
3. **Rapid back/forward during a pan, a cut, and Reduce Motion**: no step is ever left invisible by the first-frame gate. (Task 6, Step 6.)
4. **A press on "Mark day 1 done" while Today's blocks are still rising**: the blocks land at once and the stamp starts from the card at rest. (Task 4, Step 9.)
5. **A short screen or large text on Today**: the button, now under the card, is reachable by scrolling and clears the tab bar. (Task 3, Step 4.)

---

### Task 1: Profile shows the scores after onboarding (item 8)

**Files:**
- Modify: `good-partner/src/components/onboarding/wizard.tsx:275-284` (the `Promise.all` in `handleComplete`)
- Modify: `docs/release-smoke-checklist.md`

**Interfaces:**
- Consumes: `profileRowQueryKey(userId: string | undefined)` from `@/utils/supabase/api/profile`.
- Produces: nothing new.

- [ ] **Step 1: Reproduce.** With a fresh account, go through onboarding to Today, open the Profile tab. Expected before the fix: the "Take the quiz" empty state instead of the scores.

- [ ] **Step 2: Invalidate the profile row with the other two.** In `handleComplete`, add `queryClient.invalidateQueries({ queryKey: profileRowQueryKey(userId) })` to the awaited `Promise.all`, beside `userProgressQueryKey` and `latestProgramQueryKey`. Extend the comment above it: the row was cached with null scores on the account step, before the answers were saved.

- [ ] **Step 3: Verify.** Repeat Step 1. Expected: Profile draws the six scores and the stat tiles; no "Take the quiz". Also Today's day-1 card shows its living-situation swap note when one applies (it reads the same row).

- [ ] **Step 4: Add the case to the manual pass.** In `docs/release-smoke-checklist.md`, under the onboarding section, add: "After the commit, open Profile: the scores are there, not 'Take the quiz'."

- [ ] **Step 5: Lint, typecheck, commit.**

```bash
cd good-partner && npm run typecheck && npm run lint
git add src/components/onboarding/wizard.tsx ../docs/release-smoke-checklist.md
git commit -m "fix(profile): refetch the profile row when onboarding completes"
```

---

### Task 2: A quiz retake can be left, and ends where it should (item 9)

**Files:**
- Modify: `good-partner/src/components/onboarding/flatten-steps.ts`
- Test: `good-partner/src/components/onboarding/flatten-steps.check.mjs`
- Modify: `good-partner/src/utils/onboarding/note.ts`
- Test: `good-partner/src/utils/onboarding/note.check.mjs`
- Modify: `good-partner/src/utils/supabase/api/onboarding.ts:38-60` (`saveOnboardingResults`)
- Modify: `good-partner/src/components/onboarding/wizard.tsx` (props, `steps`, hydration)
- Modify: `good-partner/src/components/scenes/onboarding-scene.tsx` (`useOnboardingHud`, `useOnboardingScene`)
- Modify: `good-partner/src/app/index.tsx` (`AppStage`, `AppShell`)
- Modify: `good-partner/src/components/onboarding/steps/results-step.tsx:192-208` (the scores' footer label)
- Modify: `docs/flows.md`, `docs/release-smoke-checklist.md`

**Interfaces:**
- Produces:
  - `retakeSteps(steps: FlatStep[], hasProgram: boolean): FlatStep[]` in `flatten-steps.ts`.
  - `noteWrite(fields: ReturnType<typeof noteFields>): Partial<ReturnType<typeof noteFields>>` in `utils/onboarding/note.ts`.
  - `Wizard` prop `retake?: { hasProgram: boolean }`, replacing `startAtFirstQuestion?: boolean`.
  - `useOnboardingScene` props: `retake?: { run: number; hasProgram: boolean } | null` replacing `restart?: number`, and `onExit?: () => void`.
  - `useOnboardingHud(controller, dimensions, onExit?: () => void)`.
  - `AppStageProps.onExitQuiz: () => void`.
- Consumes: `useLatestProgram()` from `@/hooks/use-user-progress`; `clearOnboardingState(db)` from `@/utils/sqlite/onboarding`; `chrome.closeCta`, `chrome.continueCta`.

- [ ] **Step 1: Write the failing check for the retake's step list.** Append to `flatten-steps.check.mjs`, adding `retakeSteps` to its import from `./flatten-steps.ts`:

```js
const retakeFlow = [
  { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' },
  { _type: 'quizStep', _key: 'q1', title: 'q1', questions: [{ key: 'a' }, { key: 'b' }] },
  { _type: 'resultsStep', _key: 'r', title: 'Results', programCards: [] },
  { _type: 'programOverviewStep', _key: 'o', title: 'Overview' },
  { _type: 'accountCreationStep', _key: 'acc', title: 'Account' },
  { _type: 'paywallStep', _key: 'trial', title: 'Trial' },
  { _type: 'bridgeStep', _key: 'bridge', title: 'Bridge' },
]
const retakeIds = (hasProgram) =>
  retakeSteps(flattenSteps(retakeFlow, true), hasProgram).map(getStepId)

test('a retake with no program keeps the flow but drops the trial promise', () => {
  assert.deepEqual(retakeIds(false), ['w', 'q1:a', 'q1:b', 'r:scores', 'r:program', 'o', 'acc', 'bridge'])
})

test('a retake with a program ends on the scores: no second pick, no second commit', () => {
  assert.deepEqual(retakeIds(true), ['w', 'q1:a', 'q1:b', 'r:scores'])
})

test('a retake with a program and no results step only drops the trial', () => {
  const flat = flattenSteps(retakeFlow.filter((s) => s._type !== 'resultsStep'), true)
  assert.deepEqual(retakeSteps(flat, true).map(getStepId), ['w', 'q1:a', 'q1:b', 'o', 'acc', 'bridge'])
})
```

- [ ] **Step 2: Run it, see it fail, implement, see it pass.**

Run: `cd good-partner && node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/flatten-steps.check.mjs`
Expected first: FAIL, `retakeSteps` is not exported. Then implement `retakeSteps` in `flatten-steps.ts`: drop every `paywallStep`; when `hasProgram`, keep nothing after the `resultsStep` whose `part` is `scores`. Welcome stays in the list (the wizard's `minStep` already steps over it for a session). Expected after: PASS.

- [ ] **Step 3: Write the failing check for the note write.** Append to `note.check.mjs`, importing `noteWrite`:

```js
test('a skipped note writes nothing, so a retake never clears the note already sealed', () => {
  assert.deepEqual(noteWrite({ onboarding_note: null, onboarding_note_at: null }), {})
})

test('a written note writes both fields', () => {
  const fields = { onboarding_note: 'Be here.', onboarding_note_at: '2026-11-27T10:00:00.000Z' }
  assert.deepEqual(noteWrite(fields), fields)
})
```

- [ ] **Step 4: Implement `noteWrite` and use it.** `noteWrite` returns `{}` when `fields.onboarding_note === null`, else `fields`. In `saveOnboardingResults`, replace `...results.note` with `...noteWrite(results.note)`. Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/onboarding/note.check.mjs`. Expected: PASS.

- [ ] **Step 5: The wizard takes `retake`.** In `wizard.tsx`: replace the `startAtFirstQuestion` prop with `retake?: { hasProgram: boolean }`; build `steps` as `retakeSteps(flattenSteps(...), retake.hasProgram)` when `retake` is set; hydration starts on the first question when `retake` is set (the existing `startAtFirstQuestion` branch). Nothing else changes: running off the end of the shortened list already calls `handleComplete`, and `saveOnboardingAnswers` already writes the scores alone when there is no `selectedProgram`.

- [ ] **Step 6: The scores' button says "Continue" when the scores are the last screen.** In `results-step.tsx`, take `isLast` from the props and make the scores' footer label `isLast ? chrome.continueCta : (results.seeProgramCta || r.seeProgramCta)`.

- [ ] **Step 7: The HUD draws the close icon.** In `useOnboardingHud`, when `onExit` is passed and the step is a paper step (the existing `step && !step.night` row): after the back icon and the tray, a `<View className="flex-1" />` spacer and `<IconButton name="x" accessibilityLabel={chrome.closeCta} />`. Its press follows the row's other presses: `if (!live()) return; controller.snap(); onExit()`.

- [ ] **Step 8: Android's back leaves a retake when there is nothing to go back to.** In the same hook's `BackHandler` effect: subscribe when `onWizard && (showBack || onExit)`; the handler runs `back()` when `showBack`, else `onExit()`, under the same `acceptsPress` guard.

- [ ] **Step 9: The scene clears the saved answers on exit.** In `useOnboardingScene`: read the database with `useSQLiteContext()`, and pass `useOnboardingHud` an exit that calls `clearOnboardingState(db)` (errors swallowed, as `useOnboardingState.clearState` does) and then `onExit()`. Pass `retake` to `<Wizard key={retake?.run ?? 0} retake={retake ? { hasProgram: retake.hasProgram } : undefined} />`. Without `onExit`, no exit is passed and no icon is drawn (first-run onboarding, the capture gallery).

- [ ] **Step 10: `AppStage` owns the retake.** In `index.tsx`:
  - Keep `quizRun` as the wizard's key counter. Add `const [retake, setRetake] = useState<{ hasProgram: boolean; from: 'today' | 'profile' } | null>(null)` and `const latest = useLatestProgram()`.
  - `onFinishQuiz`: `setRetake({ hasProgram: latest.data != null, from: controller.region === 'profile' ? 'profile' : 'today' })`, bump `quizRun`, `onRetakeQuiz()`, `controller.go('wizard')`.
  - Exit (passed as `onExit` only while `retake` is set): `controller.go(retake.from)`, `setRetake(null)`, `onExitQuiz()`, all in the one handler so the scene and the region change in one render.
  - `onComplete`: call `onOnboardingComplete()`; when `retake?.hasProgram`, `controller.go(retake.from)`; otherwise the existing move to Today. Then `setRetake(null)`.
  - Pass the scene `retake={retake ? { run: quizRun, hasProgram: retake.hasProgram } : null}`.
  - `AppShell`: `onExitQuiz={() => setRetakingQuiz(false)}`.

  Setting `retake` back to null matters: left set, the next onboarding on the device after a sign-out would mount as a retake.

- [ ] **Step 11: Typecheck, lint, check.**

Run: `cd good-partner && npm run typecheck && npm run lint && npm run check`
Expected: all pass, zero warnings.

- [ ] **Step 12: Verify on the simulator.** Each line is a pass/fail:
  1. Onboarded, with a program, scores nulled (`update profiles set dimension_scores = null where id = '<id>'` on the local stack, then relaunch): Profile → "Take the quiz" opens the first question with a × at the top right. × returns to **Profile**. Android: hardware back on the first question does the same.
  2. Same account, take the quiz to the scores: the button reads "Continue"; it returns to Profile, which now shows the scores. The active program and its day are unchanged. No "first week free" screen, no program pick, no commit.
  3. Same account, seal a note at first onboarding, retake and skip the note: `select onboarding_note from profiles` still returns the first note.
  4. Onboarded with no program (`delete from user_programs where user_id = '<id>'`, relaunch): Today → "Finish the quiz" → × returns to **Today**. Taken to the end: program pick, then the commit screen with no "first week free" screen between, then Today with day 1.
  5. Start a retake, answer two questions, ×, sign out: the next onboarding opens on welcome with no answers filled in.
  6. First-run onboarding (signed out): no × anywhere; the flow is unchanged, trial screen included.

- [ ] **Step 13: Docs.** In `docs/flows.md` under flow 2, add a short paragraph: what a retake is, who can reach it, that it drops the trial screen and ends on the scores for a player with a program, that × and Android's back leave it, and that `flatten-steps.check.mjs` and `note.check.mjs` guard it. Add cases 1, 2, 4 and 5 above to `docs/release-smoke-checklist.md`.

- [ ] **Step 14: Commit.**

```bash
git add good-partner/src docs/flows.md docs/release-smoke-checklist.md
git commit -m "fix(onboarding): a quiz retake can be left and ends on the scores"
```

---

### Task 3: Today's button sits under the card (item 2)

**Files:**
- Modify: `good-partner/src/components/scenes/home/today-region.tsx:481-589` (`TodayActive`), `:620-649` (`TodayCta`'s comment)
- Modify: `good-partner/src/components/onboarding/screen-shell.tsx:41-47` (the `footer` prop's comment)

**Interfaces:**
- Consumes: `TodayCta` (unchanged signature), `today.footer`, `today.notice`.
- Produces: nothing new. `ScreenShell`'s `footer` prop stays, for the other Today states.

- [ ] **Step 1: Move the button into the content.** In `TodayActive`, drop the `footer` prop from its `ScreenShell`. After the card and before `ShuffleButton`, render the button when `today.footer` is set, inside `<View className="gap-[12px]">` so the notice and the button keep the 12 between them that the footer slot gave them.

- [ ] **Step 2: Update the two comments.** `TodayCta`: on the open day it sits in the content under the card and scrolls with it; the other states pin it under the scroll area. `ScreenShell`'s `footer`: "a Today state's one button" rather than "Today's one button".

- [ ] **Step 3: Typecheck and lint.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

- [ ] **Step 4: Verify on the simulator.**
  1. Today, open day: order is masthead, card, "Mark as done", Shuffle. The button is 24 below the card, not at the bottom of the screen.
  2. iPhone SE size, and again at the largest Dynamic Type: scroll to the bottom. The button and Shuffle are both reachable and clear the tab bar.
  3. Press "Mark as done": the stamp plays from the card and Today turns to its done state as before.
  4. Force a failed write (airplane mode): the notice appears above the button, under the card.
  5. Today's error, no-program and program-complete states: their button is still pinned above the tab bar.
  6. Switch Today ↔ Profile on a scrolled Today: the scroll position holds.

- [ ] **Step 5: Commit.**

```bash
git add good-partner/src/components/scenes/home/today-region.tsx good-partner/src/components/onboarding/screen-shell.tsx
git commit -m "fix(today): the day's button sits under the card, not pinned to the layout"
```

---

### Task 4: Today arrives fresh from onboarding (item 7)

**Files:**
- Modify: `good-partner/src/app/index.tsx`
- Delete: `good-partner/src/components/scenes/hand-off.tsx`
- Modify: `good-partner/src/components/scenes/home-scene.tsx`
- Modify: `good-partner/src/components/scenes/home/today-region.tsx`
- Modify: `good-partner/src/components/scenes/home/today-masthead.tsx`
- Modify: `good-partner/src/components/stage/stage.tsx:409-435` (`StageHud`), `:561-600` (the tab bar's rise)
- Modify: `good-partner/src/components/onboarding/steps/bridge-step.tsx` (the two `scope="bridge"` slots and the `card` copy)
- Modify: `good-partner/src/components/ui/week-track.tsx` (`tilesSlot`)
- Modify: `good-partner/src/constants/motion.ts:57`, `:204-208`
- Modify: `good-partner/src/components/onboarding/wizard.tsx:256-274` (comments only)

**Interfaces:**
- Produces:
  - `useHomeScene` prop `fresh?: boolean`: Today is arriving from onboarding.
  - `TodayRegion` prop `fresh?: boolean`.
  - `TodayMasthead` prop `arrive?: boolean`: its header row and its children each rise.
  - `StageHud.tabsArrive?: boolean`: the tab bar rises as it appears even though the camera cut.
- Consumes: `Rise`, `RiseSettled` from `@/components/animation`; `Motion.table.tabRiseAt`.
- Removes: `HandOff`, `HANDOFF`, `Motion.camera.handoff`, `Motion.table.carry.card`, `Motion.table.carry.track`, `WeekTrack`'s `tilesSlot`, the `bridge` and `today` carry scopes.

- [ ] **Step 1: The hand-off is a cut, and it marks Today fresh.** In `AppStage`:
  - Add `const [fresh, setFresh] = useState(false)`.
  - Render-phase latch (the repo's pattern): with `const handingOff = scene === 'home' && onWizard`, set `fresh` true when `handingOff && !fresh`; set it false when `fresh && !handingOff && controller.region !== 'today'`.
  - The layout effect's first branch becomes `controller.go('today')` (a cut).
  - In `onComplete`, the move to Today (the branch that is not a retake with a program) keeps its `controller.destination.get() !== 'today'` guard and becomes `setFresh(true); controller.go('today')` inside it. On a first onboarding the profile refresh has usually cut to Today already; the wizard is unmounted by then and its `handleComplete` finishes in the background, so this handler must stay safe to run after the cut.
  - Remove `HANDOFF`, the `HandOff` import and `<HandOff />`. Pass `fresh` to `useHomeScene`.
  - Rewrite the two comments that describe the hand-off pan and the carried card.

- [ ] **Step 2: Delete `hand-off.tsx`.**

- [ ] **Step 3: The home scene passes it on.** `useHomeScene` takes `fresh` and passes it to `<TodayRegion fresh={fresh} />`, and adds `tabsArrive: fresh` to the HUD it returns in its last branch (the one with the tab bar).

- [ ] **Step 4: The tab bar rises on a fresh arrival.** In `Stage`, accept `tabsArrive = false`. In the layout effect's "tabs have just appeared" branch, the rise condition `moving && !reduceMotion` becomes `(moving || tabsArrive) && !reduceMotion`; add `tabsArrive` to the effect's dependencies. Document the field on `StageHud`.

- [ ] **Step 5: Today's blocks rise in order.** In `today-region.tsx`, thread `fresh` from `TodayRegion` through `TodayBody` to `TodayActive`. In `TodayActive`, wrap the `ScreenShell`'s children in `<RiseSettled settled={!fresh}>` and give the blocks their places:

| Block | Wrapper |
| --- | --- |
| Masthead header row (numeral, streak) | `Rise index={0}` (inside `TodayMasthead`, `arrive`) |
| Week track | `Rise index={1}` (inside `TodayMasthead`, `arrive`) |
| The card (`StampedCard`) | `Rise index={2}` |
| The button group from Task 3 | `Rise index={3}` |
| `ShuffleButton` | `Rise index={4}` |

  `Rise` reads `RiseSettled` once at mount, so every other mount of `TodayActive` (a new day, a tab return, a relaunch) is in place with no motion. `TodayMasthead` wraps only when `arrive` is true; pass `arrive` from `TodayActive` alone.

- [ ] **Step 6: Remove the carry's two ends.** `today-region.tsx`: remove both `CarrySlot scope="today"` wrappers and the `tilesSlot` prop, and the `CarrySlot` import if unused. `bridge-step.tsx`: remove both `CarrySlot scope="bridge"` wrappers, the `tilesSlot` prop and the `card` constant that existed only as the flying copy (keep the visible `DealtCard`, its `flipped` state and `PROGRAM_SLOT` on the deck, which the shelve still uses). `week-track.tsx`: remove the `tilesSlot` prop and its use.

- [ ] **Step 7: Remove the unused numbers.** In `motion.ts` delete `camera.handoff` and `table.carry.card` / `table.carry.track` (keep `carry.tokens` and `tabRiseAt`), and fix the block comment above `carry` that describes the bridge-to-Today flight. Then:

Run: `cd good-partner && rtk proxy grep -rn "handoff\|carry\.card\|carry\.track\|tilesSlot\|HandOff" src`
Expected: no matches. Fix any `.check.mjs` or dev spike that still reads them.

- [ ] **Step 8: Update the wizard's comments.** In `handleComplete`, the comments that say `refreshProfile` "starts the hand-off pan" and that Today needs "a slot to be carried to": Today is cut to and arrives fresh; the awaited invalidations are still what make it its first-run self on the first frame. No code change.

- [ ] **Step 9: Typecheck, lint, check, then verify on the simulator.**

Run: `cd good-partner && npm run typecheck && npm run lint && npm run check`
Expected: pass, zero warnings.

  1. Commit on the bridge: the bridge is gone at once; Today's masthead, track, card, button and Shuffle rise in that order, then the tab bar rises. Nothing flies across the screen. No skeleton, no blank frame.
  2. Press "Mark day 1 done" during the first 300 ms: every block lands at once and the stamp starts from the card at rest.
  3. Reduce Motion on: Today fades in with no travel; the tab bar is simply there.
  4. Kill and relaunch on day 1: Today is in place, no rise.
  5. Today → Profile → Today: no rise.
  6. Sign in on welcome to an account that finished onboarding elsewhere: Today arrives with the same rise.
  7. Day 2's first open still deals its card from the deck.

- [ ] **Step 10: Commit.**

```bash
git add -A good-partner/src
git commit -m "feat(today): Today arrives fresh from onboarding, its blocks rising in order"
```

---

### Task 5: Preview is a plain pan (item 3)

**Files:**
- Modify: `good-partner/src/components/onboarding/wizard.tsx:549-572` (delete the Preview effect)
- Modify: `good-partner/src/components/stage/carry.tsx` (remove `morph`)
- Modify: `good-partner/src/components/onboarding/steps/program-overview-step.tsx:128-135`, `:181` (comments)
- Modify: `good-partner/src/components/program/program-offer.tsx` (comment on `ProgramHero`, if it mentions the glide)

**Interfaces:**
- Removes: `CarrySpec.morph` and the flight's `morph` field in `carry.tsx`, with `MORPH_BY` and the two animated styles that read it.

- [ ] **Step 1: Delete the Preview carry.** Remove the whole `useEffect` in `wizard.tsx` whose comment begins "Preview (results.program → the overview)". The move is already a `pan` and the overview draws its own `ProgramHero`.

- [ ] **Step 2: Remove `morph` from the carry layer.** It has no other caller (`rtk proxy grep -rn "morph" src` lists only `carry.tsx`, `wizard.tsx` and a comment in `program-overview-step.tsx`). Delete the option from the spec type, the flight type, where the spec is copied onto the flight, and from the flight's renderer, so the scale transforms are unconditional again.

- [ ] **Step 3: Update the comments** that say the card "glides up into" the overview or "arrives carried from the results": it arrives with the pan.

- [ ] **Step 4: Typecheck, lint, then verify on the simulator.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

  1. Results → Preview on the best match: the screen pans; the program card leaves with the results screen and the overview arrives with its own header card. Nothing travels on its own.
  2. Back from the overview: a plain pan, as before.
  3. Preview on the "Or start with" program: same.
  4. "Choose this program" still shelves the card into the corner deck, and back brings it out.
  5. Scores ↔ program: the two tokens still travel with the pan.

- [ ] **Step 5: Commit.**

```bash
git add good-partner/src
git commit -m "fix(onboarding): Preview pans to the overview; the program card stays put"
```

---

### Task 6: No flash between the trial and the bridge (item 4)

**Files:**
- Modify: `good-partner/src/components/onboarding/step-motion.tsx` (`StepMotion`, `StepLayer`)
- Modify: `good-partner/src/components/onboarding/wizard.tsx` (the clock's reset, both `motion` objects)
- Modify: `good-partner/src/components/onboarding/screen-shell.tsx:103-108` (`moving`)

**Interfaces:**
- Produces: `StepMotion.clock?: { run: number; armed: SharedValue<number> }`: the move this step belongs to, and the move the clock `t` was last reset for. Absent (the check-in, the gallery): no gate.

- [ ] **Step 1: Confirm cause (a).** Temporarily, in `StepLayer`, log the clock at first render for an incoming layer: `useState(() => { if (role === "in") console.log("[step-in]", scope, move, t.get()); })`. Go trial → bridge → back → forward. Expected if the stale clock is the cause: a non-zero value (560 after a pan) on each move. Note what it printed in the commit message, then remove the log.

- [ ] **Step 2: Confirm cause (b).** On the bridge, scroll down to the board, then press back. Expected before the fix: the bridge's upper content is drawn over the back icon's row while it pans away.

- [ ] **Step 3: Tag the clock with its move.** In the wizard: `const armed = useSharedValue(0)`. In the layout effect that resets the clock per move, after `clip.t.set(0)` add `armed.set(run)`. Pass `clock: { run, armed }` in both `motion` objects (outgoing and incoming).

- [ ] **Step 4: The incoming layer stays unseen until its clock is its own.** In `StepLayer`'s animated style, before any pose: `if (role === "in" && clock && clock.armed.get() !== clock.run) return { opacity: 0, transform: <the rest transform> }`. This holds for the initial style computed during render (where `armed` still holds the previous run) and on the UI thread until the reset has arrived. Only `role === "in"`; `rest` and `out` are never gated.

- [ ] **Step 5: A pan keeps its scroll views clipped.** In `ScreenShell`, `moving` becomes `flying || (!settled && !panning)` (`panning` is already computed just above). Update the comment: a pan moves whole steps and nothing leaves a scroll view in one; the clip only opens for a card's own move and a deal.

- [ ] **Step 6: Typecheck, lint, then verify on the simulator.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

  1. Trial ↔ bridge, ten times each way, with the dev time scale slowed: no frame shows the incoming screen at rest, and nothing is drawn over the top row.
  2. Bridge scrolled to the board, then back: its content is cut off at the top row's edge as it pans away.
  3. Press back and forward as fast as possible mid-pan: every screen ends up visible; none stays blank.
  4. Resume the app on the bridge (a cut): visible at once.
  5. Reduce Motion on: each step fades in; none stays blank.
  6. Quiz cards still rise and lift without being clipped at the scroll view's edge; the bridge still deals day 1 from the deck in the corner.
  7. Account ↔ trial and scores ↔ program pans: no flash either.

- [ ] **Step 7: Commit.**

```bash
git add good-partner/src/components/onboarding
git commit -m "fix(onboarding): no flash of the incoming step; a pan keeps its scroll clipped"
```

---

### Task 7: The tuck becomes the slide (item 1)

**Files:**
- Modify: `good-partner/src/constants/motion-rounds.ts:16-42` (`TURN`)
- Modify: `good-partner/src/components/onboarding/step-transition.ts` (`TurnShape`, `TurnPose`, `turnPose`; delete `peekPose`)
- Test: `good-partner/src/components/onboarding/step-transition.check.mjs:128-168`, `:209`
- Modify: `good-partner/src/components/onboarding/move-ms.ts:19-21`
- Modify: `good-partner/src/components/table/question-card.tsx`
- Modify: `good-partner/src/components/onboarding/steps/quiz-step.tsx:369-371`

**Interfaces:**
- Consumes: the first-frame gate from Task 6 (card 1 arriving from off screen must not be seen at rest first).
- Produces:

```ts
export type TurnShape = {
  /** Card 2 coming forward from its peek (`turn-in`). */
  inMs: number;
  /** Card 2 going back to its peek (`unturn-out`). */
  backOutMs: number;
  /** Card 1 leaving off the left edge: `ms` long, turned `rz`° by the end. */
  out: { ms: number; rz: number };
  /** Card 1 coming back in from the left. */
  back: { ms: number };
  /** The card behind's pose, in the front card's frame. */
  peek: { x: number; y: number; rz: number };
};
export type TurnPose = { x: number; y: number; rz: number };
export function turnPose(
  move: "turn-out" | "turn-in" | "unturn-out" | "unturn-in",
  t: number,
  s: TurnShape,
  ease: { in: Bezier; out: Bezier; inOut: Bezier },
  /** The screen's width: how far card 1 travels to be off it. */
  w: number,
): TurnPose
```

  and `TURN = { inMs: 240, backOutMs: 200, out: { ms: 220, rz: -4 }, back: { ms: 240 }, peek: { x: 7, y: 10, rz: 2.2 }, live: { turn: 120, draw: 385, rise: 200 } }`.

- [ ] **Step 1: Rewrite the checks first.** In `step-transition.check.mjs`, drop the `peekPose` import and replace the four tests at `:128-168` (the tuck, card 2, the untuck, the card behind) with:

```js
const W = 390

test('the slide: card 1 leaves one screen to the left in 220, turned -4 by the end', () => {
  assert.deepEqual(turnPose('turn-out', 0, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('turn-out', 220, TURN, E, W), { x: -390, y: 0, rz: -4 })
  const mid = turnPose('turn-out', 110, TURN, E, W)
  assert.ok(mid.x < 0 && mid.x > -390, 'on its way, never past either end')
})

test('card 2 comes forward from the peek in 240 and goes back to it in 200', () => {
  assert.deepEqual(turnPose('turn-in', 0, TURN, E, W), { x: 7, y: 10, rz: 2.2 })
  assert.deepEqual(turnPose('turn-in', 240, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('unturn-out', 0, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('unturn-out', 200, TURN, E, W), { x: 7, y: 10, rz: 2.2 })
})

test('back: card 1 comes in from one screen to the left in 240', () => {
  assert.deepEqual(turnPose('unturn-in', 0, TURN, E, W), { x: -390, y: 0, rz: -4 })
  assert.deepEqual(turnPose('unturn-in', 240, TURN, E, W), { x: 0, y: 0, rz: 0 })
})

test('the slide moves one way only: no card reverses mid-move', () => {
  for (const move of ['turn-out', 'unturn-in']) {
    let last = turnPose(move, 0, TURN, E, W).x
    for (let t = 10; t <= 240; t += 10) {
      const x = turnPose(move, t, TURN, E, W).x
      assert.ok(move === 'turn-out' ? x <= last : x >= last, `${move} at ${t}`)
      last = x
    }
  }
})
```

  And change the clip-length test at `:209` to expect `turnMs` 240 and `unturnMs` 240, keeping its Rise expectations.

- [ ] **Step 2: Run them and see them fail.**

Run: `cd good-partner && node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs`
Expected: FAIL on the four new tests and the clip lengths.

- [ ] **Step 3: Implement the pose.** `TURN` as above in `motion-rounds.ts`. In `step-transition.ts`: the new `TurnShape` and `TurnPose`; `turnPose` with `turn-out` on `ease.in` over `out.ms` (x from 0 to `-w`, rz from 0 to `out.rz`), `unturn-in` its reverse on `ease.out` over `back.ms`, and `turn-in` / `unturn-out` as they are now (peek to rest on `ease.out` over `inMs`; rest to peek on `ease.inOut` over `backOutMs`). Add `+ 0` to every returned number so a start pose is `0`, not `-0`, as the existing poses do. Delete `peekPose`. Keep the `"worklet"` directive. In `move-ms.ts`: `turnMs: Math.max(TURN.out.ms, TURN.inMs)`, `unturnMs: Math.max(TURN.backOutMs, TURN.back.ms)`.

- [ ] **Step 4: Run the checks and see them pass.**

Run: `cd good-partner && npm run check`
Expected: PASS, all files.

- [ ] **Step 5: The card draws it.** In `question-card.tsx`: read the width with `useWindowDimensions()` and pass it to `turnPose`; the turn branch of `pose` becomes `{ ...REST, x: p.x, y: p.y, rz: p.rz }`; `peekStyle` is the static peek pose (remove the `peekPose` call and import); remove `contentStyle` and its two uses, keeping the `gap-[20px]` wrapper around the children as a plain `View`. `peekShown` stays as it is: card 1's blank peek is hidden while card 1 moves, because card 2 itself is there.

- [ ] **Step 6: Card 2 has nothing behind it.** In `quiz-step.tsx`, `peek` becomes `round !== undefined && round.card < round.of - 1`: only a card with one still to come shows the card behind. Fix the comment above it.

- [ ] **Step 7: Rename the idea in the comments.** Every comment that describes the tuck as current behaviour, in `step-transition.ts` (header and `turnPose`), `motion-rounds.ts`, `motion.ts:211`, `move-ms.ts`, `question-card.tsx` and `quiz-step.tsx`: card 1 slides off to the left, card 2 comes forward; back, card 1 comes in from the left. Leave `docs/design/ledge/onboarding-arrivals-lab.html` alone (a lab, not the app). If `docs/status.md` or `docs/design-system.md` lists the tuck as shipped, change the line.

- [ ] **Step 8: Typecheck, lint, then verify on the simulator.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

  1. Card 1 → card 2 in each of the six rounds: card 1 slides off left in one motion; card 2 settles forward under it. No fade, no pop, no change of size mid-move.
  2. Back from card 2: card 1 comes in from the left over card 2; its answer is still selected.
  3. Card 1 shows a card behind it; card 2 does not. Pips read 1 of 2, then 2 of 2.
  4. Tap an option on card 2 in the first 100 ms: the move snaps and nothing is picked; tap after 120 ms: it picks.
  5. With the dev time scale slowed: no frame shows card 1 at rest before it comes in from the left.
  6. Reduce Motion on: a cut, the incoming card fading in.
  7. A round's end still lifts the hand away and flies its token to the tray.

- [ ] **Step 9: Commit.**

```bash
git add good-partner/src docs
git commit -m "feat(onboarding): a round's cards slide; the tuck is gone"
```

---

### Task 8: The board has room to breathe (item 5)

**Files:**
- Modify: `good-partner/src/components/ui/board.tsx:95-101`, `:224`
- Modify: `good-partner/src/components/scenes/home/board-region.tsx:112-135`

**Interfaces:** none change.

- [ ] **Step 1: Space the weeks apart when they carry theme lines.** In `Board`, with `const roomy = lines !== undefined && weekLines !== undefined`:

| Gap | Now | With theme lines | Without |
| --- | --- | --- | --- |
| Between weeks (outer `View`) | 8 | 24 | 8 |
| Theme line to its tile row (per-week `View`) | 8 | 12 | 8 |
| The current week's chip to its outcome line (`WeekLine`, `gap-[2px]`) | 2 | 6 | n/a |

  The tile row's own gap (8) and the "W1" column (24) do not change, so the theme lines' `pl-[32px]` still lines up with the tiles. A board without theme lines (Today's program-complete masthead, the gallery) keeps its compact 8.

- [ ] **Step 2: Give the board region's sections more room.** In `BoardRegion`, wrap `<Board>` in `<View className="py-[8px]">`: with the shell's 24 that is 32 between the heading and the board, and 32 between the board and the diary.

- [ ] **Step 3: Check the celebrations' boards.**

Run: `cd good-partner && rtk proxy grep -rn -A8 "<Board" src/components/celebrations`
Expected: neither passes `weeks`, so their layout is unchanged. If one does, play that celebration in Step 5 and confirm its pop-up page still rises from the middle tile of its row.

- [ ] **Step 4: Typecheck and lint.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

- [ ] **Step 5: Verify on the simulator, with a screenshot of each.**
  1. The board mid-program (week 2 current): four distinct week groups, each a theme line over its five tiles; the current week's outcome reads as a line of its own under the chip.
  2. The same in dark mode and at the largest Dynamic Type: no line overlaps a tile row.
  3. iPhone SE size: the heading, all four weeks and the diary's label fit or scroll cleanly.
  4. The bridge step's board (same component): also spaced, and the commit button still clears it.
  5. A week celebration and the program finale end on the board as before.

  If any group still reads as cramped in the screenshots, raise the between-weeks gap to 32 and stop there.

- [ ] **Step 6: Commit.**

```bash
git add good-partner/src/components/ui/board.tsx good-partner/src/components/scenes/home/board-region.tsx
git commit -m "fix(board): room between the weeks and around the board"
```

---

### Task 9: A kept day in the week sheet is a check (item 6)

**Files:**
- Modify: `good-partner/src/components/ui/future-week-sheet.tsx:12-30` (`FutureCard`'s docs), `:47-55`, `:115-153` (`FaceUpCard`)

**Interfaces:** `FutureCard` keeps its shape; `title` is read only for `face: "today"`.

- [ ] **Step 1: Draw a kept card as a check alone.** In `FaceUpCard`, when `card.face === "kept"`: card stock with the `card-ledge` border as now, and in its centre one mint disc, 28 × 28, `bg-done-face dark:bg-done-face-dark`, holding `<Icon name="check" size={16} color={Families.done[scheme].on} />`. No dimension token, no title, no corner check. Its spoken label is `card.dayLabel` alone ("Day 3, kept"). Today's card is unchanged: token, title, lavender edge, spoken as day and title.

- [ ] **Step 2: Update the two doc comments** (`FutureCard.title`, the sheet's and `FaceUpCard`'s descriptions): a kept day shows a check; only today's card shows its title.

- [ ] **Step 3: Typecheck and lint.**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: pass, zero warnings.

- [ ] **Step 4: Verify on the simulator.**
  1. Board → the current week's chip on day 3: two cards with a mint check and nothing else, today's card with its token and title, two face down with token and minutes. All five the same height.
  2. On a day already kept: today's card shows the check too.
  3. A future week: five face-down cards, unchanged.
  4. Dark mode: the check reads on the card stock.
  5. VoiceOver: a kept card says "Day 1, kept".

- [ ] **Step 5: Commit.**

```bash
git add good-partner/src/components/ui/future-week-sheet.tsx
git commit -m "fix(board): a kept day in the week sheet is a check, not a title"
```

---

### Task 10: Docs and the full pass

**Files:**
- Modify: `docs/status.md` (the line at `:275` about the bridge-to-Today hand-off flight; add the nine fixes under the current phase)
- Modify: `docs/flows.md` (flow 4's "First-run Today" paragraph, if it still describes a carried card or a ruler that no longer exists)
- Modify: `docs/release-smoke-checklist.md` (anything that describes the hand-off pan, the tuck or the Preview glide)

- [ ] **Step 1: Bring the three docs in line** with Tasks 4, 5 and 7: the hand-off is a cut with a staggered arrival, Preview is a pan, a round's cards slide.

- [ ] **Step 2: Run everything offline.**

Run: `cd good-partner && npm run typecheck && npm run lint && npm run check`
Expected: all pass, zero warnings.

- [ ] **Step 3: One end-to-end device pass**, signed out to day 2: welcome → six rounds (the slide, twelve times) → note → scores → program → Preview → back → Choose → account → trial ↔ bridge (back and forward three times) → commit → Today rises → Profile shows scores → board → week sheet → mark day 1 done. Then run `npm run capture:ui` and look through the new screenshots for anything that moved unexpectedly.

- [ ] **Step 4: Commit.**

```bash
git add docs
git commit -m "docs: the slide, the fresh hand-off and the retake"
```

---

## Not in this plan

- The `onboarding_started` / `onboarding_completed` analytics events also fire for a retake. They are not split here.
- Today's error, no-program and program-complete buttons stay pinned under the scroll area.
- The week sheet's card for today keeps its title at 11pt in a narrow card.
