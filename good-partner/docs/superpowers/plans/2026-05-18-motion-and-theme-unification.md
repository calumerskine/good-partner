# Motion Extensions & Theme Unification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend animation primitives with richer props and out-transition support, and consolidate three separate color systems into a single CSS-variable pipeline driven by `global.css`, with Sanity runtime overrides applied via NativeWind's `vars()`.

**Architecture:** Motion constants gain easing presets, named stagger and distance scales, and an `xslow` duration tier; `FadeIn`/`SlideUp` gain optional per-call overrides plus a `visible` prop that drives in/out transitions. For theming, `global.css @theme {}` becomes the single source of truth for all color tokens; Sanity brand colors are applied at runtime via NativeWind's `vars()` on a root `<View>` in `_layout.tsx`; every component that currently uses `useTheme()` migrates to `className="text-[--color-text]"`-style utilities; the three files that need a raw color value for a JS prop (tintColor, placeholderTextColor) use a new thin `useSchemeColors()` hook backed by static constants.

**Tech Stack:** React Native / Expo 56, NativeWind v5 (preview), `react-native-reanimated` v4, TypeScript

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `src/constants/motion.ts` | Extend constants; rename `stagger` → `stagger.base`, `slideDistance` → `distance.base`, `slideDistanceLarge` → `distance.lg`; add easing presets, `stagger.tight/.loose`, `duration.xslow` |
| Modify | `src/components/animation.tsx` | Extend `FadeIn`/`SlideUp` props; add `visible` with in/out animation |
| Modify | `src/global.css` | Full semantic color token set in `@theme {}` (light default + dark media query override) |
| Modify | `src/constants/theme.ts` | Add `COLORS` static lookup and `ColorVars` CSS-var references; remove old `Colors`; simplify `ThemeColor` type |
| Create | `src/utils/brand-vars.ts` | Pure `brandVarsFromPalette()` that maps Sanity BrandThemeColors to a NativeWind `vars()` style object |
| Modify | `src/app/_layout.tsx` | Replace `ThemeContext.Provider` with a root `<View>` applying `brandVarsFromPalette`; remove `mergeBrandTheme` import |
| Modify | `src/components/themed-text.tsx` | Migrate to CSS-variable className; remove `useTheme()` |
| Modify | `src/components/themed-view.tsx` | Migrate to CSS-variable className; remove `useTheme()`, `lightColor`, `darkColor` props |
| Modify | `src/components/onboarding/screen-shell.tsx` | Migrate background color to className |
| Modify | `src/components/onboarding/inputs/select-one-input.tsx` | Migrate conditional background to className |
| Modify | `src/components/onboarding/inputs/select-many-input.tsx` | Migrate conditional background to className |
| Modify | `src/components/onboarding/inputs/number-input.tsx` | Migrate style colors to className; use `useSchemeColors()` for `placeholderTextColor` |
| Modify | `src/components/onboarding/spider-graph.tsx` | Migrate background to className |
| Modify | `src/components/ui/collapsible.tsx` | Use `useSchemeColors()` for `tintColor` |
| Modify | `src/app/explore.tsx` | Migrate background to className; use `useSchemeColors()` for `tintColor` |
| Create | `src/hooks/use-scheme-colors.ts` | Thin hook: `useColorScheme()` + `COLORS` lookup; replaces `useTheme()` for JS-prop-only callsites |
| Delete | `src/contexts/theme-context.tsx` | Replaced by `brandVarsFromPalette` + root `vars()` |
| Delete | `src/hooks/use-theme.ts` | Replaced by `useSchemeColors()` and className |
| Modify | All step files using `Motion.stagger` | Update renamed constant callsites (10 files) |

---

### Task 1: Extend Motion constants and update all callsites

**Files:**
- Modify: `src/constants/motion.ts`
- Modify: `src/components/animation.tsx` (constant references only — full prop extension in Task 2)
- Modify: `src/components/onboarding/screen-shell.tsx` (Motion.stagger reference)
- Modify: `src/components/onboarding/steps/program-generation-step.tsx`
- Modify: `src/components/onboarding/steps/dimensions-step.tsx`
- Modify: `src/components/onboarding/steps/welcome-step.tsx`
- Modify: `src/components/onboarding/steps/program-display-step.tsx`
- Modify: `src/components/onboarding/steps/commitment-contract-step.tsx`
- Modify: `src/components/onboarding/steps/completion-step.tsx`
- Modify: `src/components/onboarding/steps/paywall-step.tsx`
- Modify: `src/components/onboarding/steps/quiz-step.tsx`
- Modify: `src/components/onboarding/steps/account-creation-step.tsx`

