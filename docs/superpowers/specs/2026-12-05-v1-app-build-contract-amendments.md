---
name: v1-app-build-contract-amendments
description: The binding rulings on every contract amendment and cross-spec clash in the fourteen build specs of the v1 app build (2026-12-05). One section per slice that must act (F1, F3, F5, F4, S1, S2, S3a, S3b, S4, S5, S6, S7) with exact names, signatures, props and copy paths, then one table of every request and its ruling. Read your slice's section and §0 before building; read it before revising any spec `2026-12-05-v1-app-build-NN-*.md`.
---

# v1 app build: contract amendments

5 December 2026. **This file wins over the architecture's §6 and over every slice spec where they
differ. On everything else, a slice's spec review wins over its spec.** "A" is the architecture,
`NN` a build spec, "review" the spec review that covers it. Paths are under `good-partner/src/`.
Built code (D0, F1, F2) is quoted as it stands in the tree.

A builder reads §0 and their own section. §13 lists every request and clash with its ruling.

---

## 0. For every slice

### 0.1 Copy names: F3's `Copy` is the truth

| A spec writes | Read it as |
| --- | --- |
| `Copy.chrome.retry` (07, 09, 10, 11, 14) | `Copy.chrome.retryCta` |
| `Copy.chrome.loading` (07) | `Copy.chrome.loadingLabel` |
| `Copy.chrome.back` (09, 10) | `Copy.chrome.backCta` |
| `Copy.chrome.close` (13) | `Copy.chrome.closeCta` |
| `Copy.chrome.continue` (14) | `Copy.chrome.continueCta` |
| "the generic error heading and body"; gaps `errorHeading`, `errorBody` (07, 08, 09, 11) | `Copy.chrome.genericErrorState.heading`, `.body`. No gap is added |
| The effort words | `Copy.chrome.effortLabels.easy`, `.moderate`, `.vulnerable` |
| Gap `writeFailed` (07) | `Copy.today.status.saveFailed` |
| Gap `noProgramHeading` (07) | `Copy.today.status.noProgramTitle`. `noProgramBody` stays a gap |
| The card's hints (07) | `Copy.today.card.flipHint`, `.backHint`, `.sourcesMore` |
| Gaps `loading`, `unavailableTitle`, `unavailableBody`, `purchaseFailed`, `restoreNothing` (13) | `Copy.paywall.store.loading`, `.noOfferingTitle`, `.noOfferingBody`, `.purchaseError`, `.restoreError`; the no-offering close link is `.noOfferingCta` |
| Terms and privacy links (13 A4) | `Copy.paywall.legal.restore`, `.terms`, `.privacy`, `.termsUrl`, `.privacyUrl` (an empty URL hides its link) |
| The next-program lines (14) | `Copy.today.nextProgram.title`, `.overline`, `.stateLabel`, `.chooseCta`, `.lockedLabelOne`, `.lockedLabelOther`, `.startError`, `.backA11y`, `.emptyState.heading`, `.emptyState.cta`. No gap is added |
| Gaps `chartLabel`, `chartValue` (11) | `Copy.me.kept.chartA11y`, `.chartValueA11y` |
| `Copy.me.kept` leaves (11) | `living.{cohabitants, separated, ldr}`, `yearsTogether`, `yearTogether`, `blindSpotDiffer`, `blindSpotMatch`, `chartTitle`, `pro`, `statActions`, `statFocus`, `empty`, `strongest`, `grow`, `blindSpot`, `manage`, `signOut`, `cancel`, `chartA11y`, `chartValueA11y`, `notificationsOff`, `openSettings`, `noScores`, `loadError` |
| `useChrome()` | Only the kept `components/sheet.tsx` and `components/ui/button.tsx` call it. New code calls `useCopy().chrome` |

Every gap file exports `gaps` (04 §7). Where a spec names `programGaps`, `MeGaps` or
`paywallGaps`, read `gaps`. A gap shared by two slices takes the same key and the same words in
each slice's own file, so wave 4 lands one line:

| Keys | In | Words |
| --- | --- | --- |
| `tileDone`, `tileCurrent`, `tileLater` | `copy-gaps/today.ts`, `copy-gaps/program.ts` | 08 §7's. 07's `tileToday` reads `tileCurrent` |
| `clockEarlier`, `clockLater`, `clockField` | `copy-gaps/today.ts`, `me.ts`, `notifications.ts` | Each slice's draft; 12's `earlier`, `later`, `field` read these names |

### 0.2 Each screen-level thing has one drawer

| Thing | Drawn or owned by | So |
| --- | --- | --- |
| The onboarding top row (Back and the count) on every paper step, the program step, the account step and the sign-in side screen | S3a's HUD | S2's locked `ProgramScreen`, S3b's `AccountStep` and `SignInFlow` draw no top row and no back icon |
| `ScreenShell` and the pinned foot of the program step, the account step and sign-in | The screen's owner (S2, S3b), once | S3a renders them bare in the step's slot: no second `ScreenShell`, no HUD footer |
| The back icon on `board` | S2's live form, as its first content row | The shell's HUD draws none |
| Android back on `today`, `board`, `profile`, `next` | The shell's one `BackHandler` (`planBack`) | `ProgramRegion` (08 §4.2) and `NextProgramRegion` (14 §4.4) register none. A sheet and a full screen keep their own |
| Android back in onboarding | S3a's one `BackHandler` | It asks the step's `registerBack` handler first |
| `FullScreenFrame` | The screen component itself (`PaywallScreen` in `full`, `LetterWrite`, `ProgramMoment`, `LetterReturn`) | The host draws no frame. It owns the rise, `useCoverHud`, `useModalOverlay` and the back swallow for all four |
| The soft offer's scrim, panel and both motions (`presentation: 'over'`) | S6's `PaywallScreen` | The host mounts it bare |
| `DoneActionSheet`, `ClockSettingSheet` | Mounted once by F4's home scene, in the overlay | S1, S2 and S4 never mount them outside a scenario |
| The notification ask sheet | S5's `NotificationsHost`, in the overlay | S1 only awaits `ask()` |
| Every other sheet of S1, S2, S4, S7 | A `Sheet` inside its region | Rendered as a direct child of the `Region`, after the screen's `ScreenShell`, never inside scroll content (F4 A1) |

### 0.3 Gallery scenarios

A scenario is registered once, by the slice whose component it renders.

