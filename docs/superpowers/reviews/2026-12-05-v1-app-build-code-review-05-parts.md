# v1 app build: code review, F5 Parts

Spec compliance: pass
Quality: changes needed

Diff `6f61d17..aade18a`, read against amendments §0 and §3, 05 and its "As built", the foundations
review's 05 section, Arch §3, §6.5 and §8, and the lab's `ledge.css`. Every exported component, prop
name, type and default matches amendments §3.2 name for name (`SpiderProps`, `StageTilesProps` with
`TileState` from `@/utils/loop/types` and no re-export, `StageRowProps`, `ScoreDeltaProps`,
`Envelope.scheme`, `AppleButton.type`, both stepper props, `LinedFieldProps`, the three rows, `Link`
and `LinkRow`, `Ledge.inert` and `onPressOut`). No `typing.ts`; the steppers call F2's
`stepClock`, `parseClock`, `typedClock`, `typedNumber` and `clock` with their real signatures. The
differences listed in "As built" are sound. The foreign edits only swap `heading` to `subhead` and
`caption` to `meta`. No raw colour and no user-facing literal in a part. The four pure checks assert
real values and can fail.

| # | Severity | File and line | What is wrong | Why it matters | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | critical | `components/ui/spider.tsx` 182 to 213 | `drawDone` and `stepDone` are read once, at mount, from `played`. If another mounted instance plays the same key first, or the key changes to one already played, the effect sees `played.has(key)`, plays nothing and returns early. The values stay at their start. With `draw` the chart stays invisible (axes, line, names and fill at 0). With `step` the point and its printed score stay at `from` while the caller's `ScoreDelta` lands `to`. You can see this in the gallery: block 4 (stage moment, step `expression:54:56`, active at mount) plays the key, so block 3's Today strip with the same step never moves when "Close the Feedback" is pressed. | Today can hold the Done strip and the stage moment with the same step key. A screen whose scores reach a signature that has already played also shows a blank chart. | In the effect, when a key is already in `played` and this instance has not started it, land the values for that part (cancel, then set to 1: `axes`, `names`, `line`, `fill`, `markIn` for a draw; `travel`, `turned`, `ring` for a step) and do not return with them still at 0. Then the gallery's blocks 3 and 4 both work. |
| 2 | important | `components/ui/spider.tsx` 320, 691 | Only the inner box has `maxWidth: size`. The outer view is `width: "100%"`. In a `flex-row` the chart takes the whole row and squeezes or pushes out its siblings. The gallery hides this by wrapping the 92 and 84 charts in `w-[92px]` and `w-[84px]` views. The hand-back does not say a caller must do this. | S1's Done strip (the chart beside `ScoreDelta`, the lab's `.scorestrip` row) and S6's return baseline (the chart beside text) both put the chart in a row. Each would break, or each would have to find the workaround. | Put `maxWidth: size` on the outer view too, so `size` is the chart's width at most wherever it stands. Or state the wrapper rule under "For the slices that draw these parts". |
| 3 | minor | `components/ui/spider.tsx` 197, 214 | `running` is set to 1 and never set back. "A touch lands a play only while one is running" really means "once one has started". It does no harm today, because landing values that are already at 1 changes nothing, but the comment and the as-built line say something else. | A later edit that trusts the flag could cut a later play short. | Set `running` to 0 when the last cue ends, or change the comment to say what the code does. |
| 4 | minor | `components/ui/motion.ts` 18, `spider.tsx` 237 | The shape's `line` timing uses `Easing.bezier(0.3, 1.3, 0.5, 1)`, which overshoots. The frozen kit says "Overshoot comes from springs only; no `Easing.back`" (`constants/motion.ts` 20). | The kit's rule is broken without being said. The lab curve is a fair reason. | Ask the owner, or drive the line with `Motion.spring.pop` and keep the four cues. Record the choice in `docs/design-system.md`. |
| 5 | minor | `spider.tsx` 205 to 258, `score-delta.tsx` 53 to 73, `stage-tiles.tsx` 123 to 131 | No effect cancels its running animations on unmount. `CountUp` can call `setCounted` through `scheduleOnRN` after it has unmounted. | The brief asks for this. It does no harm in React 19, but a delay of 1200 ms on the program moment outlives a quick close. | Return a cleanup that calls `cancelAnimation` on the values the effect started. |
| 6 | minor | `clock-stepper.tsx`, `number-stepper.tsx`, `typed-field.tsx` 98 to 106 | The steppers have no `adjustable` role with increment and decrement actions. A screen reader user has to find three separate elements. The typed field is 42 tall (a 38 line plus a 2 border on each side), under the 44 minimum target. | Accessibility. The spec only asked for labelled buttons, so this is not a spec miss. | Optional: give the row `accessibilityRole="adjustable"`, `accessibilityValue`, and `onAccessibilityAction` for increment and decrement that call the same step. Give the field `hitSlop` 1 or a `min-h-[44px]`. |
| 7 | minor | `spider-geometry.ts` 21 to 28 | Scores are not clamped. A value outside 0 to 100 draws outside the web, or through the centre. | `Scores` is not range-typed. Bad data would draw a broken chart rather than a capped one. | Clamp to 0 to 100 in `polygon` and `stepValues`, and add a check case. |
| 8 | minor | `notice.tsx` 30 to 34 | `accessibilityLiveRegion="polite"` and `announceForAccessibility` together read the text twice on Android. An empty `text` draws an empty accent pill. | A small accessibility defect, and a stray shape. | Announce on iOS only (Android has the live region), and render nothing when `text` is empty. |