- [ ] **Step 1: Replace `src/constants/motion.ts` with the extended constants**

```ts
import { Easing } from 'react-native-reanimated'

export const Motion = {
  duration: { fast: 150, base: 250, slow: 400, xslow: 600 },
  easing: {
    standard: Easing.out(Easing.cubic),
    enter:    Easing.out(Easing.exp),
    exit:     Easing.in(Easing.cubic),
  },
  spring:   { damping: 20, stiffness: 180 },
  stagger:  { tight: 50, base: 80, loose: 130 },
  distance: { sm: 8, base: 12, lg: 40 },
} as const
```

- [ ] **Step 2: Update constant references in `src/components/animation.tsx`**

Replace every occurrence of the renamed constants (leave props shape unchanged for now):

| Old | New |
|-----|-----|
| `Motion.slideDistance` | `Motion.distance.base` |
| `Motion.slideDistanceLarge` | `Motion.distance.lg` |

The two `withTiming` calls and the two `transform` computations are the only lines that change. `Motion.duration.base` and `Motion.duration.slow` are unchanged.

- [ ] **Step 3: Update `Motion.stagger` → `Motion.stagger.base` in all step files**

In each of the following files, perform a text replacement of `Motion.stagger` with `Motion.stagger.base`. The multiplication expressions stay the same (e.g. `Motion.stagger.base * 2`):

- `src/components/onboarding/screen-shell.tsx`
- `src/components/onboarding/steps/program-generation-step.tsx`
- `src/components/onboarding/steps/dimensions-step.tsx`
- `src/components/onboarding/steps/welcome-step.tsx`
- `src/components/onboarding/steps/program-display-step.tsx`
- `src/components/onboarding/steps/commitment-contract-step.tsx`
- `src/components/onboarding/steps/completion-step.tsx`
- `src/components/onboarding/steps/paywall-step.tsx`
- `src/components/onboarding/steps/quiz-step.tsx`
- `src/components/onboarding/steps/account-creation-step.tsx`

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors. If `Easing` has a type issue in the `as const` context, remove `as const` from the `easing` sub-object only and keep it on the outer object.

- [ ] **Step 5: Commit**

```bash
git add src/constants/motion.ts src/components/animation.tsx \
  src/components/onboarding/screen-shell.tsx \
  src/components/onboarding/steps/
git commit -m "feat: extend Motion constants and rename stagger/distance/easing"
```

---

### Task 2: Extend FadeIn and SlideUp with full prop set + `visible` out-transition

**Files:**
- Modify: `src/components/animation.tsx`

- [ ] **Step 1: Replace `src/components/animation.tsx` with the extended implementation**

```tsx
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  type EasingFunction,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'

type AnimProps = {
  children:  React.ReactNode
  delay?:    number
  duration?: number
  distance?: number
  easing?:   EasingFunction
  visible?:  boolean
}

type FadeInProps = AnimProps & { slide?: boolean }

export function FadeIn({
  children,
  delay    = 0,
  duration = Motion.duration.base,
  distance = Motion.distance.base,
  easing   = Motion.easing.enter,
  slide    = true,
  visible  = true,
}: FadeInProps) {
  const progress = useSharedValue(visible ? 0 : 1)

  useEffect(() => {
    if (visible) {
      progress.value = 0
      progress.value = withDelay(delay, withTiming(1, { duration, easing }))
    } else {
      progress.value = withTiming(0, { duration, easing: Motion.easing.exit })
    }
  }, [visible, delay, duration, easing])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: slide
      ? [{ translateY: (1 - progress.value) * distance }]
      : [],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

export function SlideUp({
  children,
  delay    = 0,
  duration = Motion.duration.slow,
  distance = Motion.distance.lg,
  easing   = Motion.easing.enter,
  visible  = true,
}: AnimProps) {
  const progress = useSharedValue(visible ? 0 : 1)

  useEffect(() => {
    if (visible) {
      progress.value = 0
      progress.value = withDelay(delay, withTiming(1, { duration, easing }))
    } else {
      progress.value = withTiming(0, { duration, easing: Motion.easing.exit })
    }
  }, [visible, delay, duration, easing])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors. If `EasingFunction` is not exported from `react-native-reanimated` v4, use `(t: number) => number` as the type instead.

- [ ] **Step 3: Manually verify animations still work**

Run the app (`npx expo start`) and navigate through the onboarding wizard. Every screen should fade/slide in as before. The `visible` prop defaults to `true` so existing behaviour is unchanged.

- [ ] **Step 4: Commit**

```bash
git add src/components/animation.tsx
git commit -m "feat: extend FadeIn/SlideUp props and add visible out-transition"
```

---

### Task 3: Add full color token set to `global.css`

**Files:**
- Modify: `src/global.css`

- [ ] **Step 1: Replace the `@theme {}` block and add dark-mode override**

The existing `@theme {}` has `--color-primary` and `--color-background`. Replace the entire file content with:

```css
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css";

