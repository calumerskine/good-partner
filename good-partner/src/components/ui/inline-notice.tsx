import Animated from "react-native-reanimated";
import { fadeAway, nudgeIn, settleLayout } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { Icon } from "./icon";

/**
 * `inline-notice`: something outside the user's control failed, said in place
 * above the control that will retry it. A danger outline and a warning glyph on
 * a card face; announced as an alert.
 *
 * Catalogue `inline-notice`: it rises 8px into place over `dur-base` and
 * leaves over `dur-fast` when the next attempt clears it; it moves on
 * `spring-settle` if something above it changes. No toast, no shake.
 */
export function InlineNotice({ message }: { message: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Animated.View
      entering={nudgeIn}
      exiting={fadeAway}
      layout={settleLayout}
      accessibilityRole="alert"
      className="flex-row items-center gap-[8px] rounded-[14px] border-[2px] border-danger bg-card px-[10px] py-[8px] dark:border-danger-dark dark:bg-card-dark"
    >
      <Icon name="warn" size={18} color={Colors[scheme].danger} />
      <ThemedText className="shrink text-[14px] leading-[20px] font-gabarito-medium text-danger dark:text-danger-dark">
        {message}
      </ThemedText>
    </Animated.View>
  );
}
