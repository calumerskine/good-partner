import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";

type QuizBarProps = {
  /** 0 to 1. The caller moves it; the bar only draws it. */
  progress: SharedValue<number>;
  /** The quiz is over (the results card is being drawn): the bar fades and
   *  lifts away, keeping its room in the row (`table.barLeave`). */
  leaving?: boolean;
};

const HEIGHT = 12;
/** The lit top edge of the fill, as on a piece. */
const LIT = 3;

/**
 * The quiz's progress (`quizTop`): a 12px chunky bar beside the back icon. The
 * fill is lavender with a lit top edge. Decoration for a screen reader: the
 * step counter beside it says where the user is.
 *
 * `progress-spring` is the caller's (`wizard.tsx`): the value springs on
 * `spring.settle` to each step's share, clamped on the way back. The bar
 * animates `width`, so the rounded caps never distort, and clamps at 100% so
 * the spring's 3% overshoot never runs past the end.
 */
export function QuizBar({ progress, leaving = false }: QuizBarProps) {
  const reduceMotion = useReduceMotion();
  const gone = useSharedValue(leaving ? 1 : 0);
  useEffect(() => {
    if (!leaving) {
      gone.set(0);
      return;
    }
    const L = Motion.table.barLeave;
    gone.set(
      reduceMotion
        ? withTiming(1, { duration: Motion.duration.fast })
        : withDelay(L.at, withTiming(1, { duration: L.ms, easing: Motion.easing.in })),
    );
  }, [leaving, reduceMotion, gone]);
  const leaveStyle = useAnimatedStyle(() => ({
    opacity: 1 - gone.get(),
    transform: [{ translateY: -Motion.table.barLeave.lift * gone.get() }],
  }));
  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.min(1, Math.max(0, progress.get())) * 100}%`,
  }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-1 overflow-hidden rounded-full bg-track dark:bg-track-dark"
      style={[{ height: HEIGHT }, leaveStyle]}
    >
      <Animated.View
        className="rounded-full bg-action-face dark:bg-action-face-dark"
        style={[{ height: HEIGHT }, fillStyle]}
      >
        <View
          pointerEvents="none"
          className="border-lit dark:border-lit-dark"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderTopWidth: LIT,
            borderRadius: HEIGHT / 2,
          }}
        />
      </Animated.View>
    </Animated.View>
  );
}
