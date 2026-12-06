---
name: v1-app-build-09-onboarding
description: Build spec for slice S3a (wave 3), the onboarding screens. Steps 1 to 7 (Welcome, Setup, Intro, 13 questions, the free text, Results, the program step) and the flow that carries them to the account step, with SQLite resume, the analysis cache, the "N left" count, the one-tap advance and the back rules. Read with the architecture file (00) before building `components/onboarding/**` (except `account/**`), `components/scenes/onboarding-scene.tsx` or `utils/sqlite/**`.
---

# v1 app build 09: onboarding screens (S3a)

5 December 2026. Wave 3, cut from `feat/v1-app` after F4 merges. Worktree
`.claude/worktrees/v1-onboarding`, branch `feat/v1-onboarding`, commit scope `onboarding`.
Paths are relative to `good-partner/src/` unless they start with `docs/`, `good-partner/` or
`supabase/`. "Arch" is `2026-12-05-v1-app-build-00-architecture.md`; "D", "M" and the rounds are as
in Arch §2.

## 1. Goal and scope

**Done means:** a new user opens the app on Welcome's night ground, walks Setup, the Intro, 13
question cards, the free text, Results and the program screen's locked form, and arrives on S3b's
`AccountStep` holding an `OnboardingResult` built from their answers. Closing the app at any step
and opening it again lands on the same step with every answer, the picked program and the analysis
text already shown. "Already have an account? Sign in" on Welcome (and on the account step, through
`AccountStep.onSignIn`) opens S3b's `SignInFlow`. Android's back and the back icon go back one step
everywhere a back icon shows.

