# Effects catalogue

Reasoning, tiers, presence and policies: `feel-profile.md`. Beat sheets and the effects page cite tokens (`dur-press`, `spring-bounce`, `stagger-base`), haptics (`tap`, `success`) and effect names (`kept-flip`) exactly as written here.

**Scope.** iOS-first touch app on Expo SDK 57 / RN 0.86 / React 19 with the React Compiler on. "Focus" is a touch press plus VoiceOver focus. Authoring unit is the millisecond; frames are at 60 fps. Every value is a starting range to tune on device.

Tokens live in `good-partner/src/constants/motion.ts` (`Motion`), not in `theme/index.ts`.

---

## 1. Tokens

### 1.1 Durations

| Token | `Motion` key | ms | f@60 | Range | Use |
| --- | --- | --- | --- | --- | --- |
| `dur-instant` | `duration.instant` | 0 | 0 | 0–50 | State confirmation on the press frame: selected frame, error border |
| `dur-press` | `duration.press` | 90 | 5 | 60–120 | Press-in travel |
| `dur-fast` | `duration.fast` | 150 | 9 | 100–160 | Exits, small fades, focus border, button-enable, cross-fades, overlay fade for celebrations |
| `dur-base` | `duration.base` | 250 | 15 | 200–250 | Content rise, step arrival, inline reveal, paywall overlay, scrim |
| `dur-slow` | `duration.slow` | 400 | 24 | 300–400 | Night enter and exit, ring burst, ring pulse |
| `dur-xslow` | `duration.xslow` | 600 | 36 | 500–700 | Score bars, count-up, spider line |
| `dur-flip-out` | `duration.flipOut` | 120 | 7 | 100–140 | First half of `kept-flip` |
| `dur-flip-in` | `duration.flipIn` | 160 | 10 | 140–200 | Second half of `kept-flip` |
| `dur-sheet-out` | `duration.sheetOut` | 220 | 13 | 200–250 | Sheet dismiss |
| `dur-fall` | `duration.fall` | 2400 | 144 | 2000–2800 | One confetti piece's fall |
| `dur-skeleton` | `duration.skeleton` | 1400 | 84 | 1200–1600 | One skeleton pulse cycle |
| `dur-ambient-life` | `duration.ambientLife` | 8000 | n/a | 5000–12000 | One welcome-field shape's life, fade-in to fade-out (±30% per shape). Medium tempo (see `welcome-ambient`) |
| `dur-glow` | `duration.glow` | 14000 / 17000 / 20000 | n/a | 14000–20000 | Welcome glow drift, one per disc, alternating |

| Delay token | `Motion` key | ms | f@60 | Use |
| --- | --- | --- | --- | --- |
| `delay-advance` | `delay.advance` | 350 | 21 | Quiz auto-advance after a single pick |
| `delay-spinner` | `delay.spinner` | 150 | 9 | A pending request shows `button-loading` only after this, so a fast write never flickers |
| `hold-press-min` | `delay.holdPressMin` | 60 | 4 | Release spring starts no earlier than this after touch-down (visual only; the action fires on finger-up) |
| `gap-haptic-min` | `delay.hapticGap` | 80 | 5 | Minimum gap between separate haptics |

### 1.2 Curves

Reanimated `Easing.bezier(x1, y1, x2, y2)`.

| Token | `Motion` key | Value | Use |
| --- | --- | --- | --- |
| `ease-out` | `easing.out` | `Easing.bezier(0.33, 1, 0.68, 1)` (cubic out) | Everything arriving: rise, press-in, bars, ring, fades in. `FadeIn`'s default |
| `ease-in` | `easing.in` | `Easing.bezier(0.32, 0, 0.67, 0)` (cubic in) | Everything leaving: step exit, sheet dismiss, `kept-flip` first half |
| `ease-inout` | `easing.inOut` | `Easing.bezier(0.37, 0, 0.63, 1)` (sine in-out) | Symmetric motion only: skeleton pulse, welcome field and glow |
| `ease-fall` | `easing.fall` | `Easing.bezier(0.2, 0.6, 0.4, 1)` | Confetti: quick start, drag-like finish |
| `ease-linear` | `Easing.linear` | n/a | Clocks only (welcome-field phase, spinner, confetti clock) |

No overshoot easings (`Easing.back`, y1 > 1): overshoot comes from springs only.

### 1.3 Springs

`withSpring(target, config)`, physics form `{ damping, stiffness, mass }` (Reanimated 4). ζ = damping / (2·√(stiffness·mass)). Metrics computed from the spring physics at 1 ms steps.

| Token | `Motion` key | damping / stiffness / mass | ζ | Overshoot | Peak at | Within 2% by | In words | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spring-settle` | `spring.settle` | 20 / 180 / 1 | 0.75 | 3% | 351 ms | 430 ms | Arrives and stops. A hair of give. | Progress bar, layout shifts, inline reveal push |
| `spring-bounce` | `spring.bounce` | 16 / 200 / 1 | 0.57 | 11.6% | 269 ms | 415 ms | One visible overshoot, then still. Reaches full size at about 186 ms. | Ledge release, `tile-drop`, `emblem-drop`, `badge-drop`, `board-assemble` |
| `spring-pop` | `spring.pop` | 16 / 340 / 1 | 0.43 | 22% | 189 ms | 454 ms | Snappy and bright, one clear overshoot, a faint second. For small things only. | Selection marker, kept-tile pop, mini-track discs, star, streak squash |
| `spring-card` | `spring.card` | 18 / 170 / 1 | 0.69 | 5% | 333 ms | 459 ms | Heavy-ish and unhurried, a slight give at the end | `deal-in`, `card-flip` |
| `spring-glide` | `spring.glide` | 26 / 240 / 1, `overshootClamping: true` | 0.84 | 0% (clamped) | n/a | 264 ms | Slides in and stops dead | Sheets |

On amplitude: a spring from 0.3 to 1 overshoots by 22% of 0.7, so the marker peaks at about 1.15. A spring from 0 to 1 peaks at 1.12 (`spring-bounce`).

On a 6 px slab the release overshoot is under 1 px, so the felt part is the return speed. If the release does not read as springy on device, tune to damping 15 / stiffness 250 (18%).

### 1.4 Stagger, distance, scale, alpha

| Token | `Motion` key | Value | Use |
| --- | --- | --- | --- |
| `stagger-item` | `stagger.item` | 30 ms | Rows inside one block; cap six items (180 ms) |
| `stagger-row` | `stagger.row` | 60 ms | Board rows |
| `stagger-base` | `stagger.base` | 80 ms | Blocks in reading order; cap at the fifth block (320 ms) |
| `stagger-tile` | `stagger.tile` | 90 ms | Week tiles, mini-track discs, week-complete ticks |
| `dist-rise` | `distance.rise` | 12 px | Content rise; step exit nudge |
| `dist-nudge` | `distance.nudge` | 8 px | Inline reveal, field error message, spider labels |
| `dist-slide` | `distance.slide` | 24 px | Quiz step entrance (horizontal) |
| `dist-deal` | `distance.deal` | 48 px, with `rot-deal` −7° | `deal-in` start offset |
| `press-sm` | n/a | 4 px | Icon buttons, pills, tiles |
| `press-control` | n/a | 6 px | Buttons, option rows |
| `press-card` | n/a | 10 px | Dealt card, content cards |
| `scale-marker-from` | n/a | 0.3 | Selection marker start. Peak about 1.15. |
| `scale-pop-from` | n/a | 0.4 | Kept-tile pop, discs, star start. Peak about 1.13. |
| `scale-drop-from` | n/a | 0 | Tile, emblem, badge, board tile start. Peak 1.12. |
| `scale-squash` | n/a | 0.9 | Streak piece squash |
| `scale-ring` | n/a | 0.7 → 1.35 (burst), 1 → 1.22 (ring pulse) | Rings |
| `alpha-scrim` | n/a | 0.42 | Sheet scrim |
| `alpha-field` | n/a | 0.11 fill, 0.16 ring | Welcome-field shapes (`#BBCFFF`) |
| `alpha-skeleton-low` | n/a | 0.45 | Skeleton pulse floor |

### 1.5 `Motion` (`constants/motion.ts`)
```ts
import { Easing } from "react-native-reanimated";

export const Motion = {
  duration: {
    instant: 0, press: 90, fast: 150, base: 250, slow: 400, xslow: 600,
    flipOut: 120, flipIn: 160, sheetOut: 220, fall: 2400, skeleton: 1400, ambientLife: 8000, glow: [14000, 17000, 20000],
  },
  delay: { advance: 350, spinner: 150, holdPressMin: 60, hapticGap: 80 },
  easing: {
    out: Easing.bezier(0.33, 1, 0.68, 1),
    in: Easing.bezier(0.32, 0, 0.67, 0),
    inOut: Easing.bezier(0.37, 0, 0.63, 1),
    fall: Easing.bezier(0.2, 0.6, 0.4, 1),
  },
  spring: {
    settle: { damping: 20, stiffness: 180, mass: 1 },
    bounce: { damping: 16, stiffness: 200, mass: 1 },
    pop:    { damping: 16, stiffness: 340, mass: 1 },
    card:   { damping: 18, stiffness: 170, mass: 1 },
    glide:  { damping: 26, stiffness: 240, mass: 1, overshootClamping: true },
  },
  stagger: { item: 30, row: 60, base: 80, tile: 90 },
  distance: { rise: 12, nudge: 8, slide: 24, deal: 48 },
} as const;
```

---

## 2. Haptic tokens

Every haptic goes through `utils/haptics.ts`. Not gated on Reduce Motion. Rule of the ladder: one haptic per touch (`select` or `tap` or `press`, never two). Arrivals are silent (`feel-profile.md` §6).

