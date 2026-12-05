import { Pressable, Text } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { haptics } from "@/utils/haptics";

/**
 * Tomorrow, as one line (`nextLineR1`, 07 §4.10 item 5): when the next action arrives, centred, the time in the accent
 * and underlined. The whole line is one button, at least 44 pt tall, that opens the morning time.
 */
export function NextLine({
  template,
  time,
  label,
  onPress,
}: {
  /** "Next · tomorrow at {time}". */
  template: string;
  time: string;
  label: string;
  onPress(): void;
}) {
  const [before, after = ""] = template.split("{time}");
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-[44px] items-center justify-center"
    >
      <ThemedText
        type="meta"
        className="text-center text-content-muted dark:text-content-muted-dark"
      >
        {before}
        <Text className="text-accent underline dark:text-accent-dark">
          {time}
        </Text>
        {after}
      </ThemedText>
    </Pressable>
  );
}
