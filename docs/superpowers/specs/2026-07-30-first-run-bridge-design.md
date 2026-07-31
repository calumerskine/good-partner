# The First-Run Bridge

Date: 2026-07-30

## Problem

Onboarding ends with a network write and a state flip. `Wizard.handleComplete()`
saves the answers, enrolls the user in a program, marks the profile complete and
calls `onComplete()`; `AppShell` swaps `<Wizard>` for `<AppTabs>` and the Today
screen appears, fully drawn, mid-sentence.

Two things are lost in that cut.

**The why evaporates.** The results step tells the user their weakest dimension
and which program is built on it. The paywall and account steps then run, and by
the time Today appears the connection between "resilience, 62" and "phone-free
first ten minutes" is three screens back. Today never mentions it.

**The ruler arrives pre-drawn.** `RulerProgress` is the app's signature — one
tick per day, "which days you kept". On day one it renders twenty ticks with the
first in the accent, as a finished picture. The user has never seen the object
before and is given no reason to read it as *theirs*. It looks like chrome.

The app also has no first-run affordance at all: the CTA says "Mark as done" on
day one exactly as on day twenty.

**Context commit:** `1a10d40` (`feat(ruler): let the ruler reveal its marks`).

## Goal

Carry one thread — *your lowest score → this program → this action → this mark* —
across the seam from onboarding into the daily loop, using the ruler as the
thread, and teach the ruler by having the user watch it get made rather than by
explaining it.

Concretely:

- A **bridge step**, last in the onboarding flow, where the commitment is a real
  press: the tap that writes the enrollment row.
- A **first-run Today** that draws itself once, in an order that reads as a
  sentence.
- Both built from the components, tokens and motion primitives already in the
  repo. No new visual language, no new dependency.

## The idea

The bridge is the moment the ruler is handed over **blank**.

| Screen | The ruler | The numeral |
| --- | --- | --- |
| Results | six rules, each filled to a score — a measurement of the past | six figures |
| **Bridge** | **one rule, twenty unmade ticks** | **`00`, in muted ink** |
| Today, first run | that same rule, drawing itself left → right | `01`, **in the accent** |

The same object at three points. Nothing about it is explained; the user watches
it go from empty to holding one mark, and the numeral changing from grey to
indigo across the screen boundary is the entire lesson. Indigo is already
reserved system-wide for progress and status, so `00` being grey is not a style
choice — it is literally true. There is no progress yet.

This is the signature and it costs one existing prop (`accentToken`), because
`RulerProgress` with `currentStep={0}` already renders every tick as `future`.

## What the original brief asked for, and what replaces it

The brief's intent survives intact. Several of its mechanisms do not, because
they belong to a different design system or to a version of this codebase that
does not exist.

| Asked for | Replaced with | Why |
| --- | --- | --- |
| Bottom sheet over a blurred, scaled-down background | A full screen, the last page of the wizard | This system has no cards, no scrims and no drop shadows — "pages are ruled blocks, not stacks of cards". `expo-blur` is not installed. A sheet over a dimmed app is iOS chrome and would be the only one in the product. |
| `targetTrait` enum on `action` | Nothing — `action.primaryDimensionTag` already is it | Same six values, same purpose. A second field is a second thing to keep in sync. |
| `firstRunCopy` object on `action`, resolved via `actions[0]->` | Copy on the new `bridgeStep` and on `todayPage`, with `{token}` variables | **`program.weeks[].actions` is an array of plain strings, not references** (`compute-day.ts` strips an `action-` prefix and refetches). `actions[0]->` cannot resolve. And the copy is about the *moment*, not the action — on the action it would be 140 documents with an unwritten field. |
| Hardcoded `"PRIMARY FOCUS · RESILIENCE"` badge | `focusLabel: "Primary focus · {dimension}"` on `todayPage`, filled from `primaryDimensionTag` → `config.dimensions[].name` | A hand-typed dimension string per action is 140 chances to misspell one, and it would drift from the CMS's own dimension names. |
| Tick #1 scales 1.4× in accent purple when it lands | Nothing extra | The `grow` reveal already springs with `Motion.springBouncy` (damping 11 — "the overshoot is the point"). A second scale on the same mark is two animations fighting over one tick. |
| Single pulse ring expanding from the CTA | Nothing | Generic app juice. A looping ring under a button reads as *loading* in a paper system. The existing `Pulse` component is an infinite Moti loop and is the wrong tool anyway. The CTA is already the only filled ink shape on the screen. |
| `Haptics.impactAsync(Heavy)` on commit | `haptics.press()` (Medium) | Heavy-twice is `haptics.triumph`, reserved for finishing a whole program. Spending it on the commit flattens a tier ladder that was deliberately built. Medium is documented as "the one press that changes the record" — which the commit tap literally is. |
| Card scales to 0.98 on press | Nothing | `Button` has no press-scale anywhere in the app. Adding it for one screen makes that screen the odd one out. If it's wanted, it belongs in `Button` for every screen, as separate work. |
| `has_completed_onboarding_bridge` in AsyncStorage | `progress.completedActions === 0` | Server truth already answers "has this user ever completed an action". A parallel local flag can desync from it and cannot survive a reinstall correctly. |
| Reanimated 3 `entering`/`exiting` | The existing `FadeIn` / `SlideUp` shared-value wrappers | The repo is on **Reanimated 4.3.1** with `react-native-worklets`. Every screen in the app uses those two wrappers; layout animations would be a second, inconsistent mechanism. |