@import "nativewind/theme";

@theme {
  --font-gabarito:            "Gabarito-Regular";
  --font-gabarito-medium:     "Gabarito-Medium";
  --font-gabarito-semi-bold:  "Gabarito-SemiBold";
  --font-gabarito-bold:       "Gabarito-Bold";
  --font-gabarito-extra-bold: "Gabarito-ExtraBold";
  --font-gabarito-black:      "Gabarito-Black";

  --color-text:           #000000;
  --color-bg:             #ffffff;
  --color-bg-element:     #F0F0F3;
  --color-bg-selected:    #E0E1E6;
  --color-text-secondary: #60646C;
  --color-primary:        oklch(56% 0.021 213.5);
}

@media (prefers-color-scheme: dark) {
  @theme {
    --color-text:           #ffffff;
    --color-bg:             #000000;
    --color-bg-element:     #212225;
    --color-bg-selected:    #2E3135;
    --color-text-secondary: #B0B4BA;
  }
}

:root {
  --font-display:
    Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif,
    Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji;
  --font-mono:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
    Liberation Mono, Courier New, monospace;
  --font-rounded: 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif;
  --font-serif: Georgia, 'Times New Roman', serif;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/global.css
git commit -m "feat: add full semantic color token set to global.css @theme"
```

---

### Task 4: Update `constants/theme.ts` — add `COLORS`, `ColorVars`, simplify `ThemeColor`

**Files:**
- Modify: `src/constants/theme.ts`

- [ ] **Step 1: Replace `src/constants/theme.ts`**

```ts
import "@/global.css";
import { Platform } from "react-native";

export const COLORS = {
  light: {
    text:               "#000000",
    background:         "#ffffff",
    backgroundElement:  "#F0F0F3",
    backgroundSelected: "#E0E1E6",
    textSecondary:      "#60646C",
  },
  dark: {
    text:               "#ffffff",
    background:         "#000000",
    backgroundElement:  "#212225",
    backgroundSelected: "#2E3135",
    textSecondary:      "#B0B4BA",
  },
} as const

export type ThemeColor =
  | 'text'
  | 'background'
  | 'backgroundElement'
  | 'backgroundSelected'
  | 'textSecondary'

export const ColorVars: Record<ThemeColor, string> = {
  text:               'var(--color-text)',
  background:         'var(--color-bg)',
  backgroundElement:  'var(--color-bg-element)',
  backgroundSelected: 'var(--color-bg-selected)',
  textSecondary:      'var(--color-text-secondary)',
}

export const Fonts = Platform.select({
  ios: {
    sans:    "system-ui",
    serif:   "ui-serif",
    rounded: "ui-rounded",
    mono:    "ui-monospace",
  },
  default: {
    sans:    "normal",
    serif:   "serif",
    rounded: "normal",
    mono:    "monospace",
  },
  web: {
    sans:    "var(--font-display)",
    serif:   "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono:    "var(--font-mono)",
  },
})

export const BottomTabInset  = Platform.select({ ios: 10, android: 30 }) ?? 0
export const MaxContentWidth = 800
```

- [ ] **Step 2: Check for any remaining import of the old `Colors` export**

```bash
/usr/bin/grep -rn "from '@/constants/theme'" src/ --include="*.ts" --include="*.tsx"
```

Any file importing `Colors` (not `COLORS`) needs updating. The main consumer was `_layout.tsx` and `theme-context.tsx` — both will be updated in Tasks 5 and 10.

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: errors only for the files that still import `Colors` — those are fixed in later tasks. No new errors from this file itself.

- [ ] **Step 4: Commit**

```bash
git add src/constants/theme.ts
git commit -m "feat: add COLORS, ColorVars to theme constants; simplify ThemeColor type"
```

---

### Task 5: Create `brandVarsFromPalette` and update `_layout.tsx`

**Files:**
- Create: `src/utils/brand-vars.ts`
- Modify: `src/app/_layout.tsx`

- [ ] **Step 1: Create `src/utils/brand-vars.ts`**

```ts
import { vars } from 'nativewind'
import type { BrandThemeColors } from '@/utils/sanity/types/brand-theme'

const PALETTE_TO_VAR: Record<keyof BrandThemeColors, string> = {
  text:               '--color-text',
  background:         '--color-bg',
  backgroundElement:  '--color-bg-element',
  backgroundSelected: '--color-bg-selected',
  textSecondary:      '--color-text-secondary',
}

export function brandVarsFromPalette(palette: BrandThemeColors | undefined) {
  if (!palette) return {}
  const resolved: Record<string, string> = {}
  for (const [key, cssVar] of Object.entries(PALETTE_TO_VAR)) {
    const val = (palette as Record<string, string | undefined>)[key]
    if (val) resolved[cssVar] = val
  }
  return vars(resolved)
}
```

- [ ] **Step 2: Update `src/app/_layout.tsx`**

Replace the `AppShell` function. Remove imports of `ThemeContext`, `mergeBrandTheme`, `Colors`. Add `brandVarsFromPalette`, `useColorScheme`, `vars` (via brand-vars). Full updated `AppShell`:

```tsx
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { useColorScheme, View } from "react-native";
import { QueryClientProvider } from "react-query";
import { useFonts } from "expo-font";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import AppTabs from "@/components/app-tabs";
import { ThemedText } from "@/components/themed-text";
import { Wizard } from "@/components/onboarding/wizard";
import { useAppConfig } from "@/hooks/use-app-config";
import { useOnboardingState } from "@/hooks/use-onboarding-state";
import { queryClient } from "@/utils/query-client";
import { DB_NAME, migrateDbIfNeeded } from "@/utils/sqlite/client";
import { useBrandTheme } from "@/utils/sanity/api/brand-theme";
import { brandVarsFromPalette } from "@/utils/brand-vars";
import "@/global.css";

function AppShell() {
  const {
    completedAt,
    isLoading: stateLoading,
    markComplete,
  } = useOnboardingState();
  const {
    data: config,
    isLoading: configLoading,
    isError: configError,
  } = useAppConfig();
  const { data: brandTheme } = useBrandTheme();
  const colorScheme = useColorScheme();
  const palette = colorScheme === 'dark' ? brandTheme?.dark : brandTheme?.light;
  const brandVars = brandVarsFromPalette(palette);

  if (stateLoading || configLoading) {
    return null;
  }

  if (configError || !config) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    );
  }

  return (
    <View style={[{ flex: 1 }, brandVars]}>
      {!completedAt ? (
        <Wizard dimensions={config.dimensions} onComplete={markComplete} />
      ) : (
        <AppTabs />
      )}
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    "Gabarito-Regular":    require("@/assets/fonts/Gabarito-Regular.ttf"),
    "Gabarito-Medium":     require("@/assets/fonts/Gabarito-Medium.ttf"),
    "Gabarito-SemiBold":   require("@/assets/fonts/Gabarito-SemiBold.ttf"),
    "Gabarito-Bold":       require("@/assets/fonts/Gabarito-Bold.ttf"),
    "Gabarito-ExtraBold":  require("@/assets/fonts/Gabarito-ExtraBold.ttf"),
    "Gabarito-Black":      require("@/assets/fonts/Gabarito-Black.ttf"),
  });
  if (!fontsLoaded) return null;

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppShell />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: errors only for files still importing `Colors` or `ThemeContext` — those are resolved in remaining tasks.

