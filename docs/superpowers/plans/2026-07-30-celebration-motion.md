# Celebration Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the three celebration tiers escalating motion built on the app's signature ruler, so completing an action, a week and a twenty-day program feel like three sizes of the same gesture rather than three identical screens with different numbers.

**Architecture:** `RulerProgress` gains an optional `reveal` prop that only celebration screens pass; a pure `revealSchedule()` decides which tick animates, when, and how, and each tick becomes an `Animated.View` driving `scaleY` and colour from that entry. `rulerTicks` stays untouched so its existing check stays valid, and a ruler with no `reveal` mounts at final values — Today does not change. Haptics and reduce-motion each get one small wrapper so the platform guards live in one place.

**Tech Stack:** React Native 0.85 / React 19, Reanimated 4, NativeWind 5, `expo-linear-gradient` (installed, currently unused), `expo-haptics` (new), Node's built-in `--test` runner for the one check.

## Global Constraints

Every task's requirements implicitly include this section.

- **All commands run from `good-partner/`.** The repo root is `gp/`; there is no workspace tooling.
- **TypeScript strict mode.** `npm run typecheck` and `npm run lint` must both stay at **zero errors and zero warnings**.
- **File naming is kebab-case** (`reveal-schedule.ts`, `use-reduce-motion.ts`).
- **Path aliases:** `@/*` → `good-partner/src/*`. Use them; no deep relative imports across directories. Sibling imports within the same directory (`./ruler-ticks`) are fine and are what the existing checked modules do.
- **A module under `*.check.mjs` may only import `@/…` paths as `import type`.** Node cannot resolve the alias; type imports are erased before resolution. `reveal-schedule.ts` must therefore import `Tick`/`TickState` from `./ruler-ticks` (relative, same directory) — never `@/utils/program/ruler-ticks`.
- **Checks are picked up by a glob** (`src/**/*.check.mjs`). No registration step.
- **Styling is NativeWind with semantic tokens that have dark variants** — `bg-canvas dark:bg-canvas-dark`. Reach for `StyleSheet`/inline only where NativeWind cannot go (Reanimated animated styles, which is most of this plan).
- **No new colour tokens.** Everything here uses existing `Colors` entries (`accent`, `accentSoft`, `canvas`, `content`, `border`, `borderStrong`). If you find yourself typing a hex, stop — `theme/tokens.check.mjs` asserts every hex in `Colors` against `global.css` and will fail you.
- **The only new dependency is `expo-haptics`.** Do not add anything else — Reanimated, Moti, Skia and `expo-linear-gradient` are all already installed.
- **React rules are lint-enforced** (React Compiler is on). Call every hook before any early return, and never resolve a component into a render-scoped variable.
- **Commit messages** end with:
  ```
  Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
  ```

**On testing:** this repo has **no test framework and adding one is a deliberate non-goal**. Only Task 1 has a real red/green cycle, because only Task 1 is pure logic. Every other task is verified by `npm run typecheck && npm run lint && npm run check` plus a named device observation. Do not invent a renderer, do not add `jest-expo`, and do not write assertions against React components.

---

### Task 1: The reveal schedule

The only non-trivial logic in the feature, and the only thing that can break silently. Pure, so it gets the full red/green cycle.

**Files:**
- Create: `good-partner/src/utils/program/reveal-schedule.ts`
- Create: `good-partner/src/utils/program/reveal-schedule.check.mjs`
- Read for context: `good-partner/src/utils/program/ruler-ticks.ts`, `good-partner/src/utils/program/ruler-ticks.check.mjs`

**Interfaces:**
- Consumes: `Tick` and `TickState` from `./ruler-ticks` (existing).
- Produces: `Reveal`, `RevealEntry`, `RevealStagger`, `revealSchedule(ticks, reveal, weekLength?)`. Tasks 3, 5, 6 and 7 all depend on these exact names.

- [ ] **Step 1: Write the failing check**

Create `good-partner/src/utils/program/reveal-schedule.check.mjs`:

```js
import assert from "node:assert/strict";
import { test } from "node:test";
import { rulerTicks } from "./ruler-ticks.ts";
import { revealSchedule, RevealStagger } from "./reveal-schedule.ts";

const TICKS = rulerTicks(8, 20);

test("tick reveal schedules exactly the named day, immediately", () => {
  const s = revealSchedule(TICKS, { kind: "tick", day: 8 });
  assert.equal(s.length, 1);
  assert.equal(s[0].day, 8);
  assert.equal(s[0].delay, 0);
  assert.equal(s[0].motion, "grow");
});

test("week reveal schedules that week's days in ascending order", () => {
  const s = revealSchedule(rulerTicks(10, 20), { kind: "week", week: 2 });
  assert.deepEqual(
    s.map((e) => e.day),
    [6, 7, 8, 9, 10],
  );
  assert.ok(s.every((e) => e.motion === "flare"));
});

test("week reveal staggers strictly increasing delays from zero", () => {
  const s = revealSchedule(rulerTicks(5, 20), { kind: "week", week: 1 });
  assert.equal(s[0].delay, 0);
  for (let i = 1; i < s.length; i++) {
    assert.ok(s[i].delay > s[i - 1].delay);
  }
  assert.equal(s[4].delay, 4 * RevealStagger.week);
});

test("all reveal schedules every tick, left to right", () => {
  const s = revealSchedule(TICKS, { kind: "all" });
  assert.equal(s.length, 20);
  assert.deepEqual(
    s.map((e) => e.day),
    Array.from({ length: 20 }, (_, i) => i + 1),
  );
  assert.ok(s.every((e) => e.motion === "grow"));
  assert.equal(s[19].delay, 19 * RevealStagger.all);
});

test("a day outside the program schedules nothing rather than throwing", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "tick", day: 0 }), []);
  assert.deepEqual(revealSchedule(TICKS, { kind: "tick", day: 21 }), []);
});

test("a week outside the program schedules nothing rather than throwing", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 0 }), []);
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 9 }), []);
});

test("a partial trailing week schedules only the days that exist", () => {
  // 18 days, 5 per week: week 4 is days 16-18 only.
  const s = revealSchedule(rulerTicks(18, 18), { kind: "week", week: 4 });
  assert.deepEqual(
    s.map((e) => e.day),
    [16, 17, 18],
  );
});

test("an empty ruler schedules nothing for every mode", () => {
  assert.deepEqual(revealSchedule([], { kind: "all" }), []);
  assert.deepEqual(revealSchedule([], { kind: "tick", day: 1 }), []);
  assert.deepEqual(revealSchedule([], { kind: "week", week: 1 }), []);
});

test("a non-positive week length does not hang or divide by zero", () => {
  assert.deepEqual(revealSchedule(TICKS, { kind: "week", week: 1 }, 0), []);
});
```