| Token | `expo-haptics` call | Fires on | Frequency rule |
| --- | --- | --- | --- |
| `select` | `Haptics.selectionAsync()` | Press frame of an option row, checkbox row, pill, plan card, time chip, reflection pill, **only when the selection changes** | Once per change. None on re-tap of the selected radio. iOS native `Switch` emits its own; fire `select` on Android only. |
| `tap` | `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` | Press frame of a button (non-commit), icon button, week or board tile, the dealt card, the streak piece (if it stays pressable). Also the turn of a single `kept-flip`. | Once per touch. None on disabled controls, plain text links, scroll, typing. |
| `press` | `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)` | Press frame of "Mark as done", "Begin day 1", "Commit to day 1", and paywall Continue with a plan selected (purchase confirm) | Once a day, plus once at onboarding and once per purchase. Never in the same 80 ms as `success`. |
| `success` | `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)` | The `ring-burst` frame (`celebrate-action`, `celebrate-week`); a purchase succeeding | Once per celebration. |
| `triumph` | `Haptics.impactAsync(Heavy)`, then again after 140 ms | The `emblem-drop` landing (T0 + 890 ms) | Once per program. Clear the timer on unmount. |
| `tick(step)` | `Haptics.impactAsync(ladder[step])`, ladder = `[Soft, Light, Light, Medium, Medium]`, `step` 0–4 | Each `kept-flip` turn in `celebrate-week` (T0 + 1160 + 90·step) | Only inside a sequence, 90 ms apart. Android flattens the ladder. |
| `warn` | `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)` | A submit that fails validation (`field-error`); a failed write, network or purchase after a press (`inline-notice`, `mark-done-commit`) | Once per failed submit. Never while typing, never on blur, never for a background failure. |

`haptics.ts` (shape only):

```ts
const LADDER = [Soft, Light, Light, Medium, Medium] as const; // ImpactFeedbackStyle
let lastAt = 0;
const fire = (run: () => Promise<void>, force = false) => {
  if (!supported) return;
  const now = Date.now();
  if (!force && now - lastAt < 80) return; // gap-haptic-min
  lastAt = now;
  run().catch(() => {});
};
tap:  () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
warn: () => fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
tick: (step: 0 | 1 | 2 | 3 | 4) => fire(() => Haptics.impactAsync(LADDER[step]), true),
```

Under Reduce Motion, sequences collapse: `tick` ladders are dropped and the cascade keeps its single `success`. `expo-haptics` exposes no intensity or duration; "rising intensity" is the ladder above.

---

## 3. Named effects

Entry format. Heading: `name` and tier. Rows: **Says** (one line of meaning), **Trigger**, **Timeline** (ms from the trigger; property; from → to; token), **Haptic**, **Neighbours**, **Interrupt / skip**, **Reduce Motion**, **RN** (implementation and pitfalls). Reduce Motion forms are Snap, Fade (100 ms opacity only) or Static (not rendered); see `feel-profile.md` §10.

Common RN pitfalls for every entry.
- React Compiler: write shared values in event handlers and effects with `.set()` (or `.value =` in a plain closure), read with `.get()` outside worklets. Never write during render. Do not put shared values in dependency arrays. Do not wrap a handler that writes a shared value in `useCallback` (see the note in `pill.tsx`). Call every hook before an early return.
- Android: no shadows. Slabs are Views. Rings are borders on Views with `overflow: visible` parents. Perspective goes first in a transform array.
- Reanimated animations skip to their end value under OS Reduce Motion by default, which is the Snap form. Fade forms pass `reduceMotion: ReduceMotion.Never`.
- Never animate layout properties of long lists. Everything here is on the UI thread.

### 3A. Touch and state

#### `ledge-press` · T0
| | |
| --- | --- |
| **Says** | This piece is solid and you pushed it into its slab. |
| **Trigger** | Touch-down on any pressable piece (not static, not disabled, not loading). |
| **Timeline** | 0 ms: face translateY 0 → depth, `dur-press` 90, `ease-out`; the lit top edge rides the face; the slab stays. Finger-up: face depth → 0 on `spring-bounce`, starting no earlier than `hold-press-min` (60 ms) after touch-down. `onPress` fires on finger-up, never after the spring. A selected option rests at 0 (raised) and still travels. |
| **Haptic** | By variant, on frame 0 (table below). |
| **Neighbours** | None. A press never moves a sibling or the layout. |
| **Interrupt / skip** | A new touch-down during the release cancels the spring and travels from the current offset. A touch dragged out of the hit area, or taken by a scroll, releases with no action. |
| **Reduce Motion** | Snap: face jumps to depth on touch-down and back on release. |
| **RN** | One `Ledge` component owns it; screens never re-implement it. `Pressable` `onPressIn`/`onPressOut` write a shared value (no state, no re-render); `useAnimatedStyle` moves only the face. Slab is a static absolutely positioned View. The lit top edge is a 2 px View inside the face. No `android_ripple`. Hit area is face + depth with `hitSlop` to reach 44 × 44 pt (icon buttons are 40 px). **Verify on device** that `onPressIn` is not deferred inside ScrollViews (Pressability); if it is, use an RNGH tap gesture `onBegin`. |

| Variant | Depth | Radius | Haptic on press frame | Notes |
| --- | --- | --- | --- | --- |
| `button` (filled) | `press-control` 6 | 24 | `tap`; `press` for the commit buttons (§2) | 19 Bold label. Disabled and dimmed: see states below. |
| `option` (OptionRow, plan card) | 6 | 16 | `select` (not also `tap`) | Plays `select-mark`. |
| `pill` (reflection, time chips) | `press-sm` 4 | 999 | `select` | Plays `select-mark`. |
| `icon-button` (back, close) | 4 | 999 | `tap` | Hit area 44. |
| `tile` (kept week or board tile) | 4 | 14 | `tap` | Kept tiles press, and open `sheet-open`. Future days and sockets are flat. |
| `card` (dealt card) | `press-card` 10 | 20 | `tap` | Travel applies to the container, the flip to the inner view. |
| `streak` piece, today's tile | — | — | none | Static: flat, no travel. |

| State | Looks | Travel | Haptic | A press does |
| --- | --- | --- | --- | --- |
| `disabled` | 50% opacity | none | none | nothing. Only for in-flight requests and states where a press would be harmful (e.g. paywall gate Continue while plans load) |
| `dimmed` | 50% opacity (as disabled) | travels like `ready` | none on the press frame; `warn` from the validation it runs | runs validation: `field-error` with `warn` (one haptic per touch). Used by Continue while a required answer is not yet valid; `button-enable` lifts it. Not `accessibilityState.disabled`: the error explains itself |
| `loading` | label swapped for spinner (`button-loading`) | none | none | ignored |

#### `select-mark` · T0
| | |
| --- | --- |
| **Says** | This one is yours. |
| **Trigger** | Press-in on an option row, checkbox row, pill or plan card, when the selection changes. |
| **Timeline** | 0 ms (`dur-instant`): frame and slab become lavender, marker fills lavender; on a radio the previous selection loses its frame and fill on the same frame. Marker content (8 px white dot or the tick) scales `scale-marker-from` 0.3 → 1 on `spring-pop`: peak about 1.15 at 189 ms, within 5% by 283 ms. The face is raised again after release. |
| **Haptic** | `select` on frame 0, only if the selection changed. |
| **Neighbours** | The previous radio selection snaps to unselected. Nothing moves. |
| **Interrupt / skip** | Rapid taps retarget the spring. A checkbox deselect un-fills over `dur-fast`, with no pop. Re-tapping a selected radio: press travel only, no pop, no haptic. |
| **Reduce Motion** | Snap: marker appears filled at full size. |
| **RN** | Scale the marker `Animated.View` only. Selection state is plain state (instant class swap), never a colour tween. `accessibilityRole` radio or checkbox with `accessibilityState={{ selected }}`. The marker shape (dot or tick) is the non-colour cue. |

#### `switch-toggle` · T0
| | |
| --- | --- |
| **Says** | This is on now. |
| **Trigger** | The reminder switch. |
| **Timeline** | Native thumb slide; track `border-strong` ↔ lavender. |
| **Haptic** | iOS `Switch` emits its own selection haptic: add none. Android: `select`. |
| **Neighbours** | Time chips appear or leave via `inline-reveal`. |
| **Interrupt / skip** | Native. |
| **Reduce Motion** | Native. |
| **RN** | RN `Switch` with `trackColor`. 51 × 31, the iOS native size. |

#### `field-focus` · T0
| | |
| --- | --- |
| **Says** | You're typing here. |
| **Trigger** | Focus on a text, number or multiline field. |
| **Timeline** | 0 ms: border `card-ledge` → lavender over `dur-fast` 150, `ease-out`. No lift, no scale. A field has no slab. |
| **Haptic** | None. |
| **Neighbours** | The screen scrolls the field above the keyboard (native). |
| **Interrupt / skip** | Blur reverses it. |
| **Reduce Motion** | Snap. |
| **RN** | `interpolateColor` on a shared `focused` value set from `onFocus` and `onBlur`. `keyboardShouldPersistTaps="handled"`. |

#### `field-error` · T1
| | |
| --- | --- |
| **Says** | That didn't go through, and nothing is lost. **No UI shake anywhere.** |
| **Trigger** | A submit with an invalid field ("Continue", "Create account"). Not on blur, not while typing. |
| **Timeline** | 0 ms (`dur-instant`): border → danger red. The message row mounts under the field with a Phosphor `warning` icon and danger-colour text: opacity 0 → 1 and translateY `dist-nudge` 8 → 0 over `dur-base` 250, `ease-out`; siblings below push down on `LinearTransition` (`spring-settle`). Focus moves to the field. VoiceOver announces the message. Clearing: on the next keystroke the border returns to the focus colour at once and the message fades out over `dur-fast`. |
| **Haptic** | `warn` on frame 0, once per failed submit. |
| **Neighbours** | The primary action stays enabled. The user is never trapped. |
| **Interrupt / skip** | Typing clears it. Nothing blocks input. |
| **Reduce Motion** | Snap: message appears at once. |
| **RN** | `AccessibilityInfo.announceForAccessibility(message)` and `setAccessibilityFocus`; `accessibilityLiveRegion="polite"` on Android. Colour is never the only cue: border, icon and text. No translateX, no red flash, no scale. |

#### `inline-notice` · T1
| | |
| --- | --- |
| **Says** | Something outside your control went wrong. Your day is safe. |
| **Trigger** | A failure that is not tied to one field: "Connection problem", "Purchase failed", "Couldn't save today". |
| **Timeline** | Same arrival as `field-error`'s message (8 px rise, `dur-base`), placed directly above the primary action. It stays until the next attempt. **No toast anywhere in the app.** |
| **Haptic** | `warn` on frame 0 if a press caused it. None for background failures. |
| **Neighbours** | Siblings push on `LinearTransition`. |
| **Interrupt / skip** | The next attempt removes it (`dur-fast`). |
| **Reduce Motion** | Snap. |
| **RN** | `accessibilityRole="alert"`. |

