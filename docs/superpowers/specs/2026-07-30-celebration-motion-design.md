# Celebration Motion

Date: 2026-07-30

## Problem

The daily loop's payoff has no motion in it at all. `Celebration` renders a
numeral, a heading, a body and a CTA, all at once, statically. `today.tsx`
slams an opaque `absolute inset-0` view over the screen the instant the
mutation resolves. Day 5 emits two events and they hard-swap.

The result is that completing an action, finishing a week and finishing a
twenty-day program all feel identical — a screen appears with a different
number on it. The moment the whole product is built around is the flattest
surface in the app.

The three tiers also have no visual relationship to the ruler, which is the
app's signature and the thing that actually records what the user did.
`celebration.tsx`'s own comment already names the connection ("the same figure
the ruler on Today counts to") but nothing draws it.

**Context commit:** `755d692` (`feat: new styles`).

## Goal

Make the celebration the place the mark gets *made*, rather than a receipt for
a mark that was already filled in behind the overlay. Specifically:

- Each tier feels bigger than the last, using the same gesture at three sizes:
  one mark → a week of marks → every mark you made.
- The celebration is visibly continuous with Today rather than a cut.
- Motion is built from the existing editorial system — tokens moving, not a
  second visual language layered on top.
- Nothing regresses on Today, and `reduce motion` is respected.

## Non-goals

- **A true shared-element handoff** between Today's ruler and the
  celebration's. It means measuring layout across an overlay boundary for
  continuity that a 250ms cross-fade mostly buys anyway. Revisit if the
  transition reads as a jump on device.
- **Skia.** The one place a new visual device is warranted (program complete)
  is a colour wash, which `expo-linear-gradient` — already a dependency —
  does in ~15 lines against a whole canvas surface for the same result.
- **Confetti or particles.** They belong to a different design system and
  would fight the ink-on-paper language directly.
- **Sound.** No audio dependency is installed and none is being added.
- **A numeral count-up on the action tier.** Day 8 → 9 is a single increment;
  there is nothing to count. The odometer appears only on program complete.
- **The streak flare on Today.** The number already changes in front of the
  user; tracking a previous value to pulse it is the least justified line in
  the set. Add it if the moment reads flat on device.
- **Component rendering tests.** Consistent with the existing suite — the
  device checklist covers what a renderer would.

## Design

### 1. The spine — three reveal modes on one component

`RulerProgress` gains an optional `reveal` prop that only the celebration
screens pass:

```ts
type Reveal =
  | { kind: "tick"; day: number }   // one tick lands
  | { kind: "week"; week: number }  // that week's ticks flare in sequence
  | { kind: "all" }                 // every tick draws left → right
```

Three modes because there are exactly three event tiers, not as
generalisation. They map:

| Event | Mode | What happens |
| --- | --- | --- |
| `action_complete` | `tick` | The new tick grows 0 → full height in the accent with a spring overshoot; the numeral scales in with it. |
| `week_complete` | `week` | The finished week's five ticks pulse to the accent one at a time (~50ms apart), then settle to ink; the week-end tick grows taller last. |
| `program_complete` | `all` | All twenty ticks draw left → right over ~1.2s while the numeral counts 0 → 20 in lockstep. |

**`rulerTicks` is not touched.** It stays pure and `ruler-ticks.check.mjs`
stays valid. `reveal` only decides how each already-computed tick animates
*to* the state `rulerTicks` gave it.

**Today is unaffected.** Ticks become `Animated.View` unconditionally, but
with no `reveal` prop they mount at their final values — no animation, no
behaviour change on the Today screen.

### 2. Where the celebration ruler gets its numbers

No event payload carries the program's length — `ActionCompletePayload` has
`day_number`, the other two have only a name and a week number. The ruler needs
`totalSteps`, so the celebration screens read `useUserProgress()`, exactly as
they already read `useTodayPage()`: Today mounted the overlay, so react-query
has it cached and there is no extra request and no loading flash behind an
opaque screen.

This is also why the reveal targets are unambiguous. `today.tsx` optimistically
bumps `completedActions` in `onSuccess` *before* showing the overlay, so by the
time a celebration renders, `progress.completedActions` is the day just
finished:

| Tier | `currentStep` | `reveal` |
| --- | --- | --- |
| action | `payload.day_number` | `{ kind: "tick", day: payload.day_number }` |
| week | `payload.week_number * 5` | `{ kind: "week", week: payload.week_number }` |
| program | `progress.totalActions` | `{ kind: "all" }` |

If `progress` is somehow unavailable, the screens render exactly as they do
today — no ruler, no reveal, copy and CTA intact. The celebration must never
become the thing that blocks on a fetch.

### 3. The reveal schedule is a pure function

The part worth checking is not the animation but the schedule: given a reveal
mode and the tick list, which tick animates, after what delay, and to what
target. That extracts to a pure function in
`src/utils/program/reveal-schedule.ts`:

```ts
revealSchedule(ticks: Tick[], reveal: Reveal, weekLength: number)
  → { day: number; delay: number; from: TickState; to: TickState }[]
```

The `Animated.View` per tick then reads its own entry and drives one shared
value. This is the only non-trivial logic in the feature, so it gets the one
check: `src/utils/program/reveal-schedule.check.mjs`, picked up by the
existing `npm run check` glob (no registration). Per the repo's check
constraint, the module may only import `@/…` paths as `import type`.

Assertions: `tick` schedules exactly one entry, for the right day; `week`
schedules exactly `weekLength` entries in ascending day order with
monotonically increasing delays; `all` schedules one entry per tick; a week
number or day outside the program yields an empty schedule rather than
throwing.

### 4. Haptics

New dependency: `expo-haptics` (Expo first-party, no config beyond a rebuild).

All calls route through `src/utils/haptics.ts` so the platform guard and the
web no-op live in one place:

| Moment | Feedback |
| --- | --- |
| Complete button press | `impactAsync(Medium)` |
| Tick lands (action tier) | `notificationAsync(Success)` |
| Week complete | `notificationAsync(Success)` on the final tick of the sequence |
| Program complete | `impactAsync(Heavy)` twice, spaced |
| Reflection pill select | `selectionAsync()` |

Haptics fire regardless of the reduce-motion setting — a haptic is not motion,
and for a user who has turned animation off it is the *only* remaining
feedback.

### 5. Reduce motion

`src/hooks/use-reduce-motion.ts` wraps `AccessibilityInfo`
(`isReduceMotionEnabled()` plus the change listener). When enabled, every
animation in this feature resolves at duration 0 — the end state is identical,
it is simply reached instantly. Not optional and not configurable.

### 6. Celebration shell

`Celebration` gains:

- **A visual slot** above the numeral, for the ruler (all tiers) or the wash
  (program tier).
- **Staggered entrance** — visual → numeral → heading → body → children → CTA,
  via the existing `FadeIn` and `Motion.stagger`. The prop signature is
  otherwise unchanged, so the three event screens only add what they need.

### 7. The program-complete wash

The one deliberate break from the restraint. An `expo-linear-gradient` in the
accent, fading to transparent, scaled and faded in behind the content over
~1s as the twenty ticks draw. It is rare by construction — a user sees it once
per program — which is what earns it.

### 8. The seams into and out of the overlay

- **Press → overlay.** `today.tsx` fires the press haptic, and the overlay
  mounts inside a `FadeIn` (~250ms, no slide) instead of appearing instantly.
  The existing `Button` `loading` state already covers the in-flight mutation.
- **Between chained events.** `event-queue-consumer.tsx` keys the rendered
  `EventScreen` by `event.id` inside a `FadeIn`, so day 5's two events
  dissolve rather than swap. The consumer's cursor-free logic is unchanged —
  this is presentation only, and must not reintroduce the index bug fixed
  earlier.
- **Reflection pills.** `Pill` gets a press scale and the selection haptic.
  Unselected siblings are left alone; dimming them would fight the "border
  goes to ink" selection rule.

## Files

| File | Change |
| --- | --- |
| `src/utils/program/reveal-schedule.ts` | new — pure schedule |
| `src/utils/program/reveal-schedule.check.mjs` | new — the one check |
| `src/utils/haptics.ts` | new — wrapper, platform guard, web no-op |
| `src/hooks/use-reduce-motion.ts` | new |
| `src/components/ui/ruler-progress.tsx` | `reveal` prop, animated ticks |
| `src/components/events/celebration.tsx` | visual slot, stagger |
| `src/components/events/action-complete-event.tsx` | ruler, `tick` reveal |
| `src/components/events/week-complete-event.tsx` | ruler, `week` reveal |
| `src/components/events/program-complete-event.tsx` | ruler, `all` reveal, wash, count-up |
| `src/components/events/event-queue-consumer.tsx` | keyed cross-fade |
| `src/components/ui/pill.tsx` | press scale, selection haptic |
| `src/app/today.tsx` | press haptic, overlay fade-in |
| `src/constants/motion.ts` | reveal timings if the existing tokens don't cover them |
| `package.json` | `expo-haptics` |

## Verification

- `npm run check` — the reveal schedule, plus every existing check still green.
- `npm run typecheck` / `npm run lint` — both stay at zero.
- Device pass, added to `docs/release-smoke-checklist.md`: complete an action
  and watch the tick land; reach day 5 and confirm both chained events play in
  sequence with no blank overlay; reach day 20 for the wash and the count-up;
  repeat all three with Reduce Motion on and confirm each screen reaches the
  same end state instantly and the haptics still fire.

The animations themselves are not automatically verifiable and are not going
to be. The schedule that drives them is, which is where a silent break would
otherwise hide.