- [ ] **Step 4: Commit**

```bash
git add src/utils/brand-vars.ts src/app/_layout.tsx
git commit -m "feat: replace ThemeContext with NativeWind vars() root override for Sanity brand colors"
```

---

### Task 6: Migrate `ThemedText` and `ThemedView` to CSS-variable className

**Files:**
- Modify: `src/components/themed-text.tsx`
- Modify: `src/components/themed-view.tsx`

- [ ] **Step 1: Replace `src/components/themed-text.tsx`**

```tsx
import clsx from "clsx";
import { Text, type TextProps } from "react-native";
import type { ThemeColor } from "@/constants/theme";

const typeClasses = {
  default:     "text-base font-gabarito leading-6",
  title:       "text-5xl font-gabarito-semi-bold leading-[52px]",
  small:       "text-sm font-gabarito-medium leading-5",
  smallBold:   "text-sm font-gabarito-bold leading-5",
  subtitle:    "text-[32px] font-gabarito-semi-bold leading-[44px]",
  link:        "text-sm leading-[30px]",
  linkPrimary: "text-sm leading-[30px] text-[#3c87f7]",
  code:        "font-mono text-xs font-medium android:font-gabarito-bold",
  button:      "text-xl font-gabarito-medium leading-6",
} as const;

const textColorClasses: Record<ThemeColor, string> = {
  text:               "text-[--color-text]",
  background:         "text-[--color-bg]",
  backgroundElement:  "text-[--color-bg-element]",
  backgroundSelected: "text-[--color-bg-selected]",
  textSecondary:      "text-[--color-text-secondary]",
};

export type ThemedTextProps = TextProps & {
  type?:       keyof typeof typeClasses;
  themeColor?: ThemeColor;
};

export function ThemedText({
  className,
  style,
  type = "default",
  themeColor,
  ...rest
}: ThemedTextProps) {
  return (
    <Text
      className={clsx(
        "font-gabarito",
        typeClasses[type],
        type !== "linkPrimary" && textColorClasses[themeColor ?? "text"],
        className,
      )}
      style={style}
      {...rest}
    />
  );
}
```

