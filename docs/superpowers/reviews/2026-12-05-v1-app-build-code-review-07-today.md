---
name: v1-app-build-code-review-07-today
description: Code review of slice S1 Today as merged into feat/v1-app (a5c611b..e881a08, on 70f46c7), against the contract amendments §0 and §5, the features-A spec review's "07 Today (S1)" and "Across these four specs", spec 07 with its "As built", and architecture §3, §4.1 and §8. Spec compliance passes. Two important defects need a fix round. First, the When sheet's Custom page has a typed clock field but does not pass `field` to `Sheet` and gives no Done label, so on iOS the number pad covers the sheet, the same trap found in S4's clock sheet. Second, the header tile's landing is timed from the moment the completion enters the cache, not from the beat's gate, so on a real network the tile pops mint before the slam. Eleven minor findings.
---

# v1 app build: code review, S1 Today

Spec compliance: pass
Quality: changes needed

Diff `70f46c7..e881a08` (13 commits, docs excluded), read against amendments §0.1 to §0.4 and §5, the
features-A review ("07 Today (S1)", "Across these four specs"), spec 07 with its "As built", arch §3,
§4.1 and §8, and the shell as built (`use-loop.ts`, `use-loop-actions.ts`, `nav.tsx`, `use-clip.ts`).
`node --test src/components/today/*.check.mjs src/components/table/stamp-pose.check.mjs`: 51 pass.

**What holds.** Every state of `today()` reaches a body through `bodyOf`. A card with no CMS action, and a
run with no program or position, draw the `error` body. Copy follows §0.1: `genericErrorState`,
`retryCta`, `status.saveFailed`, `status.noProgramTitle`, `today.card.*`, and the shared gap keys
`tileCurrent`, `clockEarlier`, `clockLater` and `clockField`. No user-facing literal appears in a `.tsx`.
The Waiting, Active and Closed controls and the swap link (`swapShown` with `swapTarget` and
`useSequences`) match §4.3 and risk 6. Remind me runs the ask first (review fix 3). The Done order matches
round 4, with the tail on `mt-auto` and no footer. `Spider` and `ScoreDelta` take the amended props: 92,
no labels, delay 300; the delta at 520; the stage moment at 290 with `printed`, `ghost`, `draw` and
`step`. The locked card calls `openPaywall('gate')`. `AUTO_GATE` is false. Slot 20 closes the Feedback
onto `nav.openEnding()`. The rest footer waits on `entitlements.loading`. `intentStep` consumes the
intent. Pull after purchase works: `nav.purchased()` refetches the customer before `resume()` clears
`full`, so `access` is `open` when `pullStep` reads it. Stage events are acknowledged once Done is
revealed, each id once.

The writes are sound. Did it is never optimistic. A double tap shares one insert (`once`). A failed write
rewinds the lift over 90 ms, plays `warn`, shows `saveFailed`, and leaves the button usable. The gate
waits for the write to resolve and for the view to show the slot done. Sheets with a lined field pass
`field`. Every region sheet comes after the `ScreenShell` (§0.2). The 26 scenario ids are §8 minus
`sheet.notification-time` (§0.3). Ownership: the changed paths are only `components/today/**`,
`components/table/{deck.tsx,use-deal.ts,stamp-pose.ts,stamp-pose.check.mjs}`,
`components/dev/scenarios/today.tsx`, `constants/copy-gaps/today.ts` and S1's own spec. There are no
foreign edits.

**The builder's departures ("As built"), judged.**

- One `ScreenShell` for every program body (1): accepted. Done still passes no footer, and the corner
  piece has to outlive the card for the deal to measure it.
- The corner piece in `action-soft` (2): accepted. The lab's `.r1corner` is an indigo-face mix
  (`ledge.css` 582), not the accent.
- The ring pulse not built (4): accepted as a kit gap (minor 11), because `StageTiles` has no prop for
  it.
- The intent over a deal in flight (5): accepted. The lift composes outside the deal's transforms (see
  minor 12 for the one loss).
- `justDelay` 250 / 150 (6): **not accepted.** It rests on the premise that the tile turns done at the
  gate. It turns done when the completion enters the cache (important 2).