#### `inline-reveal` · T1
| | |
| --- | --- |
| **Says** | You asked for this, so here it is. |
| **Trigger** | Content appears because of a touch on the same screen: email fields after "Sign up with email"; time chips after the reminder is turned on. |
| **Timeline** | New block opacity 0 → 1 and translateY `dist-nudge` 8 → 0 over `dur-base`, `ease-out`; items `stagger-item` 30. Siblings below shift on `LinearTransition` with `spring-settle`. Removing: fade `dur-fast`, siblings close up. |
| **Haptic** | None. The touch had its own. |
| **Neighbours** | Siblings below shift; the choice that caused it stays put. |
| **Interrupt / skip** | Toggling back reverses from the current state. |
| **Reduce Motion** | Snap, no layout animation. |
| **RN** | Reanimated `entering`/`exiting` plus `layout={LinearTransition}`. Layout animations default to respecting Reduce Motion. |

#### `button-loading` · T2
| | |
| --- | --- |
| **Says** | I heard you; it's writing. |
| **Trigger** | A press whose async work is still pending after `delay-spinner` (150 ms). |
| **Timeline** | 150 ms: label opacity 1 → 0 over `dur-fast`; spinner (20 px, 3 px stroke, one quarter open) fades in and turns 800 ms per revolution, linear. The face stays at rest (no travel while loading) and is not dimmed. On completion the spinner fades out over `dur-fast` and the label returns. If the work finishes before 150 ms, nothing shows. |
| **Haptic** | None. |
| **Neighbours** | None. |
| **Interrupt / skip** | Presses are ignored while loading: no travel, no haptic. A request longer than 10 s ends in `inline-notice`. |
| **Reduce Motion** | The spinner stays (native `ActivityIndicator`, the platform convention; it is the only in-flight signal). The label swap is a Snap. |
| **RN** | `ActivityIndicator`. Keep the button's width fixed while swapping. This and `skeleton-pulse` are the only loops, and the spinner only runs while a request is in flight. |

#### `button-enable` · T0
| | |
| --- | --- |
| **Says** | Now you can. |
| **Trigger** | A required answer becomes valid (many-select, number, text). |
| **Timeline** | 0 ms: opacity 0.5 → 1 over `dur-fast`, `ease-out`. The `disabled` flag clears on frame 0, so the press works immediately. |
| **Haptic** | None. |
| **Neighbours** | Happens on the same frame as the answer's own `select-mark` or `field-focus`. |
| **Interrupt / skip** | Reverses if the answer is cleared. |
| **Reduce Motion** | Snap. |
| **RN** | Opacity shared value; flip `disabled` in the same handler, never after the animation. |

### 3B. Arrival and transitions

#### `content-rise` · T0
| | |
| --- | --- |
| **Says** | This screen is laid out for you, in reading order. |
| **Trigger** | A screen or step mounting. Only blocks that intersect the first viewport animate. |
| **Timeline** | Block *n*: delay `stagger-base` 80 × *n* (cap at 320 ms), opacity 0 → 1, translateY `dist-rise` 12 → 0, `dur-base` 250, `ease-out`. Rows inside a block: `stagger-item` 30 each, cap six. Blocks below the fold render in place with no animation. Footer CTA rises last, never before the content it acts on. A **repeat arrival** on a screen already seen today is one 150 ms fade, no rise. |
| **Haptic** | None. |
| **Neighbours** | Persistent chrome (back icon, quiz tray, tab bar) does not rise. |
| **Interrupt / skip** | Hit-testing follows the transform, so a touch during the rise works. A touch-down anywhere snaps the pending blocks to their end state (total run is up to 570 ms). |
| **Reduce Motion** | Fade: 100 ms opacity, no delay, no translate. |
| **RN** | `FadeIn` (`delay`, `distance`, `duration`), default easing `ease-out`. Add a screen-level skip flag set from `onTouchStart` capture. Do not wrap more than six rows separately. |

#### `step-advance` · T0
| | |
| --- | --- |
| **Says** | On to the next one. |
| **Trigger** | Forward in the onboarding wizard: Continue, Get started, Choose this program, Create account, or `quiz-auto-advance`. |
| **Timeline** | 0 ms: old step opacity 1 → 0 and translateX 0 → −`dist-rise` 12 over `dur-fast` 150, `ease-in`. 100 ms: the new step arrives. **Question steps:** one group, opacity 0 → 1 and translateX `dist-slide` 24 → 0, `dur-base`, `ease-out`, no stagger. **Reading steps** (preamble, results, overview, account, trial, bridge): `content-rise` blocks from 100 ms. New controls are live from 100 ms. VoiceOver focus moves to the step heading when the arrival ends. |
| **Haptic** | None beyond the pressed control's own. |
| **Neighbours** | The quiz top row (back icon plus bar) stays still; the bar springs. |
| **Interrupt / skip** | Back during a transition runs `step-back` from the current state. The outgoing step is inert, so a double Continue cannot skip a step. |
| **Reduce Motion** | Fade: 100 ms cross-fade, no translate, no stagger. |
| **RN** | The keyed `StepScreen` wrapper in `wizard.tsx` has `entering`/`exiting` Keyframes whose offsets read `direction`. The quiz top row must sit outside the keyed element. **Verify on device** that exiting views are not touchable. |

#### `step-back` · T0
| | |
| --- | --- | 
| **Says** | Back to where you were. |
| **Trigger** | Back icon or hardware back in the wizard. |
| **Timeline** | 0 ms: old step opacity 1 → 0 and translateX 0 → +12 over `dur-fast`, `ease-in`. 100 ms: the previous step opacity 0 → 1 and translateX −24 → 0 over `dur-base`, `ease-out`, as one group on every step type (nothing is new, so nothing rises or staggers). The tray moves back as in `tray-token-land` (a socket empties at once, no flight). |
| **Haptic** | None beyond the icon button's `tap`. |
| **Neighbours** | As `step-advance`. |
| **Interrupt / skip** | A second back goes back again. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | Same wrapper as `step-advance` with the mirrored offsets. |

#### `quiz-auto-advance` · T0
| | |
| --- | --- |
| **Says** | Your answer counted. Moving on. |
| **Trigger** | A single pick on a `select_one` question. |
| **Timeline** | 0 ms: `select-mark`. `delay-advance` 350 ms. 350 ms: `step-advance` begins. At 350 ms the marker is within 5% of rest (283 ms), so the pick has been seen. |
| **Haptic** | `select` on the pick only. No second haptic at the advance. |
| **Neighbours** | The other options do not react. |
| **Interrupt / skip** | A different pick inside 350 ms restarts the countdown from that pick. Back cancels it. Unmount clears it. A guard prevents a double advance. **With VoiceOver or Switch Control on, there is no auto-advance: show Continue.** |
| **Reduce Motion** | Same 350 ms (it is timing, not motion); the step change is a Fade. |
| **RN** | `setTimeout` kept in a ref, cleared on unmount, back and a new pick. Read `AccessibilityInfo.isScreenReaderEnabled()`. |

#### `push-forward` and `push-back` · T0
| | |
| --- | --- |
| **Says** | A deeper screen, and its way home. |
| **Trigger** | `router.push` and back on the native stack. No route uses them yet; reserved so a new route does not invent its own. |
| **Timeline** | Native iOS push, about 350 ms, interactive swipe-back. Do not override. |
| **Haptic** | None. |
| **Neighbours** | Native parallax. |
| **Interrupt / skip** | Native. |
| **Reduce Motion** | Native. |
| **RN** | `Stack` with `animation: "default"`. The kept-day sheet is a sheet, not a push. |

#### `tab-switch` · T0
| | |
| --- | --- |
| **Says** | Two rooms, one tap apart. |
| **Trigger** | Today ↔ Profile on the native tab bar. |
| **Timeline** | Native, no custom animation. Content does not replay its entrance. Scroll position is kept. First focus per session plays `content-rise` once. |
| **Haptic** | None (native). |
| **Neighbours** | None. |
| **Interrupt / skip** | Native. |
| **Reduce Motion** | Native. |
| **RN** | `NativeTabs`. Trigger "first focus" from `useIsFocused` / `useFocusEffect`, not from mount (tabs stay mounted). |

#### `overlay-fade` · T0
| | |
| --- | --- |
| **Says** | Something is on top of this, or the app is changing rooms. |
| **Trigger** | A celebration or paywall overlay mounting or leaving. Wizard → tabs. Paywall gate ↔ tabs. Sign-out → welcome. |
| **Timeline** | Enter: opacity 0 → 1, `dur-fast` 150 for celebrations (so the 200 ms tile drop reads), `dur-base` 250 for the paywall and root swaps, `ease-out`. Exit: 1 → 0 over `dur-fast`, `ease-in`, with the screen beneath already in its new state. Between two events (day 5: action then week) there is no exit: the next celebration fades in over the same opaque ground, so Today never flashes between. |
| **Haptic** | None. |
| **Neighbours** | The screen beneath is hidden behind an opaque canvas and inert. The tab bar is covered. Today's caches are patched to the kept state at T0 + 150 (overlay fully opaque) and again, idempotently, in the Continue handler, so the swap never shows through the fade. |
| **Interrupt / skip** | The overlay is interactive from frame 0, except for the arrival guard (rule 15). A dismiss during the enter reverses from the current opacity. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | Celebrations: a route on a root `Stack` with `presentation: "transparentModal"` and `animation: "none"`; Reanimated draws this fade at exact durations. Device check: `transparentModal` over `NativeTabs`. Mount the shell from the completion payload (`eventsForCompletion`, `today.md` §6); never render "Loading" text over a celebration while the event queue refetches. Root swaps: `Animated.View` wrappers with `entering`/`exiting`. |

#### `night-enter` · T4
| | |
| --- | --- |
| **Says** | The room goes quiet. |
| **Trigger** | `celebrate-program` mounting. |
| **Timeline** | 0 ms: navy ground opacity 0 → 1 over `dur-slow` 400, `ease-out`. 200 ms: status bar to light. Nothing else is visible until 600 ms: the hold that makes the finale land. |
| **Haptic** | None. |
| **Neighbours** | Today beneath is covered and inert. |
| **Interrupt / skip** | A tap anywhere snaps the whole sequence to its end state. |
| **Reduce Motion** | Fade: 100 ms; everything shown at once. |
| **RN** | Navy overlay in the celebration route (`transparentModal`, `animation: "none"`); fade its opacity (do not tween paper → navy as colours). `StatusBar` style change animated. |