- [ ] **Step 2: Run the check to verify it fails**

Run from `good-partner/`:

```bash
npm run check
```

Expected: FAIL — `Cannot find module` / `reveal-schedule.ts` does not exist.

- [ ] **Step 3: Write the implementation**

Create `good-partner/src/utils/program/reveal-schedule.ts`:

```ts
import type { Tick } from "./ruler-ticks";

/** Which marks a celebration draws. One member per event tier — not a general
 *  animation system. */
export type Reveal =
  | { kind: "tick"; day: number }
  | { kind: "week"; week: number }
  | { kind: "all" };

export type RevealEntry = {
  /** 1-based day, matching `Tick.day`. */
  day: number;
  /** Milliseconds after the reveal starts. */
  delay: number;
  /**
   * `grow` — the tick rises from nothing into the state `rulerTicks` gave it.
   * `flare` — the tick is already drawn; it pulses in the accent and settles
   * back. A week's days are already ink by the time the week is celebrated, so
   * there is nothing left for them to grow into.
   */
  motion: "grow" | "flare";
};

/** Gap between consecutive ticks, per mode. `all` is faster because it has
 *  twenty of them to get through and still finish inside ~1.2s. */
export const RevealStagger = { week: 90, all: 55 } as const;

/**
 * Which ticks animate, when, and how.
 *
 * Deliberately pure and deliberately separate from the component: the
 * animation itself cannot be checked, but the schedule driving it can, and a
 * silently empty or misordered schedule is exactly how this would break.
 *
 * Ticks with no entry are not "hidden" — they render statically at their final
 * state. An empty schedule therefore degrades to today's behaviour rather than
 * to a blank ruler.
 */
export function revealSchedule(
  ticks: Tick[],
  reveal: Reveal,
  weekLength = 5,
): RevealEntry[] {
  if (ticks.length === 0) return [];

  if (reveal.kind === "all") {
    return ticks.map((t, i) => ({
      day: t.day,
      delay: i * RevealStagger.all,
      motion: "grow",
    }));
  }

  if (reveal.kind === "tick") {
    const hit = ticks.find((t) => t.day === reveal.day);
    return hit ? [{ day: hit.day, delay: 0, motion: "grow" }] : [];
  }

  // A week length of zero would make every day week 1 and the range infinite.
  if (weekLength < 1 || reveal.week < 1) return [];
  const first = (reveal.week - 1) * weekLength + 1;
  const last = reveal.week * weekLength;
  return ticks
    .filter((t) => t.day >= first && t.day <= last)
    .map((t, i) => ({
      day: t.day,
      delay: i * RevealStagger.week,
      motion: "flare",
    }));
}
```

- [ ] **Step 4: Run the check to verify it passes**

Run from `good-partner/`:

```bash
npm run check
```

Expected: PASS — the new file's tests plus every pre-existing check (`fill`, `compute-day`, `streak`, `reminder-dates`, `post-auth-route`, `calculate-scores`, `match-program`, `flatten-steps`, `ruler-ticks`, `visual-style`, `tokens`) still green.

- [ ] **Step 5: Verify the check actually fails on a broken implementation**

This repo's convention is that a check is only trusted once it has been seen to fail. Temporarily change `RevealStagger.week` to `0` and re-run `npm run check`.

Expected: FAIL on "week reveal staggers strictly increasing delays from zero". Revert the change and re-run to confirm green.

- [ ] **Step 6: Typecheck and lint**

```bash
npm run typecheck && npm run lint
```

Expected: both exit 0.

- [ ] **Step 7: Commit**

