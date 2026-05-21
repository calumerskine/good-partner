# Holographic Coin Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive holographic coin modal that responds to pan gestures with 3D tilt physics and a normal-map-driven Skia AGSL foil shader.

**Architecture:** Four focused files under `src/components/holographic-coin/`: animation engine (spring physics → Animated.View), interaction engine (pan gesture → shared values), graphics engine (Skia canvas + AGSL shader using two image textures), and screen component (wires all three + RN Modal chrome). The screen accepts `visible` / `onDismiss` props and can be dropped into any parent.

**Tech Stack:** `react-native-reanimated` v4, `react-native-gesture-handler` v2, `@shopify/react-native-skia` v2, `expo-linear-gradient`

---

## File map

| Action | Path                                                           | Responsibility                        |
| ------ | -------------------------------------------------------------- | ------------------------------------- |
| Create | `src/components/holographic-coin/use-tactile-animation.ts`     | Spring physics → 3D transform style   |
| Create | `src/components/holographic-coin/tactile-gesture-provider.tsx` | Pan gesture → shared value updates    |
| Create | `src/components/holographic-coin/holographic-coin.tsx`         | Skia canvas + AGSL foil shader        |
| Create | `src/components/holographic-coin/holographic-coin-screen.tsx`  | Modal chrome + shared value ownership |

---

## Task 1: Animation engine

**Files:**

- Create: `src/components/holographic-coin/use-tactile-animation.ts`

- [ ] **Step 1: Create the file**

```ts
// src/components/holographic-coin/use-tactile-animation.ts
import {
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

interface AnimationConfig {
  perspective?: number;
  maxRotationX?: number;
  maxRotationY?: number;
  compressionScale?: number;
  springConfigWobble?: { damping: number; stiffness: number; mass?: number };
  springConfigPress?: { damping: number; stiffness: number; mass?: number };
}

export const useTactileAnimation = (
  translationX: SharedValue<number>,
  translationY: SharedValue<number>,
  isActive: SharedValue<boolean>,
  layout: { width: number; height: number },
  config: AnimationConfig = {},
) => {
  const PERSPECTIVE = config.perspective ?? 400;
  const MAX_ROTATION_X = config.maxRotationX ?? 20;
  const MAX_ROTATION_Y = config.maxRotationY ?? 20;
  const COMPRESSION_SCALE = config.compressionScale ?? 0.95;
  const SPRING_CONFIG_WOBBLE = config.springConfigWobble ?? {
    damping: 12,
    stiffness: 100,
    mass: 1,
  };
  const SPRING_CONFIG_PRESS = config.springConfigPress ?? {
    damping: 20,
    stiffness: 180,
  };

  const halfWidth = layout.width / 2;
  const halfHeight = layout.height / 2;

  const rotateX = useDerivedValue(() => {
    if (!isActive.value) return withSpring(0, SPRING_CONFIG_WOBBLE);
    const normalizedY = Math.min(
      Math.max(translationY.value / halfHeight, -1),
      1,
    );
    return withSpring(-normalizedY * MAX_ROTATION_X, SPRING_CONFIG_PRESS);
  });

  const rotateY = useDerivedValue(() => {
    if (!isActive.value) return withSpring(0, SPRING_CONFIG_WOBBLE);
    const normalizedX = Math.min(
      Math.max(translationX.value / halfWidth, -1),
      1,
    );
    return withSpring(normalizedX * MAX_ROTATION_Y, SPRING_CONFIG_PRESS);
  });

  const scale = useDerivedValue(() => {
    const targetScale = isActive.value ? COMPRESSION_SCALE : 1;
    const currentConfig = isActive.value
      ? SPRING_CONFIG_PRESS
      : SPRING_CONFIG_WOBBLE;
    return withSpring(targetScale, currentConfig);
  });

  return useAnimatedStyle(() => ({
    transform: [
      { perspective: PERSPECTIVE },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value}deg` },
      { scale: scale.value },
    ],
  }));
};
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && npx tsc --noEmit 2>&1 | head -30
```

Expected: no errors for the new file (other pre-existing errors are acceptable).

- [ ] **Step 3: Commit**

```bash
git add src/components/holographic-coin/use-tactile-animation.ts
git commit -m "feat: add tactile animation engine for holographic coin"
```

---

## Task 2: Interaction engine

**Files:**

- Create: `src/components/holographic-coin/tactile-gesture-provider.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/components/holographic-coin/tactile-gesture-provider.tsx
import React from "react";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { withSpring, type SharedValue } from "react-native-reanimated";

