import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";

/**
 * The next stage behind the paywall (`lockedCardR1`, 07 §4.11): readable, not openable. A flat card with a lock
 * disc, the stage's title and intent, and one button. No swap, no Not today, no One more today.
 */
export function LockedCard({
  title,
  intent,
  cta,
  onPress,
}: {
  title: string;
  intent: string;
  cta: string;
  onPress(): void;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="gap-[16px] rounded-[20px] border-[2px] border-card-ledge bg-card p-[18px] dark:border-card-ledge-dark dark:bg-card-dark">
      <View
        className="h-[44px] w-[44px] items-center justify-center rounded-full bg-canvas-subtle dark:bg-canvas-subtle-dark"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon name="lock" size={22} color={Colors[scheme].contentMuted} />
      </View>
      <View className="gap-[4px]">
        <ThemedText type="subhead">{title}</ThemedText>
        <ThemedText
          type="body"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {intent}
        </ThemedText>
      </View>
      <Button onPress={onPress} intent="primary">
        {cta}
      </Button>
    </View>
  );
}