- [ ] **Step 2: Replace `src/components/themed-view.tsx`**

```tsx
import clsx from "clsx";
import { View, type ViewProps } from "react-native";
import type { ThemeColor } from "@/constants/theme";

const bgColorClasses: Record<ThemeColor, string> = {
  text:               "bg-[--color-text]",
  background:         "bg-[--color-bg]",
  backgroundElement:  "bg-[--color-bg-element]",
  backgroundSelected: "bg-[--color-bg-selected]",
  textSecondary:      "bg-[--color-text-secondary]",
};

export type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

export function ThemedView({ style, className, type, ...otherProps }: ThemedViewProps) {
  return (
    <View
      className={clsx(bgColorClasses[type ?? "background"], className)}
      style={style}
      {...otherProps}
    />
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no new errors from these files. The `lightColor` and `darkColor` props on `ThemedView` (from the Expo boilerplate) are removed — if any file still passes them, TypeScript will flag it and those usages should be removed too.

- [ ] **Step 4: Commit**

```bash
git add src/components/themed-text.tsx src/components/themed-view.tsx
git commit -m "feat: migrate ThemedText and ThemedView to CSS-variable className"
```

---

### Task 7: Migrate `ScreenShell` background to className

**Files:**
- Modify: `src/components/onboarding/screen-shell.tsx`

- [ ] **Step 1: Remove `useTheme` usage from `screen-shell.tsx`**

Remove the `useTheme` import and the `const theme = useTheme()` call. Replace the outer `<View>` style to use className for the background color:

```tsx
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomTabInset } from "@/constants/theme";
import { FadeIn } from "../animation";
import { Motion } from "@/constants/motion";
import { Button } from "../ui/button";