interface InteractionProps {
  translationX: SharedValue<number>;
  translationY: SharedValue<number>;
  isActive: SharedValue<boolean>;
  children: React.ReactNode;
}

export const MAX_DRAG_BOUND = 80;

const HIT_SLOP = 15;
const VELOCITY_THRESHOLD = 2000;

export const TactileGestureProvider: React.FC<InteractionProps> = ({
  translationX,
  translationY,
  isActive,
  children,
}) => {
  const panGesture = Gesture.Pan()
    .runOnJS(false)
    .hitSlop(HIT_SLOP)
    .onBegin(() => {
      isActive.value = true;
    })
    .onStart((_event, context: any) => {
      context.startX = translationX.value;
      context.startY = translationY.value;
    })
    .onChange((event, context: any) => {
      const targetX = context.startX + event.translationX;
      const targetY = context.startY + event.translationY;
      const distance = Math.sqrt(targetX * targetX + targetY * targetY);
      if (distance > MAX_DRAG_BOUND) {
        const angle = Math.atan2(targetY, targetX);
        translationX.value = Math.cos(angle) * MAX_DRAG_BOUND;
        translationY.value = Math.sin(angle) * MAX_DRAG_BOUND;
      } else {
        translationX.value = targetX;
        translationY.value = targetY;
      }
    })
    .onFinalize((event) => {
      isActive.value = false;
      const velocityMagnitude = Math.sqrt(
        event.velocityX * event.velocityX + event.velocityY * event.velocityY,
      );
      const springConfig =
        velocityMagnitude > VELOCITY_THRESHOLD
          ? { damping: 5, stiffness: 300, mass: 0.5 }
          : { damping: 15, stiffness: 150, mass: 1 };
      translationX.value = withSpring(0, springConfig);
      translationY.value = withSpring(0, springConfig);
    });

  return <GestureDetector gesture={panGesture}>{children}</GestureDetector>;
};
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/holographic-coin/tactile-gesture-provider.tsx
git commit -m "feat: add tactile gesture provider for holographic coin"
```

---

## Task 3: Graphics engine

**Files:**

- Create: `src/components/holographic-coin/holographic-coin.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/components/holographic-coin/holographic-coin.tsx
import React from "react";
import {
  Canvas,
  Fill,
  ImageShader,
  Shader,
  Skia,
  useImage,
} from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

const HOLOGRAPHIC_AGSL = `
  uniform shader u_color_texture;
  uniform shader u_normal_texture;
  uniform vec2 u_light_dir;
  uniform float u_foil_intensity;
  uniform float u_specular_hardness;
  uniform float u_rainbow_frequency;

  vec3 hueToRgb(float hue) {
    vec3 c = fract(hue + vec3(1.0, 0.667, 0.333));
    return clamp(abs(c * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  }

  half4 main(vec2 fragCoord) {
    vec4 baseColor = u_color_texture.eval(fragCoord);
    if (baseColor.a == 0.0) return vec4(0.0);

    // Decode normal map RGB [0,1] -> [-1,1] surface normals
    vec4 normalSample = u_normal_texture.eval(fragCoord);
    vec3 surfaceNormal = normalize(normalSample.rgb * 2.0 - 1.0);

    // 3D light direction from 2D tilt; z=1 keeps base highlight forward-facing
    vec3 lightDir3 = normalize(vec3(u_light_dir.x, -u_light_dir.y, 1.0));

    // Blinn-Phong specular driven by normal map surface topology
    float specular = pow(max(dot(surfaceNormal, lightDir3), 0.0), u_specular_hardness);

    // Rainbow hue with parallax offset matching tilt direction
    float hue = fract(
      (fragCoord.x + fragCoord.y) * 0.001 * u_rainbow_frequency
      - u_light_dir.x * 0.5
    );
    vec3 spectralColor = hueToRgb(hue);

    // Combine foil overlay
    vec3 foilOverlay = (spectralColor * u_foil_intensity) + vec3(specular);

    // Screen blend: 1 - (1-base)*(1-blend)
    vec3 blendedRgb = 1.0 - (1.0 - baseColor.rgb) * (1.0 - foilOverlay);

    return half4(blendedRgb * baseColor.a, baseColor.a);
  }
`;

