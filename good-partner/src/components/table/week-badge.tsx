import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";

type WeekBadgeProps = {
  /** "W2". */
  label: string;
};

/** `.wkbadge`: a 64px mint disc on a 5px slab of its ledge. */
const SIZE = 64;
const SLAB = 5;

/**
 * The week badge: the week's name on a mint disc, filed beside "Week 2 kept"
 * when a week is kept. At rest; it drops in on `spring-bounce` in Task 25.
 * Decoration: the heading beside it says the same, so it is not spoken.
 */
export function WeekBadge({ label }: WeekBadgeProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: SIZE, height: SIZE + SLAB }}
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
    </View>
  );
}
