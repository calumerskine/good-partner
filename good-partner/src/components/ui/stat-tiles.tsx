import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { OnNavyProvider } from "./navy";
import { statTileFills } from "./stat-tiles-layout";

export type StatItem = {
  label: string;
  /** The figure: "12", or "—" when there is none yet. */
  value?: string;
  /** Replaces the figure: Profile's focus tile carries a token and a name. */
  children?: React.ReactNode;
};

/**
 * Profile's stats (the lab's `statTilesR1`, `.stats-r1`): three `navy-2`
 * tiles, each a figure at 26 Black over a muted label on one line. The tiles
 * before the last size to their content and the last takes the rest
 * (`statTileFills`). They are navy surfaces wherever they stand, so what they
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
              item.value === undefined ? undefined : `${item.value} ${item.label}`
            }
            className={cn(
              "gap-[6px] rounded-[16px] bg-navy-2 px-[10px] py-[12px] dark:bg-navy-2-dark",
              statTileFills(index, items.length) ? "min-w-0 flex-1" : "flex-none",
            )}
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
            <ThemedText type="meta" numberOfLines={1}>
              {item.label}
            </ThemedText>
          </View>
        ))}
      </View>
    </OnNavyProvider>
  );
}