## Design

### 1. `bridgeStep` — a new onboarding step type

A step, not a modal. That buys, for free, everything a modal would have to
reimplement: CMS-controlled position in the flow, SQLite resume, the wizard's
transitions, `ScreenShell`'s CTA and loading state, `controlsConfig`.

It goes **last** — after `accountCreationStep` and `paywallStep` — which is what
makes the commit tap meaningful, because the wizard's `handleComplete()` runs
after the last step. The button that says "Commit to day 1" is the button that
writes `user_programs`.

`programOverviewStep` stays where it is and keeps its job. The two are not
redundant once the division is stated:

- **Overview** (after results, before the paywall) — *the map*. Four weeks, what
  each one is for. Something you read.
- **Bridge** (last) — *the commitment*. One dimension, one action, one tap.
  Something you do.

**Fields** (`studio-gp/schemaTypes/onboarding/bridgeStep.ts`):

| Field | Type | Initial value |
| --- | --- | --- |
| `contextLabel` | string | `Targeting {dimension}` |
| `title` | string | `One action a day. Starting now.` |
| `insight` | text | `{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.` |
| `actionEyebrow` | string | `Day 01` |
| `ctaLabel` | string | `Commit to day 1` |
| `controlsConfig` | controlsConfig | — |

**Accepted exception:** the insight aside's eyebrow, `Copy.bridge.insightLabel`
("Why this one"), has no field in this table and therefore none in the schema, so
it is hardcoded against the "all user-facing copy from Sanity" constraint. Left
that way deliberately — adding a field now desyncs the deployed schema, and there
is precedent in `program-overview-step.tsx` ("Your first action"). Add the field
here and in `bridgeStep.ts` together, the next time that schema is redeployed.

Tokens available to every field, filled by the existing `fill()` helper:
`{dimension}`, `{score}`, `{program}`, `{days}`, `{weeks}`, `{minutes}`,
`{action}`. `fill()` leaves an unknown `{token}` visible on purpose, so an
editor's typo shows up rather than blanking a sentence.

### 2. The bridge screen

```
┌─────────────────────────────────────────┐
│                                         │
│  TARGETING RESILIENCE      ← labelMono, accent
│                                         │
│  One action a day.         ← displaySerif
│  Starting now.                          │
│                                         │
│  ───┼┼┼┼┃┼┼┼┼┃┼┼┼┼┃┼┼┼┼┃───  ← RulerProgress, currentStep 0
│  00  twenty days · 4 weeks    ← numeralSerif in contentMuted
│                                         │
│  ▏ WHY THIS ONE            ← accent left rule (Today's "why this matters")
│  ▏ Resilience was your lowest score at
│  ▏ 62. Deep Repair opens on it — day
│  ▏ one is 10 minutes.                   │
│                                         │
│  DAY 01              [ EASY ]  ← ActionCard, no footer
│  Phone-free first ten minutes  ← the exact card they meet tomorrow
│  Put the phone in another room…         │
│                                         │
├─────────────────────────────────────────┤
│           [ Commit to day 1 ]  ← ScreenShell CTA, filled ink
└─────────────────────────────────────────┘
```