#### `night-exit` · T1
| | |
| --- | --- |
| **Says** | Back into daylight. |
| **Trigger** | Leaving a night screen: welcome → next step; program complete → Profile. |
| **Timeline** | 0 ms: night content opacity 1 → 0 and translateY 0 → −12 over `dur-fast`, `ease-in`. Ground navy → paper over `dur-slow` 400, `ease-out`. 150 ms: the new content's `content-rise` begins. 200 ms: status bar to dark. Program → Profile also switches the tab under the overlay at 0 (`router.navigate('/profile')`), dismisses the route at 400 with no animation, and starts `spider-draw` (baseline → now) at 400 ms, once the ground has fully gone (`profile-arrival`, finale form). |
| **Haptic** | None beyond the CTA's own. |
| **Neighbours** | The new screen's controls are live from 150 ms. |
| **Interrupt / skip** | Any touch on the new screen acts. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | Welcome: the wizard root background is `interpolateColor(night, [0, 1], [canvas, navy])` from a shared `night` value (1 on welcome); take both colours from `Colors` so dark mode is right. Program: fade the overlay to reveal Profile; start `spider-draw` from focus, not mount. |

#### `night-return` · T1
| | |
| --- | --- |
| **Says** | Back into the quiet room. |
| **Trigger** | `step-back` whose destination is the welcome step (preamble back icon, or a skipped-in account step back to welcome). |
| **Timeline** | 0 ms: the outgoing step runs the `step-back` exit leg (`dur-fast`, translateX +`dist-rise`, `ease-in`). `night` 0 → 1 over `dur-slow` 400, `ease-out` (paper to navy, the same shared value as `night-exit`, reversed). 100 ms: welcome content arrives as the `step-back` group (translateX −`dist-slide` → 0, opacity 0 → 1, `dur-base`, `ease-out`). The `welcome-ambient` field and glow resume their loops from where they paused: no re-arrival. 200 ms: status bar to light. |
| **Haptic** | None beyond the icon button's `tap`. |
| **Neighbours** | New controls live from 100 ms. |
| **Interrupt / skip** | Any touch acts. Welcome has no back. |
| **Reduce Motion** | Fade: 100 ms; the ground swaps with the fade; field and glow still. |
| **RN** | One shared `night` value, `interpolateColor` from `Colors`; status-bar style from `useAnimatedReaction` with `scheduleOnRN`. Only the direction differs from `night-exit`. |

#### `sheet-open` · T1
| | |
| --- | --- |
| **Says** | Here is that day. |
| **Trigger** | Tap on a kept tile (week track or board). |
| **Timeline** | 0 ms: `ledge-press` on the tile (`tap`). On release: scrim opacity 0 → `alpha-scrim` 0.42 over `dur-base`; sheet translateY height → 0 on `spring-glide` (within 2% by about 265 ms, no overshoot). Sheet content is part of the sheet (no inner stagger). VoiceOver focus moves to the sheet title. |
| **Haptic** | None beyond the tile's `tap`. |
| **Neighbours** | Today behind does not move; only the scrim darkens it. |
| **Interrupt / skip** | Scrim tap, close button or a drag down at any time; mid-open it reverses from the current offset. |
| **Reduce Motion** | Fade: sheet and scrim fade 100 ms, no slide. |
| **RN** | Preferred: an expo-router route with `presentation: "formSheet"`, `sheetAllowedDetents: "fitToContents"`, grabber visible, corner radius 28. You get native spring, drag, VoiceOver and Reduce Motion, and the motion tokens do not apply. **Check Android**; the fallback is Reanimated plus an RNGH pan using the numbers in `sheet-drag`. `accessibilityViewIsModal`. |

#### `sheet-drag` · T0
| | |
| --- | --- |
| **Says** | It follows your finger. |
| **Trigger** | A pan on the sheet or its grabber. |
| **Timeline** | translateY follows the finger 1:1 downward; upward is rubber-banded at 0.15. Scrim opacity tracks the offset. Release: dismiss if dragged past 30% of the sheet height or faster than 800 pt/s, else `spring-glide` back to 0. |
| **Haptic** | None. |
| **Neighbours** | Scrim only. |
| **Interrupt / skip** | Direct manipulation; a new touch picks the sheet up where it is. |
| **Reduce Motion** | Unchanged (direct manipulation); release snaps. |
| **RN** | RNGH `Gesture.Pan` with worklet `onUpdate` and `onEnd`; no JS per frame. Only needed if the native formSheet is not used. |

#### `sheet-dismiss` · T0
| | |
| --- | --- |
| **Says** | Done looking. |
| **Trigger** | Close button, scrim tap, drag past the threshold, Android back. |
| **Timeline** | Sheet translateY → height over `dur-sheet-out` 220, `ease-in` (carrying the drag velocity if dragging); scrim fades over `dur-fast` alongside; then unmount. |
| **Haptic** | None. |
| **Neighbours** | Today beneath is unchanged. |
| **Interrupt / skip** | A touch mid-dismiss re-opens it from the current offset. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | Native formSheet handles it; fallback as `sheet-drag`. |

### 3C. Progress and data

#### `progress-spring` · retired
Replaced by the tray (`tray-token-land`, below). The quiz progress bar, `QuizBar` and `ProgressCtx` are gone, and `quizStep.showProgressBar` in Sanity is no longer read. Left here so old references resolve.

#### `tray-token-land` · T1
| | |
| --- | --- |
| **Says** | One dimension done. |
| **Trigger** | A round's last card answered (round end). |
| **Timeline** | The plate's token lifts, arcs above the straight line to its socket in the tray (28 dp for rounds 1 and 6, 16 dp for rounds 2 to 5) and shrinks 56 → 28 dp, `ease-out`: 380 ms for rounds 1 and 6, 280 ms for rounds 2 to 5. It lands on `spring-pop` from 0.55: peak 1.12 for rounds 1 and 6, 1.06 or less for rounds 2 to 5. The socket's dashed ring leaves on the landing frame, and the next socket's ring fades in after about 240 ms (round 1's at once). The plate's name and line fade out over the first 150 ms. |
| **Haptic** | None. Arrivals are silent in the hands. |
| **Neighbours** | The card is thrown (200 ms) beside it; the next round's hand is drawn from 160. |
| **Interrupt / skip** | A touch-down lands the token in its socket at once, with no second pop. Back across a round's end moves nothing: the token fades out of its socket (150) as it fades in on the plate, capped at 250 ms. |
| **Reduce Motion** | The token appears in its socket with a 100 ms fade; no flight, no pop. |
| **RN** | `Tray` (`ui/tray.tsx`) draws; the wizard writes the tray (`useTrayWriter`, `StepHud.tray`). The token is one `CarrySlot` (`tok:<dimension>`) on the plate and one in the socket (`TRAY_SCOPE`); the flight is the shared carry. Timings are `Motion.table.round`. A relaunch sets the tray at rest, with no pops. |

The tray itself (`ui/tray.tsx`): a `bg-card` pill of six 28 dp sockets, gap 6, padding 5, beside the back icon. Before round 1 it shows six empty sockets with no ring and is hidden from assistive tech; it reads "{done} of 6 rounds done". After the scores card is drawn it fades and lifts 14 dp after its tokens have left for the score rows (`trayLeave`).

#### `score-bars-grow` · T1
| | |
| --- | --- |
| **Says** | Here is how you scored. |
| **Trigger** | Results arrival, after the header has risen (inside `results-reveal`). |
| **Timeline** | Row *i* starts at 400 + min(`stagger-base` 80 × *i*, 320) ms (rows 4 and 5 both start at 720). The fill slides in over `dur-xslow` 600, `ease-out`, from fully hidden to its width; the last bar ends at 1320. Rows are in dimension order, not score order. |
| **Haptic** | None. |
| **Neighbours** | Numbers count in step; the start-here wash waits. |
| **Interrupt / skip** | Any touch snaps bars and numbers to final. |
| **Reduce Motion** | Snap: full length. |
| **RN** | Fill sits inside a rounded `overflow: hidden` track and translates from −100% to 0, so the leading cap stays round (no `scaleX` distortion). Six rows, one shared value each. |

#### `count-up` · T1
| | |
| --- | --- |
| **Says** | The number is earned by the bar. |
| **Trigger** | With `score-bars-grow`. |
| **Timeline** | Each number 0 → score over `dur-xslow` 600, `ease-out`, from its bar's start. Integers only. Tabular numerals so the width does not jitter. |
| **Haptic** | None. |
| **Neighbours** | Bars. |
| **Interrupt / skip** | Snaps to final with the bars. |
| **Reduce Motion** | Snap: final number. |
| **RN** | `Animated.createAnimatedComponent(TextInput)` with `useAnimatedProps({ text })`, `editable={false}`, `fontVariant: ["tabular-nums"]`. Do not re-render `Text` per frame. Set the final value as the `accessibilityLabel` so VoiceOver never reads a half-counted number. |

#### `start-here-highlight` · T1
| | |
| --- | --- |
| **Says** | Begin here. |
| **Trigger** | Per low row, when that row's own bar ends: 1000 + min(80 × *i*, 320) ms after results mount. |
| **Timeline** | The two lowest rows: neutral wash fades in over `dur-base` 250, `ease-out`. The star scales `scale-pop-from` 0.4 → 1 on `spring-pop` from +100 ms. Name weight changes at once. |
| **Haptic** | None. |
| **Neighbours** | Other rows are unchanged. |
| **Interrupt / skip** | Snaps with the bars. |
| **Reduce Motion** | Snap. |
| **RN** | Non-colour cue is the star and the heavier name; the wash is neutral, not periwinkle. |

