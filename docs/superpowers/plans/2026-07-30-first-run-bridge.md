# The First-Run Bridge — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Design:** `docs/superpowers/specs/2026-07-30-first-run-bridge-design.md` — read it first.

**Goal:** Carry one thread — *your lowest score → this program → this action → this mark* — across the seam from onboarding into the daily loop, using the ruler as the thread, and teach the ruler by letting the user watch it get made.

**Architecture:** A new `bridgeStep` onboarding step type, authored in Sanity and placed **last** in the flow, so its CTA is the press that fires `Wizard.handleComplete()` and writes the enrollment row. It shows the ruler *blank* (`currentStep={0}`, `accentToken="contentMuted"`). Today then detects first run from `progress.completedActions === 0` and draws the ruler with the already-built `reveal={{ kind: "all" }}` mode, staggering the masthead → ruler → action card → CTA. No new dependency, no new colour token, no new animation logic.

**Tech Stack:** React Native 0.85 / React 19, **Reanimated 4.3.1** (not 3), NativeWind 5, `expo-haptics` (installed), Sanity Studio v5, Node's built-in `--test` runner for the one check.

## Global Constraints

Every task's requirements implicitly include this section.

- **App commands run from `good-partner/`; Studio commands from `studio-gp/`.** There is no workspace tooling.
- **TypeScript strict mode.** `npm run typecheck` and `npm run lint` must both stay at **zero errors and zero warnings**.
- **File naming is kebab-case** (`bridge-step.tsx`, `weakest.ts`).
- **Path aliases:** `@/*` → `good-partner/src/*`. No deep relative imports across directories; sibling imports within a directory are fine.
- **A module under `*.check.mjs` may only import `@/…` paths as `import type`.** Node cannot resolve the alias; type imports are erased before resolution.
- **Checks are picked up by a glob** (`src/**/*.check.mjs`). No registration step.
- **Styling is NativeWind with semantic tokens that have dark variants** — `bg-canvas dark:bg-canvas-dark`. Inline styles only where NativeWind cannot go.
- **No new colour tokens and no raw hex.** `theme/tokens.check.mjs` asserts every hex in `Colors` against `global.css` and will fail you.
- **No new dependencies.** Everything needed is installed.
- **Three type roles only** — `font-editorial` / `font-gabarito` / `font-space-mono`, via `ThemedText` variants. Do not add a variant.
- **All user-facing copy comes from Sanity with a fallback in `src/constants/copy.ts`.** Never hardcode a string in a screen.
- **React rules are lint-enforced** (React Compiler is on). Call every hook before any early return, and never resolve a component into a render-scoped variable.
- **Commit messages** end with:
  ```
  Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
  ```

**On testing:** this repo has **no test framework and adding one is a deliberate non-goal.** Only Task 1 has a real red/green cycle, because only Task 1 is pure logic. Every other task is verified by `npm run typecheck && npm run lint && npm run check` plus a named device observation. Do not add `jest-expo`, do not write assertions against React components.

**Dependency order:** Task 1 and Task 2 are independent and can run in parallel. Task 3 needs Task 2. Task 4 needs Tasks 1 and 3. Task 5 is independent. Task 6 needs Task 3. Task 7 needs Tasks 2 and 4.

---

### Task 1: Extract `weakestTwo`

The bridge's entire copy hangs on which dimension is lowest. That logic is currently a private function inside `results-step.tsx`; a second implementation in the bridge could disagree with the results screen about the very sentence the bridge exists to say. Pure, so it gets the full red/green cycle.

**Files:**
- Create: `good-partner/src/utils/scoring/weakest.ts`
- Create: `good-partner/src/utils/scoring/weakest.check.mjs`
- Modify: `good-partner/src/components/onboarding/steps/results-step.tsx`
- Read for context: `good-partner/src/utils/scoring/calculate-scores.ts`, `good-partner/src/utils/scoring/match-program.check.mjs`

**Interfaces:**
- Produces: `weakestTwo(scores, dimensions) → { id, name, score }[]`. Tasks 4 depends on this exact name and shape.
- Consumes: `AppDimension` from `@/utils/sanity/types/app-config` — **as `import type` only**, or the check cannot load the module.