Every element is an existing component in its existing role. The action tease is
a real `ActionCard` with its `footer` omitted — so what the user previews here is
byte-for-byte the object they meet tomorrow, minus the button they haven't
earned. That is the teaching, and it costs one omitted prop.

The blank ruler is `RulerProgress currentStep={0} accentToken="contentMuted"`.
`rulerTicks(0, n)` already marks every tick `future`; with the accent token
pointed at muted ink, the `00` is grey too. **No new props, no new tokens.**

**The one real risk:** this screen is nearly empty — a label, a sentence, an
unmarked rule and one card — arriving straight after the densest screen in the
product. It could read as unfinished. It is deliberate: the page is about a held
breath before a commitment, and filling it would be the templated answer.

**Entrance:** five `FadeIn`s at `Motion.stagger.base` (80ms) apart, in the order
above — the same pattern `results-step` and `program-overview-step` already use.

**Commit:** `haptics.press()`, then `await onComplete()` with `nextLoading` on
the CTA for the round trip. It calls `onComplete` directly rather than `onNext`,
because `onNext` fires `handleComplete()` unawaited and the button would have
nothing to wait on. `handleComplete` is already guarded by `completingRef`, so a
double tap is a no-op — but the bridge must wrap the call in its own
try/catch → `Alert`, since only `handleNext`'s path has one today.

### 3. First-run Today

Detection is derived, not stored: **`progress.completedActions === 0`**, latched
into state on the first render where `progress` exists (the same
set-state-during-render hydration pattern `Wizard` uses). Latching matters — the
completion mutation optimistically bumps `completedActions`, and an underived
value would flip mid-sequence.

```
t=0     masthead — eyebrow, program name          FadeIn
t=130   the ruler draws all 20 ticks              reveal={{ kind: "all" }}
        └─ day 1's tick lands first, in the accent, with the spring overshoot
t=480   the action card rises                     FadeIn (delay)
t=700   CTA + caption                             FadeIn (delay)
```

The ruler is still drawing under the action card as it rises. That overlap is
what makes it one gesture instead of four queued ones. Total ≈ 1.2s
(`RevealStagger.all` is 55ms × 20 ≈ 1.05s).

**The draw is already built.** `reveal={{ kind: "all" }}` is the program-complete
mode from the celebration-motion work, landed in `1a10d40` and covered by
`reveal-schedule.check.mjs`. Reusing it here means first-run Today needs **zero
new animation logic** — and it is the same gesture the user will see again on
day twenty, which is a reason to reuse it rather than a coincidence to work
around.

**Copy changes on first run only:**

| Element | Normal | First run |
| --- | --- | --- |
| Action card eyebrow | `actionTitle` — "Today's action" | `focusLabel` — "Primary focus · Resilience" |
| CTA | `completeCta` — "Mark as done" | `firstRunCta` — "Begin day 1" |
| Under the CTA | — | `firstRunCaption` — "Your first mark lands when you complete this." |

`{dimension}` in `focusLabel` resolves from `action.primaryDimensionTag` against
`config.dimensions[].name` — Today has both already and needs no profile read.
All three are new `todayPage` fields in a `firstRun` group.

### 4. `weakestTwo` moves out of the results step

The bridge's entire copy hangs on which dimension is lowest, and that logic
currently lives as a private function inside `results-step.tsx`. It moves to
`src/utils/scoring/weakest.ts` and both screens import it — otherwise the bridge
gets a second implementation and the two can disagree about the very sentence
the bridge exists to say.

It gets `weakest.check.mjs`: ordering, deterministic tie-break, and a dimension
missing from the score map treated as 0 rather than dropped.

### 5. Reduce motion, fixed at the root

`FadeIn` and `SlideUp` do **not** respect reduce motion today — a gap that
predates this work and affects every onboarding screen. `use-reduce-motion.ts`
exists (from `0333988`) but only `RulerTick` consumes it.

Rather than special-case the bridge, `animation.tsx` reads `useReduceMotion()`
and, when it is on, resolves to the same end state at duration 0 with distance 0.
One edit, every consumer fixed. The ruler already handles it correctly.

Haptics are not gated — a haptic is not motion, and for a user with animation off
it is the only feedback left.

### 6. The reveal is a one-shot