```bash
git add good-partner/src/utils/program/reveal-schedule.ts good-partner/src/utils/program/reveal-schedule.check.mjs
git commit -m "feat(celebration): add the pure reveal schedule behind ruler motion

Which tick animates, after what delay, and whether it grows or flares.
Separate from the component on purpose: the animation cannot be checked but
the schedule driving it can, and a silently empty or misordered schedule is
exactly how this breaks.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 2: Haptics and reduce-motion wrappers

Two small device-capability wrappers, folded into one task because neither is meaningful alone and both are pure infrastructure with no UI.

**Files:**
- Create: `good-partner/src/utils/haptics.ts`
- Create: `good-partner/src/hooks/use-reduce-motion.ts`
- Modify: `good-partner/package.json` (via `npx expo install`)
- Modify: `good-partner/src/constants/motion.ts`

**Interfaces:**
- Produces: `haptics.press()`, `haptics.success()`, `haptics.select()`, `haptics.triumph()`; `useReduceMotion(): boolean`; `Motion.springBouncy`. Tasks 3, 5, 6, 7 and 8 all depend on these exact names.

- [ ] **Step 1: Install the dependency**

Run from `good-partner/`:

```bash
npx expo install expo-haptics
```

Expected: `expo-haptics` appears in `package.json` dependencies at an SDK-56-compatible version. It is a first-party Expo module with no config plugin and no `app.json` change — but it **is** native, so a `npx expo run:ios` rebuild is needed before the device pass. Expo Go will not pick it up from a running dev server.

- [ ] **Step 2: Write the haptics wrapper**

Create `good-partner/src/utils/haptics.ts`:

```ts
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Every haptic in the app goes through here, so the platform guard and the
 * failure swallow live in one place.
 *
 * The calls reject on web and on hardware without a taptic engine, and an
 * unhandled rejection over a celebration screen would be a crash in exchange
 * for a buzz — so every one is caught and dropped. A missing haptic is not an
 * error condition.
 *
 * Not gated on reduce-motion: a haptic is not motion, and for a user who has
 * turned animation off it is the only feedback left.
 */
const supported = Platform.OS === "ios" || Platform.OS === "android";

const fire = (run: () => Promise<void>) => {
  if (!supported) return;
  run().catch(() => {});
};

export const haptics = {
  /** Committing an action — the one press that changes the record. */
  press: () =>
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** A mark landing: the day's tick, or the last tick of a finished week. */
  success: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** Picking a reflection. */
  select: () => fire(() => Haptics.selectionAsync()),
  /** Finishing the whole program. Twice, spaced, so it reads as bigger than
   *  every other tier rather than merely different. */
  triumph: () => {
    fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
    setTimeout(
      () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
      140,
    );
  },
};
```

- [ ] **Step 3: Write the reduce-motion hook**

Create `good-partner/src/hooks/use-reduce-motion.ts`:

```ts
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Whether the OS "reduce motion" setting is on.
 *
 * Consumers must reach the *same end state* instantly rather than skipping the
 * animation's outcome — a ruler that never draws its ticks because motion is
 * off is a bug, not an accommodation.
 *
 * Starts `false` and corrects on the first async read. That means one frame of
 * animation may start before it flips, which is acceptable: the alternative is
 * holding every celebration behind an await.
 */
export function useReduceMotion() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (alive) setEnabled(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setEnabled,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return enabled;
}
```

- [ ] **Step 4: Add the one missing motion token**

The existing `Motion.spring` (`damping: 20, stiffness: 180`) is tuned for a button press and barely overshoots. A tick landing wants a visible overshoot.

In `good-partner/src/constants/motion.ts`, add `springBouncy` immediately after the existing `spring` line:

```ts
  spring: { damping: 20, stiffness: 180 },
  /** A mark landing. Lower damping than `spring` on purpose — the overshoot is
   *  the point, where a button press wants none. */
  springBouncy: { damping: 11, stiffness: 200 },
```

- [ ] **Step 5: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0. Nothing imports the new wrappers yet, so this only proves they compile.

- [ ] **Step 6: Commit**

```bash
git add good-partner/package.json good-partner/package-lock.json good-partner/src/utils/haptics.ts good-partner/src/hooks/use-reduce-motion.ts good-partner/src/constants/motion.ts
git commit -m "feat: add haptics and reduce-motion wrappers

One place for the platform guard and the failure swallow, so a missing taptic
engine can never turn a celebration into an unhandled rejection. Haptics are
deliberately not gated on reduce-motion — a haptic is not motion, and it is
the only feedback left for a user who turned animation off.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