- [ ] **Step 1: Write the failing check**

Create `good-partner/src/utils/scoring/weakest.check.mjs`:

```js
import assert from "node:assert/strict";
import { test } from "node:test";
import { weakestTwo } from "./weakest.ts";

const DIMENSIONS = [
  { id: "presence", name: "Presence" },
  { id: "expression", name: "Expression" },
  { id: "initiative", name: "Initiative" },
  { id: "resilience", name: "Resilience" },
];

test("returns the two lowest scores, weakest first", () => {
  const out = weakestTwo(
    { presence: 80, expression: 40, initiative: 90, resilience: 55 },
    DIMENSIONS,
  );
  assert.deepEqual(out.map((d) => d.id), ["expression", "resilience"]);
  assert.equal(out[0].name, "Expression");
  assert.equal(out[0].score, 40);
});

test("a dimension missing from the score map counts as 0, not dropped", () => {
  // A half-written profile must still name a weakest dimension — the bridge's
  // whole sentence is built on out[0].
  const out = weakestTwo({ presence: 80, expression: 40 }, DIMENSIONS);
  assert.equal(out.length, 2);
  assert.equal(out[0].score, 0);
  assert.ok(["initiative", "resilience"].includes(out[0].id));
});

test("ties break deterministically by config order", () => {
  const scores = { presence: 50, expression: 50, initiative: 50, resilience: 50 };
  const a = weakestTwo(scores, DIMENSIONS);
  const b = weakestTwo(scores, DIMENSIONS);
  assert.deepEqual(a.map((d) => d.id), b.map((d) => d.id));
  assert.deepEqual(a.map((d) => d.id), ["presence", "expression"]);
});

test("fewer than two dimensions returns what exists rather than throwing", () => {
  assert.equal(weakestTwo({ presence: 10 }, DIMENSIONS.slice(0, 1)).length, 1);
  assert.equal(weakestTwo({}, []).length, 0);
});
```

Run `npm run check` from `good-partner/` and confirm it **fails** because the module does not exist.

- [ ] **Step 2: Create the module**

Create `good-partner/src/utils/scoring/weakest.ts`. Move the body of `weakestTwo` verbatim out of `results-step.tsx`, plus the `nameOf` helper it depends on if that is cleaner. `Array.prototype.sort` is specified as stable, which is what makes the tie-break test hold — say so in a comment so nobody "fixes" it with a secondary sort key.

Run `npm run check` and confirm all four tests pass.

- [ ] **Step 3: Point the results step at it**

In `results-step.tsx`, delete the local `weakestTwo` and import it from `@/utils/scoring/weakest`. Leave `nameOf`, `matchReason`, `programLength` and `getScoreCopy` where they are — they are results-specific and moving them is scope creep.

**Verification:** `npm run typecheck && npm run lint && npm run check` all green. The results screen still names the same two dimensions.

---

### Task 2: Sanity schema — `bridgeStep` and the `firstRun` group

**Files:**
- Create: `studio-gp/schemaTypes/onboarding/bridgeStep.ts`
- Modify: `studio-gp/schemaTypes/onboarding/index.ts`
- Modify: `studio-gp/schemaTypes/onboarding/onboardingFlow.ts`
- Modify: `studio-gp/schemaTypes/pages/today/todayPage.ts`
- Read for context: `studio-gp/schemaTypes/onboarding/programOverviewStep.ts`, `studio-gp/schemaTypes/onboarding/controlsConfig.ts`

**Interfaces:**
- Produces: the `bridgeStep` document object and three `todayPage` fields. Task 3 mirrors these names exactly — any rename here must be made there.

- [ ] **Step 1: `bridgeStep.ts`**

Follow `programOverviewStep.ts` for structure (`defineType` / `defineField`, `controlsConfig` last, a `preview`).

| Field | Type | `initialValue` |
| --- | --- | --- |
| `contextLabel` | string | `Targeting {dimension}` |
| `title` | string | `One action a day. Starting now.` |
| `insight` | text (rows 3) | `{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.` |
| `actionEyebrow` | string | `Day 01` |
| `ctaLabel` | string | `Commit to day 1` |
| `controlsConfig` | `controlsConfig` | — |

