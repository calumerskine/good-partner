import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { useOnNavy } from "./navy";

export type EffortLevel = "easy" | "moderate" | "vulnerable";

const FILLED: Record<EffortLevel, number> = { easy: 1, moderate: 2, vulnerable: 3 };
/** The three bars rise 6, 9, 12. */
const BAR_HEIGHTS = [6, 9, 12] as const;

/**
 * Three rising bars filled to the level, then the word. Not colour-coded: the
 * shape carries the level (spec §6) — this replaces the coloured difficulty
 * badges. `label` is the CMS-supplied word and doubles as the accessible
 * label, so no string is invented here.
 */
export function EffortMeter({ level, label }: { level: EffortLevel; label: string }) {
  const onNavy = useOnNavy();
  const filled = FILLED[level];
  return (
    <View
      accessible
      accessibilityLabel={label}
      className="flex-row items-center gap-[6px]"
    >
      <View
        className="flex-row items-end gap-[2px]"
        style={{ height: 12 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {BAR_HEIGHTS.map((height, i) => (
          <View
            key={height}
            className={cn(
              "w-[4px] rounded-[2px]",
              i < filled
                ? onNavy
                  ? "bg-navy-ink dark:bg-navy-ink-dark"
                  : "bg-content dark:bg-content-dark"
                : onNavy
                  ? "bg-navy-track dark:bg-navy-track-dark"
                  : "bg-border-strong dark:bg-border-strong-dark",
            )}
            style={{ height }}
          />
        ))}
      </View>
      <ThemedText
        className={cn(
          "text-[13px] leading-[16px] font-gabarito-semi-bold",
          onNavy
            ? "text-navy-muted dark:text-navy-muted-dark"
            : "text-content-muted dark:text-content-muted-dark",
        )}
      >
        {label}
      </ThemedText>
    </View>
  );
}
