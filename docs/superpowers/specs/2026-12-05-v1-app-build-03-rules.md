---
name: v1-app-build-03-rules
description: Build spec for slice F2 Rules (wave 1) of the v1 app build. Every `LOOP` function and constant of the lab's `v1-revision-loop.js` as a typed pure module under `good-partner/src/utils/loop/`, each with a `*.check.mjs` that carries the lab's 56 cases by title, plus `quiz-scores` (the old `calculate-scores`) and round 4's `softOfferWait`. The `WallMs` rule and the two zone-aware functions. Read before building F2, or when a later slice needs to know which loop module holds a rule.
---

# v1 app build 03: Rules (F2)

5 December 2026. Wave 1, runs in parallel with F1, F3 and F5, cut after D0 merges. Branch
`feat/v1-rules`, worktree `.claude/worktrees/v1-rules`. Commit scope `rules`.

Paths are relative to `good-partner/src/` unless they start with `good-partner/` or `docs/`.
"Architecture" is `docs/superpowers/specs/2026-12-05-v1-app-build-00-architecture.md`. "The lab file"
is `docs/design/ledge/v1-revision-loop.js`; "the lab check" is `v1-revision-loop.check.mjs` beside it.

---

## 1. Goal and scope

When F2 is done:

- Every export of the lab's `LOOP` object lives in exactly one module under `utils/loop/`, under the
  same name and the same argument names, typed (§4.2 is the full map).
- Every one of the lab check's 56 `test(...)` cases has a case of the same meaning and the same
  title in one module's `*.check.mjs` (§4.3 is the full map), and a meta check proves it
  mechanically (`coverage.check.mjs`).
- `quiz-scores.ts` is the old `calculate-scores` with its own input type, carrying its 18 old cases.
- `softOfferWait(seconds)` returns milliseconds from the CMS's seconds and falls back to
  `SOFT_OFFER_WAIT`, 4000 (round 4, item 4).
- No module reads a clock, a time zone, storage, the network, React or `Math.random`. Two functions
  in `time.ts` are the only ones that know the device's zone (§3).
- `npm run typecheck`, `npm run lint`, `npm run check` are at zero from `good-partner/`, and the lab
  check still passes untouched.

**Out of scope, and who owns it:**

| Not F2's | Owner |
| --- | --- |
| Turning rows, instants and the device clock into the rules' inputs (`useLoop`, the adapters that call `toWall`/`fromWall`, the entitlement mapping including "no RevenueCat key is open") | F4 |
| The beat's cue timeline (`stamp-pose.ts`); F2 holds only `BEATS` and `beatOf` | S1 |
| Diffing a plan against the device's list (`diffPlan`), scheduling, the stored list | S5 |
| The order of link and enrol in sign-up; the edge function's copy of `analysisAccepts` and the check that it agrees with `utils/loop/analysis.ts` | S3b |
| The sealed letter's counter and footer (old `utils/onboarding/note.ts`) | S7 |
| Any string a user reads. Rules return keys and numbers; copy templates come in as arguments | F3 provides, feature slices pass in |

F2 has no screens, no gallery scenarios and no motion.

---

## 2. Sources

Precedence (architecture §2): the owner's notes and rounds 1 to 4, then the lab as built, then D and
M, then the architecture for who builds what.

| Source | What F2 takes from it |
| --- | --- |
| `docs/design/ledge/v1-revision-loop.js` | Every function's behaviour. Read the whole file before starting |
| `docs/design/ledge/v1-revision-loop.check.mjs` | The 56 cases, their titles, their fixtures (`run`, `seq`, `A`, `QUIZ`, `PROGRAMS`, `SC`, `COPY`) |
| Architecture §6.1, §6.3 | `types/domain.ts` (frozen, D0 writes it) and the binding signatures |
| M §4.1 to §4.9, §5 | The rules in prose; which old checks are rewritten into which new ones |
| Round 4 item 4 (`2026-12-05-v1-revision-feedback-round-4.md` §4) | `softOfferWait`, `SOFT_OFFER_WAIT = 4000` |
| `git show master:good-partner/src/utils/scoring/calculate-scores.ts` and its `.check.mjs` | `quiz-scores` and its 18 old cases |
| `docs/commands.md` "Checks" | How `npm run check` runs a `.check.mjs` against a `.ts` module |

Where the lab file and §6.3 differ on a signature, §6.3 binds (including which inputs are
required). Where §6.3 writes nothing, the lab's argument names and defaults are kept, typed.

---

## 3. The `WallMs` rule

`WallMs` (§6.1) is a local wall-clock reading written as if it were UTC milliseconds: 09:00 on
2 December on the device is `Date.parse("2026-12-02T09:00:00Z")` whatever the zone. The lab keeps
every time this way; the app does too, so the lab's cases port with their numbers unchanged.

1. **Every function in `utils/loop/` takes and returns `WallMs` and `DayKey`, never `Date`, never
   `Instant`,** except the two below.
2. **Only `toWall` and `fromWall` in `time.ts` know the device's zone.** Every other function reads a
   `WallMs` with UTC getters only (`getUTCFullYear`, `getUTCHours`, `getUTCDay`, `Date.UTC`,
   `Date.parse` on a string ending `Z`). None calls `Date.now()`, `new Date()` with no argument,
   `new Date(y, m, ...)` with several arguments, a local getter (`getHours`, `getDate`, `getDay`,
   `getFullYear`, `getMonth`, `getMinutes`), or `getTimezoneOffset`.
3. The two functions, exactly:

```ts
/** The device's wall clock at `d`, as WallMs. */
export function toWall(d: Date): WallMs {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())
}
/** The instant at which the device's wall clock reads `ms`. A reading inside a spring-forward gap
 *  resolves one hour later (02:30 for 01:30 in London); an ambiguous one in the autumn takes the
 *  earlier instant. Both are what the Date constructor does. */
export function fromWall(ms: WallMs): Date {
  const w = new Date(ms)
  return new Date(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), w.getUTCHours(), w.getUTCMinutes(), w.getUTCSeconds(), w.getUTCMilliseconds())
}
```

   Field-by-field, not offset arithmetic, so a reading on the far side of a clock change converts
   with that side's offset. Years before 100 never occur and are not handled.
4. Callers convert at the edge (F4): `now = toWall(new Date())`; a stored `remind_at` or `on_it_at`
   is `toWall(new Date(instant))`; a reminder to schedule or store is `fromWall(at)` (and
   `.toISOString()` for a column). A `DayKey` is never converted.
