---
name: v1-app-build-code-review-11-me
description: Code review of slice S4 Me as merged into feat/v1-app (commits 8a30431..b8544a5), read against amendments §0 and §9, the features-A spec review's "11 Me (S4)", spec 11 and its "As built", and arch §3, §4.1 and §8. Decides whether a fix round goes back to the builder.
---

# v1 app build: code review, S4 Me

Spec compliance: pass
Quality: changes needed

Diff `8a30431..b8544a5` (docs excluded), read against amendments §0.1 to §0.4 and §9, the features-A review
("11 Me (S4)", "Across these four specs"), spec 11 with its "As built", arch §3, §4.1 and §8, and the lab
(`v1-revision-me.js` `body` and `sheet`, `parts.js` `quietRowR1`, `ledge.css` `.quietrow`, the `me` and
`meSettings` stills). I ran `node --test` on `me-model.check.mjs` and `clock-sheet.check.mjs`: 22 tests, 22 pass.

**What holds.** The contract matches §6 and amendments §9 name for name: `MeRegion(): ReactNode`;
`ClockSettingSheet({ which, onClose, initial? })`, which renders its own `Sheet`, is mounted once by F4's
`home-scene.tsx` (line 118) and is opened by `nav.openClockSetting` from both time rows. The tab follows the lab's
`body` from top to bottom in `full` and `empty`. The error state keeps the account foot. The three region sheets
are direct children of the region, after the `ScreenShell` (§0.2). The sign-out forms (Cancel is the main button
for an unconfirmed email or a guest), the delete sheet (Cancel is the main button, the subscriber line shows only
for settled `premium`) and the letter row (only with `text` and `openedAt`) all match the lab and the spec. The
empty state is reached only through `scores === null`. The ghost and the gains come only through `moved`. Every
string comes from `useCopy()` or `copy-gaps/me.ts` (export `gaps`, no em dash, the §0.1 names: `retryCta`,
`genericErrorState`, `chartA11y`, `chartValueA11y`, and `clockEarlier`, `clockLater`, `clockField`). `me-model.ts`
and `clock-sheet.ts` import `@/` only as types. Every hook runs before the one early return (`MeScreen` loading).
Only S4's paths changed. All 12 lab stills are registered under the lab's ids, in its groups, plus the three extra
scenarios.

**The five choices the builder recorded**, checked against the sources. All five are right:
`gainLabel` (amendments §9: A1 refused as a rename); `ME_MAX_TOGETHER_MONTHS` 1200 (§9); `meModel` never throws, and
scores missing a config dimension or holding a non-finite value give `kind: 'error'` (review 11 finding 1, which
binds); `ChoiceRow` for the time rows and the letter row, with `setting-row.tsx` holding only `SwitchRow` (§9);
`stats.focusName` (an internal model field, no cross-slice contract).

**The two bugs.** #42/#51: the "chain" test runs the quiz result through F4's real `onboardingProfilePatch` and
F2's `scores()` into `meModel`. The "gate" test proves that two, one or zero non-zero dimensions still give
`full`, that a missing or NaN dimension gives `error` without a throw, and that only `null` gives `empty`. It would
fail if the old `scored.length >= 2` gate came back. Upstream, `deriveLoop` sets `scores` to null only when
`profile.baselineScores` is null, so the hook layer cannot reach "no scores" any other way. "120 years": 120 months
reads 10 years and never 120. 1440 prints nothing. 1200 prints 100 years. 0 and null print nothing. Dropping the
cap or reading months as years fails a test. F2's `together` returns null below 1, so negative stored values
print nothing as well.

**What the builder asked me to look at first.**
- *Stub hooks* (resend, Turn on, Open settings). Each call uses the frozen contract's signature, and each control
  is real once S3b or S5 lands. Resend shows `resendFailed` until then, so it is not silent. Turn on and Open
  settings do nothing for now, and the offers switch stays inert because the stub reports `undetermined`. This is
  acceptable and belongs on the wave 4 list, not to a fix round.
- *Scenario data through `Scenario.edit`.* Granted by amendments §4.6 and §9. It is the better choice, because the
  stills then run through `useLoop` and `useSettings`. I checked that `subscriberMid` already carries `ldr`/33 and
  that `secondProgram` carries an opened letter, so the stills hold the lab's data.
- *`ClockSettingPanel` exported.* This is fine. The contract export is unchanged, and the only extra code in
  `ClockSettingSheet` is the one-line read of the permission.