| Still id | Registered by | Dropped from |
| --- | --- | --- |
| `sheet.notification-time` | S5 | 07 §8 and S1's acceptance |
| `today.waiting · action 6, after the letter`, `today.waiting · the second program`, `today.program-complete` | S1 | 14 §8 |
| `ending · one program bought`, `ending · a lapsed subscriber` | S6 (the same render as its `paywall.upgrade · no credit package` and `paywall.upgrade · a lapsed subscriber`, under the lab's second id, group `endings`) | 14 §8 |
| The lab's `waiting` group (three paywall stills) | S6 | A §5 S1's acceptance; S1's own are the `today.waiting · …` ids |

S7's acceptance "one per lab still in `letter`, `ending`, `endings`" is met by these files together.
A scenario names one of F4's fourteen `FixtureName`s; no slice adds a fixture. What a fixture
cannot express goes through `Scenario.edit` and `Scenario.content` (§4.6). "`lapsed` at 20" (13)
and "`oneShot` finished" (14) are `finished` with `patch: { entitlements }`.

### 0.4 F2 and F1 as built

- Types come from `@/utils/loop/types`; a rule is imported by its own module
  (`@/utils/loop/today`). `clock` and `clockOf` are in `time.ts`; `stepClock`, `parseClock`,
  `typedClock` in `clock.ts`; `typedNumber`, `stepTogether`, `typeTogether` in `setup.ts`;
  `QUIZ_ADVANCE` in `onboarding-steps.ts`.
- `daysTaken` takes a `LoopRun`, not F4's `Run`. S1 and S7 call
  `daysTaken({ programId: run.programId, enrolledOn: run.enrolledOn, sequence: [], completions: run.completions })`.
- One `Program` to `ProgramShape` adapter: F4's `toShape` (§4.4). 09's own `toShape` is not built.
- `DB_ERROR.notSignedIn` is now `DB_ERROR.denied` (`'42501'`), and `dbErrorKind` returns
  `'denied'`. It covers a missing session and a row-security refusal: **no slice signs a user out
  on it.**
- Anything that decides after an `await` reads the query cache, not a value captured at render.

---

## 1. F1 Database: follow-up

No ruling asks F1 to build anything. Facts the other slices read:

| Point | Ruling |
| --- | --- |
| `utils/supabase/api/auth-rules.ts`, `auth-rules.check.mjs`, `analysis.check.mjs` | **Ownership moves to S3b** (10 B). A §4.1's F1 row reads "except `auth.ts`, `auth-rules.ts`, `analysis.ts` and their checks". F1 created none of them |
| `emailInUse` | Stays as built: throws `GP301` (`DB_ERROR.emailChecksSpent`) past either cap (ten a day per caller, thirty per client address). If S3b's spike takes Branch A it has no caller; S3b reports it and wave 4 decides its removal. F1 does nothing now |
| `fetchCompletions` | Stays as built (every run, by `completed_at`). F4 filters by run and sorts by slot (§4.3) |
| A swap or completion on another user's run | Refused with `GP101` or `GP001` (the trigger speaks first), not `42501`. No caller branches on the difference |
| Email confirmations on | A guest's `updateUser({ email })` sends the `email_change` mail; S3b verifies with `type: 'email_change'` |
| Months together | The server's bound is 0 to 1200. F4 writes 1 to 1200; S4 prints up to 1200 (§9) |

---

## 2. F3 Content

F3 is being built from 04 as written. Nothing in its contract changes. Follow-up tasks, on
`feat/v1-content` if still open, else in wave 4's content pass:

| # | Task | Why |
| --- | --- | --- |
| 1 | `useChrome()` keeps `loading` and `closeCta` (04 §4.6's alias). `retry` and `genericError` (01 amendment 2) are **not** kept: F3 moves D0's `app/index.tsx` to `useCopy().chrome`, as 04 §8 lists | 01 A2, granted in a changed form |
| 2 | `check:content` fails when any sequence slot's `action`, `backup` or `alternate` does not resolve to a published action, and when the open-text question is not last. Add the case if 04 §5.4 does not already hold it | F2 code review rows 1 and 4 |
| 3 | Hand-back line for F4: `Copy.today.celebrationLines` holds the pools plus `noRepeatWithin` (number) and `programEndStats` (string); F4 passes F2 only the `string[]` members | Foundations review, 04 note 5 |
| 4 | Nothing to add for 13 A4 (`termsUrl`, `privacyUrl`) or 14 (`today.nextProgram`): 04 §4.2 already carries both | |
| 5 | Wave 4: the shared gap keys of §0.1 land once, proposed at `todayPage.position.{tileDone, tileCurrent, tileLater}` and `config.chrome.{clockEarlier, clockLater, clockField}`. `todayPage.programScreen.feedbackLabel` has no reader: retire it or ask the owner | 08 risk 1 |

---

## 3. F5 Parts (next to be built)

F5 builds 05 with these changes. Every name below is final.

### 3.1 Import from F2 from the start (05 amendments 2 and 3: refused)

F2 is merged and its signatures fit.

- `stage-tiles.tsx`: `import type { TileState } from '@/utils/loop/types'`. No local union, no
  re-export. Consumers import `TileState` from `@/utils/loop/types`.
- **`components/ui/typing.ts` and `typing.check.mjs` are not created.** Task 4 is dropped. The
  steppers import `stepClock`, `parseClock`, `typedClock` from `@/utils/loop/clock`, `typedNumber`
  from `@/utils/loop/setup`, `clock` from `@/utils/loop/time`. F2's `clock.check.mjs`,
  `setup.check.mjs` and `time.check.mjs` already hold every case 05 §5.2 lists.
- Acceptance (05 §11): drop `typing.check.mjs`; the import grep allows `@/utils/loop/{types,clock,setup,time}`
  under `components/ui`. Parts still import no data, copy or hook.

### 3.2 Final props

```ts
// spider.tsx
export type SpiderProps = {
  dimensions: { id: DimensionId; name: string }[]   // drawn in this order, clockwise from the top
  scores: Scores
  size?: number                        // 300. Results, Me, program moment 330; stage moment 290; Done strip 92; return baseline 84
  labels?: boolean                     // true
  printed?: boolean                    // false
  gains?: Partial<Scores>
  gainLabel?: (n: number) => string    // formats a gain; without it no gain is drawn
  ghost?: Scores | null; ghostLabel?: string
  mark?: DimensionId | null; markLabel?: string
  step?: { dimension: DimensionId; from: number; to: number } | null
  draw?: boolean
  active?: boolean                     // true
  delay?: number                       // 0: ms after `active` turns true
  night?: boolean                      // defaults to useOnNavy()
  accessibilityLabel: string }
export function Spider(p: SpiderProps): ReactNode
export function forgetSpiderPlays(): void

// stage-tiles.tsx
export type StageTilesProps = { tiles: { n: number; state: TileState }[]
  variant: 'today' | 'program'; locked?: boolean
  justDone?: number | null; justDelay?: number    // ms the just-done tile holds its look (0)
  onPressDone?: (n: number) => void; label: (n: number, state: TileState) => string }

// stage-row.tsx
export type StageRowProps = { title: string; intent: string; intensity: Intensity
  intensityWord?: string; intensityLabel?: string
  tiles: StageTilesProps['tiles']; locked?: boolean; lockLabel?: string
  preview?: boolean     // a locked row keeps its intent at full strength and dims only its tiles
  divider?: boolean     // the 2 px rule and 20 padding above: every row after the first
  onPressDone?: (n: number) => void; tileLabel: StageTilesProps['label'] }

// score-delta.tsx
export type ScoreDeltaProps = { name?: string; from: number; to: number; tone: 'success' | 'mint'
  play?: boolean; delay?: number; accessibilityLabel?: string }

// envelope.tsx (kept; one optional prop added)
export function Envelope(p: { pose: SharedValue<EnvelopePose>; label: string
  scheme?: 'light' | 'dark' }): ReactNode          // default: the device's

// apple-button.tsx (kept; one optional prop added)
type AppleButtonProps = { onPress: () => void; loading?: boolean
  type?: 'continue' | 'signIn' }                   // 'signIn': AppleAuthenticationButtonType.SIGN_IN; 'continue': .CONTINUE

// typed-field.tsx, clock-stepper.tsx, number-stepper.tsx: as 05 §4.8
export type ClockStepperProps = { value: Clock; onChange(next: Clock): void
  step?: number; avoid?: Clock | null; accept?: (t: Clock) => boolean
  onDraft?(t: Clock | null): void
  labels: { earlier: string; later: string; field: string; done?: string } }
export type NumberStepperProps = { value: number; min: number; max: number; unit: string
  onChange(next: number): void; unset?: boolean
  labels: { fewer: string; more: string; field: string; done?: string } }

// lined-field.tsx
export type LinedFieldProps = { value: string; onChange(t: string): void; placeholder: string
  limit: number; accessibilityLabel: string; counter?: (left: number) => string
  size?: 'page' | 'sheet' }                        // 'page'

// pick-row.tsx, choice-row.tsx, meta-row.tsx, link.tsx (05 amendment 1: granted as written)
export type PickRowProps = { label: string; selected: boolean; onPress(): void
  kind: 'radio' | 'check'; disabled?: boolean }
export type ChoiceRowProps = { label: string; sub?: string; value?: string
  valueTone?: 'meta' | 'strong'; onPress(): void; accessibilityLabel?: string }
export type MetaRowProps = { text: string; intensity: Intensity; intensityLabel: string }
export function Link(p: { onPress(): void; children: ReactNode; className?: string
  tone?: 'accent' | 'quiet' | 'danger' }): ReactNode   // 'accent'
export function LinkRow(p: { children: ReactNode }): ReactNode
```

`TypedFieldProps`, `SegmentedProps`, `NoticeProps`, `LetterPaperProps`, `SheetHeaderProps`,
`Ledge.inert`, `Ledge.onPressOut`: as 05 writes them.

### 3.3 Meanings the feature slices build on

| Prop | Meaning |
| --- | --- |
| `Spider.active`, `delay` | Nothing plays while `active` is false. Without `draw` the chart is whole and at rest; with `step`, the point and its printed number rest at `step.from`. When `active` is or turns true, after `delay` ms: the draw plays (if `draw`), and the step plays. With both, the step starts when the draw's shape has landed (draw T + 800) |
| `Spider.gainLabel` | 11's `gainText` reads `gainLabel`. One name |
| `Spider.night` | S7 passes it on the program moment; S6's baseline and S1 leave it out |
| `ScoreDelta.play` | Omitted: the whole delta, at rest. `false`: `name` and `from` only, the arrow and `to` not drawn, their room kept. True at mount or turning true: the arrow shows and `to` lands after `delay`. 14's `reveal` reads `play` |
| `StageRow.preview` | 08 amendment 2's second look. It is this prop, not the presence of `intensityWord` |
| `Envelope.scheme` | When given, every colour comes from that scheme, the `dark:` classes included (they become styles from `Colors[scheme]`) |
| `SpiderProps.size` | A §6.5's "160" is wrong; the Done strip is 92 (05 amendment 4) |

### 3.4 Also

- `primitives-gallery.tsx` (rewritten by F5) imports nothing from `components/table/question-card`:
  S7 deletes that file.
- The foreign edits 05 §7 lists stand. `apple-button.tsx` and `envelope.tsx` join §7 as F5's own edits.

---

## 4. F4 Shell

Spec 06 is being revised by its author from its review and from this section. The shell review's
findings bind F4 as written, except findings 8, 9 and 13, which are ruled here.

### 4.1 Its five amendments

| # | Ruling |
| --- | --- |
| A1 | **Granted**, as three edits to two frozen files, every signature kept. `components/stage/stage.tsx`: `useModalOverlay(open)` under a `RegionIdCtx` counts in a second counter that does not hide the world; new export `useModalOpen(): boolean` (either counter above zero; false with no stage), held in `StageCtx`. `components/sheet.tsx`: (a) a sheet in a region calls `onClose()` when it is open and the camera's region stops being its own; (b) its HUD cover and modal count follow `mounted && (regionId === null \|\| controller.region === regionId)`, the region read through `useOptionalStage()`; (c) in a region, its root carries `accessibilityViewIsModal`. Judged on the code: `stage.tsx` hides the whole world while `modals > 0` (line 643), and a region sheet is inside the world, so today it hides itself. `Sheet` is the only caller of `useModalOverlay` and no sheet is in a region today, so no caller changes. Not granted: an edit to `region.tsx`. Android has no isolation for a region sheet in this build; it is a device-pass item, and if TalkBack escapes, wave 4 moves region sheets to an overlay portal behind the same `Sheet` props |
| A2 | **Granted, with a condition.** For task 12 only, F4 may run one Metro, one simulator and Maestro's `shell-smoke.yaml` on it, against the local stack as F1 left it (no `supabase db reset`; signing up guests is fine). It uses a development build already installed; it builds none. If the simulator does not boot, has no development build, or the app does not connect after two tries, the walk moves to wave 4's integration, "As built" says so, and the slice closes on the three commands. The walk never holds the slice |
| A3 | **Granted**, with §4.2's store form, §4.4's `accountOf` and `toShape`, and §4.6's scenario additions |
| A4 | **Granted in a changed form.** `signInWithApple` and `signInWithGoogle` already exist in `auth.ts`: F4 leaves both as they are and calls neither. It stubs the seven that do not exist (`ensureGuestSession`, `linkApple`, `linkGoogle`, `claimEmail`, `sendSignInEmail`, `verifyEmailCode`, `resendConfirmation`) and `AuthOutcome`. `SignInFlow`'s stub takes the optional `registerBack`. `utils/notifications/device.ts` is created with a no-op `clearDeviceNotifications` |
| A5 | **Granted**, with §4.5 in place of 06 §4.11's step table |

### 4.2 The store offer: one query, one owner, one shape

F4 owns the query. S6 reads it and declares no key and no fetcher.

```ts
// utils/revenuecat.ts
export type StoreOfferings = PurchasesOfferings            // the SDK's own object, unmapped
export function fetchOfferings(): Promise<StoreOfferings | null>   // null with no key

// hooks/query-keys.ts
export const storeOfferingsQueryKey: readonly unknown[]    // ['revenuecat', 'offerings']

// hooks/use-store-offer.ts
export const storeOfferingsQuery   // queryOptions({ queryKey: storeOfferingsQueryKey, queryFn: fetchOfferings,
                                   //   enabled: isRevenueCatConfigured, staleTime: 5 min, retry: 1 })
export type StoreOffer = { status: 'loading' | 'ready' | 'none'; launch: boolean
  launchEnds: DayKey | null; headline: string | null; offeringId: string | null }
export function useStoreOffer(): StoreOffer

// hooks/store-rules.ts (pure)
export function storeOfferOf(o: { current: { identifier: string; metadata?: Record<string, unknown>
  availablePackages?: { identifier: string }[] } | null } | null): StoreOffer
```

The cache under `storeOfferingsQueryKey` holds what `Purchases.getOfferings()` returned and nothing
else. `storeOfferOf` takes 13 §4.1's rules exactly, and its check takes 13's cases:

- `status`: `none` with no key, a failed fetch, no current offering, or a current offering with no
  `$rc_annual` package; `loading` while the query is pending; else `ready`.
- `launch`: `metadata.pricing === 'launch'`, or, only when `metadata.pricing` is absent,
  `identifier === 'launch'`. False unless `ready`.
- `launchEnds`: `metadata.launchEnds` when a real `YYYY-MM-DD`, else null. `headline`:
  `metadata.headline` trimmed and non-empty, else null.

Inside a fixture `useStoreOffer()` returns the fixture's. `hooks/use-store.ts` is S6's file: **F4
creates no stub there** (13 A1 refused), and the name `useLaunchPricing` is not built (12 A1).
`FullScreen`'s paywall member gains `trigger: PaywallTrigger` (shell review 15); consumers test
only `nav.full === null` and `.screen`.

### 4.3 `useLoop` and `useLoopActions` against F2's real signatures

| Call | Passes |
| --- | --- |
| `toLoopRun`, `Run.completions` | The run's own completions (`c.runId === run.id`), sorted by slot, for the run in hand and each history run |
| A run whose `sequence.length !== 20` | `status: 'error'`; `today()` is never called. An id the CMS lacks keeps its slot as a placeholder, and `loop.action(slot)` is null |
| `celebrationLine` | `pools`: the `string[]` members of `Copy.today.celebrationLines`; `recent`: stored lines **oldest first**, newest last; `noRepeat: Math.max(1, noRepeatWithin)`; `pick`: uniform random. The result's `.line` is stored |
| `canStart` | `priorRuns`: the count of completed runs |
| `swap()` | Resets today's row to Waiting (`remindAt`, `onItAt` null) only when its state is `active`. `left` is the swaps left after this one: `perProgram - (swapsBefore + 1)` |
| `oneMore()` | Day row: `slot: view.nextSlot`, `state: 'waiting'`, `oneMore: true`, `remindAt: null`, `onItAt: null` |
| A thrown database error | Never signs the user out, `denied` included |

### 4.4 Added or settled exports

```ts
// hooks/account-of.ts (pure, checked). The one home of accountOf: S3b builds none.
export type Account = { via: 'apple' | 'google' | 'email' | 'guest'; email: string | null
  confirmed: boolean; hidden: boolean }             // no longer provisional (10 D)
export type UserLike = { is_anonymous?: boolean; email?: string | null; new_email?: string | null
  email_confirmed_at?: string | null; app_metadata?: { providers?: string[] } }
export function accountOf(user: UserLike | null): Account | null
// hooks/use-account.ts re-exports Account; useAccount() is accountOf(AuthContext.user).

// hooks/loop/adapt.ts
export function toShape(p: Program): ProgramShape   // { id: programId, primary: primaryDimension,
  // supporting: supportingDimension, eligibility: eligibilityCriteria,
  // minCompleted: minCompletedPrograms, reason: reasonInDifficulty }

// hooks/use-next-offer.ts
export type NextOffer = { status: 'loading' | 'error' | 'ready'; state: RelationshipState
  recommended: { program: Program; reason: string } | null
  others: { program: Program; reason: string }[]; locked: { program: Program; toGo: number }[] }

// utils/local/today.ts (07 amendment 1, as written; synchronous)
export function getDealtMark(userId: string, runId: string): string | null
export function setDealtMark(userId: string, runId: string, mark: string): void
export function hasSeenNotToday(userId: string): boolean
export function markNotTodaySeen(userId: string): void
```

Also real, as 06 A3 lists: `useProfile`, `AuthContext`, `useEntitlements().source`, `Scenario`,
`fixture`, `FixtureName`, `FixtureSpec`. `useMilestones().acknowledge` resolves after the refetch.
`useSignOut` and `useDeleteAccount` await `clearDeviceNotifications()` before the session ends.

On foreground, when `useAccount()` is `via: 'email'` and not `confirmed`, the shell calls
`supabase.auth.refreshSession()` (a failure is ignored), so a link confirmed in another app shows
on Me (11 §6).

### 4.5 When the shell leaves onboarding, and `useCompleteOnboarding`

`anyRun` means `runs.some(r => r.status !== 'abandoned')`.

- **Scene.** `home` when there is a session, `anyRun`, and no hand-off is held; otherwise
  `onboarding`. An onboarded profile with no run (every account made before the migration, which
  dropped the runs) is in onboarding. When `anyRun` and `onboardingCompletedAt` is null, the shell
  writes the stamp in the background, once, failure ignored.
- **Gate 3** (06 §4.1) applies only until `AppStage` has mounted once. After that, a session that
  appears (the guest at Results, a sign-in at step 8, the dev door) never unmounts the stage: the
  scene stays as it was until the profile and runs have data.
- **Hand-off** as 06 §4.1: held from the call to `useCompleteOnboarding` until `onComplete()` or
  2 s after it resolves; `fresh` is set at release. A user who is never held gets no arrive deal.
- **`useCompleteOnboarding(): (r: OnboardingResult) => Promise<void>`**, signature unchanged:

```ts
// hooks/onboarding-patch.ts
export function completeOnboardingSteps(i: { onboarded: boolean; anyRun: boolean }): ('answers' | 'enrol' | 'stamp')[]
```

| `anyRun` | `onboarded` | Steps |
| --- | --- | --- |
| no | either | `answers`, `enrol`, `stamp` |
| yes | no | `stamp` |
| yes | yes | none: it resolves having written nothing |

  It rejects a bare guest (`OnboardingError('guest')`). `answers` is one update that throws on
  an incomplete result and never skips; it leaves `baselineScores` out when one already stands
  (the server would refuse it), so a retry never rewrites it. `stamp` writes only when the column
  is null, and **a failed `stamp` does not reject**: the run exists, the user is in, the
  background write above heals it. The profile and runs are refetched before it resolves.
- The dev door is the shell's "Dev" chip on both scenes; `useOnboardingScene`'s stub is a label.
- The shell never opens a paywall by itself at action 6, and `purchased()` never pulls the next
  card (S1 does).
- A deferred purchase (Ask to Buy) that lands with no paywall up opens no letter in this build.
  Unsettled; S6 says so in its hand-back for the owner.

### 4.6 Fixtures and the gallery

```ts
// components/dev/scenario.ts: two optional additions
export type Scenario = { id: string; group: string; label: string
  fixture?: FixtureName | { name: FixtureName; patch: Partial<FixtureSpec> }
  content?: (c: FixtureContent) => FixtureContent           // applied first
  edit?: (f: Fixture, c: FixtureContent) => Fixture         // applied after buildFixture
  region?: RegionId; bare?: boolean; nav?: Partial<AppNav>; render(): ReactNode }
// components/dev/fixture-provider.tsx
export function useFixture(): Fixture | null
```

The sandbox seeds the edited content under F3's keys (`copyQueryKey`, `programsQueryKey`,
`actionsQueryKey`, `sequencesQueryKey(id)`, `appConfigQueryKey`, `onboardingQueryKey`), and
`ui-capture` fetches all of them before the first scenario renders. So S3a's `preview` needs no
`content` field (review B, 09 row 5), and S2's and S7's scenarios find programs in the sandbox.

---

## 5. S1 Today

Provides `TodayRegion` unchanged. Both amendments granted: `utils/local/today.ts` exists (no
foreign edit), and the `waiting` gallery group is S6's.

| Consume differently | Form |
| --- | --- |
| Copy | §0.1: `retryCta`, `loadingLabel`, `genericErrorState`, `today.status.saveFailed`, `today.status.noProgramTitle`, `today.card.*`; gap keys `tileCurrent`, `clockEarlier`, `clockLater`, `clockField` |
| Scenarios | §0.3: drop `sheet.notification-time`; S1 alone registers the three Today stills 14 also listed. Data patches through `Scenario.edit` and `Scenario.content` |
| `Spider` on the Done strip | `size={92} labels={false} step={…} active={feedbackClosed} delay={300}`. Stage moment: `size={290} labels printed ghost draw step active={feedbackClosed}`; the step follows the draw (§3.3) |
| `ScoreDelta` | `tone="success" play={feedbackClosed} delay={520}` |
| `StageTiles` | `justDone={slot}` with `justDelay` 340 (full) or 240 (short) |
| Shared rows | The Feedback's options are `PickRow kind="radio"`; the When and Later today choices are `ChoiceRow`; the card's meta line is `MetaRow`; quiet links are `Link tone="quiet"` in a `LinkRow`. S1 draws none of its own |
| `LinedField` | `size="sheet"` in the Feedback and the note sheet |
| `daysTaken` | §0.4's form |
| A card whose `loop.action(view.slot)` is null | The `error` body |
| `swap()`'s `left` | Swaps left after this one |
| `stage_complete` | S1 acknowledges it (`useMilestones().acknowledge`, which resolves after the refetch) |
| The paywall | Only from "Continue my program" and One more today. `AUTO_GATE` stays `false`. The pull after a purchase is S1's, driven by `access(view.nextSlot)` turning `open` with `nav.full === null` |
| Sheets | §0.2: region sheets are direct children of the region, after `ScreenShell` |

---

## 6. S2 Program screen

Provides A §6.6 unchanged, plus its own tightenings, all granted: `showOthers?: boolean` (default
`true`) on the locked form; `OtherProgramsSheet.onPick` does not close the sheet (S3a and S7
close it); `ProgramScreen` draws its own `ScreenShell` and pinned foot in both forms.

| Request | Ruling |
| --- | --- |
| 1: who mounts `DoneActionSheet` | Granted, first form: F4's home scene mounts it once in the overlay; its target is private to the nav. S2 mounts it only in scenarios |
| 2: two locked looks by `intensityWord` | **Changed.** The look is F5's `preview` prop. The locked form passes `preview` and `intensityWord`; the live form passes neither |
| 3: no HUD back icon on `board` | Granted. But Android back on `board` is the shell's: `ProgramRegion` registers no `BackHandler` |

Also: `StageList` passes `divider` on rows two to four and draws no rule itself; the done-action
sheet's meta line is `MetaRow` and its note field `LinedField size="sheet"`; copy per §0.1
(`genericErrorState`, `retryCta`, gap keys `tileDone`, `tileCurrent`, `tileLater`, export `gaps`).
`noteSaveFailed` stays a gap.

---

## 7. S3a Onboarding screens

Provides `useOnboardingScene` with the optional `preview` (granted; F4's call site unchanged).
Both amendments granted: `SignInFlow` takes `registerBack`, and the dev door is the shell's.

| Point | Final form |
| --- | --- |
| The top row | §0.2: S3a's HUD draws Back on the program step, the account step and sign-in, and one `BackHandler`. Back asks the step's `registerBack` handler; `true` means it went back inside itself, `false` means S3a dispatches `back` |
| `ScreenShell` | S3a renders `ProgramScreen`, `AccountStep` and `SignInFlow` bare. 09 §4.4 item 8's "inside `ScreenShell`" is struck |
| `AccountStep.onDone` | Clear SQLite, then `onComplete()` |
| `SignInFlow.onSignedIn` | **Never clears SQLite and never calls `onComplete()`** (09 tightening 4 changed; review B, 09 row 1). If the setup and the quiz are complete in the flow state, go to the account step, where `AccountStep` enters or enrols; else go to Setup. The shell takes an account that has a run home by itself. S3a must be safe when the scene flips under it, and clears nothing then |
| `useAnalysis(input, cached)` | A cached analysis text reads `ready`; a cached fallback line reads `fallback` (review B, 10 row 9). It creates the guest session itself. That session no longer unmounts the stage (§4.5) |
| `OnboardingResult` | All six scores as integers 0 to 100 (`quizScores` returns a partial) and `togetherMonths` 1 to 1200, or `useCompleteOnboarding` throws |
| `OtherProgramsSheet.onPick` | The `pick` event closes the sheet (it already sets `sheet: null`) |
| F2 and F4 names | `toShape` from `@/hooks/loop/adapt` (by relative path with `.ts` from `derive.ts`); `QUIZ_ADVANCE` from `@/utils/loop/onboarding-steps`; `stepTogether` and `typeTogether` with `maxYears` |
| `NumberStepper` | Passes `unset` until the pair is set (09 risk 9) |
| Copy | §0.1: `backCta`, `retryCta`, `genericErrorState` |
| Gallery | Content is in the sandbox (§4.6): `preview` takes no `content` |

---

## 8. S3b Account and sign-in

| Request | Ruling |
| --- | --- |
| A: `signInWithApple`, `signInWithGoogle`, `AuthFailure` | Granted. S3b rewrites the two existing functions to `(): Promise<AuthOutcome>` (`signedInExisting` or `cancelled`). `AuthFailure` is declared in `auth-rules.ts` and re-exported by `auth.ts` |
| B: `auth-rules.ts` | **Granted in a changed form.** S3b owns `utils/supabase/api/auth-rules.ts`, its check and `analysis.check.mjs`. It holds `AUTH_REDIRECT`, `AuthFailureReason`, `AuthFailure`, `normalizeEmail`, `isTaken`, `authFailureOf`, `AuthLink`, `parseAuthLink`, `SessionKind`, `sessionKind`. **It does not hold `accountOf`**: that stays in F4's `hooks/account-of.ts`. `sessionKind` takes F4's type: `import type { UserLike } from '@/hooks/account-of'` |
| C: the order in `useCompleteOnboarding` | **Changed**: §4.5. "A user with an active run writes nothing" becomes the three-row table there |
| D: `Account` not provisional | Granted. S3b makes no edit to `useAccount`. Only if the spike's step 4 shows a different claimed-guest shape does S3b correct `hooks/account-of.ts` and its check, as a listed foreign edit |
| Foreign edit to `apple-button.tsx` | Not needed: F5 ships `type` (§3.2) |
| `SignInFlow` draws its own Back | **Refused** (review B, 10 row 2). It draws no top row |

Final forms:

```ts
// components/onboarding/account/sign-in-flow.tsx
export function SignInFlow(p: { onSignedIn(): void; onBack(): void
  registerBack?(h: (() => boolean) | null): void }): ReactNode
// the handler: on `code`, go to `start` (address kept) and return true; on `start`, return false.
// onBack is called only by a host with no Back of its own (the gallery).

// components/onboarding/account/machine.ts
export type Existing = { onboarded: boolean; anyRun: boolean }   // anyRun: runs.some(r => r.status !== 'abandoned')
export function enrolPlan(existing: Existing): ('enrol' | 'enter')[]
// anyRun: ['enter'], stamped or not (ledger ruling 22; the shell writes a missing stamp in the background, §4.5).
// No run: ['enrol', 'enter'].
```

`readUser` dispatches `read({ onboarded: !!profile?.onboardingCompletedAt, anyRun })`. S3b decides
only whether to call `useCompleteOnboarding`; F4's call decides what is missing and writes only
that, so an onboarded account with no run goes through `enrol`. (Amended by ledger ruling 22: a run
without a stamp enters without `enrol`; the shell writes the stamp.)
The machine check's "four combinations" are these four.

Also: `AccountStep`, `SignInStart` and `CodeScreen` each draw one `ScreenShell` with their footer
and no top row; `signOut()` signs out this device only (`{ scope: 'local' }`), flagged for the
owner in the hand-back (shell review 22); `emailInUse` throws `GP301` past either cap; a guest's
claim is verified with `type: 'email_change'`; no branch signs out on `denied`; copy per §0.1.

---

## 9. S4 Me

Provides `MeRegion` and `ClockSettingSheet` with the optional `initial?: Clock` (granted).

| Point | Final form |
| --- | --- |
| A1 `SpiderProps.gainText` | **Refused: a rename.** The prop is `gainLabel` (§3.2). No foreign edit to F5 |
| The three conditions for `useCompleteOnboarding` | Granted and built (§4.5): the write throws, the baseline rides in the same update, the profile is refetched before Today |
| `useAccount().confirmed` re-read on foreground | Granted: F4 refreshes the session (§4.4) |
| `useNotificationPermission().status` re-read on foreground | S5 already does (12 §4.7) |
| `overrides` and any component in a scenario | Granted: `Scenario.render`, `edit`, `content` (§4.6) |
| `ME_MAX_TOGETHER_MONTHS` | 1200, the server's and F4's bound, not 1211 |
| `SettingRow` | It is F5's `ChoiceRow`; `setting-row.tsx` keeps only `SwitchRow`. Sign out and Delete are `Link tone="danger"` or `"quiet"` |
| `ClockSettingSheet` | Mounted once by F4 in the overlay. Me's rows call `nav.openClockSetting` |
| Copy | §0.1: `retryCta`, `genericErrorState` (drop `errorHeading`, `errorBody`), `me.kept.chartA11y`, `.chartValueA11y` (drop `chartLabel`, `chartValue`), gap keys `clockEarlier`, `clockLater`, `clockField`, export `gaps` |

---

## 10. S5 Notifications

| Request | Ruling |
| --- | --- |
| A1 `useLaunchPricing()` | **Changed.** Read `useStoreOffer()` from `@/hooks/use-store-offer`: `loading` is `status === 'loading'`; `launch` and `launchEnds` as named. `hooks/use-launch-pricing.ts` is not built |
| A2 `clearDeviceNotifications(): Promise<void>` | Granted. F4 creates `utils/notifications/device.ts` with the no-op and awaits it in sign-out and delete; S5 makes the file real |
| `nav.handleNotification` routing (12 §6) | Granted as stated |

Also: S5 registers `sheet.notification-time` (§0.3); the ask sheet is drawn by `NotificationsHost`
in the overlay; the offers row is F5's `PickRow kind="check"`; stepper label gaps are
`clockEarlier`, `clockLater`, `clockField`; `notificationPlan` takes `enrolledOn`, `sentToday` and
`lock: PurchaseLock | null` (there is no `mornings` input).

---

## 11. S6 Paywall

| Request | Ruling |
| --- | --- |
| A1: F4 stubs `hooks/use-store.ts` holding `useStoreOffer` | **Refused.** `useStoreOffer`, `StoreOffer`, the key and the query are F4's (§4.2) |
| A2: `useStillness` and sheets | Granted. The reader is `useModalOpen()` in `stage.tsx`, added by F4. S6 makes no kit edit; review B's `useModalCount` is not built |
| A3: `over` drawn bare | Granted |
| A4: `termsUrl`, `privacyUrl` in `Copy.paywall.legal` | **Refused as a change**: F3 already carries both. Risk 10 goes |

`hooks/use-store.ts` (S6 creates it; there is no stub) exports only `useStore`, `Store`,
`usePurchase`, `PurchaseOutcome`, `useRestore`, `RestoreOutcome`, `StoreOverride`. It:

- imports `StoreOffer` and `storeOfferingsQuery` from `@/hooks/use-store-offer`, and calls
  `useQuery(storeOfferingsQuery)`: no `offeringsQueryKey`, no second query function;
- derives its `StoreSnapshot` from that data with `readOffering` (`useMemo` or `select`), and
  finds the SDK package to buy in the same data. **The module map of SDK packages is not built**;
- takes `status`, `launch`, `launchEnds`, `headline`, `offeringId` from `useStoreOffer()` unless a
  `StoreOverride` is above it. Its launch and status rules are now F4's, word for word (§4.2).

Also: `SoftOfferHost` adds `!useModalOpen()` to `armed`; `PaywallScreen` renders its own
`FullScreenFrame` in `full`; S6 registers the two `ending · …` stills and owns the `waiting` group
(§0.3); "`lapsed` at 20" is `finished` with `{ premium: false, programs: [], everPurchased: true }`;
copy per §0.1, `gaps` keeping only `restoreFailed`, `pending`, `monthlyPrice`; the hand-back states
the deferred-purchase letter gap (§4.5).

---

## 12. S7 Letter and ending

| Request | Ruling |
| --- | --- |
| A1: `Spider.step` plays when `active` turns true | Granted: it is how F5 builds `active` (§3.3). The moment passes `active` at its `bonus` cue, `night`, and no `delay` |
| A2: `ScoreDelta.reveal` | **Changed: the prop is `play`.** `play={false}` from 1150, `play` true at the `bonus` cue |
| A3: `Envelope.scheme` | Granted; F5 ships it. No foreign edit |
| A4: `NextOffer.status` | Granted as a required field (§4.4) |
| `acknowledge` after the refetch; `Copy.today.nextProgram` | Granted; carried by F3 (no gap) |

Also: drop the five scenarios of §0.3; `NextProgramRegion` registers no `BackHandler` (the shell
sends back on `next` to Today); `onPick` sets the pick and S7 closes the sheet; `daysTaken` in
§0.4's form; `canStart`'s `priorRuns` is the count of completed runs; copy per §0.1
(`continueCta`, `retryCta`); `question-card.tsx` is deleted cleanly because F5's gallery no longer
imports it; `ProgramMoment` acknowledges `program_complete`, S1 `stage_complete`.

---

## 13. Every request and clash

G granted, C granted in a changed form, R refused.

| # | Source | Request or clash | | Final form | Acts |
| --- | --- | --- | --- | --- | --- |
| 1 | 01 A1 | `constants/motion-rounds.ts` kept, trimmed, frozen | G | As D0 built it | none |
| 2 | 01 A2 | `useChrome()` keeps four fields | C | Keeps `loading`, `closeCta`; `app/index.tsx` moves to `useCopy()` | F3 |
| 3 | 05 A1 | `PickRow`, `ChoiceRow`, `MetaRow`, `Link.tone`, `LinkRow` | G | §3.2; S1, S2, S4, S5 use them | F5 |
| 4 | 05 A2 | Local `TileState` | R | `import type` from `@/utils/loop/types` | F5 |
| 5 | 05 A3 | Typing rules duplicated in `ui/typing.ts` | R | Import from F2; no `typing.ts`, no check | F5 |
| 6 | 05 A4 | `SpiderProps.size` comment | G | Done strip 92 | F5 |
| 7 | 05 §6 | The optional additions | G | §3.2, names final | F5 |
| 8 | 06 A1 | Two frozen kit files edited | G | §4.1, three edits; no `region.tsx` edit | F4 |
| 9 | 06 A2 | One Metro and one simulator | C | Granted; a failed boot moves the walk to integration | F4 |
| 10 | 06 A3 | Additions to A §6.6 | G | §4.2, §4.4, §4.6 | F4 |
| 11 | 06 A4 | Added stubs | C | The two sign-in calls exist and are kept, not stubbed | F4 |
| 12 | 06 A5 | Meanings | G | §4.5 replaces the step table | F4 |
| 13 | 07 A1 | `utils/local/today.ts`, four functions | G | §4.4 | F4 |
| 14 | 07 A2 | The `waiting` gallery group | G | S6's | S1, S6 |
| 15 | 07 §6 | `Loop.startScores` meaning; no paywall at action 6 | G | As 07 | F4 |
| 16 | 08 A1 | Who mounts `DoneActionSheet` | G | F4's home scene, once | F4 |
| 17 | 08 A2 | Locked look by `intensityWord` | C | F5's `preview` | S2 |
| 18 | 08 A3 | No HUD back icon on `board` | G | Android back stays the shell's | F4, S2 |
| 19 | 08 §6 | `showOthers`; `onPick` does not close; own `ScreenShell` | G | §6 | S2, S3a, S7 |
| 20 | 09 A1 | `SignInFlow.registerBack` | G | §8 | S3b |
| 21 | 09 A2 | Dev door outside the onboarding stub | G | The shell's "Dev" chip | F4 |
| 22 | 09 §6.1 | `preview` on `useOnboardingScene` | G | No `content` field needed | S3a |
| 23 | 09 §6.3 | `useAnalysis` with `cached` always `ready` | C | A cached fallback reads `fallback` | S3a, S3b |
| 24 | 09 §6.4 | `onSignedIn` clears SQLite and leaves | R | Never clears; account step or Setup | S3a |
| 25 | 09 x 10 | Who draws Back on sign-in | | S3a's HUD | S3a, S3b |
| 26 | 09 x 08 x 10 | Top row and `ScreenShell` on the program and account steps | | §0.2 | S2, S3a, S3b |
| 27 | 10 A | Two sign-in calls and `AuthFailure` | G | §8 | S3b |
| 28 | 10 B | S3b owns `auth-rules.ts` | C | Yes, without `accountOf` | S3b, F4 |
| 29 | 10 C | Run before stamp; a repeat writes nothing | C | §4.5's table | F4, S3b |
| 30 | 10 D | `Account` not provisional | G | Declared in `hooks/account-of.ts` | F4 |
| 31 | 10 §7 | `AppleButton.type` | G | F5 ships it | F5 |
| 32 | 10 §4.5 | `SignInFlow` draws its own Back | R | No top row | S3b |
| 33 | 10 x 06 | `enrolPlan` strands a run with no stamp (shell review 8) | | `Existing.anyRun`; `enrol` unless `anyRun` (ledger ruling 22; first written as `onboarded && anyRun`); a failed stamp does not reject | S3b, F4 |
| 34 | 06 §5.7 | Onboarded with no run (shell review 13) | | Scene `onboarding`; steps `answers`, `enrol`, `stamp` | F4 |
| 35 | 06 x 10 | Guest session unmounts the stage (shell review 4) | | Gate 3 only before first mount | F4 |
| 36 | 11 A1 | `SpiderProps.gainText` | R | `gainLabel` | S4 |
| 37 | 11 §6 | `ClockSettingSheet.initial` | G | §9 | S4 |
| 38 | 11 §5.3 | Profile write throws; baseline in one update; refetch | G | §4.5 | F4 |
| 39 | 11 §6 | `confirmed` re-reads on foreground | G | `refreshSession()` | F4 |
| 40 | 11 §8 | A scenario renders any component | G | §4.6 | F4 |
| 41 | 11 x 02 | 1211 against the server's 1200 | | 1200 | S4 |
| 42 | 12 A1 | `useLaunchPricing()` | C | `useStoreOffer()` | S5 |
| 43 | 12 A2 | `clearDeviceNotifications` awaited | G | §10 | F4, S5 |
| 44 | 12 §6 | `handleNotification` routing | G | As 12 | F4 |
| 45 | 13 A1 | F4 stubs `hooks/use-store.ts` | R | F4's real hook | S6 |
| 46 | 13 x 06 | Two queries on one key (shell review 9) | | F4's query, the SDK's object, 13's rules | F4, S6 |
| 47 | 13 x 06 | Where `useStoreOffer` lives | | `hooks/use-store-offer.ts` | F4, S6 |
| 48 | 13 A2 | `useStillness` and sheets | G | `useModalOpen()`; no `useModalCount` | F4 |
| 49 | 13 A3 | `over` drawn bare | G | §0.2 | F4 |
| 50 | 13 A4 | `termsUrl`, `privacyUrl` | R | Already in `Copy.paywall.legal` | S6 |
| 51 | 13 review 6 | A deferred purchase and the letter | | Not built; default no letter | S6 hand-back |
| 52 | 14 A1 | `step` plays on `active` | G | §3.3 | F5 |
| 53 | 14 A2 | `ScoreDelta.reveal` | C | `play` | S7 |
| 54 | 14 A3 | `Envelope.scheme` | G | §3.2 | F5 |
| 55 | 14 A4 | `NextOffer.status` | G | Required | F4 |
| 56 | 14 §12 | `acknowledge` after the refetch | G | §4.4 | F4 |
| 57 | 14 x 05 | Deleting `question-card.tsx` | | F5's gallery does not import it | F5 |
| 58 | 07 x 08 | Tile label gap keys | | `tileDone`, `tileCurrent`, `tileLater` | S1, S2 |
| 59 | 07, 11, 12 | Clock stepper label gap keys | | `clockEarlier`, `clockLater`, `clockField` | S1, S4, S5 |
| 60 | 07 to 14 | Copy names for error, retry, loading | | §0.1 | all |
| 61 | 08, 11, 13 | Gap file export name | | `gaps` | S2, S4, S6 |
| 62 | 07 x 12 | `sheet.notification-time` listed twice | | S5 | S1 |
| 63 | 07 x 14 | Three Today stills listed twice | | S1 | S7 |
| 64 | 13 x 14 | Two upgrade stills need S6's store | | S6 | S7 |
| 65 | 07, 13, 14 | Fixture overrides a scenario needs (shell review 17) | | `Scenario.edit`, `.content`, `useFixture()` | F4 |
| 66 | 07, 14 | `daysTaken(run)` with F4's `Run` | | §0.4 | S1, S7 |
| 67 | 06 x 09 | Two `toShape`s | | F4's | S3a |
| 68 | 06 x 08, 14 | Android back on `board` and `next` | | The shell's | S2, S7 |
| 69 | F2 review | Completions scoped and sorted; short sequence; `noRepeat` 0; `recent` order | | §4.3 | F4 |
| 70 | F2 review | Unresolved sequence slots; free text last | | §2 task 2 | F3 |
| 71 | 05 x 07, 14 | Draw and step together on one `Spider` | | The step follows the draw (default) | F5 |
| 72 | F1 review | `notSignedIn` renamed `denied`; second `GP301` cap | | §0.4, §1 | all |
| 73 | 02 x 10 | `email_in_use` unused under Branch A | | Stays; wave 4 decides | S3b |
| 74 | shell review 22 | `signOut()` scope | | `local` (default, flagged) | S3b |