**In scope:** the flow machinery (state, steps, count, back, auto-advance, resume), steps 1 to 7
screen by screen, the HUD (top row and footer), the night ground on Welcome, the program step's
host (it renders S2's `ProgramScreen` and `OtherProgramsSheet`), the account step's host (it
renders S3b's `AccountStep` and `SignInFlow`), SQLite, the slice's gallery scenarios, its copy gaps.

**Out of scope, and whose:**

| Not here | Owner |
| --- | --- |
| The account step's own screen, sign-in, the code, the guest session, `useAnalysis` and the edge function | S3b |
| Writing the profile and the run (`useCompleteOnboarding`, the profile key, the sequence) | F4, called by S3b's `AccountStep` |
| The program screen's drawing, its foot, the other-programs sheet's rows | S2 |
| The rules (`onboardingSteps`, `leftCount`, `quizAdvances`, `quizScores`, `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisFallback`, the setup bounds) | F2; this slice calls them |
| `Spider`, `Segmented`, `NumberStepper`, `LinedField` | F5; used as they are |
| Routing into and out of onboarding (when the scene shows, what `onComplete` leads to) | F4 |
| A quiz retake | Nobody: removed (D §14) |

## 2. Sources

Precedence (Arch §2): the owner's notes and rounds, then the lab as built, then D and M, then the
owner's spec for wording as held in the CMS.

| Source | What it settles here |
| --- | --- |
| Round 3 §1 and its "As built" | The one tap: 350 ms, the guard (not a cleared timer), never with a screen reader |
| Round 2 §2 (and its §2.2 stubs), §5, §6, §7 | The analysis rules and fallback; the Intro's six selectable tokens; typing a number; Welcome's ring, logo at 75%, three centred lines |
| D §7 | The step table, the count, the motion rule, Results, matching, "link first, enrol second" |
| M §3.9 | What the analysis receives |
| `docs/product/specs/onboarding-spec.md` | Step contents; the data table (what stays on the device until the account) |
| `docs/design/ledge/v1-revision-onboarding.js` | `screen(o)` for every step, `derive`, `toResults`, `HANDS` (`obNext`, `obBack`, `obAnswer`, `obSkip`, `obPick`, `obSignIn`), `PERSONAS` and `filled`, `gallery()` (the still ids) |
| `docs/design/ledge/parts.js` | `welcomeRingR1`, `stepTopR1`, `stepHeadR1`, `segR1`, `numStepR1`, `dimPickerR1`, `questionCardR1`, `linedFieldR1`, `analysisR1`, `spiderR1` (its `mark`, `scores`, `draw`) |
| `docs/design/ledge/ledge.css` | `.wring*`, `.steptop`, `.leftcount`, `.seg3`, `.numstep`, `.dimpicker`, `.dimpick`, `.dimline`, `.r1q` and `qNext`/`qBack`, `.linedfield`, `.resultgraph`, `.analysis`; their Reduce Motion rules |
| `docs/design/ledge/v1-revision-loop.js` | The onboarding rules F2 ports; read to know their arguments |
| `docs/design/ledge/feel/flows/onboarding.md` §2, §4.1; `effects-catalog.md` | `step-advance`, `step-back`, `night-exit`, `night-return`, `quiz-auto-advance`, `content-rise`, `spider-draw`; read through this revision (no tray, no rounds, no deck) |

## 3. What exists

D0 deletes the old wizard (Arch §4.2: "Port what is kept"). Read the old files with
`git show master:good-partner/src/<path>`.

### 3.1 Ported from `master:`

| Old file | Kept | Cut |
| --- | --- | --- |
| `components/scenes/onboarding-scene.tsx` | The night ground following the step (`setNight` with `Motion.duration.slow`, 0 on first decide); the step guard (`acceptsPress` with `Motion.delay.stepGuard`); Android back wired only while `controller.region === 'wizard'`; `controller.snap()` before a HUD press; `KeyboardRoom` (the footer riding the keyboard) as it is | The tray, `HudTray`, `SnapsCarries`, the retake and `onExit`, `dimensions`/`session` props, the publish model |
| `components/onboarding/wizard.tsx` | Hydration during render (no flash of step 0); `Waiting` and the error `StateView` with retry | Everything about rounds, the tray, carries, decks, envelopes, the clip, `StepLayer`, `retakeSteps`, `minStep`, `handleComplete` (S3b and F4 own completion now) |
| `components/onboarding/wizard-trail.ts`, `flatten-steps.ts` | The idea only: a saved step id resolves against a freshly built list | The trail (the flow is linear now), `_key`-based ids, parts, legacy ids |
| `components/onboarding/step-hud.tsx` | Nothing as code; the HUD is derived (§4.2) | Publishing, `owner`, the tray store |
| `components/onboarding/steps/quiz-step.tsx` | The auto-advance timer pattern (a ref, cleared on unmount, read through a ref to the latest callback); focus to the heading for a screen reader | Round plates, preambles, select-many, number and text questions, `validateAnswer` messages |
| `components/onboarding/steps/welcome-step.tsx` | The logo asset (`@/assets/images/splash-icon.png`), light status bar on the night ground (light theme only) | `WelcomeField`, the measured quiet zone |
| `components/table/welcome-field.tsx` (`WelcomeGlow`, `Bloom`, `BLOOMS`) | The glow's three blooms as a still Skia drawing | The ambient clock: nothing loops (D §7) |
| `components/onboarding/steps/results-step.tsx`, `program-overview-step.tsx`, `note-step.tsx`, `note-card.tsx` | Nothing beyond the patterns above | All: score rows, stars, the overview, the sealed note |

### 3.2 Kept in place, owned and left untouched

`components/onboarding/screen-shell.tsx` (props frozen: every region uses it), `step-motion.tsx`
and `step-transition.ts` with its check (S7's `table/question-card.tsx` imports both; ScreenShell
reads `useStepInert`/`useStepMotion`/`useStepSettled`, which default to "at rest" with no
provider), `keyboard-lift.ts` with its check, `hud-guard.ts`, `move-ms.ts`,
`inputs/{field,option-row,text-input,number-input}.tsx` (the gallery and the dev spike import
them). Every exported signature stays.

### 3.3 Kit used as it is

`components/stage/*` (`Region`, `StageController`, `StageHud`, `useHudInsets`), `components/ui/*`
(`Button` with `dimmed`, `IconButton`, `Link`, `NavyScreen`, `OnNavyProvider`, `DimensionToken`,
`Skeleton`, `Icon`, and F5's `Spider`, `Segmented`, `NumberStepper`, `LinedField`),
`components/animation.tsx` (`Rise`, `ArrivalScope`, `FadeIn`), `components/state-view.tsx`,
`components/themed-text.tsx` (F5's six roles), `constants/motion.ts`, `utils/fill.ts`,
`utils/haptics.ts`, `hooks/use-reduce-motion.ts`, `@/components/onboarding/inputs/option-row`.

## 4. What is built

### 4.1 The flow

**The list.** `steps = onboardingSteps(questions13)` (F2), where `questions13` is
`useOnboardingContent().data.questions` without the one whose `isOpenText` is true. The list is
welcome, setup, intro, question 0 to 12, text, results, program, account: 20 entries. Everything
that counts, routes, saves or resumes reads this list.

**The state** (`flow.ts`, pure):

```ts
export type FlowState = {
  i: number                         // index into steps
  moves: number                     // +1 on every step change; the auto-advance guard
  dir: 'forward' | 'back' | 'jump'  // how the step on screen arrived
  living: LivingSituation | null; state: RelationshipState | null
  years: number; months: number     // stored together as months later
  dim: DimensionId                  // the Intro's selected token; 'presence' on a fresh flow
  answers: Record<string, string>   // question key to option value
  text: string                      // the free text as typed
  programId: number | null          // picked from the sheet; null means the recommended one
  sheet: 'others' | null
  side: { kind: 'signIn'; from: number } | null
  analysis: { key: string; text: string } | null   // the cache (§4.5)
}
export type SavedFlow = Omit<FlowState, 'moves' | 'dir' | 'sheet' | 'side'> & { v: 2 }
```

**Events** (`flowReducer(ctx: { steps; questions13 }, s: FlowState, e: FlowEvent): FlowState`):

| Event | Effect |
| --- | --- |
| `next` | Only if `canContinue(ctx, s)`. On the text step `text` is trimmed first; from the text step with an incomplete quiz it lands on `resumeAt`'s gap instead of Results. On the account step it does nothing. Sets `i + 1`, `dir: 'forward'`, `moves + 1`, `sheet: null` |
| `advance { from, moves }` | The auto-advance's arrival. Applied as `next` only if `s.i === from`, `s.moves === moves` and `s.side === null`; otherwise dropped (the lab's guard, round 3 "As built") |
| `back` | Sheet open: closes it, nothing else. On a side screen: `side: null`, `i: side.from`, `dir: 'back'`. Else, if `canGoBack(s)`: `i - 1`, `dir: 'back'`, `moves + 1`. Else unchanged |
| `living`, `relState` | Sets the value; `programId: null` |
| `together { field, value }` | Holds the value to 0..`maxYears` (years) or 0..11 (months), as `typeTogether`/`stepTogether` do; months never roll into years |
| `answer { key, value }` | Sets it; `programId: null`. Never moves the step |
| `dim { id }` | Sets the Intro's token |
| `text { value }` | Sets `text` as typed (no trim) |
| `skip` | `text: ''`, then as `next` |
| `openOthers`, `closeOthers` | `sheet` |
| `pick { programId }` | Sets it, `sheet: null`, `dir: 'jump'` (the program screen redraws in place) |
| `signIn` | `side: { kind: 'signIn', from: s.i }`, `dir: 'forward'`, `moves + 1` |
| `analysis { key, text }` | Stores the cache |
| `hydrate { stepId, saved }` | The saved values, `i: resumeAt(...)`, `dir: 'jump'` |

`canContinue`: setup needs `setupComplete` (F2); a question needs its answer; the text step needs
`text.trim()`; everything else is true. `canGoBack`: false on welcome and results, true elsewhere
(results has no back icon in the lab, and the program step goes back to it).

**The count.** `leftCount(steps, i)` (F2): 15 on Setup, 14 on the Intro, 1 on the last question,
hidden (0) on the text step and everywhere else. It follows the index, so it drops when the step
changes, not when an answer is picked (lab as built; round 3's "drops when answered" is the same
moment once the one tap moves on).

**The one tap.** On a pick the question step dispatches `answer`, then, when
`quizAdvances({ step, screenReader: handsFree })` (F2) is true, sets a timer for `QUIZ_ADVANCE`
(F2; 350, `Motion.delay.advance` if F2 lacks the constant) that dispatches
`advance { from: i, moves }` with the values read at the pick. Every pick sets its own timer, the
same answer re-tapped included; the reducer's guard keeps the step from moving twice. Back or
Continue inside the 350 ms moves the step, so the timer's `advance` is dropped. Timers are cleared
on unmount. `handsFree` comes from `use-hands-free.ts`: true while
`AccessibilityInfo.isScreenReaderEnabled()` is true or, on Android,
`isAccessibilityServiceEnabled()` is true; it follows `screenReaderChanged`. With it true, nothing
moves by itself and Continue is the way on.

**A pick that lands too early.** A pick within `Motion.delay.stepGuard` of the question's arrival
is ignored (`acceptsPress`), so the second tap of a fast double tap does not answer the next card.

### 4.2 The scene and the HUD

`useOnboardingScene({ controller, onComplete, preview? })` (contract §6.6; `preview` added in §6
here) returns `{ hud: { top, footer }, regions: <Region id="wizard"><Wizard … /></Region> }`. It
calls, before any return: `useCopy`, `useAppConfig`, `useOnboardingContent`, `usePrograms`,
`useOnboardingFlow` (§4.6), `useHandsFree`, `useReduceMotion`.

**Loading** (content, programs, config or the SQLite read pending): the night ground (`setNight(true, 0)`),
the region shows only the logo at rest, centred, and no HUD. **Error** (any query failed): paper
ground, `StateView` error with the `Copy.chrome` error lines and `Copy.chrome.retry`, which refetches
every failed query. A failed SQLite read is not an error: the flow starts fresh and saving is off
for the session (logged).

**The HUD is derived**, not published: `hudFor(ctx, s)` (pure) returns

```ts
{ night: boolean
  top: null | { back: boolean; left: number }
  footer: null | { cta: 'welcome' | 'setup' | 'intro' | 'quiz' | 'text' | 'results'
                   enabled: boolean; link: 'signIn' | 'skip' | null; lifts: boolean } }
```

| Step | `top` | `footer` |
| --- | --- | --- |
| welcome | null (night: no row) | `welcome`, enabled, link `signIn` |
| setup | back, left 15 | `setup`, enabled by `setupComplete` |
| intro | back, left 14 | `intro`, enabled |
| question n | back, left `13 - n` | `quiz`, enabled once answered |
| text | back, left 0 | `text`, enabled once typed; link `skip` only while nothing is typed; `lifts: true` |
| results | null | `results`, enabled |
| program | back, left 0 | null (S2's `ProgramScreen` draws its pinned foot) |
| account | back, left 0 | null (S3b's `AccountStep` draws its own) |
| side: sign-in | back, left 0 | null (`SignInFlow` draws its own) |

The scene maps it to nodes. **Top row** (paper steps): `min-h-[64px]`, `px-[20px] pt-[16px]
pb-[4px]`, row with space between. Left: `IconButton name="back"`, label `Copy.chrome.back`.
Right: the count, `fill(Copy.onboarding.setup.remaining, { n })`, `ThemedText meta` in a pill
(`px-[12px] py-[5px] rounded-full bg-canvas-subtle dark:bg-canvas-subtle-dark`, tabular figures;
`.leftcount`). `left` 0 draws no pill. A top row with no back keeps an empty slot on the left.
**Footer**: one `Button` (filled, primary) with the CTA line, `dimmed` when not enabled; a dimmed
press fires `haptics.warn()` and nothing else. Under it, centred, the `Link` when `link` is set
(`Copy.onboarding.welcome.signInLink` or `Copy.onboarding.freeText.skip`). On Welcome the footer
sits inside `OnNavyProvider value`. With `lifts` the footer is wrapped in `KeyboardRoom`.

| CTA key | Line |
| --- | --- |
| `welcome` | `Copy.onboarding.welcome.cta` |
| `setup` | `Copy.onboarding.setup.ctaText` |
| `intro` | `Copy.onboarding.intro.cta` |
| `quiz` | `Copy.onboarding.quiz.cta` |
| `text` | `Copy.onboarding.freeText.cta` |
| `results` | `Copy.onboarding.results.cta` |

Every HUD press: ignored unless `acceptsPress(now, armedAt, Motion.delay.stepGuard)` where
`armedAt` is set at each `moves` change; then `controller.snap()`; then the dispatch (`next`,
`back`, `signIn`, `skip`).

**Back.** One handler for the icon and Android: if the step on screen registered a back
(`AccountStep.registerBack`, `SignInFlow.registerBack`, §6) and it returns true, stop; else
dispatch `back`. `BackHandler` is subscribed only while `controller.region === 'wizard'`; it
returns true (consumed) whenever the sheet is open or `hudFor(...).top?.back` is true, and false
otherwise (Welcome, Results), so Android does its own thing there.

**The night ground.** `night = hudFor(...).night` (welcome only). A layout effect calls
`controller.setNight(night, first ? 0 : Motion.duration.slow)` when it changes, as on `master`.
Reduce Motion: `Motion.reduce.fade`.

### 4.3 Moving between steps

The wizard renders only the step on screen, keyed by `stepId`, inside one `Animated.View` that
plays its entrance. The step that leaves is gone on the move's first frame (the lab's swap: only
the incoming card moves). The HUD never moves. `entranceFor({ from, to, dir, reduced })` (pure, in
`motion.ts`) picks it:

| Case | Entrance |
| --- | --- |
| `dir: 'jump'` (hydration, resume, a sheet pick, any first frame) | None: at rest |
| Reduce Motion, any other case | Fade in over `Motion.reduce.fade`, no translate |
| Question to question, forward | **The cross-slide:** opacity 0 to 1, translateX `+ONB.swap.dx` to 0, `ONB.swap.ms`, `Motion.easing.out`. One group: the card |
| Question to question, back | The same from `-ONB.swap.dx` |
| Forward from Welcome | `content-rise` as one group (opacity, translateY `Motion.distance.rise` to 0, `Motion.duration.base`, ease-out) starting `ONB.afterNight` (150) ms in, while the ground turns to paper |
| Any other forward | The same rise, no delay |
| Any other back (Welcome included) | `step-back`'s arrival: opacity 0 to 1, translateX `-Motion.distance.slide` to 0, `Motion.duration.base`, ease-out |

`ONB.swap` is `{ ms: Motion.duration.fast, dx: Motion.distance.slide }`: 150 ms and 24 pt, below the
design system's step-advance (250) on purpose; it is seen 13 times in a row. A touch-down anywhere
on the incoming step snaps its entrance to the end (`ArrivalScope`). When the entrance ends and a
screen reader is on, focus moves to the step's heading (the question's title on a card).

### 4.4 Steps, screen by screen

Each step is a component in `components/onboarding/steps/`, rendered through one switch component
(`StepScreen`, never a component held in a variable). Paper steps lay out in `ScreenShell` (gaps
`Spacing.lg`, gutter `ScreenGutter`). Headings: the step title in `display`, the line under it in
`body`, muted (`stepHeadR1`).

**1. Welcome** (`welcome-step.tsx`; still `welcome`). `ScreenShell night`. Top to bottom: the art
box, 300 tall, centred, holding the glow (still, behind), the ring (§4.7: 330 square, clamped to the
screen width less two gutters; tokens 40 on the hexagon's six points, config order from the top,
clockwise; outline in `navy-track`), and the logo at 162 square (75% of 216) on top; then the copy,
centred, `gap-[12px]`: `Copy.onboarding.welcome.title` in `display`, its line break kept (one
`ThemedText`, the `\n` is the CMS's), then `Copy.onboarding.welcome.tagline` in `body`,
`text-navy-muted dark:text-navy-muted-dark`. The footer (HUD) is centred on the same axis. The
copy blocks use `Rise index` 1 and 2 on the first arrival only. The ring plays its arrival once,
when Welcome is the first step shown in this process (`dir: 'jump'` and no earlier move); coming
back to Welcome, it is at rest. The art is hidden from accessibility (`accessibilityElementsHidden`,
`importantForAccessibility="no-hide-descendants"`); the title is the heading. Light status bar
(`expo-status-bar`) while on Welcome in the light theme. Dark theme: the navy ground in both.

**2. Setup** (`setup-step.tsx`; stills `setup · nothing set`, `setup · all three set`,
`setup · typing the years`). Heading `Copy.onboarding.setup.title`, `…setup.subtitle`. Then
`Segmented` label `…setup.livingLabel`, options in the order cohabitants, separated, ldr, labels
`…setup.livingOptions[key]`, value `s.living`, dispatching `living`. Then `Segmented` label
`…setup.stateLabel`, options thriving, drifting, strained, labels `…setup.stateOptions[key]`,
dispatching `relState`. Then `…setup.timeLabel` in `overline` over a row of two `NumberStepper`s,
`flex-1` each, `gap-[8px]`: years (`min 0`, `max …setup.maxYears`, unit `…setup.yearsUnit`) and
months (`0` to `11`, unit `…setup.monthsUnit`), each `onChange` dispatching `together`. Stepper
labels: `fewer` and `more` from the copy gaps (§7), `field` the unit. The typed field, the number
pad, its Done bar and the tap outside are F5's `NumberStepper`; `ScreenShell` keeps the row above
the keyboard. Continue lives once all three are set (time together above zero).

**3. Intro** (`intro-step.tsx`; still `intro`). Heading `…intro.title`, `…intro.body`. A row of two
meta chips, `gap-[14px]`: `Icon clock` plus `…intro.timeChip`, `Icon check` plus `…intro.noteChip`,
`meta`, muted. Then the dimension picker (`dim-picker.tsx`, `dimPickerR1`): a flat card
(`bg-card dark:bg-card-dark`, radius 20, padding 16, `gap-[16px]`). In it a 3 by 2 grid, config
order, of pressables: `DimensionToken size 44` over the dimension's name (`label` role, 14). The
selected one (`s.dim`) sits pressed in (translateY 4, its ledge gone) with a ring (3 pt of the card
colour, then 3 pt of `content`) and its name in `content`, weight 800; the other five keep their
colour, names muted. Under a 2 pt hairline (`border`), the selected dimension's name (`label`, 16)
and its `config.dimensions[].description` (`body`, muted). The line box is as tall as the tallest of
the six lines, measured once from the six laid out invisibly behind it, so the card never changes
height. A press dispatches `dim`; the line cross-fades over `ONB.dimLine` (160 ms, opacity only) and
the token presses in on `Motion.spring.glide` (no overshoot: it is pressed, not landed). Nothing
moves by itself. Accessibility: the grid is one `radiogroup` labelled by the copy gap
`intro.dimensionsA11y`, each token a `radio` with its name and `checked`; the line is a polite live
region (Android `accessibilityLiveRegion="polite"`; iOS `announceForAccessibility` of the
description when a screen reader is on). Continue is live from the start.

**4. Questions** (`question-step.tsx`, `quiz-card.tsx`; stills `question · no answer yet`,
`question · answered`, `question 13 · the blind spot`). One plain card (`questionCardR1`):
`bg-card dark:bg-card-dark`, 2 pt `border-card-ledge dark:border-card-ledge-dark`, radius 20,
padding 22 top, 18 sides and bottom, `gap-[16px]`. In it the question's `title` (`subhead`), then a
`radiogroup` (labelled by the title) of `OptionRow role="radio"` (face min height 52), one per
option's `label`, `selected` when it is the answer. No dimension, no colour, no plate (the
handover's rule: no dimension on a quiz question). The pick: §4.1. The blind spot is the same card with its
six options; its next step is the free text.

**5. Free text** (`free-text-step.tsx`; stills `free-text · empty`, `free-text · typed`).
`ScreenShell keepEndInView={focused} footerRidesKeyboard`. Heading `…freeText.title`,
`…freeText.subtext`. Then `LinedField` with `value s.text`, `onChange` dispatching `text`,
`placeholder …freeText.placeholder`, `limit …freeText.limit`, `accessibilityLabel …freeText.title`.
No envelope, no counter. Continue lives once something is typed; Skip shows only while nothing is.

**6. Results** (`results-step.tsx`, `analysis-block.tsx`; stills `results · thriving`,
`results · strained`, `results · analysis being written`, `results · fallback`). No top row. Heading
`…results.title`. The graph, centred, `pt-[30px] pb-[6px]`: F5's `Spider` with `dimensions` (config
order, `{ id, name }`), `scores` (the six from `quizScores`), `size` 330 clamped to the screen
width less two gutters, `labels`, `printed`, `mark = startHere(ranked)`,
`markLabel …results.startHere`, `draw` true when the step arrived forward, `active` true from the
first frame, and `accessibilityLabel` from the copy gap `results.graphA11y`. Then the analysis block
(`analysisR1`): a card (`bg-card dark:bg-card-dark`, radius 20, padding 18, min height 108).
Loading: three `Skeleton` lines 14 tall at 100%, 94% and 62%, `gap-[10px]`, with
`accessibilityLabel` from the copy gap `results.analysisLoadingA11y` and `accessibilityState busy`.
Ready or fallback: the text in `body`, which rises in (`ONB.analysisRise`: opacity and translateY
`Motion.distance.rise`, `Motion.duration.base`, ease-out; a fade of `Motion.reduce.fade` under Reduce
Motion; at rest when it came from the cache) and is announced once if a screen reader is on. The
footer's CTA is live while the analysis loads. Where the text comes from: §4.5.

**7. The program step** (`program-step.tsx`; stills `program · locked form`, `program · strained`,
`sheet.other-programs`, `program · another one picked`). Renders S2's
`ProgramScreen form="locked"` with `program` (the F3 `Program` whose `programId` is the derived
program's id), `reason` (`reasonOf(program)`, §5.2), `starting` false, `onStart` dispatching `next`
(on to the account), `onSeeOthers` dispatching `openOthers`. Beside it, S2's `OtherProgramsSheet`
with `open s.sheet === 'others'`, `onClose` dispatching `closeOthers`,
`title Copy.today.programScreen.otherProgramsTitle`, `rows` (§5.2 `otherRows`: the ranking without
the program on screen, each with its own reason), no `locked`, `onPick` dispatching `pick`. The
top row (Back to Results) is the HUD's.

**8. The account host** (`account-slot.tsx`). On the account step: S3b's `AccountStep` with
`result = buildResult(...)` (§5.2), `onDone` = clear SQLite, then `onComplete()`, `onSignIn`
dispatching `signIn`, `registerBack` storing the handler the HUD's back asks first. On the side
screen: `SignInFlow` with `onSignedIn` = clear SQLite, then `onComplete()`, and `onBack`
dispatching `back`. Both render inside `ScreenShell` with no footer of S3a's.

### 4.5 The analysis and its cache

A small `ResultsSlot` component in `results-step.tsx` calls `useAnalysis(input, cached)` (S3b)
unconditionally and renders the step. `input` is `analysisInput(...)` (§5.2) when the quiz is
complete, else null. `cached` is `s.analysis.text` when `s.analysis.key === analysisKey(input)`,
else null. When the hook's status leaves `loading` (to `ready` or `fallback`), the slot dispatches
`analysis { key, text }` once, so a return to Results, or a resume, shows the same words without
asking again. Answers changed after that give another key: the old text is not shown and the hook
asks again. The 4 second timeout, the program-name rule and the guest session are inside
`useAnalysis` (S3b), fed by `timeoutMs` and `programNames`.

### 4.6 SQLite and resume

`utils/sqlite/client.ts`: `migrateDbIfNeeded` keeps `user_onboarding_state` as it is and replaces
the `onboarding_results` table with `DROP TABLE IF EXISTS onboarding_results;` (D §14).
`utils/sqlite/onboarding.ts`: `saveOnboardingResults`, `getOnboardingResults` and their row type
go; every other export keeps its signature (F4's `hooks/use-onboarding-state.ts` and
`use-sign-out.ts`, if they survive, import them).

`use-onboarding-flow.ts` (S3a's, in `components/onboarding/`):

1. Reads `getOnboardingState(db)` once. A row whose `answers` does not decode as a `SavedFlow`
   (`decodeSaved` returns null: an old shape, no `v: 2`, bad JSON) is cleared and the flow starts
   fresh on Welcome.
2. Hydrates during render, as the old wizard did, once content and the row are both in:
   `hydrate { stepId: row.currentStep, saved }`.
3. Writes `upsertOnboardingState(db, 'onboarding', stepId(steps[s.i]), encodeSaved(s))` whenever
   the saved part or the step changes, debounced 300 ms, flushed on unmount and when `AppState`
   leaves `active`. The id is the fixed string `'onboarding'`; a row under another id is cleared at
   hydration. Never written in `preview`. A failed write is logged and never in the way.
4. `clearOnboardingState(db)` on `onDone` and `onSignedIn`, before `onComplete()`.

Side screens, the sheet and the moves are never saved: a resume lands on the step under them.

### 4.7 Welcome's ring

Cue table (`ringPose(t, reduced)` in `motion.ts`, a check holds it):

| t ms | Target | Effect |
| --- | --- | --- |
| 0 to 800 | The hexagon's outline | Draws from 0 to its full length (Skia path `end`), `Motion.easing.out` |
| 240 + 80 i | Token i (0 to 5, config order) | Lands: scale 0 to 1.12 at 60% of 420 ms, to 0.97 at 80%, to 1 at 420 ms |
| 1060 | All | At rest. No haptic |

A touch-down anywhere on Welcome snaps it to 1060 (`useSnapOnTouch`). Reduce Motion: at rest from
frame 0. The glow is still: three blurred Skia circles as `BLOOMS` placed them, no clock.

## 5. Rules and checks

Every module below imports `@/…` as `import type` only and its siblings and F2's modules by
relative path with `.ts` (`../../utils/loop/<module>.ts`).

### 5.1 `components/onboarding/flow.ts` and `flow.check.mjs`

```ts
export function fresh(): FlowState
export function stepId(step: Step): string          // 'welcome' | 'setup' | … | `q:${key}`
export function resolveStep(id: string, steps: Step[]): number   // -1 when absent
export function firstGap(ctx: Ctx, s: Pick<FlowState, 'living' | 'state' | 'years' | 'months' | 'answers'>): number
export function resumeAt(ctx: Ctx, id: string, saved: SavedFlow): number  // min(resolveStep, firstGap); 0 when absent
export function canContinue(ctx: Ctx, s: FlowState): boolean
export function canGoBack(s: FlowState): boolean
export function flowReducer(ctx: Ctx, s: FlowState, e: FlowEvent): FlowState
export function hudFor(ctx: Ctx, s: FlowState): Hud
export function encodeSaved(s: FlowState): string
export function decodeSaved(json: string | null): SavedFlow | null
```

`firstGap`: the setup index while setup is incomplete, else the first unanswered question's index,
else the results index (the text step never blocks). `Step` is the element type of
`onboardingSteps`' return (F2's name if it exports one). The check builds a 13-question fixture
(two per dimension, scores 10, 35, 62, 90, then the blind spot) and must hold:

1. Round trip: for every step of the 20, `resolveStep(stepId(step), steps) === index`.
2. `resolveStep` of an old id (`abc123:presence_1`, `abc:scores`) and of `''` is -1.
3. `encodeSaved` then `decodeSaved` gives back every saved field; `decodeSaved` of bad JSON, of an
   object without `v: 2` and of `null` is null.
4. `resumeAt` lands on the saved step; with the saved step past an unanswered question, on that
   question; with setup incomplete, on setup; with an unknown id, on 0.
5. `hudFor`: left 15 on setup, 14 on the intro, 1 on question 12, 0 on text; no top on welcome and
   results; footer null on program and account; `skip` only while text is blank; setup's CTA
   enabled only with living, state and a time above zero.
6. `next` on an unanswered question does nothing; on an answered one moves once.
7. The guard: `answer`, then `advance` with the pick's `from` and `moves` moves once; `answer`,
   `back`, then that `advance` does not move; `answer`, `next`, then `advance` moves once in all.
8. `back` with the sheet open only closes it; `back` from sign-in returns to `from`; `back` on
   welcome and results changes nothing.
9. `answer` and `relState` clear `programId`; `together` holds years to 0..70 and months to 0..11.
10. `skip` empties the text and lands on results; `next` from text trims it.

### 5.2 `components/onboarding/derive.ts` and `derive.check.mjs`

```ts
export function toShape(p: Program): ProgramShape   // unless F2 exports one
export type Derived = { scores: Scores | null; blindspot: DimensionId | null; complete: boolean
  ranked: ProgramShape[]; recommended: ProgramShape | null; program: ProgramShape | null
  start: DimensionId | null; top: DimensionId | null }
export function derive(i: { questions13; programs: Program[]; order: DimensionId[]; s: FlowState }): Derived
export function reasonOf(i: { program: ProgramShape; d: Derived; state: RelationshipState
  copy: { scoreReason: string; otherReason: string }; nameOf(id: DimensionId): string }): string
export function otherRows(i: …): { program: Program; reason: string }[]   // ranking order, without the one on screen
export function buildResult(i: …): OnboardingResult
export function analysisInput(i: …): AnalysisInput
export function analysisKey(input: AnalysisInput | null): string
```

The port of the lab's `derive`: `quizScores`, `complete` (all six scored and a state), `rankPrograms`
on the state and scores, `program` the one with `s.programId` among the ranked, else the
recommended, `start = startHere(ranked)`, `top = strongest(scores, order, recommended.primary)`.
`reasonOf` is F2's `programReason`. `buildResult`: `scores`, `blindspot`, `living`, `state`,
`togetherMonths` (`togetherMonths` from F2), `freeText` (trimmed text or null), `programId`.
`analysisInput`: the six scores, state, living, free text or null, the 13 answers as
`{ question: title, answer: picked option's label, dimension }`, the blind spot, time together,
`primary` (recommended's), `top`, `fallback` from `analysisFallback({ state, copy:
Copy.onboarding.results, top: name, dimension: name })`, `programNames` (every program's name),
`timeoutMs` (`Copy.onboarding.results.analysisTimeout` × 1000, 4000 when unset). `analysisKey` is a
stable string of every field but `fallback`, `programNames` and `timeoutMs`.

`components/onboarding/personas.ts` ports `PERSONAS` and `filled(k, questions13, upTo?)` from the
lab (the three people, their answer patterns, their texts as data; no UI copy is retyped: the
persona texts are the lab's fixture answers, used by the gallery only).

The check carries the eight programs' shapes as a literal table (id, primary, supporting,
eligibility, minCompleted, reason present or not, from the `revision` dataset as the lab exports
it) and must hold:

1. Thriving: scores presence 76, expression 62, initiative 49, curiosity 34, reliability 90,
   resilience 76; blind spot curiosity; ranked 5, 4, 3, 1, 6; start curiosity; top reliability.
2. Drifting: start expression; top curiosity; program 3 first.
3. Strained: ranked 2, 7 only; start resilience; reason is program 2's own.
4. A program picked from the sheet with a higher primary score gets the other reason; one with an
   equal lowest score gets the score reason.
5. `otherRows` never holds the program on screen and keeps the ranking order.
6. `buildResult`: months is years × 12 + months; blank text gives `freeText: null`.
7. `analysisKey` changes with an answer, the state, the text or the months, and not with
   `timeoutMs`.
8. Incomplete answers give `complete: false` and `analysisInput` is not built.

### 5.3 `components/onboarding/motion.ts` and `motion.check.mjs`

`ONB` (the numbers in §4.3, §4.4, §4.7), `entranceFor(...)` and `ringPose(t, reduced)`. Checks:
each row of the §4.3 table (question to question is `swap` 150 ms; welcome forward waits 150;
reduced is a 100 ms fade; jump is none); `ringPose` at 0 (outline 0, tokens 0), 800 (outline 1),
240 (token 0 starts), 492 (token 0 at its 1.12 peak), 1060 (everything 1), any t with `reduced`
(everything 1).

## 6. Contracts

**Consumed** (Arch §6): F2 §6.3 onboarding rules (names as in the lab); F3 §6.4 `useCopy`,
`useAppConfig`, `usePrograms`, `useOnboardingContent`, `Program`, `OnboardingQuestion`; F5 §6.5
`Spider`, `Segmented`, `NumberStepper`, `LinedField`; F4 §6.6 `OnboardingResult`,
`StageController`; S2 `ProgramScreen` (locked), `OtherProgramsSheet`; S3b `AccountStep`,
`SignInFlow`, `useAnalysis`, `AnalysisInput`.

**Provided:** `useOnboardingScene` (§6.6) and `ScreenShell` (frozen props).

**Tightened here** (meanings, no shape change; S2, S3b and F4 should read these):

1. `useOnboardingScene` gains an optional `preview?: { flow: FlowState; analysis?: { status:
   'loading' | 'ready' | 'fallback'; text: string } }`: no SQLite, no network, `useAnalysis` given
   null and the preview's analysis shown. For the gallery only; F4's call site is unchanged.
2. `ProgramScreen` in its locked form, `AccountStep` and `SignInFlow` draw no back icon and no top
   row: the onboarding HUD draws Back above them. `AccountStep.registerBack`'s handler returns true
   when it went back inside itself (from its code screen), false when the host should go back.
3. `useAnalysis(input, cached)`: with `cached` a non-empty string it returns `{ status: 'ready',
   text: cached }` and sends nothing; with `input` null it returns `loading` and sends nothing. It
   creates the guest session it needs (S3a never calls `ensureGuestSession`).
4. `AccountStep.onDone` and `SignInFlow.onSignedIn` mean "the user is settled; leave onboarding":
   S3a clears SQLite and calls `onComplete()`, nothing else.

## 7. Files

| File | Action | Job |
| --- | --- | --- |
| `components/scenes/onboarding-scene.tsx` | Rewrite (F4's stub) | `useOnboardingScene`: the flow hook, the HUD from `hudFor`, back, night, `KeyboardRoom` |
| `components/onboarding/flow.ts`, `flow.check.mjs` | Create | State, reducer, ids, resume, HUD rules, codec |
| `components/onboarding/derive.ts`, `derive.check.mjs` | Create | Scores, ranking, reasons, the result, the analysis input and key |
| `components/onboarding/personas.ts` | Create | The lab's three people, for the gallery and the check |
| `components/onboarding/motion.ts`, `motion.check.mjs` | Create | `ONB`, `entranceFor`, `ringPose` |
| `components/onboarding/use-onboarding-flow.ts` | Create | `useReducer`, hydration, debounced SQLite writes, the auto-advance timers |
| `components/onboarding/use-hands-free.ts` | Create | Screen reader or (Android) any accessibility service on |
| `components/onboarding/wizard.tsx` | Create | The step on screen, keyed, its entrance, the sheet; `StepScreen` switch |
| `components/onboarding/onboarding-hud.tsx` | Create | Top row, footer, `KeyboardRoom` (ported) |
| `components/onboarding/welcome-ring.tsx`, `welcome-glow.tsx` | Create | The ring and its cue; the still glow |
| `components/onboarding/dim-picker.tsx` | Create | The Intro's six tokens and line |
| `components/onboarding/quiz-card.tsx` | Create | The plain question card |
| `components/onboarding/analysis-block.tsx` | Create | Skeleton, then text |
| `components/onboarding/steps/{welcome,setup,intro,question,free-text,results,program}-step.tsx`, `steps/account-slot.tsx` | Create | §4.4 |
| `components/onboarding/inputs/select-one-input.tsx`, `select-many-input.tsx` | Delete if D0 left them | No reader |
| `utils/sqlite/client.ts`, `utils/sqlite/onboarding.ts` | Edit | Drop `onboarding_results` |
| `components/dev/scenarios/onboarding.tsx` | Fill (F4's empty list) | §8 |
| `constants/copy-gaps/onboarding.ts` | Fill (F3's empty file) | The lines in the table below |

Untouched and owned: §3.2. **Foreign edits:** none planned.

**Copy gaps** (`constants/copy-gaps/onboarding.ts`, shaped as `Copy.onboarding` so wave 4 moves them
into the `onboardingFlow` `v1:` group): `setup.fewerA11y` ("Fewer {unit}"), `setup.moreA11y`
("More {unit}"), `intro.dimensionsA11y` (the six tokens' group label), `results.graphA11y` (the six
names and scores, then the Start here dimension, with `{scores}`, `{startHere}`, `{dimension}`),
`results.analysisLoadingA11y` (the lab's skeleton label). The words are the lab's `aria-label`s.

## 8. Gallery scenarios

In `components/dev/scenarios/onboarding.tsx`, in F4's scenario shape, each rendering its own
`Stage` on `useStageController('wizard')` with `useOnboardingScene({ preview })`. Flows come from
`fresh()` and `filled(persona, questions13)` over the CMS content the gallery's query client holds.

| Group | Id | Flow |
| --- | --- | --- |
| start | `welcome` | `fresh()` |
| start | `setup · nothing set` | fresh at setup |
| start | `setup · all three set` | drifting's setup |
| start | `setup · typing the years` | drifting, years 12, months 0 (the pad and Done bar are device-only) |
| start | `intro` | drifting at the intro, presence selected |
| quiz | `question · no answer yet` | thriving, question 0, no answers |
| quiz | `question · answered` | thriving, question 3, four answered |
| quiz | `question 13 · the blind spot` | thriving, question 12, all 13 answered |
| quiz | `free-text · empty` | thriving at text, `text: ''` |
| quiz | `free-text · typed` | thriving at text with its text |
| results | `results · thriving` | thriving, analysis ready with round 2 §2.2's thriving stub |
| results | `results · strained` | strained, ready with its stub |
| results | `results · drifting` | drifting, ready with its stub (acceptance's third persona; not a lab still) |
| results | `results · analysis being written` | drifting, `loading` |
| results | `results · fallback` | drifting, `fallback` with `analysisFallback`'s text |
| program | `program · locked form` | thriving at program |
| program | `program · strained` | strained at program |
| program | `sheet.other-programs` | thriving at program, `sheet: 'others'` |
| program | `program · another one picked` | thriving at program, `programId: 4` |

The three stubs are fixture text in the scenario file, marked as stand-ins (they are the lab's, not
UI copy).

## 9. Tasks

Each ends green on `npm run typecheck && npm run lint && npm run check` (from `good-partner/`) and
is one commit.

**Part A: the flow and steps 1 to 5.**

1. **Read the merged foundations and write the import map.** List under "As built" the exact names
   and modules of F2's onboarding rules (`onboardingSteps`, its step type, `leftCount`,
   `quizAdvances`, `QUIZ_ADVANCE`, `setupComplete`, `typeTogether`, `togetherMonths`, `quizScores`,
   `rankPrograms`, `programReason`, `startHere`, `strongest`, `analysisFallback`, any `Program` to
   `ProgramShape` adapter), F3's `Copy.onboarding` and `Copy.today.programScreen` paths, F5's four
   parts' props, F4's scenario shape, and whether S2's and S3b's stubs match §6. Any difference is
   built to the merged code and noted. Proof: the table exists.
2. **`flow.ts` with its check** (§5.1). Proof: `node --test src/components/onboarding/flow.check.mjs`.
3. **`motion.ts` with its check** (§5.3). Proof: its check.
4. **SQLite.** Edit `utils/sqlite/client.ts` and `onboarding.ts` (§4.6). Proof: typecheck;
   `rtk proxy grep -rn "onboarding_results\|OnboardingResults" src` finds only the `DROP`.
5. **`use-onboarding-flow.ts`, `use-hands-free.ts`.** Hydration, debounced writes, timers.
   Proof: typecheck, lint (hook rules).
6. **The scene, the HUD, the wizard.** `onboarding-scene.tsx`, `onboarding-hud.tsx`, `wizard.tsx`
   with steps as placeholders that render their heading only. Night, back, Android back, step
   guard, entrances. Proof: typecheck, lint.
7. **Welcome** with the ring and the still glow. Proof: scenario `welcome` compiles.
8. **Setup and the Intro** with the dimension picker. Proof: their scenarios compile.
9. **The questions and the one tap.** `quiz-card.tsx`, `question-step.tsx`. Proof: the
   reducer cases 6 and 7 pass; the quiz scenarios compile.
10. **The free text** with `KeyboardRoom`. Proof: its scenarios compile.

**Boundary.** Part A is done when a flow walks Welcome to the free text, resumes, and counts right.

**Part B: Results, the program and the hand-over.**

11. **`derive.ts`, `personas.ts` with their check** (§5.2). Proof: `derive.check.mjs`.
12. **Results**, the analysis block, `ResultsSlot` and the cache (§4.5). Proof: the results
    scenarios compile.
13. **The program step** with S2's screen and sheet. Proof: the program scenarios compile.
14. **The account host**: `AccountStep`, `SignInFlow`, `registerBack`, clearing SQLite. Proof:
    typecheck.
15. **Copy gaps, the full scenario list, the hand-back.** Proof: §10.

## 10. Acceptance

1. `npm run typecheck`, `npm run lint`, `npm run check` at zero errors and zero warnings, from
   `good-partner/`.
2. `git diff --name-only feat/v1-app...HEAD` lists only paths in §7.
3. `flow.check.mjs` holds: the count is 15 on Setup and 1 on the last question, computed by
   `leftCount` over the real 20-step list; the SQLite resume id round trip; the one-tap guard
   (moves once with Back or Continue inside the 350 ms).
4. `motion.check.mjs` holds: the question swap is the 150 ms cross-slide, and nothing else plays
   between questions.
5. In `question-step.tsx` the timer is set only when `quizAdvances({ step, screenReader: handsFree })`
   is true (read the code; the device pass proves it with VoiceOver).
6. `derive.check.mjs` holds the three personas' Start here, strongest and ranking.
7. `scenarios/onboarding.tsx` lists the 19 ids of §8.
8. No user-facing string literal in a component: every line is a `Copy.` path or a copy gap.
9. `rtk proxy grep -rn "ensureGuestSession\|supabase\.\|from '@/utils/supabase" src/components/onboarding src/components/scenes/onboarding-scene.tsx`
   finds nothing outside `account/`.

## 11. Left for the device pass

The ring's landing and the cross-slide's feel; the number pad's Done bar and the Setup row above
the keyboard; the free text's footer riding the keyboard on both platforms; VoiceOver and TalkBack
(no auto-advance, focus to each heading, the Intro's line announced, the analysis announced);
iOS Switch Control (not detectable from React Native: see risks); Android back on every step;
killing the app on each step and reopening; the analysis arriving, timing out and coming from the
cache.

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | iOS exposes no Switch Control flag to React Native | `handsFree` is the screen reader on iOS; Android adds any accessibility service. One function to widen later |
| 2 | Lab: every pick sets its own timer and the first one moves; the feel catalogue restarts the count on a new pick | The lab (precedence): advance 350 ms after the first pick, the later picks' timers dropped by the guard |
| 3 | Re-tapping the already picked answer | Moves on, as the lab does (it is a pick) |
| 4 | The lab's glow breathes forever; D §7 says nothing loops | Still glow |
| 5 | Results has no back icon in the lab | None; Android back there falls through to the system |
| 6 | The free text re-renders the scene on each key (its Continue and Skip depend on it) | Accepted; the React Compiler memoizes the regions. If the device pass shows lag, keep the text in the step and lift only "typed" |
| 7 | A sign-in side screen's inner back without `SignInFlow.registerBack` | See amendment 1; without it, Back leaves sign-in entirely |
| 8 | The dev door lived in F4's onboarding stub, which this slice replaces | See amendment 2 |
| 9 | `NumberStepper` draws 0 years 0 months normally (the lab mutes them until set) | Not muted; an optional F5 prop can add it |
| 10 | The analysis input changes after Results was seen (Back, a new answer) | A new key: the cache is not used and the hook asks again |
| 11 | F2 may not export `QUIZ_ADVANCE` or an adapter to `ProgramShape` | `Motion.delay.advance`; `toShape` in `derive.ts` |
| 12 | A saved row from the old wizard on a developer's phone | Decodes to null, cleared, fresh start |

## Contract amendments requested

1. **`SignInFlow` gains `registerBack?(h: (() => boolean) | null): void`**, the same optional prop
   `AccountStep` has (Arch §6.6, S3b). Why: the HUD draws its Back (§6 tightening 2) and Android's
   back must step from the code screen to the start of sign-in, not out of it. Built on this form
   when the merged `SignInFlow` type has the prop; without it S3a passes nothing and Back leaves
   sign-in (risk 7).
2. **F4's dev door does not depend on the onboarding stub.** The stub was the door (Arch §5 F4
   "Hands over"); S3a replaces it. Ask: F4 keeps the door reachable from its dev panel. Built on
   that form: S3a draws no dev control.

## As built

5 December 2026, on `feat/v1-onboarding`.

### The import map (task 1)

Every name as merged on `feat/v1-app`. Where it differs from §4 to §6 the merged code is built to.

| Name | Module | Note |
| --- | --- | --- |
| `onboardingSteps(questions)`, `leftCount(steps, i)`, `quizAdvances({ step, screenReader })`, `QUIZ_ADVANCE` (350) | `utils/loop/onboarding-steps.ts` | `onboardingSteps` drops any `isOpenText` item itself, so it takes the CMS list whole |
| `OnboardingStep` (the step type) | `utils/loop/types.ts` | `{ kind: 'question'; index; key }` and seven plain kinds |
| `setupComplete`, `stepTogether(t, field, delta, maxYears = 70)`, `typeTogether(t, field, typed, maxYears = 70)`, `togetherMonths` | `utils/loop/setup.ts` | |
| `quizScores({ questions, answers })` | `utils/loop/quiz-scores.ts` | Returns `{ dimensionScores: Partial<Scores>, blindspotDimension, openText }` |
| `rankPrograms`, `programReason`, `startHere` | `utils/loop/rank-programs.ts` | `programReason({ program, state, ranked, scores, copy, nameOf })`: it needs `ranked` and `scores`, so `reasonOf` passes them from `Derived` |
| `strongest(scores, order, except)` | `utils/loop/scores.ts` | |
| `analysisFallback({ state, copy, top, dimension })` | `utils/loop/analysis.ts` | |
| `toShape(p: Program)` | `hooks/loop/adapt.ts` (F4) | Rulings §0.4: 09's own is not built |
| Copy | `Copy.onboarding.{welcome, setup, intro, quiz, freeText, results}`; `Copy.today.programScreen.{scoreReason, otherReason, otherProgramsTitle}`; `Copy.chrome.{backCta, retryCta, genericErrorState}` | `setup.maxYears` (70), `freeText.limit` (500), `results.analysisTimeout` (4, seconds) are numbers |
| `Spider` | `components/ui/spider.tsx` | `dimensions, scores, size, labels, printed, mark, markLabel, draw, active, delay, night, accessibilityLabel` |
| `Segmented<T>` | `components/ui/segmented.tsx` | `{ label, options: { value, label }[], value: T \| null, onChange }` |
| `NumberStepper` | `components/ui/number-stepper.tsx` | `{ value, min, max, unit, onChange, unset?, labels: { fewer, more, field, done? } }`; the iOS Done bar shows only with `labels.done` |
| `LinedField` | `components/ui/lined-field.tsx` | `{ value, onChange, placeholder, limit, accessibilityLabel, counter?, size? }` |
| `Scenario` | `components/dev/scenario.ts` | `{ id, group, label, fixture?, content?, edit?, region?, bare?, nav?, render() }`. Onboarding scenarios are `bare` and draw their own `Stage` on `useStageController('wizard')` |
| `ProgramScreen` (locked), `OtherProgramsSheet` | `components/program/*` (S2 stubs) | Match Rulings §6: `{ form: 'locked', program, reason, starting?, showOthers?, onStart, onSeeOthers }`; `{ open, onClose, title, rows, locked?, onPick }` |
| `AccountStep`, `SignInFlow` | `components/onboarding/account/*` (S3b stubs) | Match Rulings §8: both take the optional `registerBack` |
| `useAnalysis(input, cached?)`, `AnalysisInput` | `hooks/use-analysis.ts` (S3b stub) | Matches §6. The stub returns `fallback` at once |
| `OnboardingResult` | `hooks/use-complete-onboarding.ts` (re-exported from `hooks/onboarding-patch.ts`) | |

The gallery's sandbox seeds every content key (Rulings §4.6), so `preview` takes no `content` (review B, 09
row 5).

### What was built

Tasks 1 to 15, in order, Part A then Part B; every file of §7 except the two input deletes (D0 left neither
file). The scene derives its HUD from the flow; the wizard draws only the step on screen, keyed, with its
entrance; the eight steps and the two hosts are in `steps/`; the flow resumes from SQLite and saves as it goes.
`flow.check.mjs` (14 cases), `motion.check.mjs` (7), `derive.check.mjs` (9). `npm run check`: 501 pass (471 at
the cut, 499 before fix round 1). No foreign edit.

Fix round 1 (the code review's eight findings): the error screen only with no data; the step guard on the
program step's own buttons and a touch-free `delay.stepGuard` on every arriving step; a snapshot pending when
the camera leaves the wizard is dropped; the heading slot is cleared when its step goes, so the program, account
and sign-in steps focus nothing rather than a detached title (no fallback to the HUD's Back: F's `IconButton`
takes no ref); `maxYearsOf` caps the years at 99; the analysis is announced only when written on that card;
`motion.check.mjs` compares `ONB` with `constants/motion.ts`; `flow.check.mjs` covers `signedIn` with the setup
short and a hydrate dropping `side` and `sheet`.

### Where it differs from the spec, and why

| Point | As built | Why |
| --- | --- | --- |
| `firstGap` with every answer in | The last index (the account), not the results index | With the results index, `resumeAt = min(saved, firstGap)` lands a resume on the program or account step back on Results, against check 4 and §1 ("lands on the same step"). `next` from the text step takes `min(i + 1, firstGap)`, so it still goes to Results, or to the gap |
| `canGoBack(ctx, s)` | Takes `ctx` | It needs the step's kind |
| `Ctx` | `{ steps; questions13; maxYears }`, `maxYears` from `setup.maxYears` by `maxYearsOf`: 70 when unset, never above 99 | Review B, 09 row 4. The cap keeps 99 years and 11 months (1199) inside enrolment's 1200 months (fix round 1) |
| `encodeSaved`, `decodeSaved` | An object out; `decodeSaved(raw: unknown)` takes `row.answers` | Review B, 09 row 2 |
| Events | Adds `signedIn`: the account step when every answer is in, else Setup; clears nothing | Rulings §7. A return from sign-in and a hydration also count a move, so the HUD's guard re-arms |
| The one tap's timers | In `steps/question-step.tsx`, not `use-onboarding-flow.ts` | Acceptance 5 reads the timer there; the card is keyed, so its timers clear when it goes, which is when an `advance` would be dropped anyway |
| `useOnboardingFlow` | Takes `active` (the camera is on the wizard): nothing is saved otherwise | F4 calls the scene's hook on the home scene too; a signed-in launch would write a fresh Welcome row |
| `derive.complete` | Also needs all 13 answered | Check 8; an unanswered blind spot still scores six dimensions |
| `toShape` | F4's, from `hooks/loop/adapt.ts` | Rulings §0.4 |
| Two files outside §7 | `check-fixture.mjs` (the two checks' content: the revision dataset's cards and eight programs), `step-heading.tsx` (`StepHead`, and the slot the wizard focuses when an entrance ends) | Shared by several files of the slice; both under S3a's own directory |
| Loading | The logo at 162 (Welcome's), light status bar on the night ground | The step that follows is Welcome; the splash's 216 hand-off is for the device pass |
| The Intro's names | 14/18 SemiBold, ExtraBold and content when picked, as family classes on a `ThemedText` | No role has 14 at 800; `OptionRow` already names a family in this directory |
| The Intro's iOS announcement | The description only | No composed string literal |
| The analysis's announcement | Only when the text follows the skeleton on that card; text from the cache is not announced | Results remounts on each visit, so a return through Back read it out again over the heading (fix round 1) |
| Android back | Obeys the step guard, as the icon does; consumed while the sheet is open or a Back shows | As `master` |
| The step guard | Covers the HUD, the program step's Start, see-others and the sheet's pick (`host.press`), and every arriving step ignores touches for `delay.stepGuard` | A double tap on Results' Continue could land on the program screen's Start and skip the matched program (fix round 1) |
| The error screen | Only when a query failed with no data | A failed background refetch keeps its cache in v5; the wizard keeps the step on screen (fix round 1) |
| Reduce Motion, the ground | `Motion.reduce.fade` | Arch §8.1 |
| `showOthers` on the locked screen | `false` when the ranking has no other program | The lab draws the link only when there are others |
| A program or account step with nothing derivable | The generic error state, no action | Unreachable after a resume (it lands on the gap); kept so nothing renders half a screen |
| Copy gaps | Seven, not five: adds `setup.typingDone` and `results.graphScore` | F5's `NumberStepper` shows the iOS Done bar only with `labels.done`; the graph's label is composed from one line per score |
| Persona fixture | `filled(k, questions13, upTo)` takes cards with `isBlindSpot` and `options` and returns `Pick<FlowState, …>` | The lab's shape over F3's types |

### Foreign edits

None.

### Copy gaps (`constants/copy-gaps/onboarding.ts`, shaped as `Copy.onboarding`)

| Key | Words |
| --- | --- |
| `setup.fewerA11y` | Fewer {unit} |
| `setup.moreA11y` | More {unit} |
| `setup.typingDone` | Done |
| `intro.dimensionsA11y` | The six dimensions |
| `results.graphA11y` | Your six dimensions: {scores}. {startHere}: {dimension}. |
| `results.graphScore` | {name} {score} |
| `results.analysisLoadingA11y` | Writing your analysis |

### Pending for the database

Nothing. No column, no migration.

### What S3b must know about the seam

- `AccountStep` and `SignInFlow` are rendered bare in the step's slot, under the HUD's top row (Back, no
  count). Each draws its own `ScreenShell` and foot and no top row.
- `registerBack`: the handler is stored by the scene and asked first by Back (the icon and Android), unless the
  other-programs sheet is open; `true` means it went back inside itself, `false` lets the flow go back (the
  account step to the program step, sign-in to where it was opened). The slot calls `registerBack(null)` when
  it unmounts.
- `AccountStep.onDone`: S3a clears the saved flow, then calls `onComplete()`. Call it once, after
  `useCompleteOnboarding` resolves.
- `AccountStep.onSignIn` opens the sign-in side screen. `SignInFlow.onSignedIn` dispatches `signedIn`: with
  every answer in it goes to the account step, where `AccountStep` enters or enrols; otherwise to Setup.
  Nothing is cleared. `onBack` steps back too, though S3a's own Back is the one a user sees.
- `useAnalysis(input, cached)` is called on every render of Results: `input` null until the quiz is complete
  (and always in the gallery), `cached` the stored text when its key matches. When the status leaves
  `loading` with a text, S3a stores it once under its key. A cached fallback reading `fallback` is fine: the
  block shows the text either way. `AnalysisInput.answers` holds all 13 cards, the blind spot's answer as its
  option's label and its `dimension` null.
- Every step, the account step and sign-in included, takes no touch for `delay.stepGuard` (250 ms) after it
  mounts (`EntranceView`'s `pointerEvents`), so the second tap of a double tap on the step before cannot land on
  its first button. S3b needs no guard of its own for that.
- S3a never calls `ensureGuestSession` and imports nothing from `utils/supabase` (acceptance 9).

### Left for the device pass

All of §11, plus: the loading logo against the splash's; the ring's landing and the glow's blur on Android;
the Intro's ring and slab geometry round a picked token; the status bar going back to dark after Welcome; the
other-programs sheet covering the HUD in the wizard region; the question card's swap at 150 ms against the
350 ms one tap. Nothing was run on a device or simulator in this slice; the 19 stills compile and are listed in
`scenarios/onboarding.tsx`.

### Screen review fixes (`2026-12-05-v1-app-build-screens-program-onboarding.md`)

- **M9: Skip is the quiet link.** `footLinkTone` (`flow.ts`, a case in `flow.check.mjs`, seen failing first): the
  free text's Skip is the quiet `.r1links` link with no extra top padding; Welcome's sign-in stays the accent `.link`
  6 under the button. The HUD's link carries its tone (foreign edit to `scenes/onboarding-scene.tsx`).
- **M8: option labels.** The quiz's option rows set their label as `label` (16/22 Medium) in both states, the lab's
  `pick` (`.t-label`); a chosen row keeps the action ink and no longer turns SemiBold.
- **M7: the intro's two facts.** 14/18 Medium in the content colour with content-coloured icons, the lab's `.metax`,
  through a new `objectType.metaFact` (added to spec 05's table); they were `meta` 13/18 muted.
- **M6: Welcome's height and ring.** The art and copy are set from the top, as the lab's `.stage` (not centred in
  the region): the art box 14 under the content's top and 14 over a further 24 to the copy (`ONB.welcome.artTop`,
  `.artBelow`; the stage's net 4 plus `.wart:has(.wring)`'s 10 / 14 margins). On the iPhone 17e this should put the
  ring's top near the lab's ~70 pt rather than ~147. The hexagon's outline is `navyMuted` at 0.3 (`.wring polygon`,
  `rgb(187 207 255 / .3)`), where it was the opaque `navyTrack`, so it brightens over the glow as the lab's does.
- **M1, the foot's gap.** The HUD footer's button and link are 4 apart (`.r1phone .foot`), where they were 8;
  Welcome's accent link keeps its 6 on top, the lab's `padding-top: 6px`.

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **Copy:** `constants/copy-gaps/onboarding.ts` is empty since wave 4's content pass; its lines are CMS
  fields (spec 04).
- **Setup's "Together for"** stepper lost its contents off screen until the stepper's buttons passed `fit`
  (spec 05).

### Last fix round (review 17, the capture's differences; 2026-12-06)

| Finding | As built now |
| --- | --- |
| Review 17 M4, the setup field's error row | `inputs/field.tsx`'s `FieldError` is the lab's `.fielderr`, as `account/field.tsx`'s: a plain danger `meta` line 12 under the field, no glyph. Nothing draws it today: `inputs/text-input.tsx` and `inputs/number-input.tsx` have no caller (the setup step uses `NumberStepper` and shows no error); they are left for a tidy pass to remove |
| Review 17 M5, Skip as wide as the footer | `HudFooter`'s link sits in a `LinkRow`, so its press is as wide as its word |
| The capture's account screens without a back row (frames 57 to 63) | The app already draws it: `hudFor` gives the account step and the sign-in side `top: { back: true, left: 0 }`, and the scene's `HudTop` draws Back (a press goes to the step's own back first, then to the program step; now checked in `flow.check.mjs`). The stills lacked it because the gallery renders the presentational screens with no HUD; their scenarios now pass the HUD's `HudTop` to the stage (`Scenario.hudTop`), as the lab's `top()` draws it |
