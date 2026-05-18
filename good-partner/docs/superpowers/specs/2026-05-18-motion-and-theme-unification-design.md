# Motion Extensions & Theme Unification Design

**Date:** 2026-05-18  
**Status:** Approved

## Overview

Two related design-system improvements:

1. **Motion extensions** — richer props on animation primitives, extended Motion constants, out-transition support via `visible` prop
2. **Theme unification** — consolidate three separate color systems (CSS vars in `global.css`, JS `Colors` in `constants/theme.ts`, Sanity `ThemeContext`) into a single CSS-variable pipeline driven by `global.css`, with Sanity runtime overrides applied via NativeWind's `vars()`

---

## 1. Motion Extensions

### 1.1 Extended `Motion` Constants

`src/constants/motion.ts` gains easing presets, additional stagger values, and a named distance scale:

```ts
import { Easing } from 'react-native-reanimated'

export const Motion = {
  duration: { fast: 150, base: 250, slow: 400, xslow: 600 },
  easing: {
    standard: Easing.out(Easing.cubic),
    enter:    Easing.out(Easing.exp),
    exit:     Easing.in(Easing.cubic),
  },
  spring:  { damping: 20, stiffness: 180 },
  stagger: { tight: 50, base: 80, loose: 130 },
  distance: { sm: 8, base: 12, lg: 40 },
} as const
```

Previous `Motion.stagger` (number) becomes `Motion.stagger.base`. Previous `Motion.slideDistance` and `Motion.slideDistanceLarge` become `Motion.distance.base` and `Motion.distance.lg` respectively. All existing call sites are updated.

### 1.2 Extended Animation Component Props

Both `FadeIn` and `SlideUp` accept the same extended prop shape:

```ts
type AnimProps = {
  children:  React.ReactNode
  delay?:    number           // ms, default 0
  duration?: number           // override Motion.duration.base / .slow
  distance?: number           // override Motion.distance.base / .lg
  easing?:   EasingFunction   // override Motion.easing.enter
  slide?:    boolean          // FadeIn only — whether to translate, default true
  visible?:  boolean          // default true
}
```

All overrides are optional; defaults remain unchanged so existing call sites require no changes.

### 1.3 Out-Transition via `visible`

When `visible` is `true` (default), the element animates in as now. When `visible` flips to `false`, it animates out:

- Opacity: `withTiming(0, { duration, easing: Motion.easing.exit })`
- Translation: reverses direction (slides back the way it came)
- The host component remains mounted throughout; the caller controls mounting

This enables stagger-out patterns by offsetting when `visible` is set to `false` per-item (e.g. `visible={activeIndex !== index}`).

**Implementation note:** `useEffect` watches `[visible, delay, duration, easing]`. On visible→true it runs the enter sequence; on visible→false it runs the exit sequence without delay (exits are typically immediate).

---

## 2. Theme Unification

### 2.1 Architecture

**Before:** Three disconnected color sources:
- `global.css @theme` — partial static CSS vars (only `--color-primary`, `--color-background`)
- `constants/theme.ts Colors` — full light/dark palette as a JS object, used by `useTheme()` for inline styles
- `ThemeContext` — runtime Sanity overrides layered on top of `Colors`

**After:** Single pipeline:
```
global.css @theme  →  NativeWind className  →  components
         ↑
  Sanity vars() override at root View (runtime, per color scheme)
```

### 2.2 `global.css` Color Token Definitions

All semantic color tokens defined in `@theme` with light defaults; dark overrides in a `@media (prefers-color-scheme: dark)` `@theme` block:

```css
@theme {
  --color-text:            #000000;
  --color-bg:              #ffffff;
  --color-bg-element:      #F0F0F3;
  --color-bg-selected:     #E0E1E6;
  --color-text-secondary:  #60646C;
  --color-primary:         oklch(56% 0.021 213.5);
}

@media (prefers-color-scheme: dark) {
  @theme {
    --color-text:            #ffffff;
    --color-bg:              #000000;
    --color-bg-element:      #212225;
    --color-bg-selected:     #2E3135;
    --color-text-secondary:  #B0B4BA;
  }
}
```

### 2.3 `constants/theme.ts` — `Colors` Replaced by `ColorVars`

The `Colors` JS object is removed. A `ColorVars` constant provides CSS variable references for the rare cases where inline styles are required (third-party components, complex style calculations):

```ts
export const ColorVars = {
  text:           'var(--color-text)',
  bg:             'var(--color-bg)',
  bgElement:      'var(--color-bg-element)',
  bgSelected:     'var(--color-bg-selected)',
  textSecondary:  'var(--color-text-secondary)',
  primary:        'var(--color-primary)',
} as const
```

`Fonts`, `BottomTabInset`, and `MaxContentWidth` remain unchanged.

### 2.4 Sanity Runtime Overrides via `vars()`

`ThemeContext` and `mergeBrandTheme` are removed. Overrides are applied directly in `_layout.tsx` via NativeWind's `vars()`:

```tsx
import { vars } from 'nativewind'

function brandVarsFromPalette(palette: BrandThemeColors | undefined) {
  if (!palette) return {}
  const map: Record<string, string> = {
    text:           '--color-text',
    background:     '--color-bg',
    backgroundElement: '--color-bg-element',
    backgroundSelected: '--color-bg-selected',
    textSecondary:  '--color-text-secondary',
  }
  const resolved: Record<string, string> = {}
  for (const [key, cssVar] of Object.entries(map)) {
    const val = (palette as Record<string, string | undefined>)[key]
    if (val) resolved[cssVar] = val
  }
  return vars(resolved)
}
```

In `AppShell`, a root `<View>` wraps the app and applies the scheme-appropriate override:

```tsx
const scheme = useColorScheme()
const palette = scheme === 'dark' ? brandTheme?.dark : brandTheme?.light
const brandVars = brandVarsFromPalette(palette)

return (
  <View style={[{ flex: 1 }, brandVars]}>
    {/* Wizard or AppTabs */}
  </View>
)
```

NativeWind propagates CSS variable overrides through the component tree — all `className` usages of `text-[--color-text]` etc. automatically pick up the Sanity values.

### 2.5 Component Migration

All components currently using `useTheme()` for color inline styles are migrated to `className`. The `useTheme()` hook and `ThemeContext` are deleted.

Mapping:
| `useTheme()` key    | `className` equivalent           |
|---------------------|----------------------------------|
| `theme.text`        | `text-[--color-text]`            |
| `theme.background`  | `bg-[--color-bg]`                |
| `theme.backgroundElement` | `bg-[--color-bg-element]`  |
| `theme.backgroundSelected` | `bg-[--color-bg-selected]` |
| `theme.textSecondary` | `text-[--color-text-secondary]` |

### 2.6 Files Affected

**Modified:**
- `src/global.css` — full color token set with dark media query
- `src/constants/theme.ts` — `Colors` → `ColorVars`, remove `ThemeColor` type
- `src/app/_layout.tsx` — remove `ThemeContext.Provider`, add root `<View style={brandVars}>`
- All components using `useTheme()` — migrate to `className`

**Deleted:**
- `src/contexts/theme-context.tsx`
- `src/hooks/use-theme.ts`

**Unchanged:**
- `src/utils/sanity/types/brand-theme.ts`
- `src/utils/sanity/queries/brand-theme.ts`
- `src/utils/sanity/api/brand-theme.ts`

---

## Out of Scope

- Migrating spacing, typography, or radius tokens to CSS vars (separate effort)
- Adding new Sanity brand token fields beyond the existing five colors
- Skia / canvas theming integration
