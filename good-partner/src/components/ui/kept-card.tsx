import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { Card } from "./card";
import { Icon } from "./icon";

type KeptCardProps = {
  title: string;
  body: string;
};

/**
 * The done state (`keptCard`): a flat card with a 56px mint disc carrying a
 * check, a heading and a line of muted body. "Kept for today", "Program
 * complete".
 */
export function KeptCard({ title, body }: KeptCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Card className="flex-row items-center gap-[16px]">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-[56px] w-[56px] items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark"
      >
        <Icon name="check" size={28} color={Families.done[scheme].on} />
      </View>
      <View className="flex-1 gap-[4px]">
        <ThemedText type="heading">{title}</ThemedText>
        <ThemedText
          type="body"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {body}
        </ThemedText>
      </View>
    </Card>
  );
}
