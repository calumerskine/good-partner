import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { useOnNavy } from "./navy";

export type EffortLevel = "easy" | "moderate" | "vulnerable";

const FILLED: Record<EffortLevel, number> = { easy: 1, moderate: 2, vulnerable: 3 };
/** The three bars rise 6, 9, 12. */
const BAR_HEIGHTS = [6, 9, 12] as const;

/** Which ground the bars stand on: the navy card front, the paper page, or a
 *  periwinkle card back (`CardBack`: tomorrow's card), in the back's ink.
 *  Complete literals, so Tailwind can read each class. */
export type EffortTone = "navy" | "paper" | "back";

const LIT: Record<EffortTone, string> = {
  navy: "bg-navy-ink dark:bg-navy-ink-dark",
  paper: "bg-content dark:bg-content-dark",
  back: "bg-action-ink dark:bg-action-ink-dark",
};
const UNLIT: Record<EffortTone, string> = {
  navy: "bg-navy-track dark:bg-navy-track-dark",
  paper: "bg-border-strong dark:bg-border-strong-dark",
  back: "bg-action-soft-ledge dark:bg-action-soft-ledge-dark",
};

/**
 * The three rising bars alone, filled to `filled` (1-3). Decorative: whoever
 * draws them says the level in words.
 */
export function EffortBars({ filled, tone }: { filled: number; tone: EffortTone }) {
  return (
    <View
      className="flex-row items-end gap-[2px]"
      style={{ height: 12 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {BAR_HEIGHTS.map((height, i) => (
        <View
          key={height}
          className={cn("w-[4px] rounded-[2px]", i < filled ? LIT[tone] : UNLIT[tone])}
          style={{ height }}
        />
      ))}
    </View>
  );
}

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
      <EffortBars filled={filled} tone={onNavy ? "navy" : "paper"} />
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