Every field's `description` must list the tokens the app fills: `{dimension}`, `{score}`, `{program}`, `{days}`, `{weeks}`, `{minutes}`, `{action}`. An editor cannot discover these anywhere else.

Add a description on the type itself stating that **this step must be last in the flow** — the CTA completes onboarding, so a bridgeStep in the middle drops the user into the app mid-quiz. Task 7 adds the check that enforces it.

- [ ] **Step 2: Wire it in**

Export from `schemaTypes/onboarding/index.ts`, and add `{type: 'bridgeStep'}` to the `steps` array in `onboardingFlow.ts`.

- [ ] **Step 3: `todayPage` first-run fields**

Add a `firstRun` group to the `groups` array (after `action`), and three fields in it:

| Field | Type | `initialValue` | Description |
| --- | --- | --- | --- |
| `focusLabel` | string | `Primary focus · {dimension}` | Action eyebrow on day one only. Variable: `{dimension}` |
| `firstRunCta` | string | `Begin day 1` | Replaces the complete button's label on day one only |
| `firstRunCaption` | string | `Your first mark lands when you complete this.` | One line under the button on day one only |

- [ ] **Step 4: Deploy and author**

From `studio-gp/`: `npx sanity schema deploy`.

Then, in the Studio: add a **Bridge Step** as the **last** entry in the Onboarding Flow, fill the three `todayPage` first-run fields, and **publish both documents**. Nothing in Tasks 4–7 can be verified on device until this is done — the app reads the published dataset.

**Verification:** `npx sanity schema deploy` exits clean. The Studio shows Bridge Step in the flow's "Add item" menu and the Today Page has a First Run tab.

---

### Task 3: App-side types, GROQ and copy fallbacks

**Files:**
- Modify: `good-partner/src/utils/sanity/types/onboarding.ts`
- Modify: `good-partner/src/utils/sanity/queries/onboarding.ts`
- Modify: `good-partner/src/utils/sanity/types/pages.ts`
- Modify: `good-partner/src/utils/sanity/queries/pages.ts`
- Modify: `good-partner/src/constants/copy.ts`

**Interfaces:**
- Produces: `BridgeStep` in the `OnboardingStep` union; `focusLabel` / `firstRunCta` / `firstRunCaption` on `TodayPage`; `Copy.bridge` and `Copy.today.firstRun*`. Tasks 4 and 6 consume these.

- [ ] **Step 1: `BridgeStep` type**

```ts
export type BridgeStep = {
  _type: "bridgeStep";
  _key: string;
  contextLabel?: string;
  title: string;
  insight?: string;
  actionEyebrow?: string;
  ctaLabel?: string;
  controlsConfig?: ControlsConfig;
};
```

Add it to the `OnboardingStep` union. **This is the compile-time tripwire:** `STEP_REGISTRY` in `step-registry.tsx` is typed `Record<OnboardingStep['_type'], …>`, so `npm run typecheck` now fails until Task 4 registers the screen. That is intended — do not silence it with a cast.

- [ ] **Step 2: Project the fields**

In `onboardingFlow` GROQ, add a `// BridgeStep` section. `title` and `controlsConfig` are already projected for every step; add `contextLabel`, `insight`, `actionEyebrow`. **Do not add a second `ctaLabel`** — the projection already selects one for `paywallStep`, and GROQ will reject the duplicate key. The existing `ctaLabel` line covers the bridge.

In `todayPageQuery`, add `focusLabel`, `firstRunCta`, `firstRunCaption`. Add the same three optional fields to the `TodayPage` type.

- [ ] **Step 3: Fallbacks**

Add to `src/constants/copy.ts`, matching the surrounding structure:

```ts
bridge: {
  contextLabel: "Targeting {dimension}",
  title: "One action a day. Starting now.",
  insight:
    "{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.",
  actionEyebrow: "Day 01",
  ctaLabel: "Commit to day 1",
},
```

