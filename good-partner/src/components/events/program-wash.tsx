import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";

/**
 * The one deliberate break from the ink-on-paper restraint, and it is rare by
 * construction — a user sees this once per program, which is what earns it.
 *
 * Skia would do this too and would cost a whole canvas surface for the same
 * result. The far stop is the canvas rather than `transparent`, because
 * gradients to transparent fringe grey on iOS; this sits behind all content
 * with pointer events off, so being opaque costs nothing.
 */
export function ProgramWash() {
  const scheme = useColorScheme();
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    progress.value = reduceMotion
      ? 1
      : withTiming(1, {
          duration: Motion.duration.xslow,
          easing: Motion.easing.enter,
        });
  }, [reduceMotion, progress]);

  const style = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient
        colors={[c.accentSoft, c.canvas]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}
