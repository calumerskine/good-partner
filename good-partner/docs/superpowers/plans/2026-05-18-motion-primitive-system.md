# Motion Primitive System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a token-driven animation primitive system wrapping RN core components with preset-based, intent-configured animations via react-native-reanimated.

**Architecture:** A React Context (`MotionProvider`) injects animation tokens globally; primitive components (`Motion.View`, `.Text`, `.Pressable`, `.Image`, `.Presence`, `.Screen`) consume those tokens and drive Reanimated shared values based on `preset`, `intent`, `trigger`, and `index` props. A central `useAnimation` hook encapsulates all shared-value and animated-style logic so each primitive stays thin.

**Tech Stack:** react-native-reanimated v4 (already installed), react-native-gesture-handler (already installed), React 19 Context, TypeScript 6, Expo Router, Bun

---

## File Map

| Path | Responsibility |
|---|---|
| `src/motion/types.ts` | All shared TypeScript types: `AnimationIntent`, `AnimationPreset`, `IntentConfig`, `PresetConfig`, `MotionTheme`, `MotionProps` |
| `src/motion/tokens.ts` | Default `MotionTheme` value — the canonical intent/preset configs used by the app |
| `src/motion/context.tsx` | `MotionContext` + `MotionProvider` + `useMotionContext()` |
| `src/motion/hooks/use-animation.ts` | Core hook: resolves preset → config, creates shared values, returns `animatedStyle` + imperative `playEnter` / `playExit` |
| `src/motion/primitives/motion-view.tsx` | `Motion.View` — wraps `Animated.View`, calls `useAnimation` |
| `src/motion/primitives/motion-text.tsx` | `Motion.Text` — wraps `Animated.Text` |
| `src/motion/primitives/motion-pressable.tsx` | `Motion.Pressable` — wraps `Animated(Pressable)`, adds press scale feedback |
| `src/motion/primitives/motion-image.tsx` | `Motion.Image` — wraps `Animated(Image)` |
| `src/motion/primitives/motion-presence.tsx` | `Motion.Presence` — holds children in state, orchestrates exit animations before unmount |
| `src/motion/primitives/motion-screen.tsx` | `Motion.Screen` — full-screen `Motion.View` with `spatialTransition` intent default |
| `src/motion/index.ts` | Re-exports `Motion` namespace object and `MotionProvider` |
| `src/constants/motion-tokens.ts` | App-level `MotionTokens` passed to `<MotionProvider theme={MotionTokens}>` |

---

## Task 1: Types

**Files:**
- Create: `src/motion/types.ts`

- [ ] **Step 1: Create the types file**

```ts
// src/motion/types.ts
export type AnimationIntent = 'dataReveal' | 'userFeedback' | 'spatialTransition';

export type AnimationPreset =
  | 'ListStagger'
  | 'InlineReveal'
  | 'FocalScale'
  | 'SheetSlide'
  | 'PopIn'
  | 'ToastDismiss'
  | 'ShimmerGlance'
  | 'ErrorShake';

export interface IntentConfig {
  type: 'spring' | 'timing';
  // timing
  duration?: number;
  // spring
  damping?: number;
  stiffness?: number;
  mass?: number;
}

export interface PresetConfig {
  intent: AnimationIntent;
  initialOpacity?: number;
  initialTranslateY?: number;
  initialTranslateX?: number;
  initialScale?: number;
  staggerDelay?: number;
}

export interface MotionTheme {
  intents: Record<AnimationIntent, IntentConfig>;
  presets: Record<AnimationPreset, PresetConfig>;
}

export interface MotionProps {
  preset?: AnimationPreset;
  intent?: AnimationIntent;
  index?: number;
  trigger?: boolean | string | number;
  delay?: number;
  layoutId?: string;
}
```

- [ ] **Step 2: Verify types compile**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/types.ts
git commit -m "feat(motion): add TypeScript types for motion primitive system"
```

---

## Task 2: Default Tokens

**Files:**
- Create: `src/motion/tokens.ts`

- [ ] **Step 1: Create tokens file**

```ts
// src/motion/tokens.ts
import type { MotionTheme } from './types';