type ScreenShellProps = {
  children:    React.ReactNode;
  onNext:      () => void;
  onBack?:     () => void;
  isFirst?:    boolean;
  isLast?:     boolean;
  nextLabel?:  string;
  background?: React.ReactNode;
};

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
}: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + BottomTabInset;

  return (
    <View
      className="flex-1 bg-[--color-bg]"
      style={{
        paddingTop:   insets.top + 32,
        paddingLeft:  insets.left + 16,
        paddingRight: insets.right + 16,
      }}
    >
      {background && (
        <View className="absolute inset-0" pointerEvents="none">
          {background}
        </View>
      )}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 24 }}
      >
        {children}
      </ScrollView>
      <FadeIn delay={Motion.stagger.base * 3}>
        <View
          className="flex flex-col-reverse justify-between gap-3"
          style={{ paddingBottom: bottomPad }}
        >
          {!isFirst && onBack ? (
            <Button onPress={onBack} variant="text">Back</Button>
          ) : (
            <View />
          )}
          <Button onPress={onNext} variant="primary">
            {nextLabel ?? (isLast ? "Get Started" : "Continue")}
          </Button>
        </View>
      </FadeIn>
    </View>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/screen-shell.tsx
git commit -m "feat: migrate ScreenShell background color to CSS-variable className"
```

---

### Task 8: Create `useSchemeColors` and migrate input components

**Files:**
- Create: `src/hooks/use-scheme-colors.ts`
- Modify: `src/components/onboarding/inputs/number-input.tsx`
- Modify: `src/components/onboarding/inputs/select-one-input.tsx`
- Modify: `src/components/onboarding/inputs/select-many-input.tsx`

- [ ] **Step 1: Create `src/hooks/use-scheme-colors.ts`**

This replaces `useTheme()` for the three callsites that need a raw color value for a non-style JS prop (tintColor, placeholderTextColor). It is NOT Sanity-overridable — Sanity overrides apply via CSS variables which only work through `className`, not raw prop values.

```ts
import { useColorScheme } from 'react-native'
import { COLORS } from '@/constants/theme'

export function useSchemeColors() {
  const scheme = useColorScheme()
  return COLORS[scheme === 'dark' ? 'dark' : 'light']
}
```

- [ ] **Step 2: Replace `src/components/onboarding/inputs/number-input.tsx`**

```tsx
import { StyleSheet, TextInput } from 'react-native'
import { useSchemeColors } from '@/hooks/use-scheme-colors'

type Props = {
  value:    number | undefined
  onChange: (value: number) => void
}

export function NumberInput({ value, onChange }: Props) {
  const colors = useSchemeColors()
  return (
    <TextInput
      style={styles.input}
      className="bg-[--color-bg-element] text-[--color-text]"
      keyboardType="numeric"
      value={value !== undefined ? String(value) : ''}
      onChangeText={(text) => {
        if (text === '') {
          onChange(undefined as any)
          return
        }
        const num = parseInt(text, 10)
        if (!isNaN(num)) onChange(num)
      }}
      placeholder="Enter a number"
      placeholderTextColor={colors.textSecondary}
    />
  )
}

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: 16,
    paddingVertical:   16,
    borderRadius:      8,
    borderCurve:       'continuous',
    fontSize:          16,
  },
})
```

- [ ] **Step 3: Replace `src/components/onboarding/inputs/select-one-input.tsx`**

```tsx
import { Pressable, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import type { OnboardingQuestionOption } from '@/utils/sanity/types/onboarding'

type Props = {
  options:  OnboardingQuestionOption[]
  value:    string | undefined
  onChange: (value: string) => void
}

export function SelectOneInput({ options, value, onChange }: Props) {
  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          style={styles.option}
          className={option.value === value ? 'bg-[--color-bg-selected]' : 'bg-[--color-bg-element]'}
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical:   16,
    borderRadius:      8,
    borderCurve:       'continuous',
  },
})
```

- [ ] **Step 4: Replace `src/components/onboarding/inputs/select-many-input.tsx`**

```tsx
import { Pressable, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import type { OnboardingQuestionOption } from '@/utils/sanity/types/onboarding'

type Props = {
  options:  OnboardingQuestionOption[]
  value:    string[]
  onChange: (value: string[]) => void
}

export function SelectManyInput({ options, value, onChange }: Props) {
  function toggle(optionValue: string) {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => toggle(option.value)}
          style={styles.option}
          className={value.includes(option.value) ? 'bg-[--color-bg-selected]' : 'bg-[--color-bg-element]'}
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical:   16,
    borderRadius:      8,
    borderCurve:       'continuous',
  },
})
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 6: Commit**

