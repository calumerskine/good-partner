import { BlurMask, Canvas, Circle } from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Colors, Families } from "@/theme";

/** The three blooms (`.w-glow .wglow.a/b/c` in `ledge.css`) at their rest pose: offset, radius, alpha, colour. */
const BLOOMS = [
  { r: 115, at: [-50, -30], alpha: 0.55, color: Families.action.light.face },
  { r: 85, at: [60, 20], alpha: 0.55, color: Colors.light.navyMuted },
  { r: 70, at: [10, 80], alpha: 0.35, color: Families.presence.light.face },
] as const;
/** The blooms' blur (`filter: blur(46px)`). */
const BLUR = 46;
/** Room round the art's box for the blooms to spread into. */
const PAD = 160;

/**
 * The glow behind Welcome's logo: three soft blooms, lavender, periwinkle and
 * presence, as a still Skia drawing. Nothing loops (D §7), so it is the same
 * under Reduce Motion. It fills its parent with room to spread past it. Ported
 * from `master`'s `WelcomeGlow` without its clock.
 */
export function WelcomeGlow() {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: -PAD, right: -PAD, top: -PAD, bottom: -PAD }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (box?.w !== width || box?.h !== height) setBox({ w: width, h: height });
      }}
    >
      {box ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {BLOOMS.map((b) => (
            <Circle key={b.r} cx={box.w / 2 + b.at[0]} cy={box.h / 2 + b.at[1]} r={b.r} color={b.color} opacity={b.alpha}>
              <BlurMask blur={BLUR} style="normal" />
            </Circle>
          ))}
        </Canvas>
      ) : null}
    </View>
  );
}
