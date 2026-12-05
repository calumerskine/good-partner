---
name: v1-app-build-code-review-09-onboarding
description: Code review of slice S3a Onboarding screens as merged into feat/v1-app (e29e5bc..78a8dd7), against the contract amendments §0, §7 and §8, the features-b spec review's 09 section and "Across these specs", spec 09 with its "As built", and architecture §3, §4.1 and §8. Spec compliance passes. Two important defects need a fix round. First, a failed background refetch of the CMS content swaps the whole wizard for the error screen in the middle of onboarding, even though the content is still in the cache. Second, a double tap can skip the program step, because the step guard covers only the HUD's own presses. Six minor findings.
---

# v1 app build: code review, S3a Onboarding screens

Spec compliance: pass
Quality: changes needed

Read: diff `e29e5bc..78a8dd7` (16 commits; the docs are excluded) and the merged tree on `feat/v1-app`, against
amendments §0, §4.5, §7 and §8, review B's "09 Onboarding (S3a)" and "Across these specs", spec 09 (all of
it, with "As built"), and Arch §3, §4.1 and §8. I ran `flow.check.mjs`, `derive.check.mjs` and
`motion.check.mjs`: 28 pass.

**What holds.**
- **The flow.** The flow is the 20 steps from F2's `onboardingSteps`. The count is F2's `leftCount`, checked
  at 15 on Setup, 14 on the Intro, 1 on question 12 and hidden on the text step, over the real list.
- **The one tap.** It is set in `steps/question-step.tsx` only when `quizAdvances({ step, screenReader:
  handsFree })` is true. Its timer is `QUIZ_ADVANCE` (350 ms) and carries the `from` and `moves` read at the
  pick. Its guard (`s.i`, `s.moves`, `side === null`, `canContinue`) is checked so that the check fails if the
  guard goes: Continue then `advance` would move twice.
- **The question swap.** `entranceFor` gives the 150 ms cross-slide for question to question and nothing else.
- **The seam with S3b.** `AccountStep` gets `{ result, onDone, onSignIn, registerBack }` and `SignInFlow`
  gets `{ onSignedIn, onBack, registerBack }`. Both are rendered bare, with no second `ScreenShell`, and the
  HUD draws Back with no count. Back asks the registered handler first unless the sheet is open.
  `onSignedIn` clears nothing and goes to the account step when every answer is in, else to Setup
  (Rulings §7, review B row 1). `onDone` clears SQLite, then calls `onComplete()`.
- **The analysis.** `useAnalysis` is called on every render of Results, with `null` in preview, and the text
  is stored once under `analysisKey`.
- **Contract points.** `Ctx.maxYears`, the object codec, `toShape` from F4 and `NumberStepper` with `unset`
  are as ruled. Copy comes from `Copy.*` or the gaps file only. The 19 still ids are there.
- **Ownership.** S3a's paths only. The two files outside §7 are in its own directory and are listed in
  "As built".

