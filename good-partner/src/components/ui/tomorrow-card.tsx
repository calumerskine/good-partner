import { View } from "react-native";
import { CardBack } from "@/components/table/card-back";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import type { ActionTagsData } from "@/utils/action/action-tags";
import { ActionTags } from "./action-tags";
import { DimensionToken } from "./dimension-token";
import { Icon } from "./icon";

type TomorrowCardProps = {
  /** "Day 8 · tomorrow", or "Last day". */
  overline: string;
  /** "New week · Quality of attention" on a week's last day kept; else null. */
  band: string | null;
  dimensionId: string | null;
  /** The dimension's configured name; "" for an unknown one (none drawn). */
  dimensionName: string;
  tags: ActionTagsData;
  /** "Tomorrow: Presence, 15 minutes, Together, Easy" (`tomorrowA11y`). */
  accessibilityLabel: string;
};

/**
 * Tomorrow's card, face down (spec §6.3): the shipped periwinkle `CardBack`,
 * about 104 dp tall, under the kept card. It shows the dimension and the tag
 * line in the back's ink — never the title, so planning around tomorrow
 * doesn't spend tomorrow's deal. On a week's last day it carries a band with
 * the next week's theme.
 *
 * Flat: no slab, and it takes no press (rule 11). One accessibility element,
 * not a button. It arrives with the done state's blocks (`content-rise`, no
 * flight) and is never drawn off the deck.
 */
export function TomorrowCard({
  overline,
  band,
  dimensionId,
  dimensionName,
  tags,
  accessibilityLabel,
}: TomorrowCardProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <CardBack panel>
        {band ? (
          <View className="flex-row items-center gap-[6px] self-start rounded-full bg-neutral-face px-[10px] py-[2px] dark:bg-neutral-face-dark">
            <Icon name="star" size={14} color={Families.action[scheme].ink} />
            <ThemedText
              type="overline"
              numberOfLines={1}
              className="shrink text-action-ink dark:text-action-ink-dark"
            >
              {band}
            </ThemedText>
          </View>
        ) : null}
        <View className="flex-row items-center gap-[12px]">
          <DimensionToken dimensionId={dimensionId} size={36} />
          <View className="flex-1">
            <ThemedText type="overline" className="text-action-ink dark:text-action-ink-dark">
              {overline}
            </ThemedText>
            {dimensionName ? (
              <ThemedText
                type="label"
                numberOfLines={1}
                className="text-action-ink dark:text-action-ink-dark"
              >
                {dimensionName}
              </ThemedText>
            ) : null}
          </View>
        </View>
        <ActionTags tags={tags} tone="back" />
      </CardBack>
    </View>
  );
}
