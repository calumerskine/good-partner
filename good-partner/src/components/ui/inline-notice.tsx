import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { Icon } from "./icon";

/**
 * `inline-notice`: something outside the user's control failed, said in place
 * above the control that will retry it. A danger outline and a warning glyph on
 * a card face; announced as an alert. It never moves the rest of the screen.
 */
export function InlineNotice({ message }: { message: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-center gap-[8px] rounded-[14px] border-[2px] border-danger bg-card px-[10px] py-[8px] dark:border-danger-dark dark:bg-card-dark"
    >
      <Icon name="warn" size={18} color={Colors[scheme].danger} />
      <ThemedText className="shrink text-[14px] leading-[20px] font-gabarito-medium text-danger dark:text-danger-dark">
        {message}
      </ThemedText>
    </View>
  );
}