#### `spider-draw` · T1
| | |
| --- | --- |
| **Says** | This is the shape of you. In the program-complete variant: this is how you've changed. |
| **Trigger** | Profile first focus per session (and when scores changed). The baseline → now variant always plays after program complete. |
| **Timeline** | Plain: 0 ms axes draw over `dur-base`; 150 ms labels fade and rise `dist-nudge` across the axes over 300 ms; 200 ms the polygon draws centre → scores over `dur-xslow` 600, `ease-out`; 600 ms the fill fades in over `dur-base`. Settled at about 1.0 s. Baseline → now: the baseline polygon is static (muted) from frame 0; the "now" polygon's vertices move from baseline radii to current over 900 ms, `ease-out`, starting 400 ms after focus. |
| **Haptic** | None. |
| **Neighbours** | The rest of Profile rises normally. |
| **Interrupt / skip** | Tap snaps to the end. |
| **Reduce Motion** | Snap: finished chart (and both polygons in the variant). |
| **RN** | Skia `spider-graph.tsx`: `AXES_DURATION` 250, `LABELS_DURATION` 300, `LINE_DURATION` 600, phases overlapping (no gaps between them). Start from `useIsFocused`, not mount. `variant="baseline"` prop for the baseline → now form. |

#### `mini-track-pop` · T1
| | |
| --- | --- |
| **Says** | Four weeks, one path. |
| **Trigger** | Program overview arrival. |
| **Timeline** | Disc *k* scales `scale-pop-from` 0.4 → 1 on `spring-pop`, delay `stagger-tile` 90 × *k* (left to right). Connectors are static. |
| **Haptic** | None. |
| **Neighbours** | The path list below rises normally. |
| **Interrupt / skip** | Any touch snaps. |
| **Reduce Motion** | Snap. |
| **RN** | Four `Animated.View`s, each `withDelay`. |

#### `skeleton-pulse` · T0
| | |
| --- | --- |
| **Says** | Loading, in the shape of what's coming. **The only idle loop.** |
| **Trigger** | A query loading with no cached data (Today, Profile), still unresolved after `delay-spinner` 150 ms. Until then the screen shows paper only, so a fast load never flashes a skeleton. |
| **Timeline** | The whole skeleton opacity 1 → `alpha-skeleton-low` 0.45 → 1 on `dur-skeleton` 1400, `ease-inout`, as one unit. When data arrives it cross-fades to content over `dur-fast`. It never outlives the load. |
| **Haptic** | None. |
| **Neighbours** | The tab bar and masthead outside the skeleton do not pulse. |
| **Interrupt / skip** | n/a. Taps on skeleton shapes do nothing. |
| **Reduce Motion** | Static at opacity 1. |
| **RN** | One shared value per skeleton group: `withRepeat(withTiming(0.45, { duration: 700, easing: ease-inout }), -1, true)`; `cancelAnimation` on unmount. |

### 3D. Today

#### `deal-in` · T1 · Signature S2
| | |
| --- | --- |
| **Says** | This is yours today. |
| **Trigger** | Today's first visible moment of a new day-number, tracked locally as `lastDealtDay`. Not on repeat opens. Day 1 is dealt **on the bridge** instead (its signature beat), and "Commit to day 1" persists `lastDealtDay = 1`, so one rule covers every day: `lastDealtDay` unset or different means deal. |
| **Timeline** | Starts at +160 ms after Today mounts (after the masthead has begun to rise). Card translateY `dist-deal` −48 → 0 and rotate `rot-deal` −7° → 0 on `spring-card` (reaches rest at about 250 ms, 5% give that is a couple of pixels); opacity 0 → 1 over `dur-fast`. Lands at about 410 ms. |
| **Haptic** | None: the app opening is not a touch. |
| **Neighbours** | Masthead and track are already in. The card replaces its own `content-rise` slot. The footer CTA rises at 320 ms (`day-arrival`), once the card is visible, before it lands. |
| **Interrupt / skip** | The card is pressable from frame 0 (hit-testing follows the transform). A touch snaps the deal to its end. |
| **Reduce Motion** | Fade: card appears in place over 100 ms. |
| **RN** | One shared `progress`; derive translateY, rotate and opacity in one `useAnimatedStyle` (`transform: [{ translateY }, { rotate }]`). Persist `lastDealtDay` in `expo-sqlite/kv-store` (synchronous read, key `lastDealt:<user>:<program>`), written when the deal starts. The rule exists because opening the app is the most frequent event: it must be the quietest. |

#### `card-flip` · T1 · Signature S2
| | |
| --- | --- |
| **Says** | Turn it over: here is why. |
| **Trigger** | A tap on either face of the dealt card. |
| **Timeline** | 0 ms: `ledge-press` on the container (card, 10 px, `tap`). Finger-up: inner view rotateY 0 → 180° on `spring-card` (5% overshoot, about 9° past flat, settled by about 460 ms). At 90° swap the visible face and the face that takes touches. A tap flips back the same way. |
| **Haptic** | `tap` on the press frame only. No second haptic at the midpoint. |
| **Neighbours** | None. Both faces are the same height, so nothing below jumps. |
| **Interrupt / skip** | A tap mid-flip reverses from the current angle. |
| **Reduce Motion** | Fade: 100 ms cross-fade between faces, no rotation. |
| **RN** | `perspective` first in the transform array (Android), about 1000–1400, tune on device. `backfaceVisibility: "hidden"` on both faces; both absolutely positioned in one container. Toggle `pointerEvents` at 90° so the hidden face never takes a touch. Press travel on the container, flip on the child. |

#### `today-ring-pulse` · T1
| | |
| --- | --- |
| **Says** | This one is today. |
| **Trigger** | Today's tile first appears on a new day (inside `day-arrival`). |
| **Timeline** | At +420 ms a second ring (same radius, 3 px lavender border) emanates: scale `scale-ring` 1 → 1.22, opacity 0.5 → 0, `dur-slow` 400, `ease-out`. Once. The steady ring (3 px canvas gap plus 3 px lavender) stays. No bob, no repeat. |
| **Haptic** | None. |
| **Neighbours** | Adjacent tiles are unchanged. |
| **Interrupt / skip** | Snaps with the arrival. |
| **Reduce Motion** | Static: no emanating ring. |
| **RN** | Border Views, no shadow (Android). The track container must not clip. |

#### `mark-done-commit` · T2
| | |
| --- | --- |
| **Says** | Your day is being written down. |
| **Trigger** | A press on "Mark as done" / "Begin day 1" (and "Commit to day 1" in onboarding, with its own write). |
| **Timeline** | 0 ms: `ledge-press` (button) with `press` on frame 0. On release the write starts; after `delay-spinner` 150 ms `button-loading`. **The write resolving is T0 of `celebrate-action`.** On failure: the spinner ends, `inline-notice` "Couldn't save today. Try again." with `warn`; the button is usable; no celebration, no mint, no streak change. **Never optimistic**: a failed write never counts as a kept day. Before declaring failure, ask the server: a retried insert that hits `unique (user, program, day)` (`23505`) is a success, and goes to T0. |
| **Haptic** | `press` on the press frame; `warn` on failure. |
| **Neighbours** | Nothing else on Today changes until T0. |
| **Interrupt / skip** | A second press is ignored while loading. |
| **Reduce Motion** | Same sequence; the spinner stays; fades per entry. |
| **RN** | `useMutation` `loading={isPending}`. `haptics.press()` in `onPressIn`. |

#### `streak-roll` · T1
| | |
| --- | --- |
| **Says** | One more. |
| **Trigger** | The streak number increases while Today is visible, 200 ms after the **last** covering overlay starts to leave (after a week-one paywall, not before it). First mount never rolls. 0 → 1: the piece appears by `content-rise`, no roll. |
| **Timeline** | Old number translateY 0 → −20 and opacity 1 → 0 over `dur-fast`, `ease-in`. New number +20 → 0 and 0 → 1 over `dur-base`, `ease-out`, starting 60 ms later. The piece squashes `scale-squash` 0.9 → 1 on `spring-pop` from the same start (peak about 1.02). **A decrease or a reset snaps with no animation. A loss is never animated.** |
| **Haptic** | None (the celebration had its own). |
| **Neighbours** | The piece is auto-width: 9 → 10 grows on `LinearTransition`. |
| **Interrupt / skip** | Snaps if the user taps away. |
| **Reduce Motion** | Snap. |
| **RN** | Keyed `Text` inside an `overflow: hidden` clip one line high, with `entering` and `exiting` Keyframes. |

### 3E. Keep