export const DefaultMotionTokens: MotionTheme = {
  intents: {
    dataReveal: {
      type: 'timing',
      duration: 300,
    },
    userFeedback: {
      type: 'spring',
      damping: 20,
      stiffness: 400,
      mass: 1,
    },
    spatialTransition: {
      type: 'spring',
      damping: 30,
      stiffness: 200,
      mass: 1,
    },
  },
  presets: {
    ListStagger: {
      intent: 'dataReveal',
      initialOpacity: 0,
      initialTranslateY: 12,
      staggerDelay: 50,
    },
    InlineReveal: {
      intent: 'dataReveal',
      initialOpacity: 0,
      initialScale: 0.96,
    },
    FocalScale: {
      intent: 'spatialTransition',
      initialOpacity: 0,
      initialScale: 0.92,
    },
    SheetSlide: {
      intent: 'spatialTransition',
      initialOpacity: 0,
      initialTranslateY: 600,
    },
    PopIn: {
      intent: 'userFeedback',
      initialOpacity: 0,
      initialScale: 0,
    },
    ToastDismiss: {
      intent: 'dataReveal',
      initialOpacity: 0,
      initialTranslateY: -20,
    },
    ShimmerGlance: {
      intent: 'dataReveal',
      initialOpacity: 0.3,
      initialTranslateX: -300,
    },
    ErrorShake: {
      intent: 'userFeedback',
      initialTranslateX: 0,
    },
  },
};
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/tokens.ts
git commit -m "feat(motion): add default animation tokens"
```

---

## Task 3: Context & Provider

**Files:**
- Create: `src/motion/context.tsx`

- [ ] **Step 1: Create context file**

```tsx
// src/motion/context.tsx
import React, { createContext, useContext } from 'react';
import type { MotionTheme } from './types';
import { DefaultMotionTokens } from './tokens';

const MotionContext = createContext<MotionTheme>(DefaultMotionTokens);

interface MotionProviderProps {
  theme: MotionTheme;
  children: React.ReactNode;
}

export function MotionProvider({ theme, children }: MotionProviderProps) {
  return <MotionContext.Provider value={theme}>{children}</MotionContext.Provider>;
}