```bash
git add src/hooks/use-scheme-colors.ts \
  src/components/onboarding/inputs/number-input.tsx \
  src/components/onboarding/inputs/select-one-input.tsx \
  src/components/onboarding/inputs/select-many-input.tsx
git commit -m "feat: migrate input components to className; add useSchemeColors for JS prop colors"
```

---

### Task 9: Migrate remaining components — spider-graph, collapsible, explore

**Files:**
- Modify: `src/components/onboarding/spider-graph.tsx`
- Modify: `src/components/ui/collapsible.tsx`
- Modify: `src/app/explore.tsx`

- [ ] **Step 1: Update `spider-graph.tsx`**

Find the line:
```tsx
<View style={[styles.screen, { backgroundColor: theme.background }]}>
```

Replace with:
```tsx
<View style={styles.screen} className="bg-[--color-bg]">
```

Remove the `useTheme` import and the `const theme = useTheme()` call.

- [ ] **Step 2: Update `src/components/ui/collapsible.tsx`**

Remove `useTheme` import. Add `useSchemeColors` import. Replace:
```tsx
const theme = useTheme();
```
with:
```tsx
const colors = useSchemeColors();
```

Replace:
```tsx
tintColor={theme.text}
```
with:
```tsx
tintColor={colors.text}
```

Add import:
```tsx
import { useSchemeColors } from "@/hooks/use-scheme-colors";
```

- [ ] **Step 3: Update `src/app/explore.tsx`**

Remove `useTheme` import. Add `useSchemeColors` import:
```tsx
import { useSchemeColors } from '@/hooks/use-scheme-colors';
```

Replace:
```tsx
const theme = useTheme();
```
with:
```tsx
const colors = useSchemeColors();
```

Replace:
```tsx
style={[styles.scrollView, { backgroundColor: theme.background }]}
```
with:
```tsx
style={styles.scrollView}
className="bg-[--color-bg]"
```

Replace:
```tsx
tintColor={theme.text}
```
with:
```tsx
tintColor={colors.text}
```

- [ ] **Step 4: Verify TypeScript compiles with no errors**

```bash
npx tsc --noEmit
```

Expected: the only remaining errors should be from files still importing the deleted `ThemeContext` / `use-theme` / old `Colors` — those are cleaned up in Task 10.

- [ ] **Step 5: Commit**

```bash
git add src/components/onboarding/spider-graph.tsx \
  src/components/ui/collapsible.tsx \
  src/app/explore.tsx
git commit -m "feat: migrate spider-graph, collapsible, explore to CSS-variable className"
```

---

### Task 10: Delete `theme-context.tsx` and `use-theme.ts`; fix remaining imports

**Files:**
- Delete: `src/contexts/theme-context.tsx`
- Delete: `src/hooks/use-theme.ts`

- [ ] **Step 1: Verify no remaining usages of `useTheme`, `ThemeContext`, or `mergeBrandTheme`**

```bash
/usr/bin/grep -rn "useTheme\|ThemeContext\|mergeBrandTheme\|theme-context\|use-theme" src/ --include="*.tsx" --include="*.ts"
```

Expected: no output. If any files still appear, fix them before proceeding (they should be using `className` or `useSchemeColors` by now).

- [ ] **Step 2: Verify no remaining imports of the old `Colors` export**

```bash
/usr/bin/grep -rn "Colors" src/ --include="*.tsx" --include="*.ts"
```

Any file importing `{ Colors }` (not `{ COLORS }`) needs updating. Update those imports to `{ COLORS }` or remove if no longer needed.

- [ ] **Step 3: Delete the files**

```bash
rm src/contexts/theme-context.tsx
rm src/hooks/use-theme.ts
```

- [ ] **Step 4: Final TypeScript check**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 5: Run the app and verify**

```bash
npx expo start
```

Navigate through the full onboarding flow. Verify:
- Light mode: white backgrounds, dark text
- Dark mode: dark backgrounds, white text
- All onboarding screens animate in correctly
- Selection inputs highlight correctly when selected
- No blank/invisible text or backgrounds

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: delete ThemeContext and useTheme; complete CSS-variable theme migration"
```
