# Holographic Coin Screen — Design Spec
_Date: 2026-05-21_

## Overview

A modal full-screen overlay presenting an interactive holographic coin. The user can pan/drag the coin to tilt it in 3D; the holographic foil shader reacts to the tilt direction in real time using the coin's normal map for physically-based specular highlights.

---

## Assets

| File | Purpose |
|------|---------|
| `assets/images/coin-color.png` | Left half of original `coin.png` — coin photo, used as colour texture |
| `assets/images/coin-normal.png` | Right half of original `coin.png` — normal map, used for lighting |

Both are 362×337 px PNGs.

---

## Architecture

### Data flow

```
Pan gesture (TactileGestureProvider)
  → translationX / translationY  (SharedValue<number>)
  → isActive                     (SharedValue<boolean>)

translationX/Y
  → useTactileAnimation          → rotateX, rotateY, scale
                                 → Animated.View transform (3D tilt + press compression)

  → useDerivedValue (lightDir)   → HolographicCoin u_light_dir uniform
                                    (normalised [-1,1] vec2 matching tilt direction)
```

The `lightDir` SharedValue is the bridge between the physical gesture and the shader: when the user tilts the coin right, the specular highlight moves right because the light direction tracks the tilt.

---

## File structure

```
src/components/holographic-coin/
  use-tactile-animation.ts        animation engine — 3D tilt spring physics
  tactile-gesture-provider.tsx    interaction engine — pan gesture + velocity snap
  holographic-coin.tsx            graphics engine — Skia canvas + AGSL shader
  holographic-coin-screen.tsx     screen — wires all three engines, modal chrome
```

---

## Component designs

### `use-tactile-animation.ts`
Unchanged from provided spec. Accepts `translationX`, `translationY`, `isActive`, `layout`, and optional `AnimationConfig`. Returns an `Animated.StyleProp` with `perspective`, `rotateX`, `rotateY`, `scale` transforms driven by spring physics.

### `tactile-gesture-provider.tsx`
Unchanged from provided spec. Wraps children in a `GestureDetector` with a configured `Pan` gesture. Clamps drag to a circular bound (`MAX_DRAG_BOUND = 80`). On release, applies a velocity-dependent spring (wobble vs. snap-back).

### `holographic-coin.tsx` — updated

**Props:**
```ts
interface HolographicCoinProps {
  colorSrc: number;         // require('../assets/images/coin-color.png')
  normalSrc: number;        // require('../assets/images/coin-normal.png')
  width: number;
  height: number;
  lightDir: SharedValue<{ x: number; y: number }>; // replaces lightPos
  foilIntensity?: number;         // default 0.4
  specularHardness?: number;      // default 32.0
  rainbowFrequency?: number;      // default 2.5
}
```

**AGSL shader changes:**
- Add `uniform shader u_normal_texture` alongside existing `uniform shader u_texture` (renamed `u_color_texture`)
- Replace `u_light_pos` (vec2 pixel position) with `u_light_dir` (vec2 normalised direction)
- Specular calculation: decode normal map sample from `[0,1]` → `[-1,1]`, compute `dot(surface_normal, u_light_dir)` clamped to `[0,1]`, raise to `u_specular_hardness`
- Rainbow hue layer: replace `u_light_pos` offset with `u_light_dir` offset (same parallax intent, different uniform)
- Two `useImage` calls (one per asset); return `null` until both are loaded

**Skia tree:**
```
<Canvas>
  <Image image={colorImage} fit="contain">
    <Shader effect={runtimeEffect} uniforms={uniforms}>
      <ImageShader image={normalImage} fit="contain" />
    </Shader>
  </Image>
</Canvas>
```

The `<ImageShader>` child binds `normalImage` as `u_normal_texture` in the AGSL runtime effect.

### `holographic-coin-screen.tsx`

**Responsibilities:**
- Owns all shared values: `translationX`, `translationY`, `isActive`, `lightDir`
- Derives `lightDir` from `translationX/Y` via `useDerivedValue`:
  ```ts
  lightDir = {
    x: clamp(translationX / MAX_DRAG_BOUND, -1, 1),
    y: clamp(translationY / MAX_DRAG_BOUND, -1, 1),
  }
  ```
- Derives animated tilt style via `useTactileAnimation` (layout = coin size 280×280)
- Renders:
  1. `GestureHandlerRootView` (full screen)
  2. Dark radial gradient background (`expo-linear-gradient`, colours: `['#1a1a2e', '#0d0d1a']`)
  3. Dismiss button (top-right `×`, `onPress` → navigation dismiss)
  4. Centred `TactileGestureProvider` wrapping `Animated.View` wrapping `HolographicCoin` (280×280)

**Navigation**: exposed as a modal route at `src/app/coin-reveal.tsx` (Expo Router modal presentation). Accept an optional `onDismiss` prop for callback on close.

---

## Constraints & edge cases

- `runtimeEffect` (`Skia.RuntimeEffect.Make(...)`) is created at module level (outside component) — creation is expensive and the effect is immutable.
- Both images must be loaded before rendering; return `null` from `HolographicCoin` until both resolve.
- `GestureHandlerRootView` must wrap the entire modal to avoid gesture conflicts with the parent navigator.
- Reanimated v4 is in use — shared value syntax is `.value` (not `.get()`/`.set()`).
- `Shader` as child of `Image` in Skia v2 requires the image to be rendered with a `fit` prop; `ImageShader` children map to `uniform shader` declarations in AGSL order.

---

## Out of scope

- Flip animation (coin tails → heads)
- Sound effects on coin drop
- Persistence / collectibles system
- Web support (`@shopify/react-native-skia` is native-only)