5. `purity.check.mjs` enforces rule 2 over the source text (§5.2), and the checks of `day-key`,
   `today` and `notification-plan` set `process.env.TZ = 'Pacific/Chatham'` (UTC+12:45/+13:45) on
   their first line, so a local getter slipped into a rule fails there. Node's test runner runs each
   check file in its own process, so the zone set in one file never leaks into another.

---

## 4. What is built

### 4.1 Module rules

- One `.ts` per module, kebab-case, one `.check.mjs` beside it with the same base name.
- **Imports.** A module imports `@/…` only as `import type` (Node cannot resolve the alias; type
  imports are erased before resolution). Siblings are imported by relative path **with the `.ts`
  extension** (`import { addDays, msOfKey } from './time.ts'`), as `utils/theme/ledge-state.ts`
  already does; `allowImportingTsExtensions` is on in `good-partner/tsconfig.json`. A type from a
  sibling is `import type { Settings } from './types.ts'` (a value import of a type-only name fails
  at run time under Node). Domain unions come from `import type { … } from '@/types/domain'`.
- **Erasable syntax only** (Node 24 strips types, it does not compile): no `enum`, no `namespace`, no
  constructor parameter properties. Unions of string literals and `as const` objects instead.
- **No imports from outside `utils/loop/` except `@/types/domain` (type only).** No React, no
  `@/utils/sanity`, no `@/utils/supabase`. A rule that needs a CMS value or a copy template takes it
  as an argument.
- **Checks** use `import { test } from 'node:test'` and `import assert from 'node:assert/strict'`, one
  `test(title, fn)` per case, and import the module under check by `./<name>.ts`. A check may import
  sibling modules to build its fixtures or to assert a case that spans two modules.
- All exported types live in `types.ts` (§4.4), so a consumer imports types from one place.
- Use `arr[arr.length - 1]` where the lab uses `.at(-1)`; nothing else in the lab needs a newer
  runtime than Hermes has.
- Every function keeps the lab's doc comment, edited only where this spec changes the behaviour.

### 4.2 Every `LOOP` export, and where it lives

| `LOOP` export | Module |
| --- | --- |
| `DAY`, `MIN`, `minutesOf`, `keyOf`, `msOfKey`, `addDays`, `mondayOf`, `clock`, `clockOf` (+ `toWall`, `fromWall`, new) | `time.ts` |
| `dayKey`, `nextMorning` | `day-key.ts` |
| `profileKey` | `profile-key.ts` |
| `resolveAccess`, `canStart` | `access.ts` |
| `openedOn`, `today` | `today.ts` |
| `position`, `daysTaken` | `position.ts` |
| `scores`, `gains`, `strongest`, `lowest` | `scores.ts` |
| `celebrationLine` | `celebration-line.ts` |
| `BEATS`, `beatOf` | `beat.ts` |
| `swapTarget` | `swap-target.ts` |
| `laterOptions`, `typedLater` | `later-options.ts` |
| `notificationPlan`, `canRemindLater`, `MORNINGS`, `MORNING_DAYS`, `LAST_CALL_DAY`, `EVENING_FLOOR`, `SEQUENCE`, `sequenceAnchor`, `purchaseSequence`, `notificationOpens` (+ `NOTICE_LEADS`, `NOTIFICATION_OPENS`, exported) | `notification-plan.ts` |
| `onboardingSteps`, `leftCount`, `QUIZ_ADVANCE`, `quizAdvances` | `onboarding-steps.ts` |
| `stepTogether`, `togetherMonths`, `setupComplete`, `typedNumber`, `typeTogether` | `setup.ts` |
| `scoreDimension`, `quizScores` | `quiz-scores.ts` |
| `rankPrograms`, `programReason`, `startHere`, `nextPrograms` | `rank-programs.ts` |
| `analysisAccepts`, `analysisFallback` | `analysis.ts` |
| `emailOk`, `hiddenEmail`, `needsConfirm` | `account.ts` (added to §5's list: three account rules that belong to no other module) |
| `paywallVariant`, `paywallBlocks`, `softOfferDue`, `SOFT_OFFER_WAIT`, `softOfferWait`, `softOfferWindow`, `afterPurchase`, `letterOk` | `paywall.ts` |
| `programEndStep`, `repeats` | `program-end.ts` |
| `monthsBetween`, `together`, `blindSpotFact`, `bandOf` | `me-facts.ts` |
| `stepClock`, `parseClock`, `typedClock` | `clock.ts` |

That is all 75 names on the lab's `LOOP` object (`Object.keys(LOOP).length`). `pad` stays private to `time.ts` (exported for
siblings only if one needs it).

### 4.3 Every lab case, and where it lives

The case keeps the lab's title verbatim. Only #22 is split, because it asserts three unrelated
rules; each part's title is the lab title followed by ` · ` and the module name. A case that touches
two modules is carried whole by the first module named, which imports the other.

