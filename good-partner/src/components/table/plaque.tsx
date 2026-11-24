import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";

export type PlaqueCounter = {
  /** "Days kept". */
  label: string;
  value: number;
  /** "of 20", already filled. */
  of: string;
  /** Spoken for the counter as one element: "Days kept, 6 of 20". */
  accessibilityLabel: string;
};

type PlaqueProps = {
  title: string;
  body: string;
  counters: readonly [PlaqueCounter, PlaqueCounter];
};

/**
 * The plaque (`.plaque` in `effects-table.js`): the day's copy and two
 * counters — days kept of the program, this week of five — on a flat card.
 * Dealt into the footprint the card left when a day is kept; here at rest, in
 * that slot. It moves in Task 24 (dealt from the tile, counters rolled by the
 * chips). The title is the celebration's heading.
 */
export function Plaque({ title, body, counters }: PlaqueProps) {
  return (
    <Card className="gap-[16px]">
      <View className="gap-[4px]">
        <ThemedText type="heading" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
          {body}
        </ThemedText>
      </View>
      <View className="flex-row gap-[10px]">
        {counters.map((c) => (
          <View
            key={c.label}
            accessible
            accessibilityLabel={c.accessibilityLabel}
            className="flex-1 rounded-[14px] bg-canvas px-[12px] py-[10px] dark:bg-canvas-dark"
          >
            <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
              {c.label}
            </ThemedText>
            <View className="flex-row items-baseline">
              <ThemedText className="text-[28px] leading-[32px] font-gabarito-black">
                {c.value}
              </ThemedText>
              <ThemedText className="ml-[5px] text-[13px] leading-[16px] font-gabarito-medium text-content-muted dark:text-content-muted-dark">
                {c.of}
              </ThemedText>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}