// Created once at module level — RuntimeEffect creation is expensive
const runtimeEffect = Skia.RuntimeEffect.Make(HOLOGRAPHIC_AGSL);

interface HolographicCoinProps {
  colorSrc: number;
  normalSrc: number;
  width: number;
  height: number;
  lightDir: SharedValue<{ x: number; y: number }>;
  foilIntensity?: number;
  specularHardness?: number;
  rainbowFrequency?: number;
}

export const HolographicCoin: React.FC<HolographicCoinProps> = ({
  colorSrc,
  normalSrc,
  width,
  height,
  lightDir,
  foilIntensity = 0.4,
  specularHardness = 32.0,
  rainbowFrequency = 2.5,
}) => {
  const colorImage = useImage(colorSrc);
  const normalImage = useImage(normalSrc);

  const uniforms = useDerivedValue(() => ({
    u_light_dir: [lightDir.value.x, lightDir.value.y],
    u_foil_intensity: foilIntensity,
    u_specular_hardness: specularHardness,
    u_rainbow_frequency: rainbowFrequency,
  }));

  if (!colorImage || !normalImage || !runtimeEffect) return null;

  return (
    <Canvas style={{ width, height }}>
      <Fill>
        <Shader effect={runtimeEffect} uniforms={uniforms}>
          {/* Children bind to uniform shader declarations in AGSL order */}
          <ImageShader
            image={colorImage}
            fit="contain"
            x={0}
            y={0}
            width={width}
            height={height}
          />
          <ImageShader
            image={normalImage}
            fit="contain"
            x={0}
            y={0}
            width={width}
            height={height}
          />
        </Shader>
      </Fill>
    </Canvas>
  );
};
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/holographic-coin/holographic-coin.tsx
git commit -m "feat: add Skia graphics engine with normal-map AGSL shader"
```

---

## Task 4: Screen component

**Files:**

- Create: `src/components/holographic-coin/holographic-coin-screen.tsx`

- [ ] **Step 1: Create the file**

```tsx
// src/components/holographic-coin/holographic-coin-screen.tsx
import React from "react";
import { Modal, View, StyleSheet, Pressable, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useSharedValue, useDerivedValue } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LinearGradient } from "expo-linear-gradient";

import { useTactileAnimation } from "./use-tactile-animation";
import {
  TactileGestureProvider,
  MAX_DRAG_BOUND,
} from "./tactile-gesture-provider";
import { HolographicCoin } from "./holographic-coin";

const COIN_SIZE = 280;

interface HolographicCoinScreenProps {
  visible: boolean;
  onDismiss: () => void;
}

