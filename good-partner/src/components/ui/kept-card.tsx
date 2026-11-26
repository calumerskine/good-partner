import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { Button } from "./button";
import { Card } from "./card";
import { Icon } from "./icon";

type KeptCardProps = {
  title: string;
  body: string;
  /** A text button under the body: "Add a line", or "Your line" once one exists. */
  line?: {
    label: string;
    onPress: () => void;
    /** Today is busy (spec §6): the press does nothing. */
    disabled: boolean;
  };
};

/**
 * The done state (`keptCard`): a flat card with a 56px mint disc carrying a
 * check, a heading and a line of muted body. "Kept for today", "Program
 * complete". The done state adds a text button under the body that opens the
 * day's line in the kept-day sheet (spec §6.4).
 */
export function KeptCard({ title, body, line }: KeptCardProps) {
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
        {body ? (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {body}
          </ThemedText>
        ) : null}
        {line ? (
          <Button
            variant="text"
            intent="neutral"
            disabled={line.disabled}
            onPress={line.onPress}
            className="w-auto self-start px-0"
          >
            {line.label}
          </Button>
        ) : null}
      </View>
    </Card>
  );
}
