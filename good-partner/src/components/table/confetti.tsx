import { Canvas, Group, RoundedRect } from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { Families } from "@/theme";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { confettiAt, type MomentShape } from "./program-pose";

/** One piece: a rounded 8 × 14 (the lab's `.r1confetti i`). */
const PIECE = { w: 8, h: 14, r: 2 } as const;

/**
 * The program moment's confetti (`confetti-fall`, 2400 on `ease-fall`): one fall, started by the bonus landing,
 * in one Skia canvas over the box it is given; the caller unmounts it when the moment is at rest. `shape` carries
 * the count (54, or 27 at the device floor). Each piece wears one of the six dimension faces in their light
 * values, always: the night ground is the same in both themes, so what falls on it is too. Its fall, turn and
 * fade are functions of the moment's clock: no per-piece animation. Decoration: hidden from the screen reader,
 * takes no touches.
 */
export function Confetti({
  t,
  shape,
  dimensionIds,
}: {
  t: SharedValue<number>;
  shape: MomentShape;
  dimensionIds: readonly string[];
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const colors = Array.from({ length: 6 }, (_, i) => {
    const family = resolveDimension(dimensionIds[i % Math.max(1, dimensionIds.length)]).family;
    return Families[family].light.face;
  });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  };
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
    >
      {box.h > 0 ? (
        <Canvas style={{ flex: 1 }}>
          {Array.from({ length: shape.confetti.count }, (_, i) => (
            <Piece key={i} i={i} t={t} width={box.w} height={box.h} shape={shape} colors={colors} />
          ))}
        </Canvas>
      ) : null}
    </View>
  );
}

function Piece({
  i,
  t,
  width,
  height,
  shape,
  colors,
}: {
  i: number;
  t: SharedValue<number>;
  width: number;
  height: number;
  shape: MomentShape;
  colors: string[];
}) {
  const color = colors[confettiAt(0, i, height, shape, Motion.bezier.fall).hue] ?? colors[0];
  const transform = useDerivedValue(() => {
    const c = confettiAt(t.get(), i, height, shape, Motion.bezier.fall);
    return [
      { translateX: c.x * width + PIECE.w / 2 },
      { translateY: c.y + PIECE.h / 2 },
      { rotate: (c.rotate * Math.PI) / 180 },
    ];
  });
  const opacity = useDerivedValue(() => confettiAt(t.get(), i, height, shape, Motion.bezier.fall).opacity);
  return (
    <Group transform={transform} opacity={opacity}>
      <RoundedRect x={-PIECE.w / 2} y={-PIECE.h / 2} width={PIECE.w} height={PIECE.h} r={PIECE.r} color={color} />
    </Group>
  );
}
