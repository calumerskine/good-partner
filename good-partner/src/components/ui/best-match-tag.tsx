import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";

/**
 * "Best match": a tab with a star that sits on a card's top edge. The caller
 * places it (a negative top margin, or absolute). The pill is on `action-ledge`
 * because small white text is not allowed on the lavender face (3.12:1; the
 * ledge is 6.34:1). The 3px canvas halo is the reference's ring, so the tab
 * reads as cut out of the card behind it.
 */
export function BestMatchTag({ label }: { label: string }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View className="self-start rounded-full bg-canvas p-[3px] dark:bg-canvas-dark">
      <View
        className={cn(
          "flex-row items-center gap-[5px] rounded-full py-[4px] pl-[8px] pr-[10px]",
          FAMILY.action.ledgeBg,
        )}
      >
        <Icon name="star" size={14} color={Families.action[scheme].on} />
        <ThemedText
          className={cn(
            "text-[13px] leading-[16px] font-gabarito-bold",
            FAMILY.action.onText,
          )}
        >
          {label}
        </ThemedText>
      </View>
    </View>
  );
}
