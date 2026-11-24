import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";

type StreakPieceProps = {
  count: number;
  /** "day streak". The piece reads as "4 day streak". */
  label: string;
};

/**
 * The streak (`streakPiece`): the two-shapes mark, the count and a label in a
 * pill. **Static** — no slab, it does not press. Nothing for a streak of
 * zero. It takes the width of its row, so place it in a row (`items-end`
 * beside the numeral), not a column that would stretch it. On navy the pill takes the `navy-2` face and a `navy-track` outline.
 */
export function StreakPiece({ count, label }: StreakPieceProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  if (count <= 0) return null;
  const ink = onNavy ? Colors[scheme].navyInk : Families.action[scheme].ink;
  // On navy the context already gives the navy ink.
  const inkText = onNavy ? undefined : FAMILY.action.inkText;
  return (
    <View accessible accessibilityLabel={`${count} ${label}`}>
      <Ledge
        family="action"
        tone="soft"
        radius="pill"
        onNavy={onNavy}
        fit
        faceClassName={
          onNavy
            ? "flex-row items-center gap-[6px] border-navy-track bg-navy-2 py-[8px] pl-[10px] pr-[14px] dark:border-navy-track-dark dark:bg-navy-2-dark"
            : "flex-row items-center gap-[6px] py-[8px] pl-[10px] pr-[14px]"
        }
      >
        <Icon name="pair" size={22} color={ink} />
        <ThemedText
          allowFontScaling={false}
          className={cn("text-[20px] leading-[20px] font-gabarito-black", inkText)}
        >
          {count}
        </ThemedText>
        <ThemedText
          allowFontScaling={false}
          className={cn("text-[14px] leading-[18px] font-gabarito-medium", inkText)}
        >
          {label}
        </ThemedText>
      </Ledge>
    </View>
  );
}