**The four points the builder asked about.**
- **`firstGap` returns the last index.** Sound. With the spec's results index, `resumeAt = min(saved,
  firstGap)` would send a resume on the program or account step back to Results, against §1. `forward` from
  the text step still takes `min(i + 1, firstGap)`, so it lands on Results. Check 4 covers the program and
  account resumes.
- **State set during render.** Both uses are the sanctioned React pattern: a component's own state, guarded
  so that it sets once per change. `use-onboarding-flow.ts` 86 sets only while `s === null`. `wizard.tsx` 70
  sets only when the key changes, and the entrance is read once at mount. Neither loops. Neither commits a
  frame from the discarded render.
- **The save and clear timing.** Mostly right. `finish` sets `off` and clears `pending` before it awaits the
  delete, so nothing is written after `onDone`. It leaks in one case: a snapshot that is pending when
  `active` turns false is written later (finding 3).
- **The one-tap timer in `question-step.tsx`.** Sound. The card is keyed by `q:<key>`, so every move off a
  card unmounts it and clears its timers, and the reducer's guard covers the rest.

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `components/scenes/onboarding-scene.tsx` 63 to 68 | `failed = content.isError \|\| programs.isError \|\| config.isError`. In TanStack Query v5, a background refetch that fails keeps the last data but sets `status: 'error'`. So `isError` is true while `data` is still there, and the whole wizard turns into `WizardError`. In production, `SanitySyncProvider` invalidates every `['sanity']` key each time the app comes to the front. In `__DEV__` it invalidates them every 2 s. The query client has no `onlineManager` set up, and these three queries retry twice and then fail. | A user on question 6 leaves the app and comes back with no signal. Within a few seconds the question gives way to "Something went wrong" and Retry, even though every card is in the cache. If they were on the account step, `AccountStep` unmounts in the middle of its work. The flow state survives, so Retry gets them back once they are online again. | Show the error only when there is nothing to show: `content.isError && !content.data` (the same for programs and config), which is v5's `isLoadingError`. Keep `retry` as it is. |
| 2 | important | `components/onboarding/steps/program-step.tsx` 45 to 46; `components/onboarding/wizard.tsx` 134 to 156 | The step guard (`acceptsPress` against `armedAt`, then `controller.snap()`) covers only the HUD's presses. The program step has no HUD footer. Its Start and "see others" are S2's own buttons, and `onStart` and `onSeeOthers` dispatch with no guard. The incoming step takes touches from its first frame: opacity 0 does not block them, and `ArrivalScope` snaps it in on touch-down. The guard exists for "a double Continue cannot skip a step" (`hud-guard.ts`). | A fast double tap on Results' Continue. The first tap moves to the program step. The second lands on `ProgramScreen`'s pinned Start in the same place at the foot, dispatches `next` and goes on to the account step, so the user never sees the program they were matched to. The same thing happens from Start onto `AccountStep`'s first button at the foot (S3b's), which can open the Apple or Google sheet. | Give `StepProps.host` the scene's `pressed` and wrap `onStart`, `onSeeOthers` and `onPick` in it, as the HUD does. For the S2 and S3b screens S3a does not draw, make `EntranceView` `pointerEvents="none"` until `Motion.delay.stepGuard` has passed since mount. That is S3a's own file and needs no foreign edit. |
| 3 | minor | `components/onboarding/use-onboarding-flow.ts` 94 to 120 | When `saving` turns false (the camera leaves the wizard), the debounce effect's cleanup clears the timer but leaves `pending.current` set. The `AppState` listener and the unmount cleanup then call `flush()`, which checks `off` but not `saving`, so they write that snapshot. "Nothing is saved while the camera is off the wizard" is not quite true. | Sign-in from Welcome with an account that has a run. `signedIn` moves the flow to Setup, and the shell cuts to home less than 300 ms later. The next time the app goes to the background, a row at `setup` is written for a user who is on Today. It does no harm today, because sign-out wipes the database, but it is the stale write the flag was added to stop. | Clear `pending.current` in the debounce effect's cleanup when `saving` is false. Or keep the latest `saving` in a ref and have `flush` return early when it is false. |
| 4 | minor | `components/onboarding/step-heading.tsx` 23 to 26; `wizard.tsx` 75 to 79 | The slot is set only when `node` is not null and is never cleared. The program step, the account step and sign-in draw no `StepHead` (they are S2's and S3b's screens). On those steps the slot still holds the previous step's unmounted heading. `focusHeading` sends `focus` to that detached instance. | With VoiceOver on, Results then Continue. The entrance ends and the focus event goes to Results' unmounted title. Nothing on the program screen gets focus. Meanwhile the HUD's Continue, which held focus, has unmounted, so focus lands wherever the platform puts it. | Clear the slot when the ref is called with null (`if (slotRef && node === null) slotRef.current = null`). For steps with no `StepHead`, fall back to the region's heading or the HUD's Back. |
| 5 | minor | `components/onboarding/derive.ts` 85 to 98; `onboarding-scene.tsx` 56 | `buildResult` passes `togetherMonths` through with no bound. `maxYears` is a CMS number (`copy.onboarding.setup.maxYears \|\| 70`). Amendments §7 says `useCompleteOnboarding` throws outside 1 to 1200. | An editor sets `maxYears` to 100. A user who enters 100 years and 6 months gives 1206, and enrolment throws at the account step with no way past it. | Clamp `maxYears` to 99 in the scene (`Math.min(99, …)`). Or have `buildResult` return null above `TOGETHER_MONTHS_MAX` and add a check case. |
| 6 | minor | `components/onboarding/analysis-block.tsx` 33 to 35 | The announce effect runs on every mount. Results remounts on each visit, because it is keyed, so the cached text is read out again on every return. The spec says it is "announced once". | With VoiceOver on: Results, then the program step, then Back. The whole analysis is read out a second time over the step's heading focus. | Announce only when the text followed the skeleton on this card (`sawLoading`), or only when `status` left `loading` during this mount. |
| 7 | minor | `components/onboarding/motion.ts` 6 to 29; `motion.check.mjs` | `ONB` copies the shared tokens as literals (150, 24, 250, 12, 100). The check tests those literals and never compares them with `Motion`. | `Motion.duration.fast` or `distance.slide` changes. The onboarding motion keeps the old numbers and every check stays green. | In a check, compare `ONB.swap`, `rise`, `back` and `reduceFade` with `constants/motion.ts`, if Node can load it. If not, a check that reads the file's text for those values. |
| 8 | minor | `components/onboarding/flow.check.mjs` 179 to 187 | The `signedIn` case covers only "everything in" and "nothing in". It does not cover the case between them, every answer in but setup incomplete, which must go to Setup. Nothing checks that `hydrate` drops `side` and `sheet`. | A change that makes `signedIn` test only the answers would send a user with no relationship state to the account step, where `buildResult` returns null and the generic error shows. The check would still pass. | Add the two cases: `signedIn` with `allAnswers` and `state: null` lands on Setup. A hydrate from a state with `side` or `sheet` set comes back with both null. |

## Could not verify from reading

- **The foot layout behind finding 2.** That `ProgramScreen`'s pinned Start and Results' HUD Continue are in
  the same place on screen. Both are bottom-pinned, primary and full-width, but only a device shows the
  overlap.
- **The seam with S3b.** S3a clears SQLite only through `AccountStep.onDone`. The hand-off (§4.5) is
  released 2 s after `useCompleteOnboarding` resolves. If S3b calls `onDone` later than that, the scene cuts
  to home, the wizard region unmounts `AccountSlot`, and the row is never cleared. How S3b times its
  `onDone` decides this.
- **Ordering in expo-sqlite.** Whether an `upsertOnboardingState` that is already in flight when `finish()`
  runs is always applied before the `DELETE`. expo-sqlite runs async calls on one connection in order, which
  makes it likely, but it is not proven here.
- **The ground on a resume.** It starts navy (the loading state) and turns to paper over `duration.slow`,
  rather than landing at once. Whether that reads well after the splash is for the device pass.
- **Everything on spec 09 §11 and "As built"'s device list.** The ring, the 150 ms swap against the 350 ms
  one tap, the free text's footer riding the keyboard on both platforms, VoiceOver and TalkBack (no one
  tap, focus on each heading, the Intro's line, the analysis), Android back on every step, killing the app
  on each step and reopening it, and the status bar going back to dark after Welcome. None of the 19 stills
  has been rendered.

## Re-review of fix round 1

Spec compliance: pass
Quality: approved

Read: diff `78a8dd7..dc8ad8e` (8 fix commits and the "As built" update; the docs are excluded) and the
merged tree. The three onboarding checks pass (30 tests).

| # | Status | What the fix does, and how it was checked |
| --- | --- | --- |
| 1 | fixed | `failed` is now `isError && !data` for each of content, programs and config (`onboarding-scene.tsx`). A failed background refetch keeps the step on screen. A first load that fails still shows the error and Retry. Retry still refetches only the queries in error. |
| 2 | fixed | `host.press` is the scene's `pressed`: the HUD's `acceptsPress` against the same `armedAt`, then `controller.snap()`. `program-step.tsx` wraps `onStart`, `onSeeOthers` and `onPick` in it. `EntranceView` sets `pointerEvents="none"` until a `Motion.delay.stepGuard` timeout after mount, which also covers S3b's foot on the account step. I checked the touch block for new defects: see the next section. |
| 3 | fixed | When `saving` is false, the debounce effect sets `pending.current = null`, so neither a background nor an unmount writes a snapshot taken before the camera left. `finish` still sets `off`. |
| 4 | partly fixed | The slot is now set to whatever the ref gives, null included. React detaches the old step's ref before it attaches the new step's, so after Results the program, account and sign-in steps hold null, and `focusHeading` returns early instead of focusing a detached node. What remains: nothing on those three screens gets focus when they arrive. The builder's reason is sound (the fallback would need a ref on `IconButton`, which the slice does not own). It moves to the device pass, and S2 or S3b can claim the slot with `useRegionHeading` if TalkBack or VoiceOver shows a gap. |
| 5 | fixed | `maxYearsOf(cms)` is `min(99, cms \|\| 70)` and feeds both `Ctx.maxYears` and the stepper's `max`. 99 years and 11 months is 1199, inside 1200. The check covers unset, 0, 40 and 100, and a reducer run at the cap. |
| 6 | fixed | The announce effect also needs `sawLoading`, so a remount with cached text (a return through Back, a resume) stays silent, and text that follows the skeleton is announced once. |
| 7 | fixed | `motion.check` reads `constants/motion.ts` as text and compares `ONB.swap`, `rise`, `back`, `analysisRise` and `reduceFade` with `duration`, `distance` and `reduce`. A changed token, or a changed `ONB` literal, fails it. The regex depends on each group starting at a two-space indent. If that layout changes, the check fails loudly ("not found") rather than passing. |
| 8 | fixed | Added: `signedIn` with every answer but `state: null` lands on Setup, and a hydrate from a state with `side` and `sheet` set returns both null. Each would fail under the mutation named in finding 8. |

**The touch block (finding 2).** No new defect.
- **A legitimate first tap.** One that comes within 250 ms of a step's mount is dropped. That is the same
  window the HUD and the question cards already enforce, so the HUD and the card now drop the same first
  taps.
- **Snapping the entrance.** It still works. The dropped touch hit-tests to `ArrivalScope`'s own `View`,
  whose `onTouchStart` fires, so the touch still snaps the entrance (Welcome's ring included).
- **A stranded step.** The timer is the effect's only job. It is cleared only on unmount. In Strict Mode it
  is cleared and set again. It does not depend on the entrance, on Reduce Motion or on re-renders, so a
  mounted step always arms.
- **Re-renders.** `setArmed` re-renders only `EntranceView`. `children` is the same element, so the step
  does not re-render.
- **A pick in place.** `pick` (a `jump` with the same key) does not remount, so it does not block again.

**The seam with S3b.** Unchanged.
- `account-slot.tsx` and `results-step.tsx` are not in the diff. `AccountStep` gets `{ result, onDone,
  onSignIn, registerBack }` and `SignInFlow` gets `{ onSignedIn, onBack, registerBack }`, as before.
- `onDone` still clears SQLite, then calls `onComplete()`. `onSignedIn` still dispatches `signedIn` and
  clears nothing.
- `useAnalysis` is given the same `input` and `cached`.
- `host` gains only `press`, which neither slot uses.

**Notes (not findings).**
- **The announcement and S3b's hook.** Finding 6's fix announces only text that followed a skeleton on the
  card. If S3b's `useAnalysis` ever returns `fallback` (or `ready`) on the very first render with no cached
  text, that text is never announced. The current stub does exactly this, so it cannot be heard until S3b
  lands. S3b should start at `loading` for anything it has to fetch.
- **VoiceOver activation.** On iOS it is delivered as a tap at the element, so it is also dropped for the
  250 ms after a step mounts. A screen reader user cannot act that fast after the focus move, so this is
  only noted for the device pass.
