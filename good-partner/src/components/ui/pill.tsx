import { Pressable, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { cn } from "@/utils/cn";
import { haptics } from "@/utils/haptics";
import { ThemedText } from "../themed-text";

type PillProps = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  /** Makes the pill tappable. Omit for a plain badge. */
  onPress?: () => void;
  selected?: boolean;
  className?: string;
  textClassName?: string;
};

const base =
  "flex-row items-center gap-1.5 rounded-pill px-3.5 py-2 border border-border dark:border-border-dark";

export function Pill({
  children,
  icon,
  onPress,
  selected = false,
  className,
  textClassName,
}: PillProps) {
  const content = (
    <>
      {icon}
      <ThemedText
        type="labelSans"
        className={cn(
          "text-content-muted dark:text-content-muted-dark",
          // Tracks the ink fill, which inverts between schemes.
          selected && "text-canvas dark:text-canvas-dark",
          textClassName,
        )}
      >
        {children}
      </ThemedText>
    </>
  );

  const classes = cn(
    base,
    selected &&
      "bg-primary dark:bg-primary-dark border-primary dark:border-primary-dark",
    className,
  );

  if (!onPress) return <View className={classes}>{content}</View>;

  return <PressablePill classes={classes} onPress={onPress} selected={selected}>{content}</PressablePill>;
}

function PressablePill({
  classes,
  onPress,
  selected,
  children,
}: {
  classes: string;
  onPress: () => void;
  selected: boolean;
  children: React.ReactNode;
}) {
  const press = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.04 }],
  }));
  // Not wrapped in useCallback: passing `press` as a dependency makes the
  // React Compiler treat it as frozen, and a shared value exists to be written.
  const setPressed = (to: number, duration: number) => {
    press.value = withTiming(to, { duration, easing: Motion.easing.standard });
  };

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={() => {
          haptics.select();
          onPress();
        }}
        onPressIn={() => setPressed(1, Motion.duration.fast)}
        onPressOut={() => setPressed(0, Motion.duration.base)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        className={cn(classes, "active:opacity-70")}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
