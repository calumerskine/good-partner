import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { OnNavyProvider } from "./navy";

export type StatItem = {
  label: string;
  /** The figure: "12", or "—" when there is none yet. */
  value?: string;
  /** Replaces the figure: Profile's focus tile carries a token and a name. */
  children?: React.ReactNode;
};

/**
 * Profile's stats (`statTiles`): three `navy-2` tiles, each a figure at 26
 * Black over a muted label. They are navy surfaces wherever they stand, so
 * what they hold reads the navy ink; they are made to sit in a `NavyCard`.
 */
export function StatTiles({ items }: { items: StatItem[] }) {
  return (
    <OnNavyProvider value>
      <View className="flex-row gap-[8px]">
        {items.map((item) => (
          <View
            key={item.label}
            accessible
            accessibilityLabel={
              item.value === undefined ? undefined : `${item.value} ${item.label}`
            }
            className="flex-1 gap-[6px] rounded-[16px] bg-navy-2 p-[12px] dark:bg-navy-2-dark"
          >
            {item.children ?? (
              <ThemedText
                className="text-[26px] leading-[28px] font-gabarito-black"
                maxFontSizeMultiplier={1.2}
              >
                {item.value}
              </ThemedText>
            )}
            <ThemedText className="text-[13px] leading-[16px] font-gabarito-medium text-navy-muted dark:text-navy-muted-dark">
              {item.label}
            </ThemedText>
          </View>
        ))}
      </View>
    </OnNavyProvider>
  );
}