- *`chosenClock`.* The rule is correct. The draft is cleared on blur (`ClockStepper.commit` calls `onDraft(null)`),
  an avoided or impossible draft falls back to `held` as `typedClock` would, and `plan.save` compares the time
  that will actually be written. On iOS, though, Save cannot be reached while typing (finding 1).
- *Focus on no scores.* Traced: finding 3.

| # | Severity | File and line | What is wrong | Failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `components/me/clock-setting-sheet.tsx` 104, 117 | The sheet holds a text field (`ClockStepper`'s `TypedField`) but does not pass `field` to `Sheet`. `Sheet`'s `KeyboardAvoidingView` is `enabled={field}`, so the panel does not rise with the keyboard. The stepper also gets no `labels.done`, so iOS draws no Done bar over the number pad, and the number pad has no return key. `TypedField`'s own doc says "Keeping the row above the keyboard is the screen's job". Nothing in the sheet dismisses the keyboard on a tap (no `ScrollView`, no `Keyboard.dismiss`). | iOS: open Morning time from Me and tap "9:00" to type. The number pad (about 290 pt with the home indicator) covers the bottom of a panel that is about 260 pt tall: the field, the stepper and Save. The user types "730" and cannot see it or press Save. The only ways out are the scrim, the close button and a drag, and each one closes the sheet and drops the typed time. This breaks the typed path that §4.4 and the lab's `typeMorning` and `typeEvening` ask for, and `chosenClock` exists to serve. | Pass `field` to the `Sheet`, so the panel and Save ride above the keyboard. Also pass `labels.done` from a new gap, `clockDone: "Done"`, proposed with the three shared clock keys (onboarding's `typingDone` already says "Done"), so iOS can commit without leaving the sheet. Pressing Save over the keyboard then writes `chosenClock`'s draft, as intended. |
| 2 | minor | `components/me/me-screen.tsx` 94, 190 to 195 | Retry refetches only queries whose `state.status === 'error'`. The `error` kind that `covers()` produces (scores missing a config dimension) has no failed query, so Retry does nothing. Even for a real query error, `StateView`'s `action.loading` is never passed: `part.failed` stays true while the refetch runs, and the press shows nothing. | A profile whose stored score keys do not match the config's ids (the #42/#51 shape the gate now sends to `error`): Retry is pressed, nothing happens, again and again. | When no query is in error, refetch the profile and the config (`profileQueryKey`, `appConfigQueryKey`), because those two can change the outcome. Pass `loading` while `qc.isFetching()` is above 0 for the predicate. |
| 3 | minor | `components/me/me-screen.tsx` 201 to 205; spec §4.5 | In `empty`, both `IdentityCard` and `StateView` call `useRegionHeading()`. Their ref callbacks run in commit order, so `StateView`'s heading ("Your six dimensions") takes the slot, and the region's arrival focus lands there. The identity card and the confirm row above it are skipped. §4.5 makes the identity heading the region's heading. | `me · no scores` with VoiceOver on: arriving on the tab reads "Your six dimensions, heading" in the middle of the screen. To hear who is signed in, or the unconfirmed email's row, the user has to swipe backwards. | Do not use `StateView` in that card. Render its mark and a `header` text there without `useRegionHeading` (a small local `EmptyScores`), so only the identity heading claims the region. Or ask the kit for an opt-out prop on `StateView` as a listed foreign edit. |
| 4 | minor (suspicion) | `components/me/identity-card.tsx` 64, 84; `components/ui/stat-tiles.tsx` 23 to 41 | For a tile with `children`, `StatTiles` makes the outer view `accessible` with no label and still draws the `meta` label under it. The children's inner view is also `accessible`, with a label that already ends in the tile's label. The outer element then reads the inner label plus the meta text. | Screen reader on Me: "3 of 5 This week This week", and "Expression Focus Focus". (I traced this from RN's recursive label rule, not from a device.) | Drop `labels.week` and `labels.focus` from the inner `accessibilityLabel`s and make the inner views not `accessible`, so the outer tile reads "value, label" once. Check on a device. |
| 5 | minor | `components/me/confirm-row.tsx` 44 to 58 | §4.5 asks for a cross-fade at `Motion.duration.fast`. The sent line fades in, but the link is removed in the same frame, so it is a cut plus a fade. | After "Send the link again" succeeds, the link vanishes and the sent line fades up in its place. | Give the link `exiting={FadeOut.duration(ME_SENT_FADE_MS)}` (none under Reduce Motion), or accept the cut and note it in "As built". |

## Could not verify without a device

- Finding 1's geometry: the exact panel height against the number pad on a small and a large iPhone, and Android's
  `adjustResize` behaviour with the `Sheet`'s `KeyboardAvoidingView` disabled (the window may lift it anyway on
  Android).
- Whether the native `Switch` inside the `SwitchRow` `Pressable` also fires the row's `onPress` (a double toggle),
  and TalkBack's reading of the row with the switch hidden.
- `RevenueCatUI.presentCustomerCenter()` with RevenueCat unconfigured: whether it rejects (so the code falls back to
  `managementUrl`) or resolves silently.
- The Spider at 330 in its card on a small phone, its once-per-mount draw after `AfterSkeleton`'s hand-off, and
  `longDate`'s `toLocaleDateString("en-GB")` under Hermes's Intl.
- The `LetterSheet` paper under the `Sheet`'s pinned close button (it has no header and no right padding).
- The sign-out and delete flows landing on Welcome. Once `signOut()` clears the session, `useLoop` goes to
  `loading` and `MeScreen`'s early return unmounts the open sheet before `nukeLocalDatabase` runs, so a failure in
  that last step would show the skeleton rather than `signOutFailed`. This is F4's teardown order, noted as a
  suspicion.
- Turn on notifications, Open settings and Send the link again, once S5 and S3b replace their stubs.

---

## Re-review of fix round 1

I read the fix diff `b8544a5..52b9d45` (merged as `b75e927`) against the five findings above, and checked the
merged tree where the diff was not enough.

Spec compliance: pass
Quality: approved

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `Sheet` now gets `field`, so its `KeyboardAvoidingView` is enabled and the panel, the field and Save ride above the number pad. The stepper gets `labels.done` from the new gap `clockDone: "Done"`, so iOS draws the Done bar (`TypedField` `withBar`), and Done blurs and commits. Save pressed over the keyboard writes `chosenClock`'s draft, as intended. The gap matches onboarding's `typingDone` word and has no em dash. Wave 4 should land it with the three shared clock keys. |
| 2 | partly fixed | Retry now shows `loading` (`retrying`, passed to `StateView`'s `action.loading`) and ignores a second press while one runs. When no query is in error, it refetches `appConfigQueryKey` and the user's `profileQueryKey`. The gap: `anyFailed` looks at the **whole** query cache. If any unrelated query is in error (the store offer, the programs of a region not on screen, anything left over), the coverage-error case refetches only that query, never the profile or the config. Retry then does nothing useful again, which is the original failing scenario. The fix: always include the profile and config keys, and add the failed queries on top (or limit `anyFailed` to the queries `useLoop` and `MeScreen` read). Minor; it does not block. |
| 3 | fixed | `EmptyScores` draws `MarkArt kind="empty"` and a `header` text without `useRegionHeading`. In `empty`, only `IdentityCard` claims the region heading now: its heading, or its line for a guest. The card stays flat (`Card`), with no body and no button, as §4.2 asks. |
| 4 | fixed | The inner views of the week and focus tiles are plain, not `accessible`, so the `StatTiles` tile is the one element, and it reads its text then its `meta` label. `DimensionToken` is `accessibilityElementsHidden` (line 42), so the focus tile reads "Expression, Focus" with no extra name. The exact reading is still a device item. |
| 5 | fixed | The link now sits in an `Animated.View` with `exiting={FadeOut.duration(ME_SENT_FADE_MS)}`, keyed apart from the sent line's `FadeIn`. Together they make a cross-fade, and under Reduce Motion both are undefined, so it is a cut. While pending, the dimming and `pointerEvents` still apply. |

**Contract.** `me-region.tsx` is untouched. In `clock-setting-sheet.tsx` only the `Sheet`'s props and the
stepper's labels changed: `ClockSettingSheet`'s and `ClockSettingPanel`'s signatures are as before.

**Introduced by the fixes.** No defect. One note: `retry` can call `setRetrying(false)` after the screen has
unmounted, if the user signs out mid-retry. That is harmless in React 19.

**Checks.** No case was added, and none was needed: `me-model.ts` and `clock-sheet.ts` are unchanged.

**Left for the device pass:** the panel's lift on iOS and Android with `field` on (Android's `height` behaviour
against `adjustResize`); the Done bar committing the typed time; the tiles' reading on VoiceOver and TalkBack; the
cross-fade not jumping the row's height as the link's ghost leaves.
