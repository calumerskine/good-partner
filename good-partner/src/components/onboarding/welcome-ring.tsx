import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSnapOnTouch } from "@/components/animation";
import { DimensionToken } from "@/components/ui/dimension-token";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import type { DimensionId } from "@/types/domain";
import { ONB, ringPose } from "./motion";

/** Whether the ring has played in this process: it plays once, on the first Welcome shown. */
let ringPlayed = false;

/**
 * Welcome's ring (the lab's `welcomeRingR1`, §4.7): the six dimensions as
 * tokens on the six points of a hexagon, config order from the top, clockwise,
 * round the logo. On the first Welcome of the process the outline draws and the
 * tokens land in turn (`ringPose`), then it rests; nothing drifts. A touch-down
 * anywhere on Welcome lands it at once. Reduce Motion, or a later Welcome: at
 * rest from frame 0. No haptic.
 */
export function WelcomeRing({ dimensions, size, play }: { dimensions: DimensionId[]; size: number; play: boolean }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduced = useReduceMotion();
  const [animate] = useState(() => play && !reduced && !ringPlayed);
  // 0..1 over the whole cue table, linear: `ringPose` holds the curves.
  const p = useSharedValue(animate ? 0 : 1);
  useSnapOnTouch([p]);
  useEffect(() => {
    ringPlayed = true;
    if (animate) p.set(withTiming(1, { duration: ONB.ring.end, easing: Easing.linear }));
  }, [animate, p]);
  const outline = useDerivedValue(() => ringPose(p.get() * ONB.ring.end, false).outline);

  const token = ONB.welcome.token;
  const c = size / 2;
  const r = c - token / 2 - ONB.welcome.inset;
  const points = dimensions.slice(0, 6).map((_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
  });
  const b = Skia.PathBuilder.Make();
  points.forEach((pt, i) => (i === 0 ? b.moveTo(pt.x, pt.y) : b.lineTo(pt.x, pt.y)));
  b.close();
  const hexagon = b.detach();

  return (
    <View pointerEvents="none" style={{ position: "absolute", width: size, height: size }}>
      <Canvas style={{ position: "absolute", width: size, height: size }}>
        <Path
          path={hexagon}
          style="stroke"
          strokeWidth={2}
          strokeJoin="round"
          color={Colors[scheme].navyMuted}
          opacity={ONB.welcome.lineAlpha}
          start={0}
          end={outline}
        />
      </Canvas>
      {points.map((pt, i) => (
        <RingToken key={dimensions[i]} id={dimensions[i]} index={i} x={pt.x} y={pt.y} p={p} />
      ))}
    </View>
  );
}

function RingToken({ id, index, x, y, p }: { id: DimensionId; index: number; x: number; y: number; p: SharedValue<number> }) {
  const size = ONB.welcome.token;
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: ringPose(p.get() * ONB.ring.end, false).tokens[index] }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}>
      <DimensionToken dimensionId={id} size={size} />
    </Animated.View>
  );
}