#### `tile-drop` · T3 · Signature S1
| | |
| --- | --- |
| **Says** | Today's own tile lands. |
| **Trigger** | `celebrate-action` at T0 + 200 ms (196 px tile); `celebrate-week` (the program's lead tile, 168 px). |
| **Timeline** | Scale `scale-drop-from` 0 → 1 on `spring-bounce`: reaches 1 at about 186 ms, peaks 1.12 at 269 ms, within 2% by 415 ms. Opacity 0 → 1 over the first 60 ms. |
| **Haptic** | None on the drop; `success` fires with `ring-burst`. |
| **Neighbours** | The copy waits until 600 ms. |
| **Interrupt / skip** | Tap anywhere snaps. |
| **Reduce Motion** | Snap: tile at rest. |
| **RN** | `DimensionTile` is one View, `overflow: hidden`, radius 13% of size; scale the container, never the children separately. `transformOrigin` centre. |

#### `ring-burst` · T3 · Signature S1
| | |
| --- | --- |
| **Says** | It landed. |
| **Trigger** | T0 + 420 ms. |
| **Timeline** | A ring in the dimension's **figure** colour, border 3.5% of the tile size: scale `scale-ring` 0.7 → 1.35 and opacity 0.9 → 0 over `dur-slow` 400, `ease-out`. Once; unmount after. |
| **Haptic** | `success` on its first frame. |
| **Neighbours** | The tile does not react. |
| **Interrupt / skip** | Snaps (not drawn). If skipped before 420 ms, `success` fires once at the skip. |
| **Reduce Motion** | Static: not rendered. |
| **RN** | Border View, no shadow; parent `overflow: visible`. |

#### `kept-flip` · T3 · Signature S1
| | |
| --- | --- |
| **Says** | That day is kept. Lavender (act) turns mint (done). |
| **Trigger** | `celebrate-action`: today's tile on the track. `celebrate-week`: the five tiles, one after another. |
| **Timeline** | Per tile: the lavender face rotateY 0 → 90° over `dur-flip-out` 120, `ease-in`; at 90° swap to the mint kept piece with its check, which rotates −90° → 0 over `dur-flip-in` 160, `ease-out`, no overshoot. 280 ms in all. Day: starts T0 + 1040. Week: tile *i* starts T0 + 1040 + `stagger-tile` 90 × *i*. |
| **Haptic** | Day: `tap` at the turn (start + 120). Week: `tick(i)` at each turn (T0 + 1160 + 90·*i*). |
| **Neighbours** | In a week the other tiles wait their turn; none move. |
| **Interrupt / skip** | Tap anywhere snaps every tile to mint. |
| **Reduce Motion** | Snap: tiles are already mint. |
| **RN** | Two overlaid faces, `perspective` first, `backfaceVisibility: "hidden"`, `rotateY`. They are `ledge` pieces, so the lit top edge turns with the face. The same tile on Today beneath is already mint, which gives continuity when the overlay leaves. |

#### `badge-drop` · T3
| | |
| --- | --- |
| **Says** | Week N is done. |
| **Trigger** | `celebrate-week` at T0 + 1700 ms. |
| **Timeline** | The 64 px mint badge (W2) scales 0 → 1 on `spring-bounce`. The label "Quality of attention, kept" runs `content-rise` at +80 ms. |
| **Haptic** | None. The ticks ended at 1380 ms; `success` was at 420. |
| **Neighbours** | The tiles have settled. |
| **Interrupt / skip** | Snaps. |
| **Reduce Motion** | Snap. |
| **RN** | One View; text beside it rises. |

#### `emblem-drop` · T4
| | |
| --- | --- |
| **Says** | The program is yours. |
| **Trigger** | `celebrate-program` at T0 + 700 ms. |
| **Timeline** | The 132 px lavender emblem with the two-shapes mark scales 0 → 1 on `spring-bounce`: reaches 1 at about 886 ms, peaks 1.12 at about 970 ms. A 6 px navy rim is a border. |
| **Haptic** | `triumph`: first heavy at T0 + 890 ms (landing), second 140 ms later (1030 ms). |
| **Neighbours** | Title (600) and line (680) are in; the board starts at 950; confetti starts at 700. |
| **Interrupt / skip** | Tap snaps all; `triumph` still fires once if it has not yet. |
| **Reduce Motion** | Snap; `triumph` fires once at about 100 ms. |
| **RN** | No shadow. Clear the 140 ms timer on unmount. |

#### `board-assemble` · T4
| | |
| --- | --- |
| **Says** | Twenty days, every one kept. |
| **Trigger** | `celebrate-program` at T0 + 950 ms. |
| **Timeline** | Four rows of five mint tiles. Each tile scales 0 → 1 on `spring-bounce`. Row *r* starts at 950 + `stagger-row` 60 × *r*; the five tiles in a row land together. Week labels `W1…W4` run `content-rise` at 900 ms. Settled at about 1.5 s. |
| **Haptic** | None (20 tiles would be Haptic Mush; `triumph` already fired). |
| **Neighbours** | The emblem is above and settled. |
| **Interrupt / skip** | Snaps. |
| **Reduce Motion** | Snap. |
| **RN** | 20 small `Animated.View`s, each `withDelay(row * 60, withSpring(1, Motion.spring.bounce))`. |

#### `confetti-fall` · T4
| | |
| --- | --- |
| **Says** | A small shower, once. |
| **Trigger** | `celebrate-program` at T0 + 700 ms. |
| **Timeline** | 54 pieces, 8 × 14 px, radius 2, coloured by the six dimension faces in turn (`i mod 6`). Start x = (i·37) mod 100 %, start y = (i·53) mod 30 %, start rotation (i·47) mod 180°, delay (i mod 9) × 60 ms. Each falls over `dur-fall` 2400, `ease-fall`: translateY −40 → screen height + 40, rotation +540°, opacity 0 → 1 over the first 10% then to 0 at the end. Once; unmounted at T0 + 3580 ms (700 + up to 480 piece delay + `dur-fall` 2400). |
| **Haptic** | None. |
| **Neighbours** | Behind the text; `pointerEvents="none"`. |
| **Interrupt / skip** | A tap removes it. If frames drop, 27 pieces. |
| **Reduce Motion** | Static: not rendered. |
| **RN** | One Skia `Canvas` (absolute fill, behind content), one clock shared value `withTiming(1, { duration: 2880, easing: Easing.linear })` started at T0 + 700; each piece's transform is derived from the clock; no per-piece JS. Unmount with `scheduleOnRN` when the clock ends. Nothing flashes. |

### 3F. Composites and bookends

#### `day-arrival` · T1
| | |
| --- | --- |
| **Says** | Today is set out for you. |
| **Trigger** | Today's first visible moment of each day. |
| **Timeline** | 0 ms: day numeral and streak piece `content-rise`. 80 ms: week track. 160 ms: `deal-in`. 320 ms: footer CTA. 420 ms: `today-ring-pulse`. Settled at about 0.75 s. **Cold re-open the same day: one `dur-fast` fade of the whole screen, nothing else. Foreground or tab focus the same day: nothing.** First run (day 1): no `deal-in` (dealt on the bridge); the card takes its `content-rise` slot at 160, "Begin day 1" is the CTA, no streak piece. |
| **Haptic** | None. |
| **Neighbours** | Tab bar and status bar are static. |
| **Interrupt / skip** | A touch snaps it. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | One `useDayArrival()` hook returns whether this is the first visible moment of this day-number; the screen passes `delay` props to `FadeIn`. |

#### `results-reveal` · T1
| | |
| --- | --- |
| **Says** | Here is what we found. |
| **Trigger** | Results step arrival. |
| **Timeline** | On `results.scores`. 0 ms: header `content-rise`. 160 ms: scores card rises. 400 ms on: `score-bars-grow` and `count-up` (last bar ends 1320). Each low row's `start-here-highlight` at its own bar end. 1400 ms: footer "See your program" rises last (`content-rise`), just after the last bar ends; any earlier touch snaps to final, so the button is never waited on. Settled at about 1.6–1.7 s (worst case a low row at index 4 or 5). The program is its own step, `results.program`, reached by `step-advance`. |
| **Haptic** | None. |
| **Neighbours** | Persistent chrome is still. |
| **Interrupt / skip** | Any touch snaps everything to final. |
| **Reduce Motion** | Fade 100 ms then final state. |
| **RN** | Compose the entries above; the scores step owns the clock. |

#### `celebrate-action` · T3 · Signature S1
Daily, settled in 1.5 s, short and skippable. **T0 is the write resolving**, not the press. On paper, the day's tile.

| t from T0 (ms) | Beat | Effect | Haptic |
| --- | --- | --- | --- |
| before | Press on "Mark as done" | `mark-done-commit` | `press` on the press frame |
| 0 | Overlay mounts on an opaque paper ground; Continue is live | `overlay-fade` (150) | none |
| 200 | The day's tile (196 px) lands | `tile-drop` | none |
| 420 | Ring in the tile's figure colour | `ring-burst` | `success` |
| 600 / 680 | "Another day kept"; the line | `content-rise` (single blocks) | none |
| 760 | Week track with today's tile lavender | `content-rise` | none |
| 1040–1320 | Today's tile turns mint | `kept-flip` | `tap` at 1160 |
| 1240 | "How did that feel?" pills; pressable from here | `content-rise` | none |
| 1490 | Settled | | |

Chaining: events from one completion play one after another in rank order (action → week → program), never merged; day 5/10/15 queue `celebrate-week` after this, and day 20 enqueues only `program_complete`, so this composite never plays on day 20. Today's caches are patched at T0 + 150. Skip: a tap anywhere that is not Continue or a visible pill snaps every beat to its end; `success` fires once at the skip if it has not yet. Continue pressed at any time leaves via `overlay-fade` exit and cancels pending haptics. Pills are inert until visible. Reflection pick = `select-mark` (`select`). Reduce Motion: Fade 100 ms, everything shown, tile already mint; `success` fires once at about 100 ms.

#### `celebrate-week` · T3
Weekly, settled in about 2.0 s (cap 2.5 s). Days 5, 10 and 15 queue this after `celebrate-action` (rank order, client-sorted: `created_at` ties inside one trigger transaction); it arrives by an `overlay-fade` cross-fade after the action's Continue, with a 150 ms arrival guard (rule 15). A week alone (recovery after the app was killed) opens by `overlay-fade` from Today.

| t from T0 (ms) | Beat | Effect | Haptic |
| --- | --- | --- | --- |
| 0 | Overlay mounts | `overlay-fade` (150) | none |
| 200 | The program's lead tile (168 px) lands | `tile-drop` | none |
| 420 | Ring in its figure colour | `ring-burst` | `success` |
| 600 / 680 | "Week 2 complete"; the line | `content-rise` | none |
| 760 | Five lavender tiles on the track | `content-rise` | none |
| 1040 + 90·i, i = 0–4 | Tiles turn mint, one after another | `kept-flip` | `tick(i)` at 1160 + 90·i |
| 1700 | The W2 badge | `badge-drop` | none |
| 1780 | "Quality of attention, kept" | `content-rise` | none |
| 2030 | Settled | | |

Skip and Reduce Motion as `celebrate-action`; Reduce Motion drops the `tick` ladder and keeps one `success`.

#### `celebrate-program` · T4
Once per program. The night screen. Settled in 1.5 s; confetti unmounted at 3580 ms. Day 20 enqueues only `program_complete`, so the finale plays alone; if lower-tier events from the same program are ever present, they are acknowledged silently and only the finale plays. Arrival guard: tap-to-skip ignores touch-downs for the 400 ms of `night-enter` (rule 15). No ring.

| t from T0 (ms) | Beat | Effect | Haptic |
| --- | --- | --- | --- |
| 0–400 | Navy ground arrives; nothing else visible | `night-enter` | none |
| 600 / 680 | Title and line | `content-rise` | none |
| 700 | Emblem begins to drop; confetti starts | `emblem-drop`, `confetti-fall` | none |
| 890 | Emblem lands | | `triumph` (heavy) |
| 900 | Week labels | `content-rise` | none |
| 950 + 60·r, r = 0–3 | Board rows land | `board-assemble` | none |
| 1030 | | | `triumph` (second heavy) |
| 1240 | CTA "See how you've changed" | `content-rise` | none |
| 1490 | Composed | | |
| 3580 | Confetti unmounted | | |

CTA "See how you've changed" is hidden and inert until its `content-rise` at 1240 (a touch on its place before then is a skip; after a skip it is visible and live at once). It leaves via `night-exit` into Profile, where `profile-arrival` (finale form) plays `spider-draw` baseline → now from 400 ms. Skip: a tap anywhere snaps to the end and removes the confetti. Reduce Motion: Fade 100 ms, end state, no confetti, `triumph` once at about 100 ms. If frames drop: confetti halves to 27 pieces first. Text, the tile, the emblem and haptics are never culled.

#### `day-rollover` · T1 (optional)
| | |
| --- | --- |
| **Says** | A new day has opened for you. |
| **Trigger** | Today is visible, showing done (S4) or no action (S6), and the day-number changes or the action appears (foreground check, refetch). If Today is not visible, the arrival waits for the next focus and plays as `day-arrival`. |
| **Timeline** | 0 ms: whole content group opacity 1 → 0, `dur-fast`, `ease-in`. 150 ms: `day-arrival` from its own 0 (numeral and streak 0, track 80, `deal-in` 160, CTA 320, `today-ring-pulse` 420). Settled at about 970 ms. For S6 only the `StateView` fades; the masthead stays and `deal-in` plays into the empty slot. |
| **Haptic** | None. |
| **Neighbours** | Tab bar and status bar static. |
| **Interrupt / skip** | A touch-down snaps the whole sequence to its end. |
| **Reduce Motion** | Fade: 100 ms out, 100 ms in. |
| **RN** | Key the content group on `dayKey`; the `exiting` keyframe is the fade, `entering` carries the `day-arrival` delays. Write `lastDealtDay` when `deal-in` starts. |

#### `celebrate-error` · T1
| | |
| --- | --- |
| **Says** | We couldn't show it, and your day is still kept. |
| **Trigger** | A celebration that cannot be built: no snapshot and a failed queue fetch; an unknown event type; a render error caught by the host's boundary. |
| **Timeline** | 0 ms: `overlay-fade` `dur-fast` on a paper ground, whatever the tier. The `StateView` error mark and copy as one `content-rise` group. "Back to Today": `ledge-press`; exit `overlay-fade` `dur-fast` `ease-in`. |
| **Haptic** | None on arrival (not a failed press). `tap` on the button's press frame. |
| **Neighbours** | Today beneath already in its kept state. |
| **Interrupt / skip** | Nothing to skip. Back to Today is live from frame 0. |
| **Reduce Motion** | Fade: 100 ms. |
| **RN** | An error boundary at the celebration host; the registry's unknown-type branch renders this. The event stays unacknowledged. |

#### `profile-arrival` · T1
| | |
| --- | --- |
| **Says** | This is you, and (after the finale) this is how you've changed. |
| **Trigger** | Profile's first focus per session; and the finale's `night-exit`. |
| **Timeline** | Tab form, T0 at focus: navy card `content-rise` 0 with `count-up` 0–600; spider card 80 with plain `spider-draw` from 80; notes 160; settled about 1.0 s. Finale form, T0 at the CTA finger-up: card 150 with `count-up` 150–750; spider card 230 with the baseline polygon at rest; notes 310; `spider-draw` baseline → now 400–1300. After a skeleton: cross-fade `dur-fast`, then `count-up` and `spider-draw` only. Repeat focus: nothing, except a stat that rose counts from its last seen value. |
| **Haptic** | None. |
| **Neighbours** | Tab bar static; below-the-fold blocks render in place. |
| **Interrupt / skip** | Touch-down snaps everything to final. |
| **Reduce Motion** | Snap for numbers and chart; Fade 100 ms for blocks. |
| **RN** | First-focus tracking from `useIsFocused`; last-seen stats in memory. A vertex whose score fell is drawn at its value, never animated (rule 4). |
| **Baseline polygon (inner app)** | The day-1 polygon is the dashed **ghost** under today's, shown on **every visit** once any check-in exists (not only in the finale form), at rest when `spider-draw` starts. The tab form draws only the "now" line. The legend reads "Now" / "Day 1". The day-1 scores (`profiles.dimension_scores`) are never rewritten; "now" is the latest check-in's score per dimension, else the day-1 score. |
| **Built vs specified** | **Not built as written:** the block stagger, the navy card's `count-up` and the first-focus-per-session tracking. `profile-region.tsx` shows its blocks, including the newer ones (years together, how it's felt, blind spot, the week-4 offer), without a rise; the spider starts when the camera arrives (`active`) and redraws on each finale hand-over (`Motion.program.day.spiderAt`). **The finale's baseline → now morph is not built either:** the spider draws from the centre in both forms, and the ghost is the only baseline polygon in code. |