| # | Lab title (abridged where long; use the full title) | Check |
| --- | --- | --- |
| 1 | day key: a day runs from one morning time to the next | `day-key` |
| 2 | day key: the first day is never short | `day-key` |
| 3 | day key: a new morning time starts tomorrow | `day-key` |
| 4 | profile key | `profile-key` |
| 5 | access: stage 1 is open, action 6 needs an entitlement, … | `access` |
| 6 | today: nothing done shows the next card in the day's state | `today` |
| 7 | today: one done is Done, with One more unless the next action is vulnerable | `today` |
| 8 | today: One more deals the next card; two done ends the day | `today` |
| 9 | today: carry-over. A card left open is simply yesterday's, … | `today` |
| 10 | today: the paywall line. Action 6 without access is the locked card; … | `today` |
| 11 | today: action 20 ends the run | `today` (imports `daysTaken`) |
| 12 | position: the stage and its tiles belong to the card on screen | `position` |
| 13 | position: this week counts from Monday and never goes down within the week | `position` |
| 14 | scores: one step per action, a bonus on completion, a ceiling at 100 | `scores` |
| 15 | celebration line: precedence | `celebration-line` |
| 16 | celebration line: never one of the last five, and a short pool does not run dry | `celebration-line` |
| 17 | swap target: the backup, or the alternate when an earlier swap already used it | `swap-target` |
| 18 | later today: a choice is hidden once its time has passed or falls after the next morning | `later-options` |
| 19 | notifications: what the day's state schedules | `notification-plan` |
| 20 | notifications: two weeks are set ahead, thinning out to one last line, then nothing | `notification-plan` |
| 21 | notifications: the evening check keeps an hour's distance from "I'm on it" (the lab's curly quotes, verbatim) | `notification-plan` |
| 22 | round 3: one tap moves on, the beat of Did it, and the soft offer's wait | split: `onboarding-steps` (`QUIZ_ADVANCE`, `quizAdvances`), `beat` (`beatOf`, `BEATS`), `paywall` (`SOFT_OFFER_WAIT`, `softOfferWait`, `softOfferWindow`) |
| 23 | the Me tab: an address Apple has hidden is not shown | `account` |
| 24 | purchase sequence: who it is for, and the day it counts from | `notification-plan` |
| 25 | purchase sequence: the mornings of days 1, 3, 7 and 30, each once | `notification-plan` |
| 26 | purchase sequence: the price notice needs the tick, launch pricing and a date | `notification-plan` |
| 27 | notifications: the sequence stands where the mornings were, and counts toward the day's two | `notification-plan` |
| 28 | notifications: what a tap opens | `notification-plan` (imports `paywallVariant`) |
| 29 | the count: 15 on Setup, 1 on the last question, hidden on the free text | `onboarding-steps` |
| 30 | setup: the steppers stop at their bounds, and Continue waits for all three | `setup` |
| 31 | scoring: the app's calculate-scores, unchanged | `quiz-scores` |
| 32 | ranking: who is offered what, lowest primary score first | `rank-programs` |
| 33 | the one reason never cites a dimension the program does not work on | `rank-programs` |
| 34 | Start here sits on the recommended program's primary dimension, always | `rank-programs` |
| 35 | the strength named first is never the dimension the program works on | `scores` |
| 36 | the analysis: what is accepted from the model, and the fallback | `analysis` (`PROGRAMS` names and `nameOf` as plain data) |
| 37 | email: enough of an address to send a link to | `account` |
| 38 | paywall: which variant a showing is | `paywall` |
| 39 | paywall: the price is the active one, and a block shows only when its content exists | `paywall` |
| 40 | paywall: the soft offer comes once, after action 1, to a user who has bought nothing | `paywall` |
| 41 | the sealed letter: once, after any purchase, and only something written can be sealed | `paywall` |
| 42 | starting a program: the first is free, a later one needs the subscription or that program | `access` |
| 43 | after action 20: the moment, the letter if one waits, then what comes next by entitlement | `program-end` |
| 44 | the next program: ranked on today's scores, the finished program's order breaks a tie | `rank-programs` |
| 45 | the next program: who is offered what after a finished one | `rank-programs` |
| 46 | this week counts across runs | `position` |
| 47 | repeats: how much of a program was already done | `program-end` |
| 48 | gains: what a score has grown by since the quiz, and nothing at zero | `scores` |
| 49 | time together: months under a year, whole years after, never months read as years | `me-facts` |
| 50 | where to grow and the blind spot | `me-facts` (imports `lowest`, `strongest`) |
| 51 | the band a score falls in | `me-facts` |
| 52 | typing a number into a stepper: digits, two at most, held to the bounds | `setup` |
| 53 | typing a time: an hour, or an hour and minutes, on the 24-hour clock | `clock` (imports `typedLater`) |
| 54 | a setting's time steps round the clock and over the other one | `clock` |
| 55 | the confirm row: only an email account whose link has not been opened | `account` |
| 56 | a morning time moved earlier opens tomorrow's action at the new time, not a day late | `day-key` |

**Porting the fixtures.** The lab's fixtures change only where the app's types differ:

| Lab | App check |
| --- | --- |
| `A(i, f, d)` gives `{ i, f, d }` | `A(intensity = 'easy', feedbackType = 'reaction', dimension = 'presence')` gives `{ id, intensity, feedbackType, dimension }` (`id` from a counter) |
| `run(...)` completions `{ slot, dayKey }` | The same, plus `dimension: 'presence'` on each (a `LoopCompletion`) |
| `S = { morning, evening }` | `S = { morning: '09:00', evening: '20:00', morningChangedOn: null }` |
| A day row such as `{ state: 'active', remindAt: 5 }` | `row({ state: 'active', remindAt: 5 })`, a helper filling `{ state: 'waiting', remindAt: null, onItAt: null, oneMore: false }` |
| Entitlements `{}`, `{ premium: true }`, `{ loading: true }` | `ent({...})`, a helper filling `{ loading: false, premium: false, programs: [], everPurchased: false }` |
| `programEndStep` without `letter` | `letter: { sealed: false, opened: false }` by default in the case's helper |
| `celebrationLine` without `recent`, `noRepeat`, `pick` | `recent: [], noRepeat: 5, pick: (l) => l[0]` by default in the case's helper |
| `paywallVariant` without `firstSeenOn` | `firstSeenOn: null` |
| `notificationPlan({ …, mornings: 1 })` | The app has no `mornings` input (§4.6, `notification-plan`). The check trims the full plan with `upTo(plan, n)`: every item that is not `morning` or `stillHere`, plus the first `n` `morning` items, in order. `mornings: 1` becomes `upTo(plan, 1)`, `mornings: 2` becomes `upTo(plan, 2)`. Where the lab expects `stillHere`, the full plan is asserted |
| `quizAdvances({ step: { kind: 'freeText' } })` | `{ kind: 'text' }`, the step kind `onboardingSteps` actually produces |
| `repeats([1, 2, 3, 4], [2, 4, 9])` | String ids: `repeats(['1','2','3','4'], ['2','4','9'])` |
| `today` deepEquals on a Done view | The full `TodayView` shape (§4.6, `today`) |
| `QUIZ`, `PROGRAMS`, `SC`, `COPY`, `nameOf`, `DIMS6`, `ORDER` | Copied as they are; `PROGRAMS` rows keep `name` (only `analysis` reads it) |

### 4.4 `types.ts`

Everything in architecture §6.3's `types.ts` block, verbatim. Added (all exported):

```ts
export type Beat = 'full' | 'short'
export type LaterOptionId = 'inTwoHours' | 'thisEvening' | 'tonight'
export type LaterOption = { id: LaterOptionId; at: WallMs }
export type PurchaseLock = { anchorKey: DayKey; offers: boolean; launch: boolean; launchEnds: DayKey | null; sent: NotificationType[] }
export type OnboardingStep =
  | { kind: 'welcome' } | { kind: 'setup' } | { kind: 'intro' }
  | { kind: 'question'; index: number; key: string }
  | { kind: 'text' } | { kind: 'results' } | { kind: 'program' } | { kind: 'account' }
export type Together = { years: number; months: number }
export type QuizOption = { value: string; score?: number | null; mapsToDimension?: DimensionId | null }
export type QuizQuestion = { key: string; dimension?: DimensionId | null; isBlindSpot?: boolean
  isOpenText?: boolean; options?: QuizOption[] | null }      // F3's OnboardingQuestion is assignable to it
export type QuizAnswers = Readonly<Record<string, unknown>>
export type QuizScores = { dimensionScores: Partial<Scores>; blindspotDimension: DimensionId | null; openText: string | null }
export type ReasonCopy = { scoreReason: string; otherReason: string }          // templates with {dimension}
export type AnalysisCopy = { analysisFallback: string; analysisFallbackInDifficulty: string }  // {top}, {dimension}
export type NextProgramsResult<P extends ProgramShape> = { ranked: P[]; locked: { program: P; toGo: number }[] }
export type PaywallBlocks = { pricing: 'launch' | 'standard' | 'upgrade'; mathsBox: boolean; baseline: boolean
  dismiss: boolean; quotes: boolean; otherOptions: boolean }
export type Offering = { monthly?: boolean; upgrade?: boolean }
export type TogetherSpan = { n: number; unit: 'month' | 'months' | 'year' | 'years' }  // unit is a key; copy names it
export type BlindSpotFact = { kind: 'match' | 'differ'; picked: DimensionId; lowest: DimensionId }
export type Band = { min: number; max: number }
export type AccountFacts = { via: 'apple' | 'google' | 'email' | 'guest'; email?: string | null; confirmed?: boolean }
```

