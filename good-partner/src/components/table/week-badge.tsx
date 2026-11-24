import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { badgeAt } from "./week-pose";

type WeekBadgeProps = {
  /** "W2". */
  label: string;
  /** `celebrate-week`'s clock: the badge drops on `spring-bounce`. At rest without it. */
  t?: SharedValue<number>;
};

/** `.wkbadge`: a 64px mint disc on a 5px slab of its ledge. */
const SIZE = 64;
const SLAB = 5;

/**
 * The week badge: the week's name on a mint disc, filed beside "Week 2 kept"
 * when a week is kept. On the week's clock it drops in on `spring-bounce`
 * (scaling up from nothing; its label scales with the disc, it never turns).
 * Decoration: the heading beside it says the same, so it is not spoken.
 */
export function WeekBadge({ label, t }: WeekBadgeProps) {
  const style = useAnimatedStyle(() =>
    t ? { transform: [{ scale: badgeAt(t.get(), Motion.week, Motion.spring.bounce) }] } : {},
  );
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: SIZE, height: SIZE + SLAB }, style]}
    >
      <View
        className="absolute left-0 rounded-full bg-done-ledge dark:bg-done-ledge-dark"
        style={{ top: SLAB, width: SIZE, height: SIZE }}
      />
      <View
        className="items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark"
        style={{ width: SIZE, height: SIZE }}
      >
        <ThemedText
          allowFontScaling={false}
          className="text-[22px] leading-[26px] font-gabarito-black text-done-on dark:text-done-on-dark"
        >
          {label}
        </ThemedText>
      </View>
    </Animated.View>
  );
}
