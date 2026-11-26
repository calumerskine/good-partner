import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { CascadeCounter, CascadePlaque } from "./cascade";

export type PlaqueCounter = {
  /** "Days kept". */
  label: string;
  value: number;
  /** "of 20", already filled. */
  of: string;
  /** Spoken for the counter as one element: "Days kept, 6 of 20". */
  accessibilityLabel: string;
  /** Which of the cascade's chip groups rolls it: days kept, or this week. */
  roll: "kept" | "week";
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
 * that slot. Under the cascade (`celebrate-action`) it is dealt from today's
 * tile into the footprint, and each counter is rolled up by its chips; at rest
 * it is simply here. The title is the celebration's heading.
 */
export function Plaque({ title, body, counters }: PlaqueProps) {
  return (
    <CascadePlaque>
    <Card className="gap-[16px]">
      <View className="gap-[4px]">
        <ThemedText type="heading" accessibilityRole="header">
          {title}
        </ThemedText>
        {body ? (
          <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
            {body}
          </ThemedText>
        ) : null}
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
              <CascadeCounter
                name={c.roll}
                value={c.value}
                height={32}
                className="text-[28px] leading-[32px] font-gabarito-black"
              />
              <ThemedText className="ml-[5px] text-[13px] leading-[16px] font-gabarito-medium text-content-muted dark:text-content-muted-dark">
                {c.of}
              </ThemedText>
            </View>
          </View>
        ))}
      </View>
    </Card>
    </CascadePlaque>
  );
}
