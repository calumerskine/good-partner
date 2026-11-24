import { View } from "react-native";
import { useRegionHeading } from "@/components/stage/region";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { useOnNavy } from "./navy";

type DayNumeralProps = {
  day: number;
  /** The small line above: the program's name. Nothing when empty. */
  label: string;
  /** The word beside the number: "Day". */
  dayWord: string;
};

/**
 * The day number (`dayNumeral`): the one big figure on Today. "Day" at 28
 * ExtraBold beside a 64 Black number, on one baseline, the program's name
 * above in muted type.
 */
export function DayNumeral({ day, label, dayWord }: DayNumeralProps) {
  const onNavy = useOnNavy();
  const heading = useRegionHeading();
  return (
    <View
      ref={heading}
      accessible
      accessibilityRole="header"
      accessibilityLabel={label === "" ? `${dayWord} ${day}` : `${label}, ${dayWord} ${day}`}
      className="shrink gap-[4px]"
    >
      {label === "" ? null : (
        <ThemedText
          type="label"
          className={cn(
            onNavy
              ? "text-navy-muted dark:text-navy-muted-dark"
              : "text-content-muted dark:text-content-muted-dark",
          )}
        >
          {label}
        </ThemedText>
      )}
      <View className="flex-row items-baseline gap-[8px]">
        <ThemedText className="text-[28px] leading-[28px] font-gabarito-extra-bold tracking-[-0.5px]">
          {dayWord}
        </ThemedText>
        <ThemedText type="numeral" maxFontSizeMultiplier={1.2}>
          {day}
        </ThemedText>
      </View>
    </View>
  );
}
