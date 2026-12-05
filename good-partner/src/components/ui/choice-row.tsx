import { View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon } from "./icon";
import { Ledge } from "./ledge";

export type ChoiceRowProps = {
  label: string;
  /** Under the label, in meta. */
  sub?: string;
  /** On the right, before the chevron. */
  value?: string;
  /** `meta` (default): quiet. `strong`: a setting's value, 17/22 ExtraBold tabular ("9:00"). */
  valueTone?: "meta" | "strong";
  onPress(): void;
  accessibilityLabel?: string;
};

/**
 * A row that opens something (the lab's `choice` and `settingRowR1`): the
 * when and later-today sheets, the time and letter rows on Me. It presses, so
 * it is a piece: a soft neutral face, 64 high (52 with no `sub`), the label
 * and its line, the value, a chevron.
 */
export function ChoiceRow({ label, sub, value, valueTone = "meta", onPress, accessibilityLabel }: ChoiceRowProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Ledge
      tone="soft"
      family="neutral"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      faceClassName={cn("flex-row items-center gap-[10px] p-[14px]", sub ? "min-h-[64px]" : "min-h-[52px]")}
    >
      <View className="flex-1 gap-[4px]">
        <ThemedText type="label">{label}</ThemedText>
        {sub ? <ThemedText type="meta">{sub}</ThemedText> : null}
      </View>
      {value ? (
        valueTone === "strong" ? (
          <ThemedText className={objectType.settingValue}>{value}</ThemedText>
        ) : (
          <ThemedText type="meta">{value}</ThemedText>
        )
      ) : null}
      <Icon name="chev" size={18} color={Colors[scheme].contentMuted} />
    </Ledge>
  );
}