export function useMotionContext(): MotionTheme {
  return useContext(MotionContext);
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/context.tsx
git commit -m "feat(motion): add MotionProvider and useMotionContext"
```

---

## Task 4: App-Level Token Config

**Files:**
- Create: `src/constants/motion-tokens.ts`

- [ ] **Step 1: Create app token config**

```ts
// src/constants/motion-tokens.ts
export { DefaultMotionTokens as MotionTokens } from '@/motion/tokens';
```

This re-exports the defaults as the app's named config. Override individual values here to customise the app's motion language without touching the library layer.

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/constants/motion-tokens.ts
git commit -m "feat(motion): add app-level MotionTokens constant"
```

---

## Task 5: Core Animation Hook

**Files:**
- Create: `src/motion/hooks/use-animation.ts`

This hook is shared by all primitives. It reads theme tokens, resolves preset config, creates Reanimated shared values, and returns an `animatedStyle`. It also handles:
- **Mount animation:** plays enter on first render
- **Trigger animation:** re-plays when `trigger` changes value (for `PopIn`, `ErrorShake`)
- **Stagger:** applies `index * staggerDelay` to the total delay

- [ ] **Step 1: Create hooks directory and hook file**

```bash
mkdir -p src/motion/hooks
```

```ts
// src/motion/hooks/use-animation.ts
import { useCallback, useEffect, useRef } from 'react';
import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import { useMotionContext } from '../context';
import type { AnimationIntent, AnimationPreset, IntentConfig, PresetConfig } from '../types';

function animateTo(
  target: number,
  config: IntentConfig,
  delay: number
) {
  const anim =
    config.type === 'spring'
      ? withSpring(target, {
          damping: config.damping ?? 20,
          stiffness: config.stiffness ?? 300,
          mass: config.mass ?? 1,
        })
      : withTiming(target, {
          duration: config.duration ?? 300,
          easing: Easing.out(Easing.cubic),
        });
  return delay > 0 ? withDelay(delay, anim) : anim;
}

interface UseAnimationOptions {
  preset?: AnimationPreset;
  intent?: AnimationIntent;
  index?: number;
  trigger?: boolean | string | number;
  delay?: number;
}

export function useAnimation({
  preset,
  intent: intentOverride,
  index = 0,
  trigger,
  delay = 0,
}: UseAnimationOptions) {
  const theme = useMotionContext();

  const presetConfig: PresetConfig | null = preset ? theme.presets[preset] : null;
  const intentKey = intentOverride ?? presetConfig?.intent ?? 'dataReveal';
  const intentConfig = theme.intents[intentKey];

  const staggerMs = (presetConfig?.staggerDelay ?? 0) * index;
  const totalDelay = delay + staggerMs;

  // Shared values — initialised to preset's initial state
  const opacity = useSharedValue(presetConfig?.initialOpacity ?? 1);
  const translateY = useSharedValue(presetConfig?.initialTranslateY ?? 0);
  const translateX = useSharedValue(presetConfig?.initialTranslateX ?? 0);
  const scale = useSharedValue(presetConfig?.initialScale ?? 1);

  const playEnter = useCallback(() => {
    if (preset === 'ErrorShake') {
      // Shake: sequence of horizontal jabs
      translateX.value = withDelay(
        totalDelay,
        withSequence(
          withTiming(8, { duration: 50 }),
          withRepeat(
            withSequence(
              withTiming(-8, { duration: 60 }),
              withTiming(8, { duration: 60 })
            ),
            3,
            true
          ),
          withTiming(0, { duration: 50 })
        )
      );
      return;
    }

    if (preset === 'ShimmerGlance') {
      // Infinite shimmer sweep
      opacity.value = presetConfig?.initialOpacity ?? 0.3;
      translateX.value = presetConfig?.initialTranslateX ?? -300;
      translateX.value = withDelay(
        totalDelay,
        withRepeat(
          withTiming(300, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          -1,
          false
        )
      );
      opacity.value = withDelay(
        totalDelay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 450 }),
            withTiming(0.3, { duration: 450 })
          ),
          -1,
          false
        )
      );
      return;
    }

    // Standard: animate all changed axes to their resting values
    if (presetConfig?.initialOpacity !== undefined) {
      opacity.value = animateTo(1, intentConfig, totalDelay);
    }
    if (presetConfig?.initialTranslateY !== undefined) {
      translateY.value = animateTo(0, intentConfig, totalDelay);
    }
    if (presetConfig?.initialScale !== undefined) {
      scale.value = animateTo(1, intentConfig, totalDelay);
    }
  }, [preset, intentConfig, totalDelay, presetConfig]);

  // Mount — play enter once
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      playEnter();
    }
  }, []);

  // Trigger — re-play when value changes (for PopIn / ErrorShake)
  const prevTrigger = useRef(trigger);
  useEffect(() => {
    if (!mounted.current) return;
    if (prevTrigger.current === trigger) return;
    prevTrigger.current = trigger;

    if (preset === 'PopIn' || preset === 'ErrorShake') {
      // Reset to initial before replaying
      opacity.value = presetConfig?.initialOpacity ?? 1;
      scale.value = presetConfig?.initialScale ?? 1;
      translateX.value = presetConfig?.initialTranslateX ?? 0;
      playEnter();
    }
  }, [trigger]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value },
    ],
  }));

  return { animatedStyle, opacity, translateY, translateX, scale };
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors (Reanimated exports `Easing` — if missing, fall back to `{ easing: Easing.out(Easing.quad) }` or remove the easing lines).

- [ ] **Step 3: Commit**

```bash
git add src/motion/hooks/use-animation.ts
git commit -m "feat(motion): add useAnimation hook — core animation engine"
```

---

## Task 6: Motion.View

**Files:**
- Create: `src/motion/primitives/motion-view.tsx`

- [ ] **Step 1: Create the primitive**

```bash
mkdir -p src/motion/primitives
```

```tsx
// src/motion/primitives/motion-view.tsx
import React from 'react';
import Animated from 'react-native-reanimated';
import type { ViewProps } from 'react-native';
import { useAnimation } from '../hooks/use-animation';
import type { MotionProps } from '../types';

type MotionViewProps = MotionProps & ViewProps;

export function MotionView({
  preset,
  intent,
  index,
  trigger,
  delay,
  layoutId: _layoutId,
  style,
  children,
  ...rest
}: MotionViewProps) {
  const { animatedStyle } = useAnimation({ preset, intent, index, trigger, delay });

  return (
    <Animated.View style={[animatedStyle, style]} {...rest}>
      {children}
    </Animated.View>
  );
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-view.tsx
git commit -m "feat(motion): add Motion.View primitive"
```

---

## Task 7: Motion.Text

**Files:**
- Create: `src/motion/primitives/motion-text.tsx`

- [ ] **Step 1: Create the primitive**

```tsx
// src/motion/primitives/motion-text.tsx
import React from 'react';
import Animated from 'react-native-reanimated';
import type { TextProps } from 'react-native';
import { useAnimation } from '../hooks/use-animation';
import type { MotionProps } from '../types';

type MotionTextProps = MotionProps & TextProps;

export function MotionText({
  preset,
  intent,
  index,
  trigger,
  delay,
  layoutId: _layoutId,
  style,
  children,
  ...rest
}: MotionTextProps) {
  const { animatedStyle } = useAnimation({ preset, intent, index, trigger, delay });

  return (
    <Animated.Text style={[animatedStyle, style]} {...rest}>
      {children}
    </Animated.Text>
  );
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-text.tsx
git commit -m "feat(motion): add Motion.Text primitive"
```

---

## Task 8: Motion.Pressable

`Pressable` is not an Animated component by default. Use `Animated.createAnimatedComponent`. Add a subtle press-scale feedback independent of the preset.

**Files:**
- Create: `src/motion/primitives/motion-pressable.tsx`

- [ ] **Step 1: Create the primitive**

```tsx
// src/motion/primitives/motion-pressable.tsx
import React, { useCallback } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, { useSharedValue, withSpring, useAnimatedStyle } from 'react-native-reanimated';
import { useAnimation } from '../hooks/use-animation';
import type { MotionProps } from '../types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type MotionPressableProps = MotionProps & PressableProps;

export function MotionPressable({
  preset,
  intent,
  index,
  trigger,
  delay,
  layoutId: _layoutId,
  style,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: MotionPressableProps) {
  const { animatedStyle } = useAnimation({ preset, intent, index, trigger, delay });
  const pressScale = useSharedValue(1);

  const pressInStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const handlePressIn = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressIn']>>[0]) => {
      pressScale.value = withSpring(0.96, { damping: 20, stiffness: 400 });
      onPressIn?.(e);
    },
    [onPressIn]
  );

  const handlePressOut = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressOut']>>[0]) => {
      pressScale.value = withSpring(1, { damping: 20, stiffness: 400 });
      onPressOut?.(e);
    },
    [onPressOut]
  );

  return (
    <AnimatedPressable
      style={[animatedStyle, pressInStyle, style]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-pressable.tsx
git commit -m "feat(motion): add Motion.Pressable with press-scale feedback"
```

---

## Task 9: Motion.Image

**Files:**
- Create: `src/motion/primitives/motion-image.tsx`

- [ ] **Step 1: Create the primitive**

```tsx
// src/motion/primitives/motion-image.tsx
import React from 'react';
import { Image, type ImageProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimation } from '../hooks/use-animation';
import type { MotionProps } from '../types';

const AnimatedImage = Animated.createAnimatedComponent(Image);

type MotionImageProps = MotionProps & ImageProps;

export function MotionImage({
  preset,
  intent,
  index,
  trigger,
  delay,
  layoutId: _layoutId,
  style,
  ...rest
}: MotionImageProps) {
  const { animatedStyle } = useAnimation({ preset, intent, index, trigger, delay });

  return <AnimatedImage style={[animatedStyle, style]} {...rest} />;
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-image.tsx
git commit -m "feat(motion): add Motion.Image primitive"
```

---

## Task 10: Motion.Presence

`Motion.Presence` solves the "exit before unmount" problem. When its children go from present to absent (e.g. `{visible && <Toast/>}`), it holds the children in state, runs a fade-out animation, then clears them after the animation completes.

**Files:**
- Create: `src/motion/primitives/motion-presence.tsx`

- [ ] **Step 1: Create the primitive**

```tsx
// src/motion/primitives/motion-presence.tsx
import React, { useEffect, useRef, useState } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useMotionContext } from '../context';

interface MotionPresenceProps {
  children: React.ReactNode;
}

function hasContent(children: React.ReactNode): boolean {
  return children !== null && children !== undefined && children !== false;
}

export function MotionPresence({ children }: MotionPresenceProps) {
  const theme = useMotionContext();
  const exitDuration = theme.intents.dataReveal.duration ?? 250;

  const [displayed, setDisplayed] = useState<React.ReactNode>(children);
  const opacity = useSharedValue(hasContent(children) ? 1 : 0);
  const prevHadContent = useRef(hasContent(children));

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    const hadContent = prevHadContent.current;
    const nowHasContent = hasContent(children);
    prevHadContent.current = nowHasContent;

    if (!hadContent && nowHasContent) {
      // Enter: show children then fade in
      setDisplayed(children);
      opacity.value = withTiming(1, { duration: exitDuration });
    } else if (hadContent && !nowHasContent) {
      // Exit: fade out then clear
      opacity.value = withTiming(0, { duration: exitDuration }, (finished) => {
        if (finished) runOnJS(setDisplayed)(null);
      });
    } else if (nowHasContent) {
      // Content swapped — just update
      setDisplayed(children);
    }
  }, [children]);

  return <Animated.View style={animatedStyle}>{displayed}</Animated.View>;
}
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-presence.tsx
git commit -m "feat(motion): add Motion.Presence exit-before-unmount orchestrator"
```

---

## Task 11: Motion.Screen

A convenience wrapper for full-screen route containers. Defaults to `spatialTransition` intent so route entry animations use the navigation spring config without callers having to specify it.

**Files:**
- Create: `src/motion/primitives/motion-screen.tsx`

- [ ] **Step 1: Create the primitive**

```tsx
// src/motion/primitives/motion-screen.tsx
import React from 'react';
import { StyleSheet } from 'react-native';
import type { ViewProps } from 'react-native';
import { MotionView } from './motion-view';
import type { MotionProps } from '../types';

type MotionScreenProps = MotionProps & ViewProps;

export function MotionScreen({
  intent = 'spatialTransition',
  style,
  children,
  ...rest
}: MotionScreenProps) {
  return (
    <MotionView intent={intent} style={[styles.screen, style]} {...rest}>
      {children}
    </MotionView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/primitives/motion-screen.tsx
git commit -m "feat(motion): add Motion.Screen route container"
```

---

## Task 12: Public Index

**Files:**
- Create: `src/motion/index.ts`

- [ ] **Step 1: Create index file**

```ts
// src/motion/index.ts
export { MotionProvider } from './context';
export type { MotionTheme, MotionProps, AnimationPreset, AnimationIntent } from './types';

import { MotionView } from './primitives/motion-view';
import { MotionText } from './primitives/motion-text';
import { MotionPressable } from './primitives/motion-pressable';
import { MotionImage } from './primitives/motion-image';
import { MotionPresence } from './primitives/motion-presence';
import { MotionScreen } from './primitives/motion-screen';

export const Motion = {
  View: MotionView,
  Text: MotionText,
  Pressable: MotionPressable,
  Image: MotionImage,
  Presence: MotionPresence,
  Screen: MotionScreen,
} as const;
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/motion/index.ts
git commit -m "feat(motion): add public index — Motion namespace and MotionProvider"
```

---

## Task 13: Wire MotionProvider into App Shell

**Files:**
- Modify: `src/app/_layout.tsx`

- [ ] **Step 1: Add MotionProvider to TabLayout**

In `src/app/_layout.tsx`, add the import and wrap the tree:

```tsx
import { MotionProvider } from '@/motion';
import { MotionTokens } from '@/constants/motion-tokens';
```

Wrap the innermost content so it sits inside `ThemeProvider`:

```tsx
<ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
  <MotionProvider theme={MotionTokens}>
    <AnimatedSplashOverlay />
    <AppShell />
  </MotionProvider>
</ThemeProvider>
```

- [ ] **Step 2: Verify types compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Start Expo and confirm the app boots**

```bash
bun run start
```

Expected: app starts, no Metro bundler errors, no runtime errors in the shell.

- [ ] **Step 4: Commit**

```bash
git add src/app/_layout.tsx
git commit -m "feat(motion): wire MotionProvider into app shell"
```

---

## Task 14: Smoke Test — ListStagger

Verify `ListStagger` works visually by adding it to one existing list component, confirming staggered fade-in on screen mount, then reverting.

**Files:**
- Temporary modify: any component that renders a list (e.g. `src/components/onboarding/wizard.tsx`)

- [ ] **Step 1: Add a test render**

In an existing screen that has a list-like structure, import `Motion` and wrap one repeating element:

```tsx
import { Motion } from '@/motion';

// Replace existing <View style={styles.row}> with:
<Motion.View preset="ListStagger" index={index} style={styles.row}>
  {/* existing content */}
</Motion.View>
```

- [ ] **Step 2: Verify stagger in Expo Go / dev client**

Navigate to the screen. Each row should fade in and slide up sequentially with `50ms` delay per index. The animation should complete within ~400ms for 5 rows.

- [ ] **Step 3: Revert the test change**

```bash
git checkout -- src/components/onboarding/wizard.tsx
```

- [ ] **Step 4: Commit nothing** (smoke test only — no production change needed here)

---

## Task 15: Smoke Test — ErrorShake + PopIn

Verify trigger-responsive presets work correctly.

**Files:**
- Temporary modify: any input or button component

- [ ] **Step 1: Test ErrorShake**

Find any form input. Wrap it:

```tsx
const [hasError, setHasError] = useState(false);

<Motion.View preset="ErrorShake" trigger={hasError}>
  {/* input */}
</Motion.View>
<Button title="Trigger Error" onPress={() => setHasError(v => !v)} />
```

Expected: pressing the button triggers a horizontal shake. Pressing again re-shakes.

- [ ] **Step 2: Test PopIn**

Wrap any icon or small element:

```tsx
const [active, setActive] = useState(false);

<Motion.Pressable preset="PopIn" trigger={active} onPress={() => setActive(v => !v)}>
  {/* icon */}
</Motion.Pressable>
```

Expected: pressing the element pops it (scale 0 → 1 with spring overshoot) each time.

- [ ] **Step 3: Revert all test changes**

```bash
git checkout -- .
```

---

## Task 16: Smoke Test — Motion.Presence

Verify exit-before-unmount works.

- [ ] **Step 1: Test Presence with a toggled view**

In any screen:

```tsx
const [visible, setVisible] = useState(false);

<Button title="Toggle" onPress={() => setVisible(v => !v)} />
<Motion.Presence>
  {visible && (
    <Motion.View preset="ToastDismiss" style={{ padding: 16, backgroundColor: 'red' }}>
      <Motion.Text>Hello toast</Motion.Text>
    </Motion.View>
  )}
</Motion.Presence>
```

Expected:
- Showing: view fades in and slides down from above
- Hiding: view fades out before disappearing from the tree (no instant pop-out)

- [ ] **Step 2: Revert**

```bash
git checkout -- .
```

---

## Stretch Goal: layoutId Shared Element Transitions

> **Note:** Full cross-screen shared element transitions (Pattern E in the spec) require measuring element positions in both screens simultaneously and animating an overlay between them. This is not achievable with Reanimated alone.
>
> **Option A:** Add `react-native-shared-element` (`npx expo install react-native-shared-element`) and wrap Expo Router's `<Stack>` with `<SharedElement>` — this requires a dev build, not Expo Go.
>
> **Option B:** Implement a simplified "fade and scale" transition using `layoutId` as a key for the `FocalScale` preset only (no true position interpolation).
>
> The `layoutId` prop is accepted but currently unused. Implement one of the above options as a follow-up plan once the core primitives are in production.

---

## Self-Review

**Spec coverage:**

| Spec requirement | Task |
|---|---|
| `AnimationIntent` + `AnimationPreset` types | Task 1 |
| `MotionTheme` type | Task 1 |
| `MotionProps` (preset, intent, index, trigger, delay, layoutId) | Task 1 |
| Default intents: dataReveal, userFeedback, spatialTransition | Task 2 |
| All 8 presets defined | Task 2 |
| `<MotionProvider theme={…}>` | Task 3, 4, 13 |
| `Motion.View` | Task 6 |
| `Motion.Text` | Task 7 |
| `Motion.Pressable` | Task 8 |
| `Motion.Image` | Task 9 |
| `Motion.Presence` | Task 10 |
| `Motion.Screen` | Task 11 |
| `ListStagger` with `index` stagger delay | Task 5 (useAnimation), Task 14 (smoke) |
| `PopIn` trigger-based re-animation | Task 5, Task 15 |
| `ErrorShake` trigger-based re-animation | Task 5, Task 15 |
| `ShimmerGlance` repeating animation | Task 5 |
| `ToastDismiss` enter/exit via Presence | Task 10, Task 16 |
| `layoutId` accepted (stretch) | Task 1 (typed), Stretch goal |

**Placeholder scan:** No TBDs, no "implement later" entries. All code steps show actual implementations.

**Type consistency:**
- `useAnimation` options match `MotionProps` fields (`preset`, `intent`, `index`, `trigger`, `delay`)
- Each primitive destructures `layoutId` as `_layoutId` (accepted but unused, satisfies the type)
- `MotionProvider` props use `MotionTheme` from `./types`
- `Motion.Screen` calls `MotionView` which is the exported name from `motion-view.tsx`
- `MotionPresence` calls `useMotionContext()` which returns `MotionTheme` — accesses `theme.intents.dataReveal.duration`
