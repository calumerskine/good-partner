# Screen Component Design

**Date:** 2026-05-19
**Status:** Approved

## Problem

App screens each set up safe area insets and scroll behaviour ad-hoc. `today.tsx` uses `SafeAreaView` + `ScrollView` manually; `profile.tsx` uses `ThemedView` with no safe area at all. `ScreenShell` (onboarding) has its own inline inset logic that cannot be reused. There is no shared structural primitive for screens.

## Goal

Extract a general-purpose `Screen` component from `ScreenShell`'s base structure. `ScreenShell` composes `Screen` internally so inset logic is not duplicated. App screens (and future screens) use `Screen` directly.

## Screen Component

**Location:** `src/components/screen.tsx`

### Props

```ts
type ScreenProps = {
  children: React.ReactNode;

  // Safe area — which edges to inset. Default: all four.
  edges?: ('top' | 'bottom' | 'left' | 'right')[];

  // Scroll — default false (static View). When true, wraps children in ScrollView.
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;

  // Layout
  padding?: number | { x?: number; y?: number; top?: number; bottom?: number };
  style?: StyleProp<ViewStyle>;

  // Background — rendered absolutely behind content, pointer-events none.
  background?: React.ReactNode;

  // Extra bottom spacing added below safe area bottom inset (e.g. for tab bar).
  bottomInset?: number;
};
```

### Behaviour

- Outer container: `View` with `flex: 1` and the canvas background colour.
- Safe area applied via `useSafeAreaInsets`, filtered by `edges` (default: all four).
- `padding` collapses to per-side values; shorthand number sets all sides equally.
- When `scroll={true}`, content is wrapped in a `ScrollView` with `contentContainerStyle` forwarded.
- When `scroll={false}` (default), content is wrapped in a plain `View`.
- `background` is rendered with `StyleSheet.absoluteFill` and `pointerEvents="none"` behind everything.
- `bottomInset` is added to the bottom padding on top of the safe area inset.

## Updated ScreenShell

**Location:** `src/components/onboarding/screen-shell.tsx` (unchanged public API)

`ScreenShell` composes `Screen` and adds the Next/Back navigation controls below the scroll area.

### Internal structure

```
<Screen
  scroll
  background={background}
  padding={16}
  edges={['top', 'left', 'right']}   // bottom handled by controls container
>
  {children}
</Screen>
<View style={{ paddingBottom: insets.bottom + BottomTabInset }}>
  {/* Next / Back buttons with optional FadeIn */}
</View>
```

- `BottomTabInset` remains inside `ScreenShell` — it is onboarding-specific.
- The `animateControls` / `showControls` / `FadeIn` logic is unchanged.
- All onboarding step files (`welcome-step.tsx`, `completion-step.tsx`, etc.) require zero changes.

## Migration

Existing app screens can optionally migrate to `Screen`:

- `today.tsx` — replace `ScrollView` + `SafeAreaView` with `<Screen scroll bottomInset={BottomTabInset + 24}>`
- `profile.tsx` — replace `ThemedView` with `<Screen>`

Migration is not required as part of this task but is the intended follow-on.

## What is not changing

- `ScreenShell`'s public props interface — no callers are affected.
- `BottomTabInset` stays in `ScreenShell`, not in `Screen`.
- `ThemedView` — no change; `Screen` is a structural primitive, not a replacement for `ThemedView`.