- The Feedback sooner under Reduce Motion (7): **not accepted as described.** It rises at the gate itself,
  not after `reduce.fade` (minor 1).
- Hooks, `motion.ts` and `rise.ts` importing `@/` values (10): accepted. A §3.3's rule is for the pure
  modules that a node check imports, and none of these is one.
- The two approximate scenarios (13): accepted until S5's permission hook exists. Re-check `… ·
  notifications refused` when S5 lands.

| # | Severity | File and line | What is wrong | A failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `components/today/when-sheet.tsx` 35 to 39, 75 to 83 | The Custom page holds `ClockStepper`, whose middle is a `TypedField` with a number pad, but the `Sheet` gets no `field`. `Sheet`'s `KeyboardAvoidingView` is `enabled={field}` (`sheet.tsx` 178), so the panel does not rise with the keyboard. The stepper gets no `labels.done`, so iOS draws no Done bar over the number pad, and the number pad has no return key. Nothing passes `onDraft` either, so the button's "Remind me at {time}" does not follow the typed value as §4.5 asks. A typed time reaches `held` only on blur. This is the same fault S4's review found in `clock-setting-sheet.tsx`. | On iOS: Active, then Remind me, Custom, tap "10:45" and type "1930". The number pad (about 290 pt) covers the stepper and the button. There is no Done key and no return key. The user cannot see what they typed or press the button. The scrim, the close icon and a drag all close the sheet and drop the time. On Android the button is under the keyboard too. | Pass `field={page === "custom"}` to the `Sheet`. Pass `labels.done` from the shared gap `clockDone: "Done"` that S4's fix proposes, with the same key and words in `copy-gaps/today.ts`. Hold a draft through `onDraft`, and label and commit the button from `draft ?? held`, checked through `customAccepts`, as S4's `chosenClock` does. |
| 2 | important | `components/today/today-region.tsx` 389 to 395, 413 to 416; `hooks/use-loop-actions.ts` 210 to 219 | `StageTiles` starts a tile's `justDelay` timer when that tile becomes `done` (`stage-tiles.tsx` 115 to 121). Did it puts the new completion into the cache with `setQueryData` right after the insert (210). The view, and so the tile, turn done at that moment. The beat's gate opens only after `didIt()` resolves, and it resolves after it has awaited three or four refetches (214). So the tile's 250 ms (or 150 ms) counts from the insert, while the slam counts from the refetches. The "As built" premise, that the tile turns done at the gate (90), holds only when the refetches take no time. The `tap` haptic comes from the clip's `tile` cue, so the pop and the tap come apart as well. | Did it on a phone, where the four refetches take about 300 ms. The insert lands at 200 ms after the press, so the tile turns done and its timer ends at 450. The clip is held at 90 until the refetches end, at about 500. The slam comes at about 520. So the header tile turns mint and pops about 70 ms before the card slams, and its `tap` comes at about 750, 300 ms after the pop. The lab's order (slam, check, burst, tile) is broken on every real network. Only the gallery and a fast local stack look right. | Tie the tile to the gate. At the press, pass `justDone={slot}` with a very large `justDelay`, so the tile holds today's ring. In `land()`, set `justDelay` to `TodayMotion.tile[form] - CONTACT`. `StageTiles`' effect depends on `justDelay`, so it restarts the timer from the gate. Or have `onCue('tile')` set `justDone` with delay 0, and keep the tile `current` until then. |
| 3 | minor | `components/today/use-beat.ts` 33, 100 to 105; `stage/use-clip.ts` `play()` | Under Reduce Motion, the reduced clip's `play()` sets `t` to the end and fires every peak at once (`skipCues(cues, -1, peaks)`). So `feedback` fires in the same call as `slam`, and the Feedback rises the moment the card turns mint. The spec says the gate plus 400 ms. "As built" 7 says it rises after `reduce.fade`, which is not what the code does. | Reduce Motion on, then Did it. The card turns mint and the sheet starts rising in the same frame, so the Done card's new state is never seen on its own. | Do not run the reduced form through `useClip`'s Reduce Motion path. After `land()`, fire `slam` and `settled`, then `setTimeout(feedback, 400)`, cleared on unmount and on skip. Or give the reduced clip a 400 ms clip that ignores Reduce Motion, since nothing in it moves. Correct "As built" 7. |
| 4 | minor | `components/today/feedback-sheet.tsx` 94, 98; `use-today-flow.ts` 118 to 123, 293 to 307 | `locked` blocks the scrim, the drag and back, but the Skip and Add a note links stay live while a save is out. Skip runs `closeFeedback()`. When the save then resolves, `pick`/`save` runs `closeFeedback()` a second time. If the save fails after Skip, its error is set on a sheet that is already closed. | Slot 20: tap an answer, then Skip before the save returns. `onFeedbackClosed` runs twice, so `nav.openEnding()` runs twice. `openEnding` re-reads the facts each time, so it is idempotent today, but this depends on that. On a failure the user is never told. | Make `closeFeedback` a no-op unless the sheet is `feedback`. Disable both links while `busy === "save"`. |
| 5 | minor | `components/today/use-beat.ts` 65, 120 to 129; `today-region.tsx` 338 to 340, 413 to 416 | `beat.run` is never cleared after a beat succeeds, so `justDone` keeps the old slot for the life of the region. When `TodayHead` is remounted for an arrive (its `key` is `riseKey`), the new `StageTiles` starts with `landed` false. The old tile is still `done` and `just`, so it holds today's ring and pops again. | Did it on slot 3 in the evening and leave the app open. In the morning the day rolls over and slot 4 is dealt with an arrive. Tile 3 shows a ring next to tile 4's ring for 250 ms, then pops mint again with no haptic. | Clear `run` (or keep only what Done needs) when the `settled` cue fires, or when the region deals a new card. Or pass `justDone` only while the beat's phase is not `after`. |
| 6 | minor | `components/today/today-region.tsx` 89 to 92 | §4.10: "focus moves to the Done card" when the Feedback closes. Nothing calls `AccessibilityInfo.setAccessibilityFocus`. | VoiceOver: answer the Feedback. Focus falls wherever the sheet left it, often at the top of the page, so the user has to look for the reward. | Keep a ref on `DoneShape`'s outer view. In `onFeedbackClosed`, when the slot is below 20, call `setAccessibilityFocus(findNodeHandle(ref))` on the next frame. |
| 7 | minor | `components/today/use-today-flow.ts` 58, 185; `today-region.tsx` 231 to 236 | §4.3: "Flipped state resets on a new slot". `flipped` resets on Did it and on a swap. It does not reset on One more today, or on a new card after a rollover or a Not today. | Flip the card to read why, then tap Not today. The next morning's new card is dealt showing its back. | Reset `flipped` in the region's deal latch whenever `cardId` changes, next to `setDealt`. |
| 8 | minor | `components/today/card-body.tsx` 72 to 79 | I did it after all runs the beat from the Closed card, but `beatStyle` goes only to `DealtCard`. The closed card does not lift at the press and does not hold at the gate. | Not today, then I did it after all on a slow network. The flat card sits still with no sign of the press until the body becomes Done. | Wrap `ClosedCard` in an `Animated.View` that takes `beatStyle` too. |
| 9 | minor | `components/today/rest-body.tsx` 50 to 62; `today-region.tsx` 367 | At slot 20 the beat plays on the finished card, but the 290 chart under it is drawn from the start of the beat. §4.9 says the blocks after the card are not drawn until the Feedback closes. | Did it on action 20. The full chart sits under the card through the slam and the burst, before the Feedback. | Give `RestContent` the region's `revealed` and hide the chart card while it is false, as `DoneContent` does. |
| 10 | minor | `components/today/today-region.tsx` 192 to 195; `use-today-flow.ts` 92 to 95 | When a second device has made this one stale, Did it hits `user_action_completions_run_slot_key`. `guarded` refetches, and the view becomes the other device's Done. The region still runs the failure path: `warn` and `saveFailed`, and that notice shows first in Done's tail. | The action was done on the iPad. The phone, still showing the card, taps Did it. It buzzes `warn` and shows Done with "Couldn't save" under it, though the action is saved. | In `didIt`'s failure branch, read the cache. If the view now shows that slot done, clear the notice and skip `warn`. Ideally land the beat in its reduced form, or just show Done. |
| 11 | minor | `components/today/today-head.tsx`, `stage-tiles.tsx` | `today-ring-pulse` (arrive at 420, One more at contact plus 10) is not built, because `StageTiles` has no prop for it ("As built" 4). | The current tile does not pulse once on the day's deal. | Hand it to wave 4 as an F5 request: `StageTiles.pulse?: number` (a delay), triggered by S1 from the deal's start. Record it in the ledger, not only in "As built". |
| 12 | minor | `components/today/today-region.tsx` 219 to 222 | `onIntent` consumes the intent before `didIt()` runs its guard. If a write is out (`flow.busy`) or a beat is waiting, the intent is spent and nothing happens. §4.8's "finish any deal" is also not done ("As built" 5). | Tap the evening notification's Did it just as an "I'm on it" write is landing. Today opens on the Active card, and the Did it is lost. | Treat `busy` as `wait`: pass `busy !== null || beat.waiting` into `intentStep`, or check the guard before `consumeIntent()`. |
| 13 | minor | `components/today/today-head.tsx` 80; `burst.tsx` 16, 29; `beat.check.mjs` | Small issues. (a) The pill's hint is folded into `accessibilityLabel`; §4.1 says the label is the name and the hint is `pillHint`. (b) `BURST_AT = 260` sits in `burst.tsx`, not `motion.ts` (acceptance 7), and the white is a raw `"#FFFFFF"`. (c) `beat.check` asserts `contactAt`, `shiftFromContact` and `skipTo`, but the app calls none of them: the real gate, skip and haptic drop live in `use-beat.ts`/`useClip`, and no check covers them. A break there would pass every check. (d) Remind me is shown by `remindShown` alone, so it can open a Later page with no rows when Custom is also gone (within 45 minutes of the next morning). | (c) For example, `use-beat` firing haptics after a skip, or the gate not holding, would go unnoticed. | (a) Use `accessibilityHint={gaps.pillHint}`. (b) Move 260 to `TodayMotion.burstAt` and the white to a theme token. (c) Either drive the runtime from `beat.ts` (compute the dropped haptics with `skipTo`) or drop the unused exports and say the gate is `useClip`'s, checked there. (d) Hide Remind me when `!laterShown`. |

## Could not verify without a device

- That fix 1 puts the Custom page's stepper and button above the number pad on iOS, and that a typed
  time reaches the button before the press.
- The beat in the hand with real write latency: the hold at the top of the lift, the `press` at 0, the
  `thud`, `success` and `tap` 80 ms apart, and whether a late frame drops the `tap` (spec §11).
- The swap's exit to the corner: whether Reanimated runs `exiting={toCorner}` on the keyed card while its
  replacement's deal starts 220 ms later.
- Whether remounting `TodayHead` for the arrive rise flashes one frame of the header at rest.
- The navy wash on the Done card before the slam, and where the burst sits over the stamp at 44 pt.
- The press catcher: it covers the region but not the tab bar, and a tap on the tab bar mid-beat pans
  away with the Feedback still to come.
- A cold start's `fade` against a tab return's `none`, which needs the shell's real remount behaviour.
- The evening notification's Did it from a cold start, while the arrive deal is still measuring.
- The day rolling over while Done is open (the `day-rollover` fade, then the arrive), and minor 5's
  double ring.
- Pull after purchase against the real paywall and RevenueCat's listener timing.
- The score strip's row at 92 next to `ScoreDelta` on a 375 pt phone.

## Re-review of fix round 1

Fix diff `e881a08..1b0fd7e` (four commits, docs excluded), read in the merged tree. The S1 checks pass (52,
up from 51).

Spec compliance: pass
Quality: approved

| # | Was | Now | How it was checked |
| --- | --- | --- | --- |
| 1 | important | fixed | `when-sheet.tsx` passes `field={page === "custom"}` and `labels.done: gaps.clockDone`, the same key and words as `me.ts`. `onDraft` feeds `draft`, and `customChosen` takes the draft only when `customAccepts` would, else `held`. The button's label, its commit (`customGo`) and the "tomorrow" sub line all read `chosen`. A step or a commit clears the draft. The new check case covers a draft, no draft and a refused draft. |
| 2 | important | fixed | `use-beat.ts`: at the press `tile` is `{ slot, delay: 24 h }`, so `StageTiles` holds today's ring after the cache marks the tile done. The clip's `tile` cue sets the delay to 0, and `StageTiles`' effect restarts on `justDelay`, so the pop lands on the cue with its `tap`. The cue comes after the gate, which needs the view done, so the tile is always `done` by then. Hold and release, traced: a **failed write** (`fail()` clears the tile, and the tile never turned done); a **skip** (`tile` is a peak now, and `feedback` clears the tile in the same batch, so the tile ends done with no pop, but done); an **unmount mid-beat** (`StageTiles` clears its timer); the **day's second action** (a new hold on the new slot, the old one cleared at the earlier Feedback); **Reduce Motion or a screen reader** (no hold, so the tile is simply done). On the short form, clearing at 600 does not cut the pop (it ends at 660): `useLayoutEffect` runs on `landed` only, and the spring keeps going. No path leaves a tile held past its beat, except the pre-existing case where the gate never opens. |
| 3 | minor | fixed | The reduced form no longer goes through `useClip`. `land()` plays `success`, sets `catching`, and raises the Feedback after 400 ms on a timer. A skip and an unmount both clear the timer. |
| 4 | minor | fixed | A `feedbackUp` ref makes `closeFeedback` run once per opening. Skip and Add a note do nothing while `busy === "save"`. |
| 5 | minor | fixed | The tile is cleared when the Feedback rises, so a remounted `TodayHead` gets `justDone` null and cannot pop a second time. `beat.run` still persists, but now only for the Done card's pose. |
| 6 | minor | fixed | `onFeedbackClosed` moves focus to `DoneShape`'s outer view (`focusRef`) a frame later, below slot 20. Slot 20 still goes straight to `openEnding()`. |
| 7 | minor | fixed | The deal latch resets `flipped` whenever `cardId` changes after the first card: One more today, a swap, a rollover, and the next day after a Not today. |
| 8 | minor | fixed | `ClosedCard` sits in an `Animated.View` with `beatStyle`. |
| 9 | minor | fixed | `RestContent` takes `revealed` and draws the chart only once the Feedback has closed. |
| 10 | minor | fixed | The failure branch reads `readLoop(qc, userId).view`. It treats Did it as saved only when that view shows this slot done, `final`, or `complete`, which is to say only when the row exists. Could a real failure now pass as a success? A network failure on the insert also fails `guarded`'s refetch, so the cache still shows the card and the failure path runs. A lost response on an insert that did commit now lands the beat, which is correct, because the action is saved. `once` still shares a double tap. The gate still needs `written` and `shownDone`. |
| 11 | minor | not fixed (handed back) | `today-ring-pulse` needs `StageTiles.pulse`, a part S1 does not own. Accepted as a kit gap for wave 4. Make sure it is in the ledger, not only in "As built". |
| 12 | minor | fixed | `intentStep` takes `busy` (`flow.busy !== null || beat.waiting`) and returns `wait`. A check case covers it. |
| 13 | minor | fixed | (a) The pill uses `accessibilityLabel={program.name}` with `accessibilityHint`. (b) `TodayMotion.burstAt` replaces the literal, and white comes from `Families.neutral.light.face`. (c) A skip uses `skipTo` to choose the haptics it drops, so `beat.check`'s `skipTo` case now covers live code. (d) `remindShown` needs `laterShown`. |

**Exports and the foreign edit.** `TodayRegion`'s signature is unchanged. `intentStep` gains an optional
`busy` and stays S1's own. `DoneCard` and `DoneShape` gain an optional `focusRef`, and only S1 uses them.
`components/ui/ledge.tsx` gains an optional `accessibilityHint`, passed only to the pressable form. Every
other caller is unaffected, and typecheck is green on the merged tree.

**New defects:** none found.

**Notes (code the fix round did not touch):**

- Pre-existing: if a write resolves but the view never shows the slot done, the beat waits at its gate,
  and now the header tile stays held as well. I found no path to this, given `today()` and the
  `once`-guarded insert.
- `findNodeHandle` plus `setAccessibilityFocus` under Fabric (RN 0.85) needs a VoiceOver check on a
  device.