and inside the existing `today` object:

```ts
focusLabel: "Primary focus · {dimension}",
firstRunCta: "Begin day 1",
firstRunCaption: "Your first mark lands when you complete this.",
```

**Verification:** `npm run typecheck` fails *only* on the missing `bridgeStep` registry entry. `npm run lint` green.

---

### Task 4: The bridge screen

**Files:**
- Create: `good-partner/src/components/onboarding/steps/bridge-step.tsx`
- Modify: `good-partner/src/components/onboarding/step-registry.tsx`
- Read for context: `good-partner/src/components/onboarding/steps/program-overview-step.tsx` (the closest sibling), `good-partner/src/components/onboarding/screen-shell.tsx`, `good-partner/src/components/ui/action-card.tsx`, `good-partner/src/components/ui/ruler-progress.tsx`, `good-partner/src/utils/program/compute-day.ts`

**Interfaces:**
- Consumes: `StepScreenProps`; `weakestTwo` (Task 1); `Copy.bridge` (Task 3); `useAction`, `useAppConfig`, `haptics`, `fill`.

- [ ] **Step 1: Resolve the data**

`answers.selectedProgram` is the `Program` chosen on the results step. From it:

- `program.name` → `{program}`
- `program.weeks.length` → `{weeks}`; `× 5` → `{days}` (the app hardcodes five days per week — `enrollInProgram` does the same arithmetic)
- `program.weeks[0]?.actions?.[0]` → the first action id. **Strip the `action-` prefix** exactly as `computeCurrentDayInfo` does, then pass it to `useAction(id)`. Reuse the regex; do not hand-roll a second one.

`answers.dimensionScores` + the `dimensions` prop → `weakestTwo(...)[0]` gives `{dimension}` (its `name`) and `{score}`.

`action?.estimatedMinutes` → `{minutes}`; `action?.title` → `{action}`.

Every one of these is optional in practice. **Every hook must be called before any early return** (`if (step._type !== "bridgeStep") return null` comes *after* the hooks — see the comment in `program-overview-step.tsx`). If `selectedProgram` or `dimensionScores` is missing the screen must still render its title and a working CTA: this is the last thing between the user and the app, and it must never be the thing that traps them.

- [ ] **Step 2: Compose the screen**

`ScreenShell` with `onNext={handleCommit}`, `nextLabel={fill(ctaLabel, vars)}`, `nextLoading={committing}`, `controlsConfig={step.controlsConfig}`, `isFirst`/`isLast` passed through. Children, each in a `FadeIn` at `Motion.stagger.base * n`:

1. `contextLabel` — `ThemedText type="labelMono"`, `className="text-accent dark:text-accent-dark"`. Omit the block entirely if there is no weakest dimension.
2. `title` — `ThemedText type="displaySerif"`.
3. `RulerProgress currentStep={0} totalSteps={days} accentToken="contentMuted"` with `label` = a mono caption. **No `reveal` prop** — the bridge's ruler is deliberately static and unmarked; the draw belongs to Today.
4. `insight` — the accent-ruled aside: `<View className="gap-2 border-l-2 border-accent dark:border-accent-dark pl-4">` with a `labelMono` muted eyebrow and `bodySans` body. Copy this device from `program-overview-step.tsx`; do not invent a variant of it.
5. `ActionCard` with `eyebrow={actionEyebrow}`, `meta={<StatusBadge value={action.intensityLevel} styles={config.data?.badgeStyles} />}`, `title`, `body={action.description}`, `style={action.visualStyle}` — and **no `footer`**. The missing button is the point. Render nothing here if `action` has not resolved rather than a spinner; the screen must not flicker a loading state under a commit button.

- [ ] **Step 3: The commit**

```tsx
const handleCommit = useCallback(async () => {
  if (committing) return;
  haptics.press();
  setCommitting(true);
  try {
    await onComplete();
  } catch (e) {
    setCommitting(false);
    Alert.alert("Something went wrong", e instanceof Error ? e.message : "Please try again.");
  }
}, [committing, onComplete]);
```