*(Drop `package-lock.json` from the `git add` if this project's lockfile is named differently or is gitignored — check `git status` first.)*

---

### Task 3: Animated ticks on `RulerProgress`

The spine. After this task the ruler can reveal, but nothing calls it yet — so Today must look and behave **exactly** as before.

**Files:**
- Modify: `good-partner/src/components/ui/ruler-progress.tsx`
- Read for context: `good-partner/src/utils/program/reveal-schedule.ts` (Task 1), `good-partner/src/constants/motion.ts` (Task 2)

**Interfaces:**
- Consumes: `revealSchedule`, `Reveal`, `RevealEntry` from `@/utils/program/reveal-schedule`; `useReduceMotion` from `@/hooks/use-reduce-motion`; `Motion.springBouncy`.
- Produces: `RulerProgress` accepting an optional `reveal?: Reveal` prop and an optional `onRevealSettled?: () => void` callback. Tasks 5, 6 and 7 pass these.

- [ ] **Step 1: Replace the tick rendering with an animated subcomponent**

In `good-partner/src/components/ui/ruler-progress.tsx`, add these imports at the top alongside the existing ones:

```ts
import { useEffect } from "react";
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import {
  revealSchedule,
  type Reveal,
  type RevealEntry,
} from "@/utils/program/reveal-schedule";
import type { Tick } from "@/utils/program/ruler-ticks";
```

Add this component **above** `export function RulerProgress`, after the `WEEK_END_BONUS` constant:

```tsx
/** How much taller a tick swells at the peak of a flare. */
const FLARE_SCALE = 0.35;

type RulerTickProps = {
  tick: Tick;
  height: number;
  width: number;
  color: string;
  accent: string;
  /** Absent when this tick is not part of the reveal — it renders statically. */
  entry?: RevealEntry;
  reduceMotion: boolean;
  onSettled?: () => void;
};

/**
 * One mark. Animates `scaleY` from the top rather than `height`, so twenty of
 * these do not relayout the row on every frame.
 *
 * With no `entry` the shared values sit at their resting positions and this is
 * the same static `View` it has always been — which is what keeps Today
 * unchanged.
 */
function RulerTick({
  tick,
  height,
  width,
  color,
  accent,
  entry,
  reduceMotion,
  onSettled,
}: RulerTickProps) {
  const grow = useSharedValue(entry?.motion === "grow" ? 0 : 1);
  const flare = useSharedValue(0);

  useEffect(() => {
    if (!entry) return;

    // Same end state, reached instantly. Still fire the settle callback so
    // whatever the caller does at the end of a reveal (a haptic) still happens.
    if (reduceMotion) {
      grow.value = 1;
      flare.value = 0;
      onSettled?.();
      return;
    }

    if (entry.motion === "grow") {
      grow.value = 0;
      grow.value = withDelay(
        entry.delay,
        withSpring(1, Motion.springBouncy, (finished) => {
          if (finished && onSettled) runOnJS(onSettled)();
        }),
      );
    } else {
      grow.value = 1;
      flare.value = 0;
      flare.value = withDelay(
        entry.delay,
        withSequence(
          withTiming(1, {
            duration: Motion.duration.fast,
            easing: Motion.easing.standard,
          }),
          withTiming(
            0,
            { duration: Motion.duration.slow, easing: Motion.easing.exit },
            (finished) => {
              if (finished && onSettled) runOnJS(onSettled)();
            },
          ),
        ),
      );
    }
    // `entry` is a fresh object each render; its fields are what matter.
  }, [
    entry?.day,
    entry?.delay,
    entry?.motion,
    reduceMotion,
    grow,
    flare,
    onSettled,
    entry,
  ]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: grow.value * (1 + flare.value * FLARE_SCALE) }],
    backgroundColor: interpolateColor(flare.value, [0, 1], [color, accent]),
  }));

  return (
    <Animated.View
      key={tick.day}
      style={[{ width, height, transformOrigin: "top" }, style]}
    />
  );
}
```

`runOnJS` is in that import list because the spring and timing completion callbacks run on the UI thread and cannot call a JS function directly.

- [ ] **Step 2: Wire the reveal into `RulerProgress`**

Add two props to `RulerProgressProps`:

```ts
  /** Set only by celebration screens. Absent on Today, where the ruler is a
   *  static record rather than an event. */
  reveal?: Reveal;
  /** Fires once when the last tick of the reveal has settled. */
  onRevealSettled?: () => void;
```

Inside `RulerProgress`, after `const ticks = rulerTicks(...)`:

```ts
  const reduceMotion = useReduceMotion();
  const schedule = reveal ? revealSchedule(ticks, reveal, weekLength) : [];
  const lastRevealedDay = schedule.at(-1)?.day;
```

Then replace **only** the `variant === "ruler"` tick map — the `dots` and `bar` variants stay exactly as they are, because celebrations always use the ruler and animating a CMS-selected fallback is scope creep:

```tsx
              <View className="flex-row items-start justify-between">
                {ticks.map((t) => (
                  <RulerTick
                    key={t.day}
                    tick={t}
                    width={t.state === "current" ? 2.5 : 1.5}
                    height={
                      TICK_HEIGHT[t.state] + (t.weekEnd ? WEEK_END_BONUS : 0)
                    }
                    color={tickColor[t.state]}
                    accent={accent}
                    entry={schedule.find((e) => e.day === t.day)}
                    reduceMotion={reduceMotion}
                    onSettled={
                      t.day === lastRevealedDay ? onRevealSettled : undefined
                    }
                  />
                ))}
              </View>
```

`schedule.find` inside a map over at most twenty ticks is 400 comparisons in the worst case, once per render. A lookup map would be faster and longer; it is not worth it at this size.

- [ ] **Step 3: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0. Pay attention to lint here — the React Compiler is on, and the `useEffect` dependency array above is the shape it wants.

- [ ] **Step 4: Verify Today is unchanged**

Run the app and open Today:

```bash
npx expo start
```

Expected: the ruler renders identically to before — ticks at full height immediately, no animation, no flash of empty ruler on mount. If ticks animate in on Today, `reveal` is being passed or defaulted somewhere it should not be.

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/components/ui/ruler-progress.tsx
git commit -m "feat(ruler): let the ruler reveal its marks

Ticks become Animated.Views driven by the reveal schedule, animating scaleY
from the top rather than height so twenty of them do not relayout the row every
frame. With no \`reveal\` prop the shared values sit at rest and this is the
same static ruler as before — Today is untouched.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 4: Celebration shell — visual slot and staggered entrance

**Files:**
- Modify: `good-partner/src/components/events/celebration.tsx`
- Read for context: `good-partner/src/components/animation.tsx`, `good-partner/src/components/screen.tsx`

**Interfaces:**
- Consumes: `FadeIn` from `@/components/animation`; `Motion.stagger`; `useReduceMotion`.
- Produces: `Celebration` accepting `visual?: React.ReactNode` and `background?: React.ReactNode` alongside its existing props. Tasks 5, 6 and 7 pass these.

- [ ] **Step 1: Add the two slots and the stagger**

Replace the whole body of `good-partner/src/components/events/celebration.tsx` with:

```tsx
import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";

type CelebrationProps = {
  /** The mark being made — the ruler. Sits above the numeral because the
   *  numeral is a caption on it, not the other way round. */
  visual?: React.ReactNode;
  /** Rendered behind everything, pointer-events off. The program wash. */
  background?: React.ReactNode;
  /**
   * The figure earned. Omitted for the program itself, which has no ordinal —
   * there it is the count of days, which the tier supplies itself.
   */
  numeral?: string;
  heading: string;
  body?: string;
  /** Anything between the copy and the CTA — the reflection picker. */
  children?: React.ReactNode;
  cta: string;
  onDismiss: () => void;
};

/**
 * The shell every celebration screen uses.
 *
 * The mark of the moment is the numeral in the accent — the same figure the
 * ruler on Today counts to, at display size. The soft-tinted circle with a
 * trophy in it that used to sit here is app-chrome from a different system:
 * it says "achievement unlocked" where this says "day nine".
 *
 * Everything arrives in reading order rather than at once, so the screen
 * composes itself in front of the user instead of appearing fully formed. The
 * CTA is last on purpose — it should not be pressable before the mark it is
 * acknowledging has landed.
 */
export function Celebration({
  visual,
  background,
  numeral,
  heading,
  body,
  children,
  cta,
  onDismiss,
}: CelebrationProps) {
  const reduceMotion = useReduceMotion();
  // One knob: with reduce motion on, every element still mounts, just without
  // the cascade. `FadeIn` at duration 0 lands on the same end state.
  const step = reduceMotion ? 0 : Motion.stagger.base;
  const duration = reduceMotion ? 0 : Motion.duration.base;

  return (
    <Screen padding={{ top: 32, x: 24, bottom: 24 }} background={background}>
      <View className="flex-1 justify-center gap-6">
        {visual ? (
          <FadeIn delay={0} duration={duration} slide={false}>
            {visual}
          </FadeIn>
        ) : null}

        {numeral ? (
          <FadeIn delay={step} duration={duration}>
            <ThemedText
              type="numeralSerif"
              className="text-accent dark:text-accent-dark"
            >
              {numeral}
            </ThemedText>
          </FadeIn>
        ) : null}

        <FadeIn delay={step * 2} duration={duration}>
          <View className="gap-3">
            <ThemedText type="displaySerif">{heading}</ThemedText>
            {body ? (
              <ThemedText
                type="bodySans"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {body}
              </ThemedText>
            ) : null}
          </View>
        </FadeIn>

        {children ? (
          <FadeIn delay={step * 3} duration={duration}>
            {children}
          </FadeIn>
        ) : null}
      </View>

      <FadeIn delay={step * 4} duration={duration}>
        <Button onPress={onDismiss}>{cta}</Button>
      </FadeIn>
    </Screen>
  );
}
```

Note the visual slot uses `slide={false}` — the ruler should fade in place, not drift up under its own numeral.

- [ ] **Step 2: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0. The three event screens still compile unchanged, because both new props are optional.

- [ ] **Step 3: Verify on device**

Complete an action in the app.

Expected: the celebration now composes itself — numeral, then copy, then the reflection pills, then the CTA — over roughly 320ms. No ruler yet; that is Task 5.

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/components/events/celebration.tsx
git commit -m "feat(celebration): stagger the shell and open two slots

Everything arrived at once, fully formed. Now it composes itself in reading
order, with the CTA last so it is not pressable before the mark it acknowledges
has landed. Adds the visual and background slots the three tiers need.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 5: Action tier — the tick lands

The first user-visible payoff, and the pattern the next two tasks follow.

**Files:**
- Modify: `good-partner/src/components/events/action-complete-event.tsx`
- Read for context: `good-partner/src/hooks/use-user-progress.ts`, `good-partner/src/utils/supabase/types/user-progress.ts`

**Interfaces:**
- Consumes: `RulerProgress` with `reveal` / `onRevealSettled` (Task 3); `Celebration` with `visual` (Task 4); `haptics.success` (Task 2); `useUserProgress` (existing).

- [ ] **Step 1: Add the ruler**

In `good-partner/src/components/events/action-complete-event.tsx`, add these imports:

```ts
import { useCallback } from "react";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { useUserProgress } from "@/hooks/use-user-progress";
import { haptics } from "@/utils/haptics";
```

Inside the component, **before** any early return (there are none today — keep it that way), after the `reflect` mutation:

```ts
  // Today mounted this overlay, so react-query already has progress cached —
  // no extra request and no loading flash behind an opaque screen. No event
  // payload carries the program's length, which is the only reason this hook
  // is here.
  const { data: progress } = useUserProgress();

  const onSettled = useCallback(() => haptics.success(), []);
```

Then pass the ruler to `Celebration` as the `visual` prop, immediately before `numeral`:

```tsx
      visual={
        progress ? (
          <RulerProgress
            currentStep={payload.day_number}
            totalSteps={progress.totalActions}
            reveal={{ kind: "tick", day: payload.day_number }}
            onRevealSettled={onSettled}
          />
        ) : null
      }
```

If `progress` is missing the screen renders exactly as it does today — copy, numeral, pills, CTA. The celebration must never be the thing that blocks on a fetch.

`RulerProgress` renders its own numeral and label. Here it is deliberately given neither `label` nor `meta`, so the only figure on screen is the `Celebration`'s display numeral — two numerals at two sizes saying the same thing would be noise.

- [ ] **Step 2: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0.

- [ ] **Step 3: Verify on device**

You need a native build for the haptic — `npx expo run:ios` at least once after Task 2.

Complete an action.

Expected: the ruler fades in, then the day's tick springs up in the accent with a visible overshoot, and a success haptic fires as it settles. Then the numeral, copy, pills and CTA cascade in.

Then turn on **Settings → Accessibility → Motion → Reduce Motion** and complete another action. Expected: the same screen with every tick already in place, no cascade, and the haptic still fires.

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/components/events/action-complete-event.tsx
git commit -m "feat(celebration): land the day's tick on the action screen

The mark is now made in front of the user rather than filled in behind the
overlay. Progress comes from the cached query because no event payload carries
the program length; if it is missing the screen degrades to exactly what it
rendered before.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 6: Week tier — the week flares

**Files:**
- Modify: `good-partner/src/components/events/week-complete-event.tsx`

**Interfaces:**
- Consumes: the same set as Task 5.

- [ ] **Step 1: Add the ruler**

In `good-partner/src/components/events/week-complete-event.tsx`, add:

```ts
import { useCallback } from "react";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { useUserProgress } from "@/hooks/use-user-progress";
import { haptics } from "@/utils/haptics";
```

Inside the component, after the `page` query:

```ts
  const { data: progress } = useUserProgress();
  const onSettled = useCallback(() => haptics.success(), []);
```

Pass to `Celebration` as `visual`, immediately before `numeral`:

```tsx
      visual={
        progress ? (
          <RulerProgress
            currentStep={weekNumber * DAYS_PER_WEEK}
            totalSteps={progress.totalActions}
            weekLength={DAYS_PER_WEEK}
            reveal={{ kind: "week", week: weekNumber }}
            onRevealSettled={onSettled}
          />
        ) : null
      }
```

`currentStep` is the last day of the finished week, which is the day the user just completed — so the ruler shows the same picture Today will when they return, and the five flaring ticks are exactly the week they earned.

- [ ] **Step 2: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0.

- [ ] **Step 3: Verify on device**

Reaching day 5 legitimately takes five days. Use the local Supabase stack to jump there instead — from the repo root, with `supabase start` running, insert completions for days 1–4 for your test user against `user_action_completions`, then complete day 5 in the app.

Expected: **two** celebration screens in sequence — the action tier (tick 5 lands), then the week tier (ticks 1–5 pulse to the accent one after another about 90ms apart, the taller week-end tick last, then all settle to ink), with a success haptic as the last one settles. Neither screen is blank, and the CTA on the first reads "Continue" while the second reads the final label.

That blank-overlay case is the bug this loop already shipped once — see the note in `event-queue-consumer.tsx`. Confirm it explicitly.

- [ ] **Step 4: Commit**

```bash
git add good-partner/src/components/events/week-complete-event.tsx
git commit -m "feat(celebration): flare the finished week's five marks

Same gesture as the action tier, one size up: the week's days are already ink
by the time it is celebrated, so they pulse rather than grow.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 7: Program tier — every mark, the count, and the wash

The peak. The one place the ink-on-paper restraint is broken on purpose.

**Files:**
- Modify: `good-partner/src/components/events/program-complete-event.tsx`
- Create: `good-partner/src/components/events/program-wash.tsx`
- Read for context: `good-partner/src/components/screen.tsx` (the `background` prop), `good-partner/src/theme/index.ts` (`accentSoft`, `canvas`)

**Interfaces:**
- Consumes: `Celebration` with `visual` and `background` (Task 4); `RulerProgress` with `reveal: { kind: "all" }` (Task 3); `haptics.triumph` (Task 2); `useReduceMotion` (Task 2).
- Produces: `ProgramWash` (used only here).

- [ ] **Step 1: Write the wash**

Create `good-partner/src/components/events/program-wash.tsx`:

```tsx
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";

/**
 * The one deliberate break from the ink-on-paper restraint, and it is rare by
 * construction — a user sees this once per program, which is what earns it.
 *
 * Skia would do this too and would cost a whole canvas surface for the same
 * result. The far stop is the canvas rather than `transparent`, because
 * gradients to transparent fringe grey on iOS; this sits behind all content
 * with pointer events off, so being opaque costs nothing.
 */
export function ProgramWash() {
  const scheme = useColorScheme();
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    progress.value = reduceMotion
      ? 1
      : withTiming(1, {
          duration: Motion.duration.xslow,
          easing: Motion.easing.enter,
        });
  }, [reduceMotion, progress]);

  const style = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient
        colors={[c.accentSoft, c.canvas]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}
```

- [ ] **Step 2: Rewrite the program-complete screen**

Replace `good-partner/src/components/events/program-complete-event.tsx` with:

```tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { RulerProgress } from "@/components/ui/ruler-progress";
import { Copy } from "@/constants/copy";
import { useTodayPage } from "@/hooks/use-pages";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useUserProgress } from "@/hooks/use-user-progress";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { RevealStagger } from "@/utils/program/reveal-schedule";
import type { ProgramCompletePayload } from "@/utils/supabase/types/event-queue";
import { Celebration } from "./celebration";
import type { EventScreenProps } from "./event-screen-props";
import { ProgramWash } from "./program-wash";

/**
 * Counts 0 → `to` over `duration`, in step with the ruler drawing beside it.
 *
 * Deliberately a `setInterval` rather than a Reanimated animated-text bridge:
 * the value is an integer that changes at most twenty times over a second, so
 * the plumbing to drive it on the UI thread would cost more than it saves.
 */
function useCountUp(to: number, duration: number, enabled: boolean) {
  const [value, setValue] = useState(enabled ? 0 : to);
  const settled = useRef(false);

  useEffect(() => {
    if (!enabled) {
      setValue(to);
      return;
    }
    settled.current = false;
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min((Date.now() - start) / Math.max(duration, 1), 1);
      setValue(Math.round(t * to));
      if (t >= 1) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [to, duration, enabled]);

  return value;
}

export function ProgramCompleteEvent({ event, onDismiss }: EventScreenProps) {
  const payload = event.payload as ProgramCompletePayload;
  const programName = payload.program_name;
  const { data: page } = useTodayPage();
  const { data: progress } = useUserProgress();
  const reduceMotion = useReduceMotion();

  const total = progress?.totalActions ?? 0;
  // The ruler finishes one stagger step after the last tick starts; the count
  // should land with it rather than beat it.
  const drawDuration = Math.max(total - 1, 0) * RevealStagger.all;
  const count = useCountUp(total, drawDuration, !reduceMotion && total > 0);

  const onSettled = useCallback(() => haptics.triumph(), []);

  const state = page?.programCompleteEventState;
  const vars = { program: programName };

  return (
    // The numeral is the count of days kept — the quantity that finishing *is*.
    // It used to be omitted on the grounds that the program has no ordinal,
    // which is still true; the figure here is a total, not a position.
    // Always the last event the trigger emits, so the CTA is never "Continue".
    <Celebration
      background={<ProgramWash />}
      visual={
        progress ? (
          <RulerProgress
            currentStep={total}
            totalSteps={total}
            reveal={{ kind: "all" }}
            onRevealSettled={onSettled}
          />
        ) : null
      }
      numeral={progress ? String(count) : undefined}
      heading={fill(
        state?.heading ?? Copy.celebration.programComplete.heading,
        vars,
      )}
      body={fill(state?.body ?? Copy.celebration.programComplete.body, vars)}
      cta={page?.celebrationFinalCta ?? Copy.celebration.finalCta}
      onDismiss={onDismiss}
    />
  );
}
```

Note `currentStep={total}` with `totalSteps={total}`: `rulerTicks` marks the last day `current` rather than `past` in that case, so the final tick lands in the accent — the right picture for a ruler you just finished.

**One subtlety in `Screen`:** passing `background` sets `showCanvasBg` to `false` (`screen.tsx:76-77`), so the screen renders no canvas fill of its own. That is correct here and not a bug — the wash's far stop is `c.canvas`, so it fills opaquely once faded in, and while it is still fading the overlay's own `bg-canvas` wrapper in `today.tsx` shows through. Do not "fix" this by giving the wash a transparent stop; that reintroduces the iOS grey fringe and leaves the screen see-through.

- [ ] **Step 3: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0.

- [ ] **Step 4: Verify on device**

Seed the local stack with completions for days 1–19 for your test user, then complete day 20 in the app.

Expected: a single celebration (the trigger emits only `program_complete` on the final day — see the known asymmetry in `CLAUDE.md`). The accent wash blooms in behind, all twenty ticks draw left to right over roughly a second, the numeral counts up to 20 and lands with the last tick, and a doubled heavy haptic fires. With Reduce Motion on: the wash is already at full opacity, all twenty ticks are drawn, the numeral reads 20, and the haptic still fires.

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/components/events/program-complete-event.tsx good-partner/src/components/events/program-wash.tsx
git commit -m "feat(celebration): draw the whole ruler when the program lands

The emotional peak was the shortest file in the folder. Now every mark draws
left to right while the numeral counts to it, over the one deliberate break
from the ink-on-paper restraint — an accent wash, rare by construction.

The numeral is no longer omitted: the count of days kept is exactly the
quantity the old comment said finishing was.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 8: The seams

Three small transitions that stop the celebration reading as a hard cut.

**Files:**
- Modify: `good-partner/src/app/today.tsx`
- Modify: `good-partner/src/components/events/event-queue-consumer.tsx`
- Modify: `good-partner/src/components/ui/pill.tsx`

**Interfaces:**
- Consumes: `haptics.press`, `haptics.select` (Task 2); `FadeIn` (existing); `useReduceMotion` (Task 2).

- [ ] **Step 1: Haptic on the one press that changes the record**

In `good-partner/src/app/today.tsx`, add:

```ts
import { FadeIn } from "@/components/animation";
import { haptics } from "@/utils/haptics";
```

Change the complete button's handler (currently `onPress={() => completeAction.mutate()}`) to:

```tsx
              <Button
                onPress={() => {
                  haptics.press();
                  completeAction.mutate();
                }}
                loading={completeAction.isPending}
              >
```

Deliberately at the call site rather than inside `Button` — this is the one press in the app that commits something, and every other button buzzing would make it mean nothing.

- [ ] **Step 2: Fade the overlay in instead of cutting**

At the bottom of the same file, wrap the overlay:

```tsx
      {showEvents && (
        <FadeIn slide={false} className="absolute inset-0">
          <View className="flex-1 bg-canvas dark:bg-canvas-dark">
            <EventQueueConsumer onComplete={hideEvents} />
          </View>
        </FadeIn>
      )}
```

`FadeIn` does not currently accept a `className`. Add it — in `good-partner/src/components/animation.tsx`, add `className?: string` to `AnimProps` and pass it through on both `FadeIn` and `SlideUp`'s `Animated.View`:

```tsx
  return <Animated.View className={className} style={style}>{children}</Animated.View>
```

- [ ] **Step 3: Cross-fade between chained events**

In `good-partner/src/components/events/event-queue-consumer.tsx`, add `import { FadeIn } from '@/components/animation'` and wrap the returned `EventScreen`:

```tsx
  return (
    // Keyed by event id so a new event remounts and fades rather than swapping
    // its contents in place. Day 5 enqueues two.
    <FadeIn key={event.id} slide={false}>
      <EventScreen
        event={event}
        onDismiss={() => {
          setAcknowledgedIds(prev => new Set(prev).add(event.id))

          acknowledge.mutate(event.id, {
            onError: () => {
              setAcknowledgedIds(prev => {
                const next = new Set(prev)
                next.delete(event.id)
                return next
              })
            },
          })
        }}
        isLast={isLast}
      />
    </FadeIn>
  )
```

**Do not touch the cursor-free list logic.** The `acknowledgedIds` filter with no index is what fixed the blank-overlay bug on every fifth day; this task is presentation only.

- [ ] **Step 4: Pill press feedback**

In `good-partner/src/components/ui/pill.tsx`, add the selection haptic and a press scale matching `Button`'s. Add these imports:

```ts
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { haptics } from "@/utils/haptics";
```

Replace the final `Pressable` return with:

```tsx
  return <PressablePill classes={classes} onPress={onPress} selected={selected}>{content}</PressablePill>;
```

and add this component below `Pill` — a separate component because hooks cannot live behind `Pill`'s `if (!onPress)` early return:

```tsx
function PressablePill({
  classes,
  onPress,
  selected,
  children,
}: {
  classes: string;
  onPress: () => void;
  selected: boolean;
  children: React.ReactNode;
}) {
  const press = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.04 }],
  }));
  // Not wrapped in useCallback: passing `press` as a dependency makes the
  // React Compiler treat it as frozen, and a shared value exists to be written.
  const setPressed = (to: number, duration: number) => {
    press.value = withTiming(to, { duration, easing: Motion.easing.standard });
  };

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={() => {
          haptics.select();
          onPress();
        }}
        onPressIn={() => setPressed(1, Motion.duration.fast)}
        onPressOut={() => setPressed(0, Motion.duration.base)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={cn(classes, "active:opacity-70")}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
```

Unselected siblings are deliberately left alone. Dimming them would fight the design system's rule that selection is marked by a border going to ink, never by a tint.

- [ ] **Step 5: Typecheck, lint and check**

```bash
npm run typecheck && npm run lint && npm run check
```

Expected: all three exit 0.

- [ ] **Step 6: Verify on device**

Complete an action.

Expected: a medium haptic on the press; the celebration fades up over the screen rather than appearing instantly; the reflection pills scale slightly under the finger and give a selection tick. Then check a day-5 completion again and confirm the two events cross-fade rather than swap, and still neither is blank.

Also check the Pill's other call sites still look right — grep for `<Pill` to find them, since this change touches every one.

- [ ] **Step 7: Commit**

```bash
git add good-partner/src/app/today.tsx good-partner/src/components/animation.tsx good-partner/src/components/events/event-queue-consumer.tsx good-partner/src/components/ui/pill.tsx
git commit -m "feat: soften the seams into and out of the celebration

The overlay used to slam over Today the instant the mutation resolved, and
day 5's two events hard-swapped. Adds the press haptic, a fade on the overlay,
a keyed cross-fade between chained events, and press feedback on the reflection
pills. The consumer's cursor-free list logic is untouched.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 9: Documentation

**Files:**
- Modify: `docs/release-smoke-checklist.md`
- Modify: `CLAUDE.md`

- [ ] **Step 1: Add the device pass**

Read `docs/release-smoke-checklist.md` first and match its existing section format. Add a section covering:

- Complete an action → the tick springs up in the accent, a success haptic fires, the screen cascades in.
- Day 5 → both events play in sequence, cross-faded, neither blank, week ticks flare in order.
- Day 20 → wash blooms, twenty ticks draw, numeral counts to 20, doubled heavy haptic.
- All three repeated with **Reduce Motion on** → same end states reached instantly, haptics still fire.
- Overlay fades in rather than cutting; reflection pills scale and tick under the finger.

- [ ] **Step 2: Update `CLAUDE.md`**

Three edits:

1. In the **Main Flows** section, under flow 4 (Daily loop + events), add `reveal-schedule.check.mjs` to the list of guards and note that the celebration motion itself is manual.
2. In the **Commands** section, add `reveal-schedule` to the list of checks `npm run check` runs.
3. In the **Design System** section, add a short paragraph: the celebration tiers escalate one gesture — one tick grows, a week's ticks flare, every tick draws — and the program wash is the single sanctioned break from the ink-on-paper restraint, rare by construction.

- [ ] **Step 3: Full verification**

```bash
npm run check:all
```

Expected: exit 0. This needs network plus `.env.local` for `check:content`, and a running local Supabase stack for `check:db`. If the stack is not up, run `supabase start` from the repo root first.

- [ ] **Step 4: Commit**

```bash
git add docs/release-smoke-checklist.md CLAUDE.md
git commit -m "docs: record celebration motion in the checklist and the guide

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

## Self-review notes

Checked against `docs/superpowers/specs/2026-07-30-celebration-motion-design.md`:

- **Spec §1** (three reveal modes) → Tasks 1 and 3. **§2** (where the ruler's numbers come from) → Tasks 5, 6, 7, each with the `progress ? … : null` degradation. **§3** (pure schedule + check) → Task 1. **§4** (haptics) → Task 2 defines all five; Tasks 5–8 fire them. **§5** (reduce motion) → Task 2 defines it; Tasks 3, 4, 7 consume it. **§6** (shell) → Task 4. **§7** (wash) → Task 7. **§8** (seams) → Task 8. Verification section → Task 9.
- **One thing the spec's `RevealEntry` shape got wrong**, corrected here: the spec sketched `{ from: TickState; to: TickState }`, which cannot express the week flare — a pulse that returns to where it started is not a state transition. Task 1 uses `motion: "grow" | "flare"` instead, and the tick always animates to the state `rulerTicks` already gave it.
- **One deliberate contradiction with existing code**, called out in Task 7: `program-complete-event.tsx` currently omits the numeral, with a comment explaining that the program has no ordinal. The count-up gives it one — but a total, not a position, which is the same "finishing is the quantity" the comment names. The comment is rewritten rather than deleted.
- `RevealStagger.tick` was dropped from the spec's sketch — a single tick has nothing to stagger against, and an unused constant is an invitation to use it wrongly.
