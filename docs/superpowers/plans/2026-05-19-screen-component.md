# Screen Component Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract a reusable `Screen` component from `ScreenShell`'s base layout, and refactor `ScreenShell` to compose it — eliminating duplicated safe-area logic.

**Architecture:** `Screen` is a structural primitive at `src/components/screen.tsx` that handles safe area insets, optional scrollability, a background slot, and flexible padding. `ScreenShell` composes `Screen` for the scroll/inset area and renders its own Next/Back controls below. All onboarding step files are untouched.

**Tech Stack:** React Native, NativeWind (className), `react-native-safe-area-context`, Expo Router.

---

## File Map

| Status | Path | Role |
|--------|------|------|
| Create | `good-partner/src/components/screen.tsx` | New general-purpose screen wrapper |
| Modify | `good-partner/src/components/onboarding/screen-shell.tsx` | Composes `Screen`; removes inline inset logic |

---

## Task 1: Create the `Screen` component

**Files:**
- Create: `good-partner/src/components/screen.tsx`

- [ ] **Step 1: Create the file**

```tsx
// good-partner/src/components/screen.tsx
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PaddingProp =
  | number
  | { x?: number; y?: number; top?: number; bottom?: number };

type ScreenProps = {
  children: React.ReactNode;
  /** Which edges to inset with safe area. Default: all four. */
  edges?: ("top" | "bottom" | "left" | "right")[];
  /** Wrap content in a ScrollView. Default: false (static View). */
  scroll?: boolean;
  /** Forwarded to ScrollView's contentContainerStyle when scroll=true. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * Padding added on top of safe area insets.
   * Pass a number to apply equally on all sides, or an object:
   *   x → left + right, y → top + bottom, top/bottom/left/right override x/y.
   */
  padding?: PaddingProp;
  /** Applied to the outer container View (can override flex, background, etc.). */
  style?: StyleProp<ViewStyle>;
  /** Rendered absolutely behind all content with pointerEvents=none. */
  background?: React.ReactNode;
  /** Extra spacing added below the bottom safe area inset (e.g. for a tab bar). */
  bottomInset?: number;
};

function resolvePadding(p: PaddingProp | undefined) {
  if (p === undefined) return { top: 0, bottom: 0, left: 0, right: 0 };
  if (typeof p === "number") return { top: p, bottom: p, left: p, right: p };
  return {
    top: p.top ?? p.y ?? 0,
    bottom: p.bottom ?? p.y ?? 0,
    left: p.x ?? 0,
    right: p.x ?? 0,
  };
}

export function Screen({
  children,
  edges = ["top", "bottom", "left", "right"],
  scroll = false,
  contentContainerStyle,
  padding,
  style,
  background,
  bottomInset = 0,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const pad = resolvePadding(padding);

  const insetStyle = {
    paddingTop: (edges.includes("top") ? insets.top : 0) + pad.top,
    paddingBottom:
      (edges.includes("bottom") ? insets.bottom : 0) + pad.bottom + bottomInset,
    paddingLeft: (edges.includes("left") ? insets.left : 0) + pad.left,
    paddingRight: (edges.includes("right") ? insets.right : 0) + pad.right,
  };

  return (
    <View
      className="flex-1 bg-canvas dark:bg-canvas-dark"
      style={[insetStyle, style]}
    >
      {background ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {background}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={contentContainerStyle}
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1">{children}</View>
      )}
    </View>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no errors involving `screen.tsx`.

- [ ] **Step 3: Commit**

```bash
cd good-partner
git add src/components/screen.tsx
git commit -m "feat: add Screen component with safe area, scroll, padding, and background props"
```

---

## Task 2: Refactor `ScreenShell` to compose `Screen`

**Files:**
- Modify: `good-partner/src/components/onboarding/screen-shell.tsx`

**Context on what changes:**
- The outer `View` with inline inset calculation moves to `Screen` via props.
- `Screen` handles: `paddingTop = insets.top + 32`, `paddingLeft/Right = insets.left/right + 16`, the `background` slot, and the `ScrollView`.
- `ScreenShell` keeps: `useSafeAreaInsets()` (still needs `insets.bottom` for the controls), `BottomTabInset`, `animateControls`, and the Next/Back button layout.
- Controls container gains its own horizontal padding (`insets.left + 16`, `insets.right + 16`) since it is no longer inside the padded outer View.
- The `styles` StyleSheet at the bottom can be deleted.
- The duplicate button JSX is extracted to a `controls` variable to remove the repetition between the animated and non-animated branches.

- [ ] **Step 1: Replace `screen-shell.tsx` contents**

```tsx
// good-partner/src/components/onboarding/screen-shell.tsx
import { useRef } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { Button } from "../ui/button";
import { FadeIn } from "@/components/animation";
import { Screen } from "@/components/screen";

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  background?: React.ReactNode;
  showControls?: boolean;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
  showControls = true,
}: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + BottomTabInset;
  // Only animate controls if they started hidden — avoids flash-in on screens
  // where controls are always visible.
  const animateControls = useRef(!showControls).current;

  const controls = (
    <>
      <Button onPress={onNext} variant="primary">
        {nextLabel ?? (isLast ? "Get Started" : "Continue")}
      </Button>
      {!isFirst && onBack ? (
        <Button onPress={onBack} variant="text">
          Back
        </Button>
      ) : (
        <View />
      )}
    </>
  );

  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark">
      <Screen
        scroll
        background={background}
        padding={{ top: 32, x: 16 }}
        contentContainerStyle={{ padding: 16, gap: 24 }}
        edges={["top", "left", "right"]}
      >
        {children}
      </Screen>
      <View
        className="flex flex-col justify-between gap-3"
        style={{
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          paddingBottom: bottomPad,
        }}
      >
        {animateControls ? (
          <FadeIn visible={showControls} slide={false}>
            {controls}
          </FadeIn>
        ) : (
          controls
        )}
      </View>
    </View>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd good-partner && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Start the app and manually verify onboarding**

```bash
cd good-partner && npx expo start --ios
```

Walk through the onboarding wizard. Verify:
- Content is correctly inset from top (safe area + 32px breathing room)
- Content is correctly inset horizontally (safe area + 16px)
- Scroll works on long screens (e.g. quiz step)
- Background layers (e.g. neural-net) render behind content
- Next / Back controls appear at the bottom with correct spacing
- `showControls` animation still works on screens that start with controls hidden

- [ ] **Step 4: Commit**

```bash
cd good-partner
git add src/components/onboarding/screen-shell.tsx
git commit -m "refactor: ScreenShell composes Screen, removes duplicated safe-area logic"
```