`onComplete`, not `onNext`: `handleNext` fires `handleComplete()` unawaited, so the button would have nothing to wait on. `handleComplete` is already guarded by `completingRef`, so a double tap is a no-op — but only `handleNext`'s path wraps it in an `Alert`, which is why this one has its own. Do not clear `committing` on success: the wizard unmounts.

- [ ] **Step 4: Register it**

Add `bridgeStep: BridgeStepScreen` to `STEP_REGISTRY`. The Task 3 typecheck error clears.

**Verification:** `npm run typecheck && npm run lint` back to zero. On device, with the Bridge Step published last: it is the final onboarding screen; the ruler is blank with a grey `00`; the insight names the right dimension and score; the action card shows tomorrow's real action with no button; the CTA buzzes once, spins, and lands on Today.

---

### Task 5: Reduce motion in `FadeIn` and `SlideUp`

Independent of everything else, and a pre-existing gap: `use-reduce-motion.ts` landed in `0333988` but only `RulerTick` consumes it. Every onboarding screen animates regardless of the setting. Fixing it in `animation.tsx` fixes every consumer at once, which is smaller than gating the new screens individually.

**Files:**
- Modify: `good-partner/src/components/animation.tsx`

- [ ] **Step 1: Gate both wrappers**

Call `useReduceMotion()` in each. When it is on, resolve to the **same end state at duration 0 and distance 0** — the animation's outcome must never be skipped, only its travel. `use-reduce-motion.ts`'s own docstring says so.

The hook starts `false` and corrects on the first async read, so one frame may animate before it flips. That is documented and accepted; do not hold the tree behind an await.

**Verification:** `npm run typecheck && npm run lint` green. On device with Reduce Motion on, every onboarding screen and the bridge appear fully composed with no fade or slide, and nothing is missing.

---

### Task 6: First-run Today

**Files:**
- Modify: `good-partner/src/app/today.tsx`
- Read for context: `good-partner/src/components/ui/ruler-progress.tsx`, `good-partner/src/utils/program/reveal-schedule.ts`, `good-partner/src/utils/haptics.ts`

- [ ] **Step 1: Latch first-run**

```tsx
const [firstRun, setFirstRun] = useState<boolean | null>(null);
if (firstRun === null && progress) setFirstRun(progress.completedActions === 0);
```

Set-state-during-render is the same one-shot hydration pattern `wizard.tsx` uses, and it is why this is latched rather than derived inline: the completion mutation optimistically bumps `completedActions`, and an underived value would flip mid-sequence. `progress` is undefined while loading, so a `useState` initialiser would capture the wrong answer.

- [ ] **Step 2: One-shot reveal — the sharp edge**

```tsx
const [revealed, setRevealed] = useState(false);
// …
reveal={firstRun && !revealed ? { kind: "all" } : undefined}
onRevealSettled={firstRun && !revealed ? handleRevealSettled : undefined}
```

`handleRevealSettled` (a `useCallback`) fires `haptics.success()` and `setRevealed(true)`.

**This clearing is required, not tidiness.** `RulerTick`'s effect depends on `entry`, which `RulerProgress` rebuilds via `schedule.find(...)` on every render — its own comment concedes it. A celebration screen renders once and is dismissed; Today re-renders constantly, so a persistently-passed `reveal` would redraw the whole ruler on every render. Leave a `ponytail:` comment on the `revealed` state naming the ceiling (`RulerTick` re-animates on identity change; memoise entries by value if a second persistent caller ever appears).

- [ ] **Step 3: Stagger the entrance**

Wrap the masthead, the ruler, the action block and the CTA area in `FadeIn` with `delay={firstRun ? n : 0}`:

| Block | Delay when first run |
| --- | --- |
| masthead | `0` |
| ruler | `Motion.stagger.loose` (130) |
| action card | `480` |
| CTA + caption | `700` |

The ruler is still drawing under the action card as it rises — that overlap is what makes it read as one gesture rather than four queued ones. Do not chain these off `onRevealSettled`; fixed delays are what the rest of the app uses and a callback chain breaks the moment a fetch is slow.