`TodayView`'s `done` member is tightened in meaning, not shape: `opensPaywall` is true on every Done
whose next slot resolves `locked`; `final` is true only for slot 20; `nextSlot` is null only when
`final`.

### 4.5 Signatures, module by module

The binding ones (architecture §6.3) are repeated here only by name; the rest are written out.
`ProgramShape`-typed functions are generic over `P extends ProgramShape` so callers can pass F3's
programs mapped once and get the same objects back (a tightening of §6.3: `P = ProgramShape` is
§6.3's form).

```ts
// time.ts
export const DAY = 86_400_000, MIN = 60_000
export function toWall(d: Date): WallMs                          // §3, zone-aware
export function fromWall(ms: WallMs): Date                       // §3, zone-aware
export function minutesOf(hhmm: Clock): number
export function keyOf(ms: WallMs): DayKey
export function msOfKey(key: DayKey): WallMs
export function addDays(key: DayKey, n: number): DayKey
export function mondayOf(key: DayKey): DayKey
export function clock(hhmm: Clock): string                       // "09:00" to "9:00"
export function clockOf(ms: WallMs): string                      // "9:00"

// day-key.ts: dayKey, nextMorning as §6.3
// profile-key.ts: profileKey as §6.3
// access.ts: resolveAccess, canStart as §6.3

// today.ts
export function openedOn(slot: number, run: LoopRun, days: Record<DayKey, DayRow>): DayKey | null
// today as §6.3

// position.ts
// position as §6.3
export function daysTaken(run: LoopRun): number | null

// scores.ts
// scores as §6.3
export function gains(scores: Scores, baseline: Scores): Partial<Scores>
export function strongest(scores: Partial<Scores>, order: DimensionId[], except?: DimensionId | null): DimensionId | null
export function lowest(scores: Partial<Scores>, order: DimensionId[]): DimensionId | null

// celebration-line.ts: celebrationLine as §6.3

// beat.ts
export const BEATS: { readonly full: 1200; readonly short: 600 }   // ms until the Feedback rises
export function beatOf(o?: { oneMore?: boolean }): Beat

// swap-target.ts: swapTarget as §6.3

// later-options.ts
export function laterOptions(i: { now: WallMs; settings: Settings; enrolledOn: DayKey | null
  sheet: { thisEveningTime: Clock; tonightTime: Clock } }): LaterOption[]   // todayPage.whenSheet
export function typedLater(i: { typed: string; held: WallMs; now: WallMs; end: WallMs }): WallMs

// notification-plan.ts
export const MORNING_DAYS: readonly number[]                     // [1, 2, 3, 4, 5, 7, 9, 11, 13]
export const MORNINGS: number                                    // 9
export const LAST_CALL_DAY = 15, EVENING_FLOOR = 60              // days; minutes
export const SEQUENCE: readonly (readonly [NotificationType, number])[]  // day1 1, day3 3, day7 7, day30 30
export const NOTICE_LEADS: readonly number[]                     // [3, 2, 1]
export const NOTIFICATION_OPENS: Record<NotificationType, 'today' | 'paywall' | 'return'>
// notificationPlan, notificationOpens as §6.3
export function sequenceAnchor(i: { view: TodayView; completions: { slot: number; dayKey: DayKey }[]
  everPurchased: boolean }): DayKey | null
export function purchaseSequence(i: { now: WallMs; anchorKey: DayKey; settings: Settings
  offers?: boolean; launch?: boolean; launchEnds?: DayKey | null; sent?: NotificationType[] }): PlanItem[]
export function canRemindLater(i: { sentToday: number; scheduledToday: number }): boolean

// onboarding-steps.ts
export function onboardingSteps(questions: { key: string; isOpenText?: boolean }[]): OnboardingStep[]
export function leftCount(steps: OnboardingStep[], index: number): number
export const QUIZ_ADVANCE = 350                                  // ms
export function quizAdvances(i: { step: OnboardingStep | null; screenReader?: boolean }): boolean

// setup.ts
export function stepTogether(t: Together, field: 'years' | 'months', delta: number, maxYears?: number): Together  // 70
export function togetherMonths(t: Together): number
export function setupComplete(i: { living: LivingSituation | null; state: RelationshipState | null
  years?: number; months?: number }): boolean
export function typedNumber(typed: string, held: number, max: number): number
export function typeTogether(t: Together, field: 'years' | 'months', typed: string, maxYears?: number): Together

// quiz-scores.ts
export function scoreDimension(i: { questions: QuizQuestion[]; answers: QuizAnswers; dimension: DimensionId
  blindspotDimension: DimensionId | null }): number | null
export function quizScores(i: { questions: QuizQuestion[]; answers: QuizAnswers }): QuizScores

// rank-programs.ts
export function rankPrograms<P extends ProgramShape>(i: { programs: P[]; state: RelationshipState
  scores: Scores; completedIds?: number[]; prefer?: number[] }): P[]
export function programReason<P extends ProgramShape>(i: { program: P; state: RelationshipState; ranked: P[]
  scores: Scores; copy: ReasonCopy; nameOf: (d: DimensionId) => string }): string
export function startHere(ranked: ProgramShape[]): DimensionId | null
export function nextPrograms<P extends ProgramShape>(i: { programs: P[]; state: RelationshipState; scores: Scores
  completedIds?: number[]; after?: number[] }): NextProgramsResult<P>

// analysis.ts
export function analysisAccepts(text: string | null | undefined, programNames?: string[]): boolean
export function analysisFallback(i: { state: RelationshipState; copy: AnalysisCopy; top: string; dimension: string }): string

// account.ts
export function emailOk(s: string | null | undefined): boolean
export function hiddenEmail(account: AccountFacts | null | undefined): boolean
export function needsConfirm(account: AccountFacts | null | undefined): boolean

// paywall.ts
// paywallVariant as §6.3
export function paywallBlocks(i: { variant: PaywallVariant; launch: boolean; offering?: Offering
  quotes?: readonly unknown[]; holdsOneShot?: boolean }): PaywallBlocks
export function softOfferDue(i: { slot: number; shown: boolean; entitlements: Entitlements }): boolean
export const SOFT_OFFER_WAIT = 4000                              // ms, round 4
export function softOfferWait(seconds: unknown): number          // paywallPage.variants.soft.waitSeconds
export function softOfferWindow(i: { view: TodayView }): boolean
export function afterPurchase(i: { letterAsked: boolean }): 'letter' | 'today'
export function letterOk(text: string | null | undefined, limit?: number): boolean   // 160

// program-end.ts
// programEndStep as §6.3
export function repeats(sequenceIds: string[], doneIds: string[]): number

// me-facts.ts
export function monthsBetween(fromKey: DayKey, toKey: DayKey): number
export function together(i: { months: number | null | undefined; sinceKey: DayKey | null; nowKey: DayKey | null }): TogetherSpan | null
export function blindSpotFact(picked: DimensionId | null, scores: Partial<Scores>, order: DimensionId[]): BlindSpotFact | null
export function bandOf<B extends Band>(bands: B[] | null | undefined, score: number): B | null

// clock.ts
export function stepClock(hhmm: Clock, delta: number, avoid?: Clock | null): Clock
export function parseClock(typed: string | null | undefined): Clock | null
export function typedClock(typed: string, held: Clock, avoid?: Clock | null): Clock
```

`blindSpotFact` takes `DimensionId | null` but its check passes `"warmth"` to prove an unknown value
gives null; the guard `picked in scores` stays.

### 4.6 Where the app's version differs from the lab

Each is a change of behaviour or shape, with the check case that proves it (added to that module's
check under its own title, not under a lab title).

| Module | Lab | App | Why | Added case |
| --- | --- | --- | --- | --- |
| all | Actions are `{ i, f, d }` | `LoopAction` fields `intensity`, `feedbackType`, `dimension` | §6.3 | (fixtures) |
| `today` | A Done view carries only some fields: `opensPaywall` on the one-done branch, `final` on slot 20, `nextSlot` missing on slot 20 | Every Done carries all six fields of §6.3: `opensPaywall = locked` on both the one-done and two-done branches, `final: false` except slot 20, `nextSlot: null` on slot 20 | The two-done branch before a locked slot (actions 4 and 5 the same day, no access) had no `opensPaywall`, so the lab's `notificationPlan` set mornings for a card that never opens and `sequenceAnchor` started no purchase sequence | "today: two done before a locked action still opens the paywall": `run(5, { sameDay: 2 })` (actions 4 and 5 on 4 December) with `oneMore` on that day's row, key `2026-12-04`, slot 6 locked: `opensPaywall: true, canOneMore: false`; `notificationPlan` for it at 14:00 has no `morning` or `stillHere`, and `sequenceAnchor` gives `2026-12-04` (the lab gives nine mornings, the last line and a null anchor) |
| `position` | Returns `daysTaken: null` | No `daysTaken` field (§6.3 `Position`); `daysTaken(run)` is its own function | §6.3 | none |
| `notification-plan` | `mornings` input, used only by the lab's checks | Dropped. The plan always carries all nine mornings and the last line while a card will be open | It exists for a check, not a user | (fixtures: `upTo`) |
| `celebration-line` | `pick` defaults to the first line (the lab seeds it); a missing pool throws | `pick`, `recent`, `noRepeat` required (§6.3; F4 passes a random pick and `todayPage.celebrationLines.noRepeatWithin`). A missing or empty pool reads as `[]`; when every candidate list is empty the line is `''` | Never throw on a CMS gap; F3's fallbacks make it unreachable in practice | "celebration line: an empty pool gives an empty line, not a throw" |
| `celebration-line` | `{5n}` and `{n}` filled with `.replace` (first only) | `.replaceAll` | A template naming `{n}` twice | covered by #15 plus one assert with `{n}` twice |
| `onboarding-steps` | `onboardingSteps(questions)` makes a question step of every item | Skips an item with `isOpenText: true`: the free text is the `text` step | F3's `OnboardingContent.questions` holds "the 13 cards, then the free text" (§6.4); passed as is, the lab would count 14 cards and Setup would read 16 | "the count: a list that carries the free text counts it once": `QUIZ` plus `{ key: 'open', isOpenText: true }` still reads 15 on Setup and 13 question steps |
| `rank-programs` | `programReason` with an empty `ranked` throws | An empty `ranked` counts as lowest (the score template) | Defensive; `ranked` is empty only in the strained "nothing left" case, which shows no reason | "the one reason: an empty ranking takes the score line" |
| `paywall` | `letterOk` counts UTF-16 units | Counts code points (`[...t].length`), as Postgres `char_length` does for the 160 cap (M §3.1), as `master:…/utils/onboarding/note.ts` already did | 80 emoji would be refused by the lab and accepted by the column | "the sealed letter: the limit counts characters, not code units": 160 emoji is ok, 161 is not |
| `paywall` | `softOfferWait(seconds)` untyped | `seconds: unknown`, so the raw CMS value is passed in unvalidated | Round 4: anything not a positive finite number falls back | covered by #22 |
| `program-end` | `repeats` over numeric ids | String action ids | Action ids are strings (§6.4) | (fixtures) |
| `quiz-scores` | `quizScores` returns `{ dimensionScores, blindspotDimension }` | Also `openText` (the old `calculate-scores`), and `scoreDimension` keeps the old `isScoredQuestion` filter as a private helper | Arch §5: "the old `calculate-scores` with its own input type and its old cases" | the 18 old cases (§5.1) |
| `access` | `entitlements` fields optional | All four required (§6.3); the `?? []` guard stays | §6.3 | (fixtures: `ent`) |

Nothing else changes. In particular `today` still returns `pending` before looking at today's
completions when the next slot is 6 or more and access is pending (a Done day at action 5 shows the
skeleton while the store loads), as the lab does.

---

## 5. Rules and checks

### 5.1 Each module's check

Every check holds its lab cases from §4.3 and its added cases from §4.6. Beyond those:

| Check | Further cases |
| --- | --- |
| `time` | Sets `process.env.TZ = 'Europe/London'` first. "toWall reads the device's clock": `toWall(new Date('2026-07-01T08:00:00Z'))` is `Date.parse('2026-07-01T09:00:00Z')` (BST) and in January `T08:00Z` gives `T08:00Z`. "fromWall is its inverse": `fromWall(Date.parse('2026-07-01T09:00:00Z')).toISOString()` is `'2026-07-01T08:00:00.000Z'`; for a set of wall times across 2026 (each month's 1st at 09:00 and 23:30), `toWall(fromWall(w)) === w`. "the spring gap moves forward an hour": wall `2026-03-29T01:30Z` gives instant `01:30:00.000Z`, and `toWall` of it is `02:30Z`. "the autumn overlap takes the earlier": wall `2026-10-25T01:30Z` gives `00:30:00.000Z`. Then `TZ = 'Pacific/Chatham'`: `toWall(new Date('2026-07-01T08:00:00Z'))` is `T20:45Z`. Plain helpers: `keyOf`, `msOfKey`, `addDays` across a month and a year end, `mondayOf('2026-12-06')` is `'2026-11-30'`, `clock('09:00')` is `'9:00'`, `clockOf(at('…T07:15'))` is `'7:15'` |
| `day-key` | `TZ = 'Pacific/Chatham'` on line 1 |
| `today` | `TZ = 'Pacific/Chatham'` on line 1 |
| `notification-plan` | `TZ = 'Pacific/Chatham'` on line 1. "what a tap opens: every type has an answer": each of the nine `NotificationType`s maps to one of the three |
| `quiz-scores` | The old `calculate-scores.check.mjs` cases, each a `test()` titled by its old assertion message: two answers average; average is rounded to an integer; dimensions stay separate; unanswered question skipped; answer matching no option is skipped; option with a null score is skipped; question with no dimension is skipped; empty flow returns empty, does not throw (now `{ dimensionScores: {}, blindspotDimension: null, openText: null }`); blindspot dimension reported, and blindspot costs 15; penalty is clamped at 10; unscored blindspot dimension still reported, and no phantom dimension is invented; unanswered blindspot penalises nothing; open text captured; empty open text is null, not an empty string; unanswered open text is null; open text never scores a dimension. Fixtures as in the old file (`q`, `pick`, `blindspot`, `openText`), with `type` and `title` dropped where the input type has none |
| `paywall` | "soft offer wait: whole and fractional seconds round to whole ms": `softOfferWait(0.0015)` is `2` |

### 5.2 The two meta checks

**`purity.check.mjs`** reads every `utils/loop/*.ts` as text (via `fs` and `import.meta.url`) and
asserts, one `test()` each:

1. "rules import @/ only as types": every line containing `from '@/` or `from "@/` starts with
   `import type`.
2. "rules import nothing outside utils/loop but the domain types": every non-type import specifier
   starts with `./` and ends `.ts`; every type import from `@/` is `@/types/domain`.
3. "no React, no clock, no random": no file contains `from 'react`, `Date.now(`, `new Date()`,
   `Math.random(`, `performance.now(`.
4. "only toWall and fromWall know the zone": splitting each file at `\nexport `, no block contains a
   local getter (`/\.get(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)\(/` not
   preceded by `UTC`), `getTimezoneOffset`, or `new Date(` with a comma before its closing
   parenthesis, except the blocks that begin `function toWall(` and `function fromWall(` in
   `time.ts`.
5. "erasable syntax only": no file contains `\benum\s`, `\bnamespace\s`.
6. "every module has a check": for each `X.ts` except `types.ts`, `X.check.mjs` exists.

**`coverage.check.mjs`** reads the lab check at
`new URL('../../../../docs/design/ledge/v1-revision-loop.check.mjs', import.meta.url)`, extracts every
title from `/^test\("(.+?)", /gm`, then reads every `utils/loop/*.check.mjs` and collects their
`test(` titles the same way (single or double quotes). One `test()`: "every lab case has a home":
for each of the 56 lab titles, some app title equals it or starts with it followed by ` · `.
A second: "the lab still has 56 cases", so a lab change shows up here first. A third, "every LOOP
export has a home": load the lab file with `createRequire(import.meta.url)` (as the lab check does),
`await import()` every `utils/loop/*.ts` except `types.ts`, and assert each of the 75
`Object.keys(LOOP)` is exported by the module §4.2 names for it (the table is written into the
check as a plain object, name to module).

### 5.3 Commands

- One module: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/today.check.mjs`
  from `good-partner/`.
- All of F2: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test 'src/utils/loop/*.check.mjs'`.
- Everything: `npm run check` (the glob `src/**/*.check.mjs` picks the new files up; no registration).
- The lab, unchanged: `node --test ../docs/design/ledge/v1-revision-loop.check.mjs`.

---

## 6. Contracts

| | |
| --- | --- |
| Consumes | `types/domain.ts` (architecture §6.1), type-only |
| Provides | Architecture §6.3, all of it, at the paths of §4.2 here. Tightened, not changed: the `ProgramShape` functions are generic (`P extends ProgramShape`); `TodayView` `done` fields have the meanings in §4.4; the extra types of §4.4 |
| Consumers | F4 (`useLoop`, `useLoopActions`, `useNextOffer`, fixtures), and through F4 or directly every wave 3 slice. A wave 3 slice may import `@/utils/loop/*` freely: it is a contract file |

Who calls what, so the builder names things for their callers: F4 calls `dayKey`, `nextMorning`,
`today`, `position`, `scores`, `resolveAccess`, `canStart`, `celebrationLine`, `beatOf`,
`swapTarget`, `profileKey`, `rankPrograms`, `programReason`, `nextPrograms`, `programEndStep`,
`afterPurchase`, `paywallVariant`; S1 `laterOptions`, `typedLater`, `softOfferWindow` (via S6),
`clock`; S3a `onboardingSteps`, `leftCount`, `quizAdvances`, `QUIZ_ADVANCE`, `stepTogether`,
`typeTogether`, `setupComplete`, `togetherMonths`, `quizScores`, `startHere`, `strongest`; S3b
`analysisAccepts`, `analysisFallback`, `emailOk`; S4 `gains`, `together`, `lowest`, `blindSpotFact`,
`bandOf`, `stepClock`, `parseClock`, `typedClock`, `hiddenEmail`, `needsConfirm`; S5
`notificationPlan`, `sequenceAnchor`, `notificationOpens`, `canRemindLater`; S6 `paywallBlocks`,
`softOfferDue`, `softOfferWait`, `softOfferWindow`; S7 `repeats`, `daysTaken`, `letterOk`.

---

## 7. Files

All under `good-partner/src/utils/loop/`, all created. Every `.ts` but `types.ts` has a
`.check.mjs` beside it.

| File | Job |
| --- | --- |
| `types.ts` | §6.3's types and §4.4's additions. No values |
| `time.ts` | Day keys, minutes, Monday, clock formatting; `toWall` and `fromWall`, the only zone-aware code |
| `day-key.ts` | `dayKey`, `nextMorning` (M §4.1) |
| `profile-key.ts` | `profileKey` (M §4.5) |
| `access.ts` | `resolveAccess`, `canStart` (M §4.7) |
| `today.ts` | `openedOn`, `today` (M §4.2) |
| `position.ts` | `position`, `daysTaken` (M §4.3) |
| `scores.ts` | `scores` (M §4.4), `gains`, `strongest`, `lowest` |
| `celebration-line.ts` | `celebrationLine` (M §4.8) |
| `beat.ts` | `BEATS`, `beatOf` (round 3 §3) |
| `swap-target.ts` | `swapTarget` (D §8.4) |
| `later-options.ts` | `laterOptions`, `typedLater` (D §8.2) |
| `notification-plan.ts` | The plan, the purchase sequence, what a tap opens, the constants (M §4.9, D §10) |
| `onboarding-steps.ts` | The flat step list, the count, the one-tap advance (D §7) |
| `setup.ts` | Time together: steppers, typing, months, Continue (D §7) |
| `quiz-scores.ts` | `scoreDimension`, `quizScores` (the old `calculate-scores`) |
| `rank-programs.ts` | Ranking, the reason, Start here, the next-program lists (M §4.6, D §12) |
| `analysis.ts` | What is accepted from the model, the fallback (M §3.9) |
| `account.ts` | `emailOk`, `hiddenEmail`, `needsConfirm` |
| `paywall.ts` | Variant, blocks, the soft offer and its wait, after a purchase, `letterOk` (D §11) |
| `program-end.ts` | `programEndStep`, `repeats` (D §12) |
| `me-facts.ts` | `monthsBetween`, `together`, `blindSpotFact`, `bandOf` (D §13) |
| `clock.ts` | `stepClock`, `parseClock`, `typedClock` |
| `purity.check.mjs` | §5.2: imports, no clock, the zone rule, erasable syntax, a check per module |
| `coverage.check.mjs` | §5.2: every lab title has a home |

Also edited: this spec's "As built". **Foreign edits:** none expected. F2 deletes nothing; D0 has
already removed `utils/scoring/**` and `utils/program/**`.

---

## 8. Gallery scenarios

None. F2 has no screens.

---

## 9. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` green from `good-partner/`, and
one commit (`feat(rules): …`).

1. **The ground rule and the import pattern (riskiest first).** Write `types.ts`, `time.ts` with
   `toWall`/`fromWall`, `time.check.mjs` (§5.1), and `purity.check.mjs` (§5.2, all six cases). This
   proves under Node 24 that a `.ts` module importing `import type … from '@/types/domain'` and a
   sibling `./x.ts` loads, and that the zone cases hold. If `@/types/domain` does not exist yet
   (D0 not merged), stop: F2 depends on it. After: `node … --test 'src/utils/loop/*.check.mjs'` passes.
2. **Day key, profile key, access.** `day-key.ts`, `profile-key.ts`, `access.ts` and their checks:
   cases 1 to 5, 42, 56. After: those titles pass.
3. **Today and position.** `today.ts`, `position.ts`: cases 6 to 13, 46, and §4.6's two-done case
   (its `notificationPlan` half waits for task 5; write the `today` half now and the rest in task 5).
4. **Scores, the line, the beat, swaps, later today, clock.** `scores.ts`, `celebration-line.ts`,
   `beat.ts`, `swap-target.ts`, `later-options.ts`, `clock.ts`: cases 14 to 18, 22 (beat part), 35,
   48, 53, 54, and §4.6's celebration cases.
5. **Notifications.** `notification-plan.ts`: cases 19 to 21, 24 to 28, the `upTo` helper, the
   two-done case's plan half, the every-type case.
6. **Onboarding.** `onboarding-steps.ts`, `setup.ts`, `quiz-scores.ts`: cases 22 (advance part), 29
   to 31, 52, the open-text count case, and the 18 old `calculate-scores` cases (read them with
   `git show master:good-partner/src/utils/scoring/calculate-scores.check.mjs`).
7. **Programs, analysis, account.** `rank-programs.ts`, `analysis.ts`, `account.ts`: cases 23, 32 to
   34, 36, 37, 44, 45, 55, the empty-ranking case.
8. **Paywall, the end, Me.** `paywall.ts`, `program-end.ts`, `me-facts.ts`: cases 22 (wait part), 38
   to 41, 43, 47, 49 to 51, the letter code-point case, the fractional-seconds case.
9. **Coverage and hand-back.** `coverage.check.mjs` (§5.2). Run §10 in full. Fill "As built" with
   anything that differs from this spec, the final count of app cases, and the foreign edits (none
   expected).

---

## 10. Acceptance

From `good-partner/`:

1. `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings, every check passes.
2. `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test 'src/utils/loop/*.check.mjs'` passes,
   including `coverage.check.mjs` (all 56 lab titles found) and `purity.check.mjs`.
3. `rtk proxy grep -rn "@/" src/utils/loop --include=*.ts | rtk proxy grep -v "import type"` prints
   nothing (architecture §5's grep, made strict).
4. `node --test ../docs/design/ledge/v1-revision-loop.check.mjs`: 56 pass; `git diff feat/v1-app --stat -- ../docs/design`
   is empty (the lab is not touched).
5. `git diff feat/v1-app --stat` lists only `good-partner/src/utils/loop/**` and this spec.
6. Every name in §4.2 is exported from the module named there: `coverage.check.mjs`'s third case.

---

## 11. Left for the device pass

- `fromWall` in the spring-forward gap and the autumn overlap on Hermes, not only on Node: set a
  reminder whose wall time falls in the gap on a device in a zone with a change, and see it fire an
  hour later rather than not at all. Unlikely to be met (it needs a morning or reminder time between
  01:00 and 02:00).
- The day rolling over at the morning time on a real clock (architecture §10), which exercises
  `dayKey` through F4's `useNow`.

## 12. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | A Done day with two completions before a locked slot: the lab leaves `opensPaywall` unset | `opensPaywall: true` there; no mornings, and the purchase sequence starts (§4.6) |
| 2 | F3's quiz list carries the free text as its last item | `onboardingSteps` skips `isOpenText` items (§4.6) |
| 3 | `quizScores` returns `Partial<Scores>`; `OnboardingResult.scores` needs all six | F2 adds no filling rule. `check:content` asserts every dimension has scored questions; S3a reads each dimension and treats a missing one as a content error |
| 4 | The letter's 160 counted in UTF-16 by the lab | Code points, matching the column (§4.6) |
| 5 | A missing or empty celebration pool | Empty line, no throw (§4.6) |
| 6 | `programReason` with an empty ranking | Score template (§4.6) |
| 7 | "No RevenueCat key is open" and "customer info failed with nothing cached is open" (M §4.7) cannot be told from `Entitlements` | Not F2's: F4's `useEntitlements` reports `premium: true` (or the equivalent) in those cases. `resolveAccess` stays as the lab has it |
| 8 | The emailOk, hiddenEmail and needsConfirm rules have no module in architecture §5's list | `account.ts`, inside F2's ownership |
| 9 | A new `LOOP` export or lab case after this spec | `coverage.check.mjs` fails on a new case title; a new export is caught at review. Either is ported under §4's rules |
| 10 | Template filling (`{dimension}`, `{top}`) in `programReason` and `analysisFallback` duplicates what `utils/content/format.ts` might offer | Kept in the rules, as the lab has it, so the edge function's copy (S3b) and the app agree on one source |

## Contract amendments requested

None. §6.3 is built as written; §4.4 and §4.5 only tighten it.

## As built

Built on `feat/v1-rules`, 5 December 2026. 22 modules plus `types.ts` under `good-partner/src/utils/loop/`,
each with a `.check.mjs`, plus `purity.check.mjs`, `coverage.check.mjs` and a shared `fixtures.mjs`.

**Final proof** (from `good-partner/`):

- `npm run typecheck`: exit 0, no output.
- `npm run lint`: exit 0, 0 errors, 0 warnings.
- `npm run check`: `tests 266 · pass 266 · fail 0`.
- `node … --test 'src/utils/loop/*.check.mjs'`: `tests 104 · pass 104 · fail 0`, including coverage (56 of 56
  lab titles found, 75 of 75 `LOOP` exports in their modules) and purity (six rules).
- `rtk proxy grep -rn "@/" src/utils/loop --include='*.ts' | rtk proxy grep -v "import type"`: nothing.
- `node --test ../docs/design/ledge/v1-revision-loop.check.mjs`: `pass 56 · fail 0`; `docs/design` untouched.
- `git diff feat/v1-app...HEAD --name-only`: only `good-partner/src/utils/loop/**` and this spec.

**The review** (`2026-12-05-v1-app-build-spec-review-foundations.md`, section 03), both "should fix":

1. *celebrationLine never calls `pick` on an empty list.* Built so: every pick goes through `choose(l)`, which
   returns `''` for an empty list without calling `pick`, and the dry-pool branch falls back to `''`. The case
   "celebration line: an empty pool gives an empty line, not a throw" passes a `pick` that throws on an empty
   list, for slots 20, 5, 1, a carried card, a plain slot and a vulnerable one, with no pools and with empty pools.
2. *Titles double-quoted; coverage matches with the lab's own regex.* Every app `test(` title is in double quotes,
   and `coverage.check.mjs` extracts app titles with `/^test\("(.+?)", /gm`, the same as the lab's.
   Notes 3 and 4: the old `calculate-scores` check's 18 assertion messages are 18 tests (the spec's list of 16
   splits "blindspot dimension reported"/"blindspot costs 15" and "unscored blindspot…"/"no phantom…" into two each).

**Differences from the spec, and decisions**

- **`TZ` is set as the first statement after the imports, not on line 1.** `import/first` warns on a statement
  above an import; ESM imports are hoisted, so the effect is the same (review note 4). Applies to `time`,
  `day-key`, `today`, `notification-plan`.
- **`fixtures.mjs`** holds the lab check's fixtures ported per §4.3 (`A`, `seq`, `run`, `row`, `ent`, `card`,
  `done`, `locked`, `upTo`, `QUIZ`, `PROGRAMS`, `SC`, `COPY`, `nameOf`, `ORDER`), shared by the checks rather than
  copied into each. It is not a `.check.mjs`, so the runner and the coverage check ignore it.
- **`paywall.ts` came forward from task 8 to task 5,** because lab case 28 (in `notification-plan`) imports
  `paywallVariant`. Its check landed with it.
- **`pad` is exported from `time.ts`** (`clock.ts` needs it), as §4.2 allows.
- **Lab fixtures the app types require:** `dayKey`/`nextMorning` checks pass `enrolledOn: null` where the lab
  omits it; `notificationPlan` checks pass `enrolledOn: "2026-12-01"` (§6.3 makes it a required `DayKey`; no lab
  result changes); views in plan and paywall cases are full `TodayView`s (`locked(6)` carries `doneSlot: 5`).
- **Added cases beyond §4.6 and §5.1,** each under its own title: days taken; lowest/strongest of nothing; a typed
  later time at its limit; `canRemindLater`; 59 versus 60 words in the analysis; `typedNumber` bounds;
  `letterOk(null)`; `{n}` named twice in a stage-end line.
- **`blindSpotFact`** returns null if `lowest` finds nothing (unreachable once `picked in scores`; a type guard).
- **`coverage.check.mjs`'s third case** also asserts each non-function `LOOP` constant equals the lab's value.
- `analysisAccepts` keeps the lab's form (rejects 60 words or more, two or three sentences), as agreed with S3b.

**Foreign edits:** none. **Copy gaps:** none (F2 returns keys and numbers). **Pending SQL:** none.
**Blocked:** nothing.

**For the next slices:** all types come from `@/utils/loop/types`; a module is imported by its own path
(`@/utils/loop/today`). `celebrationLine`, `position`, `scores`, `notificationPlan`, `programEndStep`,
`paywallVariant`, `canStart` take every input as required (§6.3): F4 passes `recent`, `noRepeat`, `pick`,
`target`, `earlier`, `completedPrimaries`, `sentToday`, `lock`, `letter`, `firstSeenOn`, `priorRuns`.
`softOfferWait` takes the raw CMS value. A Done `TodayView` always carries `opensPaywall`, `nextSlot`, `final`.

**Left for the device pass:** as §11 (`fromWall` in a DST gap on Hermes; the day rolling over on a real clock).

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **`letterLimit` lives beside `letterOk`** in `utils/loop/paywall.ts`, with `LETTER_MAX` (wave 4's tidy
  pass); `hooks/use-letter.ts` seals against `letterOk(text, letterLimit(cms))`.
- **The dimensions' order is not a rule here.** The app draws the CMS's order; the content is put in the
  design's order by the studio import's `orderDimensions` (`studio-gp/scripts/revision-sources.mjs`, ledger
  ruling 27, spec 04's J3).
- The runtime fixes changed no rule here: the three crashes the simulator found were in parts and
  screens, not in `utils/loop/`.
