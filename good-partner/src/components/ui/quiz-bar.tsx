import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

type QuizBarProps = {
  /** 0 to 1. The caller moves it; the bar only draws it. */
  progress: SharedValue<number>;
};

const HEIGHT = 12;
/** The lit top edge of the fill, as on a piece. */
const LIT = 3;

/**
 * The quiz's progress (`quizTop`): a 12px chunky bar beside the back icon. The
 * fill is lavender with a lit top edge. Decoration for a screen reader: the
 * step counter beside it says where the user is.
 */
export function QuizBar({ progress }: QuizBarProps) {
  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.min(1, Math.max(0, progress.get())) * 100}%`,
  }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-1 overflow-hidden rounded-full bg-track dark:bg-track-dark"
      style={{ height: HEIGHT }}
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
    </View>
  );
}
