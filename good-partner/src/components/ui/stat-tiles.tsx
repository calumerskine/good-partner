import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { OnNavyProvider } from "./navy";
import { statTileWidth } from "./stat-tiles-layout";

export type StatItem = {
  label: string;
  /** The figure: "12", or "—" when there is none yet. */
  value?: string;
  /** Replaces the figure: Profile's focus tile carries a token and a name. */
  children?: React.ReactNode;
  /** What a screen reader says for the figure when `children` replace it: "3 of 5". */
  spoken?: string;
};

/**
 * Profile's stats (the lab's `statTilesR1`, `.stats-r1`): three `navy-2`
 * tiles, each a figure at 26 Black over a muted label on one line. The tiles
 * before the last size to their content and the last takes the rest; at large
 * text sizes the first give way and truncate (`statTileWidth`). The labels cap
 * their scaling as the figures do: the row is a fixed-size navy object. They are navy surfaces wherever they stand, so what they
 * hold reads the navy ink; they are made to sit in a `NavyCard`.
 */
export function StatTiles({ items }: { items: StatItem[] }) {
  return (
    <OnNavyProvider value>
      <View className="flex-row gap-[8px]">
        {items.map((item, index) => (
          <View
            key={item.label}
            accessible
            accessibilityLabel={
              (item.value ?? item.spoken) === undefined
                ? undefined
                : `${item.value ?? item.spoken} ${item.label}`
            }
            className="gap-[6px] rounded-[16px] bg-navy-2 px-[10px] py-[12px] dark:bg-navy-2-dark"
            style={statTileWidth(index, items.length)}
          >
            {/* `.statval`: one row, 28 tall at least, a token and its name side by side. */}
            <View className="min-h-[28px] flex-row items-center gap-[6px]">
              {item.children ?? (
                <ThemedText
                  className="text-[26px] leading-[28px] font-gabarito-black"
                  maxFontSizeMultiplier={1.2}
                >
                  {item.value}
                </ThemedText>
              )}
            </View>
            <ThemedText type="meta" numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {item.label}
            </ThemedText>
          </View>
        ))}
      </View>
    </OnNavyProvider>
  );
}