#### `welcome-ambient` · T1
The glow plus the come-and-go tonal field. Tempo: Medium (table below).

| | |
| --- | --- |
| **Says** | A quiet night with things gently arriving and leaving: the app is alive before you have done anything, and it asks nothing of you. |
| **Trigger** | The welcome step mounting (first launch and after sign-out). T0 is the splash overlay unmounting. |
| **Timeline** | **Copy and button:** the normal `content-rise` (logo 0, title 80, body 160, footer 240). **Glow:** three blurred discs behind the logo (lavender `indigo-face` 230 px at 55%, periwinkle `stage-muted` 170 px, cyan `presence-face` 140 px at 35%), each drifting between two poses on `ease-inout`, alternating, over `dur-glow` 14 / 17 / 20 s (translate up to 50 px, scale 0.9–1.2; exact poses as `ledge.css` `wGlowA/B/C`). **Field:** 34 faint periwinkle shapes (circle, rounded square r 26%, ring; 18–92 px; fill `#BBCFFF` at 11%, rings a 12%-width border at 16%), each on its own life cycle of `dur-ambient-life` × (0.7–1.3), negative start delays so the field is already populated at T0. Each cycle: 0–22% fade 0 → 1 and scale 0.7 → 1 while drifting 30% of its offset; 22–70% held; 70–100% fade to 0, scale 0.92, drift to the full offset (±14 px x, ±16 px y) and +14° rotation, all `ease-inout`. Staggering keeps 18–30 of 34 visible at any moment, so the screen never empties. |
| **Haptic** | None (arrival; nothing was touched). |
| **Neighbours** | Logo, copy and button are static after their rise. Nothing sits behind the copy: the quiet zone comes from the **measured copy block** (`onLayout`) plus drift room, not a fixed percentage. A navy fade (`wscrim`, bottom 34%) sits behind the button. |
| **Interrupt / skip** | Pressing "Get started" or "Sign in" leaves via `night-exit` at once. No touch interacts with the field. |
| **Lifecycle** | **Pause** every loop when the screen loses focus (`useIsFocused` / navigation blur) or the app backgrounds (`AppState`); resume from the same phase. The one continuous loop besides `skeleton-pulse` (rule 2): it sits on a one-button screen behind nothing interactive. |
| **Reduce Motion** | Static: the field shown still at full opacity, glow at its rest pose, no loops. |
| **RN** | Seeded layout (stable between launches; the `wrng` seed 9 generator from `wfield`) of 34 absolutely positioned `View`s. Each runs one Reanimated loop (`withRepeat(withTiming(1, { duration: life, easing: linear }), -1)` on a phase shared value, styles derived in a worklet; per-shape phase offset). The glow's blur needs Skia (`<Circle>` with `<Blur>` in one `Canvas`) or a pre-rendered blurred image; RN `View`s cannot blur. Cost: 34 transform/opacity updates plus one Skia canvas per frame on the UI thread. Under frame drops, halve the shape count first (`feel-profile.md` §8 culling). |

| Tempo | `dur-ambient-life` | Trade-off |
| --- | --- | --- |
| Slow | 12000 ms | Fewer arrivals, more dead space |
| **Medium (default)** | **8000 ms** | Balanced |
| Quick | 5000 ms | More arrivals, more motion in the corner of the eye |

### 3G. Not used

#### `pull-refresh`
It says nothing. Today changes once a day and refetches on focus; Profile changes after a completion; both have a "Try again" action in their `StateView`. A pull spinner on an idle screen is a control asking to be used. If a refresh is ever wanted: native `RefreshControl`, unstyled.

---

## 4. Screen transition map

Wizard steps are state-driven (keyed `StepScreen`), celebrations and the paywall are overlays, tabs are native. "Effect" lists the transition effect first, then arrivals it triggers.

