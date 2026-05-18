# Design System Design

**Date:** 2026-05-18  
**Status:** Approved  
**Scope:** ScreenShell, animation primitives, NativeWind migration, Sanity color tokens

---

## Overview

Four interconnected layers that together replace ad-hoc StyleSheet styling with a consistent, centrally-configured design system. Priority order: ScreenShell + animations first (visible UX value), then NativeWind migration as a byproduct of shell adoption, then Sanity color tokens as a final clean layer.

---

## 1. Centralized Config

All design values live in one of three config locations. No magic numbers anywhere else.

### `src/constants/theme.ts`
- `Colors` — light/dark palette (fallback values; overridden by CMS at runtime)
- `Fonts` — platform font families (unchanged)
- `BottomTabInset`, `MaxContentWidth` — JS constants, cannot be Tailwind classes
- `Spacing` constants — **retired** in favour of Tailwind classes (see Section 3)

### `src/constants/motion.ts` (new)
Single source of truth for all animation values:

```ts
export const Motion = {
  duration: {
    fast: 150,
    base: 250,
    slow: 400,
  },
  spring: {
    damping: 20,
    stiffness: 180,
  },
  stagger: 80,       // ms between FadeIn children
  slideDistance: 12, // px — subtle upward slide on FadeIn
} as const;
```

### Tailwind theme (`src/global.css` + `tailwind.config.js`)
Spacing, typography scale, border radii defined once in Tailwind. All layout uses `className` — no inline numeric spacing values.

---

## 2. ScreenShell

Replaces the repeated `ScrollView` + insets + padding + nav row boilerplate present in every onboarding step screen.

### File
`src/components/onboarding/screen-shell.tsx`

### Props
```ts
type ScreenShellProps = {
  children: React.ReactNode
  onNext: () => void
  onBack?: () => void
  isFirst?: boolean
  isLast?: boolean
  nextLabel?: string       // defaults to "Continue" / "Get Started" if isLast
  background?: React.ReactNode  // absolute-positioned behind scroll content (Skia canvas)
  transitionDirection?: 'forward' | 'back'
}
```

### Responsibilities
- Computes safe area + `BottomTabInset` content insets (single implementation, not per-screen)
- Renders `ScrollView` with standard `p-6 gap-6` padding via NativeWind className
- Renders a fixed nav row at the bottom: `Back` (hidden if `isFirst`) + primary CTA using `@expo/ui` `Button`
- Renders optional `background` in an absolute layer behind the scroll content
- Animates content in on mount (see Section 3)
- Accepts `transitionDirection` to coordinate directional slide transitions from the Wizard

### Screen migration
Every step screen that adopts `ScreenShell`:
1. Removes its `ScrollView`, inset calculation, nav row, and `StyleSheet.create` block
2. Renders only its content children (title, inputs, etc.)
3. `StyleSheet.create` replaced with NativeWind `className` on remaining structural elements

---

## 3. Animation Primitives

### File
`src/components/animation.tsx`

### `<FadeIn>`
Fades in (and optionally slides up by `Motion.slideDistance`) on mount. Primary primitive for onboarding content elements.

```tsx
<FadeIn delay={0}>
  <ThemedText type="subtitle">{step.title}</ThemedText>
</FadeIn>
<FadeIn delay={Motion.stagger}>
  <ThemedText>{step.subtitle}</ThemedText>
</FadeIn>
```

Props: `delay?: number`, `slide?: boolean` (default true), `children`.  
Implementation: Reanimated v4 `useSharedValue` + `withTiming` using `Motion.duration.base`.

### `<SlideUp>`
Stronger upward slide for nav elements or full-panel reveals. Same API as `FadeIn`.

### Screen transitions (Wizard)
`src/components/onboarding/wizard.tsx` tracks `direction: 'forward' | 'back'` alongside `stepIndex`. On step change:
- Outgoing screen: fade + slide out (direction-aware)
- Incoming screen: `ScreenShell` plays entrance animation via Reanimated shared value

No per-screen transition configuration. All screens get the same transition automatically.

All timing and spring values read from `Motion` — one place to tune the feel of the entire app.

---

## 4. NativeWind Migration

### Spacing mapping
`Spacing` constants retired. Replace call sites with Tailwind classes:

| Old | Value | Tailwind |
|---|---|---|
| `Spacing.half` | 2px | `0.5` |
| `Spacing.one` | 4px | `1` |
| `Spacing.two` | 8px | `2` |
| `Spacing.three` | 16px | `4` |
| `Spacing.four` | 24px | `6` |
| `Spacing.five` | 32px | `8` |
| `Spacing.six` | 64px | `16` |

### Color handling
Colors remain applied via inline `style` using `useTheme()`. They are runtime values (light/dark, CMS-overridable) so they cannot be static Tailwind classes. This is correct, not a gap.

### Adoption path
Spacing/StyleSheet migration happens step-by-step as each screen is migrated to `ScreenShell`. No separate migration pass.

### `@expo/ui` usage
- Nav buttons in `ScreenShell` → `@expo/ui` `Button`
- Quiz step select inputs → `@expo/ui` native picker components where they fit
- Prefer `@expo/ui` over custom `Pressable` implementations throughout

---

## 5. Sanity Color Tokens

### New Sanity document type: `brandTheme`
Fields mirror the existing `Colors` object in `constants/theme.ts`:

```
light: { text, background, backgroundElement, backgroundSelected, textSecondary }
dark:  { text, background, backgroundElement, backgroundSelected, textSecondary }
```

### Fetch
Fetched at app start alongside `appConfig` via a new `fetchBrandTheme()` function in `src/utils/sanity/api/brand-theme.ts`.

### `useTheme()` hook
Merges CMS colors over local `Colors` defaults. If the fetch fails or returns null, local defaults are used — no runtime breakage. Screens see no change in how they consume colors.

### No CSS variable machinery
Colors are consumed as a plain JS object via context. This is the existing pattern; Sanity just makes the values configurable.

---

## Data Flow

```
App start
  └─ fetch appConfig + brandTheme (Sanity)
       └─ ThemeProvider merges CMS colors over defaults
            └─ _layout gate: onboarding or tabs
                 └─ Wizard: tracks stepIndex + direction
                      └─ ScreenShell: insets, scroll, nav, entrance animation
                           └─ Step content: FadeIn wrappers, @expo/ui inputs
                                └─ useTheme() for colors, className for layout
```

---

## Out of Scope

- Sanity-driven spacing or motion values (possible future step, same pattern as colors)
- Per-screen custom transitions (all screens share the same transition)
- Re-skinning outside of onboarding (same system applies, but not migrated in this spec)
- Auth, payments, backend submission
