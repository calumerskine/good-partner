import { useEffect } from "react";
import { ActivityIndicator, Platform } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";

type SpinnerProps = {
  /** From the tokens (`Colors` / `Families`): `ActivityIndicator` takes no class. */
  color: string;
};

/** Drawn size, in points, on both platforms. */
const SIZE = 22;
const STROKE = 3;

/**
 * A loading spinner that reads the same on both platforms.
 *
 * iOS uses the system `ActivityIndicator`. Android's own one animates its arc
 * from nothing to three quarters of a circle and back, so for a good part of
 * every turn it is a dot or a dash 20 points wide, and that is all a held
 * loading button showed in a still. Android therefore draws a fixed
 * three-quarter arc and turns it, so it is an arc in every frame.
 */
export function Spinner({ color }: SpinnerProps) {
  if (Platform.OS !== "android") return <ActivityIndicator size="small" color={color} />;
  return <ArcSpinner color={color} />;
}

function ArcSpinner({ color }: SpinnerProps) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(
      withRepeat(
        withTiming(360, { duration: Motion.duration.spin, easing: Motion.easing.linear }),
        -1,
      ),
    );
    return () => cancelAnimation(turn);
  }, [turn]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.get()}deg` }],
  }));

  return (
    <Animated.View
      accessibilityRole="progressbar"
      style={[
        {
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          borderWidth: STROKE,
          borderColor: color,
          borderLeftColor: "transparent",
        },
        style,
      ]}
    />
  );
}