| From → to | Trigger | Effect |
| --- | --- | --- |
| Launch (splash) → welcome | Splash overlay ends | `content-rise`; `welcome-ambient` field already populated, glow drifting. The splash logo sits where the 216 px logo sits. |
| welcome → quiz preamble | Get started | `night-exit`, then `content-rise` (reading step) |
| welcome → account creation | "Already have an account? Sign in" | `night-exit`, then `content-rise` |
| quiz preamble → question | Continue | `step-advance` (question entrance) |
| question → question, single pick | Pick an option | `select-mark`, 350 ms, `quiz-auto-advance` (`step-advance`; a round's card 1 is a turn, its card 2 a round end with `tray-token-land`) |
| question → question, many, number, text | Continue | `button-enable` earlier; `step-advance` |
| question → previous step | Back icon | `step-back` (inside a round, an unturn; across a round's end, the tray gives the token back) |
| last question (the note) → results.scores | "See what we found" or Skip | the envelope trades into the deck and the tray's tokens fly to the score rows (flow sheet 4.5), then `results-reveal`'s bars |
| preamble → welcome | Back icon | `step-back` + `night-return` |
| results.scores → results.program | See your program | `step-advance` (reading) |
| results.program → results.scores | Back icon | `step-back` |
| results.program → program overview | Choose this program / Preview / alt row | `step-advance` (reading), then `mini-track-pop` |
| overview → results.program | Back icon | `step-back` |
| overview → account creation | Create account & start week 1 | `step-advance` (reading) |
| account choices → email form | Sign up with email | `inline-reveal` |
| account → trial | Account created | `step-advance` (reading) |
| trial → bridge, card | Bridge arrival | the dealt card arrives with `deal-in` (day 1's deal) |
| account (already signed in) | Pass-through | Account never paints; `step-advance` lands on the next step. Back skips it |
| trial → bridge | Start my free week | `step-advance` (reading), `tap`. No purchase, no `success` (onboarding sells nothing) |
| bridge → Today (first run) | Commit to day 1 | `mark-done-commit` (`press`), then a cut to Today, which arrives fresh (its blocks `content-rise` in reading order, the tab bar rising with them), **no `deal-in`** (dealt on the bridge; the commit set `lastDealtDay = 1`) |
| account sign-in (returning user) → Today | Sign-in succeeds | `overlay-fade` root swap, then `day-arrival` or the re-open fade |
| Relaunch into a saved onboarding step | App open | One `dur-fast` fade of the whole step; the bar sets without springing |
| Today, first visible of a new day | App open | `day-arrival` |
| Today, cold re-open, same day | App launch | One `dur-fast` fade |
| Today, foreground or tab focus, same day | Resume / focus | Nothing |
| Today, day rolls over while visible | Resume or refetch | `day-rollover` |
| Today ↔ Profile | Tab bar | `tab-switch` (native) |
| Profile first focus | Tab | `profile-arrival` (tab form, once a session) |
| Today / Profile loading → content | Data arrives | `skeleton-pulse`, then a 150 ms cross-fade |
| Loading → error `StateView` | Fetch fails | 150 ms cross-fade; "Try again" runs `button-loading` |
| Today dealt card | Tap | `card-flip` |
| Kept tile → kept-day sheet | Tap | `ledge-press` (tile), `sheet-open`; close with `sheet-dismiss` |
| Today → action celebration | Mark as done, write resolves | `mark-done-commit`, `overlay-fade` (150), `celebrate-action` |
| Action celebration → Today | Continue | `overlay-fade` exit; footer swaps to the kept card (`content-rise`); `streak-roll` 200 ms after the last overlay starts to leave |
| Action celebration → week celebration | Continue, on day 5, 10, 15 | `overlay-fade` cross-fade, no exit, `celebrate-week` (150 ms arrival guard) |
| Week celebration → paywall (week one) | Continue, trial, day 5 | `overlay-fade` (250) cross-fade onto the paywall |
| Week celebration → Today | Continue | `overlay-fade` exit |
| Today → program celebration | Mark as done, day 20 | `mark-done-commit`, `night-enter`, `celebrate-program` (finale only; 400 ms arrival guard) |
| Any celebration that cannot be built | Payload or render fails | `celebrate-error` |
| Program celebration → Profile | See how you've changed | `night-exit` (+ tab switch under it), `profile-arrival` finale form (`spider-draw` baseline → now from 400 ms) |
| Paywall (dismissible) → Today | Not now | `overlay-fade` exit |
| Paywall gate ↔ tabs (day 8 locked) | Entitlement changes | `overlay-fade` (250) root swap; purchase success `success` |
| Paywall plan choice | Tap a plan | `select-mark` (option variant) |
| Profile → sign out → welcome | Sign out | `overlay-fade` (250) root swap, then `welcome-ambient` |
| Profile reminder on | Switch | `switch-toggle`, `inline-reveal` (time chips) |
| Any pushed route | `router.push` | `push-forward` / `push-back` |
| Quiz field with invalid input | Continue | `field-error` |
| Request failure | Any press | `inline-notice` |

---

## 5. Rules that do not change

1. **Input is accepted on the press frame.** The action fires on finger-up, never after an animation. No effect delays or blocks input. Continue is live from frame 0 on every celebration, except the arrival guard (rule 15) and the finale's CTA, which appears at 1240 ms.
2. **Nothing loops on an idle interactive element.** The only loops: `skeleton-pulse`, and the spinner while a request is in flight. The one exception is `welcome-ambient` (the welcome field and glow): it sits on a one-button screen behind nothing interactive, keeps clear of the copy and button, and pauses on blur and background.
3. **No UI shake. No camera shake. No full-screen flash.** Errors use colour, icon, text and `warn`.
4. **Never animate a loss.** A reset streak, a missed day or a failure snaps. Only gains move.
5. **Flashes at most 3 per second.** None are planned; the ring burst is one fade-out per celebration.
6. **Every effect over 200 ms is skippable.** A touch-down anywhere snaps the pending beats of an arrival; a tap anywhere snaps a celebration.
7. **Channels peak in sequence, not on one frame.** Ring and `success` (420), then copy, then the turn and its `tap` (1160), then pills. `emblem-drop`, `triumph` and confetti are staggered by design.
8. **One signature moment per screen.** Today: the deal (S2). Celebrations: Kept (S1). The two never share a screen.
9. **Haptics answer a touch or a record change.** Arrivals are silent in the hands. One haptic per touch. Not gated on Reduce Motion.
10. **Overshoot only on objects that land.** Never on text, layout or sheets.
11. **A slab means it presses.** Static content gets no travel, no haptic.
12. **The most frequent event is the quietest.** A cold re-open is one `dur-fast` fade, a same-day foreground or tab focus is nothing, and only a new day deals.
13. **Every effect lands on the same end state under Reduce Motion.** Snap, Fade (100 ms) or Static.
14. **No effect changes layout size mid-flight** except `inline-reveal`, `field-error` and `inline-notice`, which push siblings on `LinearTransition`.
15. **Arrival guard.** On a celebration that follows a touch, touch-downs on its skip and CTA are ignored for the arrival's own fade: 150 ms (`dur-fast`) on a chained week, 400 ms (`dur-slow`) on the finale's `night-enter`. The causing finger is still on the footer. Input only; unchanged under Reduce Motion.

### Focus: touch press and VoiceOver
- The press is the focus object: `ledge-press` is visible on every background and on every variant.
- VoiceOver's focus rectangle is system-drawn. Effects must not strand it: no effect moves a focused element out from under it, and after a screen change focus moves to the new heading when the arrival ends (not before).
- Announce what motion shows: `announceForAccessibility` for `field-error`, `inline-notice`, and the celebration headings. Celebrations set `accessibilityViewIsModal`.
- No auto-advance with a screen reader on (`quiz-auto-advance`).
- "Tap anywhere to skip" has a non-gesture twin: Continue is always focusable and live.

---

## 6. Signs of app drift

| Sign | Looks like | Use instead |
| --- | --- | --- |
| Hard cut with a default fade | A step swaps with no exit | `step-advance` / `step-back` |
| Press as opacity or scale | A pill or button dims or shrinks on touch | `ledge-press` |
| Haptic on release | `select` fired in `onPress` | Press frame |
| Instant overlay unmount | A celebration vanishes in one frame | `overlay-fade` exit |
| Loading text over the payoff | "Loading" over a celebration while the queue refetches | Mount the shell from the completion payload |
| Default easing everywhere | Out-exp rises on every block of every step, quiz questions included | `ease-out`; `content-rise` only on first-viewport blocks; question steps use the group slide |
| Looping scale on an idle element | A pulsing or spinning idle control | No loop |
| Slow arrival on every visit | A chart that redraws for 2 s on each mount | `spider-draw`: 1.0 s, once a session |
| Ceremony on the most-used event | The card dealt every time the app opens | `lastDealtDay` rule |

---

## 7. Assumptions

| Question | Default |
| --- | --- |
| Lowest supported device? | 2019-class iPhone, mid-range Android, New Architecture |
| An in-app haptics switch? | None; the OS setting only |
| Streak milestone celebrations? | Never |
| UI sound? | None (`feel-profile.md` §9) |
| Does the splash logo sit where the welcome logo sits? | Yes, so the hand-off is continuous |
| Local persistence of `lastDealtDay`? | Yes, a few bytes in SQLite |
| Native formSheet on Android? | Check; fallback is the custom sheet (`sheet-drag`) |

**Check on device:**
- The release spring at a 6 px depth (fallback values in §1.3).
- `tap` on press-in reading as immediate; `onPressIn` timing inside ScrollViews.
- The 90 ms `tick` ladder: felt as five or as one, on iPhone and on Android.
- `kept-flip` plus `success` plus the copy: one beat or three; whether track-before-flip feels late.
- `tap` on card flip at press only; the group slide for quiz steps; the icon-button slab.
- `welcome-ambient`: tempo (Slow / Medium / Quick), whether the field nags, 34 shapes plus the Skia glow at the device floor.
- Confetti start at 700 ms; 54 pieces and 90 nodes at the device floor; 120 Hz.
- Exiting views untouchable in the wizard; `perspective` for `card-flip` on Android.
- `transparentModal` over `NativeTabs`; VoiceOver focus order and announcements through every transition.

---

## 8. Effect index (cite these)

**Touch and state:** `ledge-press`, `select-mark`, `switch-toggle`, `field-focus`, `field-error`, `inline-notice`, `inline-reveal`, `button-loading`, `button-enable`.
**Arrival and transitions:** `content-rise`, `step-advance`, `step-back`, `quiz-auto-advance`, `push-forward`, `push-back`, `tab-switch`, `overlay-fade`, `night-enter`, `night-exit`, `night-return`, `sheet-open`, `sheet-drag`, `sheet-dismiss`.
**Progress and data:** `tray-token-land`, `score-bars-grow`, `count-up`, `start-here-highlight`, `spider-draw`, `mini-track-pop`, `skeleton-pulse`.
**Today:** `deal-in`, `card-flip`, `today-ring-pulse`, `mark-done-commit`, `streak-roll`.
**Keep:** `tile-drop`, `ring-burst`, `kept-flip`, `badge-drop`, `emblem-drop`, `board-assemble`, `confetti-fall`.
**Composites and bookends:** `day-arrival`, `day-rollover` (optional), `results-reveal`, `celebrate-action`, `celebrate-week`, `celebrate-program`, `celebrate-error`, `profile-arrival`, `welcome-ambient`.
**Not used:** `pull-refresh`.

**Tokens:** durations `dur-instant`, `dur-press`, `dur-fast`, `dur-base`, `dur-slow`, `dur-xslow`, `dur-flip-out`, `dur-flip-in`, `dur-sheet-out`, `dur-fall`, `dur-skeleton`, `dur-ambient-life`, `dur-glow`. Delays `delay-advance`, `delay-spinner`, `hold-press-min`, `gap-haptic-min`. Curves `ease-out`, `ease-in`, `ease-inout`, `ease-fall`, `ease-linear`. Springs `spring-settle`, `spring-bounce`, `spring-pop`, `spring-card`, `spring-glide`. Stagger `stagger-item`, `stagger-row`, `stagger-base`, `stagger-tile`. Distance `dist-rise`, `dist-nudge`, `dist-slide`, `dist-deal`, `press-sm`, `press-control`, `press-card`. Scale and alpha `scale-marker-from`, `scale-pop-from`, `scale-drop-from`, `scale-squash`, `scale-ring`, `rot-deal`, `alpha-scrim`, `alpha-field`, `alpha-skeleton-low`. Haptics `select`, `tap`, `press`, `success`, `triumph`, `tick(step)`, `warn`.
