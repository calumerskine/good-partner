import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { DimensionToken } from "./dimension-token";
import { Icon } from "./icon";
import { useOnNavy } from "./navy";

export type ScoreRow = { id: string; name: string; score: number; max: number };

type ScoreRowsProps = {
  rows: ScoreRow[];
  /** The dimensions to start with: a neutral wash, a heavier name and a star. */
  lowIds: string[];
  /** One spoken sentence per row. Required: the row is one element to a screen reader. */
  a11yLabel: (row: ScoreRow) => string;
};

/**
 * One row per dimension (`scoreRows`): token, name, a bar, the number. The bar
 * is drawn at its final length; its growth is a separate effect. A `lowIds`
 * row takes the start-here treatment: a neutral wash, a heavier name and a
 * star. The wash is faint, so the star and the weight carry it.
 */
export function ScoreRows({ rows, lowIds, a11yLabel }: ScoreRowsProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const onNavy = useOnNavy();
  const starColor = onNavy ? Colors[scheme].navyInk : Colors[scheme].accent;
  return (
    // The rows' own 8px padding is pulled back out, so a wash reaches past the
    // content edge and the content stays on it.
    <View className="-mx-[8px] gap-[4px]">
      {rows.map((row) => {
        const low = lowIds.includes(row.id);
        const { family } = resolveDimension(row.id);
        const fill = row.max > 0 ? Math.min(1, Math.max(0, row.score / row.max)) : 0;
        return (
          <View
            key={row.id}
            accessible
            accessibilityLabel={a11yLabel(row)}
            className={cn(
              "flex-row items-center gap-[10px] rounded-[14px] px-[8px] py-[6px]",
              low &&
                (onNavy
                  ? "bg-navy-2 dark:bg-navy-2-dark"
                  : "bg-canvas-subtle dark:bg-canvas-subtle-dark"),
            )}
          >
            <DimensionToken dimensionId={row.id} size={28} />
            <View className="w-[112px] flex-row items-center gap-[4px]">
              <ThemedText
                type="label"
                numberOfLines={1}
                className={cn("shrink", low && "font-gabarito-extra-bold")}
              >
                {row.name}
              </ThemedText>
              {low ? <Icon name="star" size={13} color={starColor} /> : null}
            </View>
            <View
              className={cn(
                "h-[12px] flex-1 overflow-hidden rounded-full",
                onNavy
                  ? "bg-navy-track dark:bg-navy-track-dark"
                  : "bg-track dark:bg-track-dark",
              )}
            >
              <View
                className={cn("h-full rounded-full", FAMILY[family].faceBg)}
                style={{ width: `${fill * 100}%` }}
              />
            </View>
            <ThemedText type="ledgerNumber" className="w-[28px] text-right">
              {row.score}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}