## Could not verify from reading

- Whether `Skia.PathBuilder` (Skia 2.6.2) and `polygon` from `spider-geometry.ts` run inside the
  `useDerivedValue` worklet on a device. Typecheck passes, but only a device run proves the UI-thread
  path.
- Whether the tile's pop, set in `useLayoutEffect` through `scale.set(popFrom)`, reaches the UI thread
  before Fabric paints the done look, or one frame shows it at full size first.
- What Pressability does when a stepper button turns `disabled` in the middle of a hold (at the
  bound). The face may stay pressed if `onPressOut` does not fire. That would be `Ledge`'s existing
  behaviour, now reachable.
- Whether the iOS Done bar, Android's return key, `selectTextOnFocus`, and the line height of the
  lined field and the letter on Android match the lab. These are already on the device-pass list.
- Whether a custom `entering` worklet in Reanimated 4.5 respects Reduce Motion (`withTiming`'s
  default `ReduceMotion.System`), as `notice.tsx` assumes.

---

## Re-review of fix round 1

Fix diff `aade18a..54f9166`, read against the eight findings above and amendments §3. I ran
`spider-geometry.check.mjs`: 16 tests, 16 pass.

Spec compliance: pass
Quality: approved

| # | Verdict | What I checked |
| --- | --- | --- |
| 1 | fixed | `spiderPlan` returns `none` when the part was not asked for or this chart already handled the key, `land` when Reduce Motion is on or the key has played anywhere this session, and `play` otherwise. I traced it through each case. **First play:** `play`, the key is added to `played`, the cues run. **A second mounted chart with the same key:** it lands at its end whether it mounted before or after the other played (gallery blocks 3 and 4 now both end at 56). **Scores changing to a set already played:** the draw values are cancelled and set to 1, so the chart is not left blank. A step key that changes remounts `CountUp` (it is keyed by the step), and its reaction's first run sees `travel` at 1 and shows `to`. **Reduce Motion:** `land` for both parts. **Unmount mid-play:** the new cleanup cancels every value and `running`. The key was added at the start, so a remount shows the end state, as the spec asks. **`draw` and `step` together:** both play, with the step at T + 800. If only the draw has played before, the draw lands and the step plays at `delay`. If only the step has, the step lands and the draw plays. The play effect never runs before layout, so a dev double-run of effects cannot leave a play cancelled and marked as started. |
| 2 | fixed | In a `flex-row` the outer view's `width: "100%"` resolves to the row's width and `maxWidth: size` caps it. React Native's default `flexShrink: 0` keeps it at `size`, so the neighbour gets the rest. The inner box is still capped at `size`. |
| 3 | fixed | `running` goes to 1 at the play's start and back to 0 after `spiderEnd` (the last cue's end; checked), or on a skip. A `land`-only pass leaves it alone, which is harmless. |
| 4 | fixed | The shape now lands on `withSpring(1, PartsMotion.spider.land)`, damping ratio 0.65 (checked to overshoot 4 to 10%). It settles at about 500 ms, inside the 600 that `spiderEnd` allows for the line. Recorded in `docs/design-system.md`. |
| 5 | fixed | Unmount cleanups cancel the animations in the spider (with `running`), the score delta, the tile, `useMarkerPop`, `SelectMarker` and `PressableLedge`. Each has stable shared-value dependencies, so it runs only on unmount. |
| 6 | fixed | Each stepper is now one `adjustable` element, labelled `labels.field`. Its value is `clock(value)`, or `{min, max, now}`. Increment and decrement go through the same rules (`canLater`, `canEarlier`, `by()`'s bounds), and activate focuses the field through the new `TypedFieldHandle`. `TypedField` sits in a `Pressable` at least 44 high. The `ref` is added by an intersection on the function's parameter; `TypedFieldProps` is unchanged. |
| 7 | fixed | `clampScore` (NaN gives 0) is applied in `polygon` and `stepValues`, and checked. |
| 8 | fixed | The announcement is made on iOS only. Empty `text` returns `null` after the hook, so hook order holds. |

**Contract.** No exported prop name, type or default changed against amendments §3.2. The new
exports are `TypedFieldHandle`, `spiderPlan`, `spiderEnd`, `clampScore` and `dampingRatio`.
`PartsMotion.spider.land` changed from a tuple to a spring config; it is internal to F5.

**Introduced by the fixes.** No defect. Left for the device pass:

- The steppers' row is now `accessible`, so VoiceOver no longer reaches the typed field on its own.
  Whether a field focused by the activate action reads back what is typed has to be heard on a device.
- `NumberStepper` speaks its figure (`now`) even while `unset` shows it muted.