*(Corrected 2026-07-31. This section originally claimed `RulerTick` re-animates
because its effect depends on a fresh `entry` object each render. It does not:
`RulerTick` destructures `entry` into `revealDay` / `revealDelay` /
`revealMotion` before its dependency array, precisely so a fresh-but-equal
object cannot restart an animation mid-flight. A persistently-passed `reveal`
would therefore **not** redraw the ruler on every render.)*

The one-shot stays, for the reason that is actually true: it clears
`onRevealSettled`. Left wired, the settle haptic can fire again the moment that
effect re-runs for any reason, and the ruler goes on advertising itself as an
event long after it should be a static record.

So: `onRevealSettled` sets `revealed`, and Today passes
`reveal={firstRun && !revealed ? { kind: "all" } : undefined}`. One piece of
state, and it doubles as the hook for `haptics.success()` when the last tick
settles — which is itself suppressed if the user has already tapped the CTA, or
the celebration screen's own haptic doubles it.

### 7. Content check

`scripts/content.check.mjs` gains one assertion: **at most one `bridgeStep`, and
if present it is the last step in the flow.**

This is not tidiness. A `bridgeStep` dropped in the middle of the flow calls
`onComplete()` from wherever it sits, completing onboarding and dropping the user
into the tabs mid-quiz. It is exactly the class of silent, content-authored break
the check tier exists for.

## Files

| File | Change |
| --- | --- |
| `studio-gp/schemaTypes/onboarding/bridgeStep.ts` | new — the step type |
| `studio-gp/schemaTypes/onboarding/index.ts` | export it |
| `studio-gp/schemaTypes/onboarding/onboardingFlow.ts` | allow it in `steps[]` |
| `studio-gp/schemaTypes/pages/today/todayPage.ts` | `firstRun` group: `firstRunCta`, `firstRunCaption`, `focusLabel` |
| `good-partner/src/utils/sanity/queries/onboarding.ts` | project the bridge fields |
| `good-partner/src/utils/sanity/queries/pages.ts` | project the three `todayPage` fields |
| `good-partner/src/utils/sanity/types/onboarding.ts` | `BridgeStep`, added to the union |
| `good-partner/src/utils/sanity/types/pages.ts` | three optional fields on `TodayPage` |
| `good-partner/src/components/onboarding/steps/bridge-step.tsx` | new — the screen |
| `good-partner/src/components/onboarding/step-registry.tsx` | register it |
| `good-partner/src/utils/scoring/weakest.ts` | new — extracted from `results-step` |
| `good-partner/src/utils/scoring/weakest.check.mjs` | new — the one check |
| `good-partner/src/components/onboarding/steps/results-step.tsx` | import `weakestTwo` |
| `good-partner/src/components/animation.tsx` | reduce-motion in `FadeIn` / `SlideUp` |
| `good-partner/src/app/today.tsx` | first-run latch, staggered entrance, one-shot reveal, first-run copy |
| `good-partner/src/constants/copy.ts` | fallbacks for the new CMS fields |
| `good-partner/scripts/content.check.mjs` | bridgeStep-is-last assertion |
| `docs/release-smoke-checklist.md` | the device pass |

**No new dependencies.** `expo-haptics`, Reanimated and the reveal schedule are
all already here.

## Verification

- `npm run check` — `weakest`, plus every existing check still green.
- `npm run typecheck` / `npm run lint` — both stay at zero.
- `npm run check:content` — after the `bridgeStep` document is authored and
  published, and after `npx sanity schema deploy`.
- Device pass: run onboarding end to end on a fresh account and confirm the
  bridge is the last screen; that the ruler is blank and the numeral grey; that
  the commit tap buzzes once and shows a spinner while the enrollment writes;
  that Today then draws its ticks with day one landing in the accent; that the
  CTA reads "Begin day 1" with the caption under it; that killing and relaunching
  before completing day one is acceptable (see below); and that completing day
  one returns Today to its normal copy. Repeat with Reduce Motion on and confirm
  every screen reaches the same end state instantly with the haptics intact.

**Known and accepted:** because first-run is derived from
`completedActions === 0` and the sequence runs on mount, a user who opens the app
on day one, does not complete the action, and relaunches will see the entrance
again. `current_day` only advances on completion, so this is at most once per
launch until they complete their first action. A stored "seen" flag would stop
it; it is not worth a second source of truth for a 1.2s animation on a screen
whose caption is still accurate. Revisit if it reads as broken on device.