Wrapping unconditionally means a normal Today also fades in over 250ms on mount. Today is a tab mounted once per launch, so this is a fade on app open, not on every visit — accepted deliberately rather than branching the JSX.

- [ ] **Step 4: First-run copy**

Three swaps, each falling back through `c?.<field> ?? Copy.today.<field>` like every other string on this screen:

- `ActionCard` `eyebrow` → `fill(focusLabel, { dimension })` when `firstRun`, where `dimension` resolves from `action.primaryDimensionTag` against `config.data?.dimensions`. If the tag has no matching config dimension, fall back to the normal `actionTitle` eyebrow — never render a raw id or `{dimension}` at the user.
- `Button` label → `firstRunCta` when `firstRun`.
- A `captionSans` muted line under the button when `firstRun`, from `firstRunCaption`.

All three are inside the existing `action ?` branch and must not leak into the `doneToday` or `isProgramComplete` branches.

**Verification:** `npm run typecheck && npm run lint && npm run check` green. On device on a fresh account: the ruler draws left to right with day one landing in the accent and a success haptic; the card rises while it is still drawing; the CTA reads "Begin day 1" with the caption under it. Complete day one → the celebration plays as before, and returning to Today shows normal copy with no redraw. Background and foreground the app a few times before completing: the ruler must not redraw on each return.

---

### Task 7: Content check and the device checklist

**Files:**
- Modify: `good-partner/scripts/content.check.mjs`
- Modify: `docs/release-smoke-checklist.md`
- Read for context: the existing assertions in `content.check.mjs`

- [ ] **Step 1: bridgeStep-is-last**

Against the published `onboardingFlow`, assert **at most one `bridgeStep`, and if one exists it is the last entry in `steps`.**

This is not tidiness. The bridge's CTA calls `onComplete()`, which completes onboarding from wherever the step sits — a bridgeStep dropped mid-flow drops the user into the tabs mid-quiz, with no error anywhere. It is exactly the class of content-authored silent break this tier exists for.

Follow the file's existing style: collect every failure and report them in one run, then exit 1. Do not throw on the first.

- [ ] **Step 2: Device checklist**

Add a first-run section to `docs/release-smoke-checklist.md`, next to the celebration entries: fresh account through onboarding → bridge is last, ruler blank, numeral grey, insight names the right dimension and score, action card has no button; commit buzzes and spins; Today draws its ticks with day one in the accent; CTA reads "Begin day 1"; complete day one and confirm Today returns to normal copy; repeat the whole pass with Reduce Motion on.

Note the accepted behaviour explicitly so it is not re-reported as a bug: **relaunching before completing day one replays the entrance.** First-run is derived from `completedActions === 0` and `current_day` only advances on completion, so this is at most once per launch until the first action is done.

**Verification:** `npm run check:content` passes with the bridgeStep published last, and **fails** when it is temporarily moved earlier in the Studio. Verify the failure — an assertion that has never been seen red is not an assertion.

---

## Self-review notes

- **The bridge is a step, not a modal**, which is what makes the commit tap honest: it is the press that writes `user_programs`. A modal over Today would have to reimplement resume, CMS ordering and transitions to say the same sentence less truthfully.
- **`{kind: "all"}` is reused, not written.** The program-complete reveal landed in `1a10d40` and is covered by `reveal-schedule.check.mjs`. First-run Today adds no animation logic — and it is the same gesture the user meets again on day twenty, which is the reason to reuse it rather than an accident.
- **One check, and it is the one that matters.** `weakestTwo` decides the sentence the entire bridge is built around. The animations are not automatically verifiable and are not going to be; the schedule behind them already has its own check.
- **Task 3 deliberately leaves the tree red** until Task 4 registers the screen. The `STEP_REGISTRY` `Record` type is the tripwire that guarantees a new step type cannot ship without a screen.
- **Two pre-existing gaps get fixed on the way past**, both because the new code would otherwise have to work around them: reduce motion in `FadeIn`/`SlideUp` (Task 5) and the reveal's re-fire on re-render (Task 6, Step 2). Neither is scope creep; both are the smallest correct fix at the point all callers route through.
