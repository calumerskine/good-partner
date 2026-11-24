import { Canvas, Group, RoundedRect } from "@shopify/react-native-skia";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { confettiAt } from "./program-pose";

const P = Motion.program;
const C = P.confetti;

/**
 * `celebrate-program`'s confetti (`dur-fall` 2400 on `ease-fall`): falls once,
 * in one Skia canvas, then the caller unmounts it. `Motion.program.confetti.count`
 * is the reference's 54, or 27 at the device floor. Each piece is a rounded
 * 8 × 14 in a dimension's face colour, its fall, turn and fade a function of
 * the finale's clock — no per-piece animation, nothing recorded per frame.
 * Decoration: hidden from the screen reader, takes no touches.
 */
export function Confetti({ t, dimensionIds }: { t: SharedValue<number>; dimensionIds: readonly string[] }) {
  const { width, height } = useWindowDimensions();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const colors = Array.from({ length: 6 }, (_, i) => {
    const family = resolveDimension(dimensionIds[i % Math.max(1, dimensionIds.length)]).family;
    return Families[family][scheme].face;
  });
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Canvas style={{ flex: 1 }}>
        {Array.from({ length: C.count }, (_, i) => (
          <Piece key={i} i={i} t={t} width={width} height={height} colors={colors} />
        ))}
      </Canvas>
    </View>
  );
}

function Piece({
  i,
  t,
  width,
  height,
  colors,
}: {
  i: number;
  t: SharedValue<number>;
  width: number;
  height: number;
  colors: string[];
}) {
  const color = colors[confettiAt(0, i, height, P, Motion.bezier.fall).hue] ?? colors[0];
  const transform = useDerivedValue(() => {
    const c = confettiAt(t.get(), i, height, P, Motion.bezier.fall);
    return [
      { translateX: c.x * width + C.w / 2 },
      { translateY: c.y + C.h / 2 },
      { rotate: (c.rotate * Math.PI) / 180 },
    ];
  });
  const opacity = useDerivedValue(() => confettiAt(t.get(), i, height, P, Motion.bezier.fall).opacity);
  return (
    <Group transform={transform} opacity={opacity}>
      <RoundedRect x={-C.w / 2} y={-C.h / 2} width={C.w} height={C.h} r={C.r} color={color} />
    </Group>
  );
}