export const HolographicCoinScreen: React.FC<HolographicCoinScreenProps> = ({
  visible,
  onDismiss,
}) => {
  const translationX = useSharedValue(0);
  const translationY = useSharedValue(0);
  const isActive = useSharedValue(false);

  // Normalise pan translation [-MAX_DRAG_BOUND, MAX_DRAG_BOUND] → [-1, 1]
  // so the shader light direction tracks the tilt direction
  const lightDir = useDerivedValue(() => ({
    x: Math.min(Math.max(translationX.value / MAX_DRAG_BOUND, -1), 1),
    y: Math.min(Math.max(translationY.value / MAX_DRAG_BOUND, -1), 1),
  }));

  const animatedStyle = useTactileAnimation(
    translationX,
    translationY,
    isActive,
    { width: COIN_SIZE, height: COIN_SIZE },
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <GestureHandlerRootView style={styles.root}>
        <LinearGradient colors={["#1a1a2e", "#0d0d1a"]} style={styles.gradient}>
          <Pressable
            style={styles.dismissButton}
            onPress={onDismiss}
            hitSlop={12}
          >
            <Text style={styles.dismissText}>×</Text>
          </Pressable>

          <View style={styles.coinContainer}>
            <TactileGestureProvider
              translationX={translationX}
              translationY={translationY}
              isActive={isActive}
            >
              <Animated.View style={animatedStyle}>
                <HolographicCoin
                  colorSrc={require("@/assets/images/coin-color.png")}
                  normalSrc={require("@/assets/images/coin-normal.png")}
                  width={COIN_SIZE}
                  height={COIN_SIZE}
                  lightDir={lightDir}
                />
              </Animated.View>
            </TactileGestureProvider>
          </View>
        </LinearGradient>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  dismissButton: {
    position: "absolute",
    top: 56,
    right: 24,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  dismissText: {
    color: "#fff",
    fontSize: 22,
    lineHeight: 26,
  },
  coinContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
});
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/holographic-coin/holographic-coin-screen.tsx
git commit -m "feat: add holographic coin screen modal"
```

---

## Task 5: Wire up a trigger for visual verification

The screen needs a caller to test it. Add a temporary trigger button to the profile screen so it can be opened during verification, then remove it.

**Files:**

- Modify: `src/app/profile.tsx`

- [ ] **Step 1: Read the current profile screen**

```bash
cat src/app/profile.tsx
```

- [ ] **Step 2: Add a trigger button**

At the top of the file add:

```tsx
import { useState } from "react";
import { HolographicCoinScreen } from "@/components/holographic-coin/holographic-coin-screen";
```

Inside the component, before the return:

```tsx
const [coinVisible, setCoinVisible] = useState(false);
```

Somewhere visible in the JSX:

```tsx
<HolographicCoinScreen visible={coinVisible} onDismiss={() => setCoinVisible(false)} />
<Pressable onPress={() => setCoinVisible(true)} style={{ padding: 16 }}>
  <Text>Open Coin</Text>
</Pressable>
```

(Exact placement depends on the file's existing structure — add it so it's reachable on screen.)

- [ ] **Step 3: Type-check**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: no new errors.

---

## Task 6: Visual verification

- [ ] **Step 1: Start the dev server**

```bash
npx expo start
```

- [ ] **Step 2: Open on device/simulator and navigate to Profile tab**

Press the "Open Coin" button.

**Expected behaviour:**

- Dark gradient overlay fills the screen
- The coin appears centred, rendered with rainbow foil shimmer
- Dragging the coin tilts it in 3D; specular highlight moves with the tilt direction
- Releasing with low velocity: coin snaps back smoothly
- Releasing with a fast flick: coin wobbles/oscillates before settling
- The `×` button dismisses the modal

- [ ] **Step 3: If the shader fails to compile (blank/null canvas)**

Check the Metro console for a `RuntimeEffect.Make returned null` warning. This means the AGSL has a syntax error. Common fixes:

- Ensure `uniform shader` declarations come before other uniforms
- Check `half4 main(vec2 fragCoord)` is the entry point (not `vec4`)
- Try simplifying the shader to just `return u_color_texture.eval(fragCoord);` to isolate the issue

- [ ] **Step 4: If ImageShader children don't bind (wrong colours / no normal response)**

In Skia v2, `<ImageShader>` as a `<Shader>` child binds in declaration order. Verify the import: `import { ImageShader } from '@shopify/react-native-skia'`. If `ImageShader` is not exported from v2, use `Skia.Image.MakeShader` imperatively and pass the resulting shader object as a uniform instead:

```tsx
// Alternative if ImageShader child binding doesn't work
const colorShader = useDerivedValue(() =>
  colorImage
    ? colorImage.makeShaderOptions(
        TileMode.Clamp,
        TileMode.Clamp,
        FilterMode.Linear,
        MipmapMode.None,
      )
    : null,
);
// Then pass as uniform: u_color_texture: colorShader.value
```

- [ ] **Step 5: Remove the temporary trigger**

Revert the changes to `src/app/profile.tsx`:

```bash
git checkout src/app/profile.tsx
```

- [ ] **Step 6: Final commit**

```bash
git add src/components/holographic-coin/
git commit -m "feat: holographic coin screen — interactive normal-map foil effect"
```
