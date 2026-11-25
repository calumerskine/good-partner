import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Families } from "@/theme";
import { Card } from "./card";
import { DimensionLabel, DimensionToken } from "./dimension-token";
import { Icon } from "./icon";

export type KeptDaySheetProps = {
  /** "Day 6 · Tue 18 Nov", already filled. */
  title: string;
  /** The kept action's title. */
  actionTitle: string;
  /** The action's dimension, or null for the neutral token. */
  dimensionId: string | null;
  /** The dimension's name; nothing is drawn for an empty one. */
  dimensionName: string;
  /** "How it felt". */
  feelLabel: string;
  /** The reflection the user chose, in words. Null leaves the row out. */
  feel: string | null;
  /** "Kept", beside the check at the foot. */
  keptLabel: string;
  /** "Why it works": heads the reason and its citations. */
  whyLabel: string;
  /** The action's reason it works. Absent or empty leaves it out. */
  why?: string;
  /** The full citations. Absent or empty leaves them out, and with no `why`
   *  the whole section. */
  sources?: string[];
};

/**
 * What a kept day was (`keptSheet` in the reference): the day and its date,
 * the action's dimension token, its title and dimension, the reflection the
 * user chose and a "Kept" mark. Read-only, and drawn inside `Sheet`, which
 * owns the scrim, the grabber and the close button. Its content comes from the
 * cache on frame 0; there is no loading state (flows/today.md §3.5).
 */
export function KeptDaySheet({
  title,
  actionTitle,
  dimensionId,
  dimensionName,
  feelLabel,
  feel,
  keptLabel,
  whyLabel,
  why,
  sources,
}: KeptDaySheetProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <>
      {/* Clear of the close button the sheet pins to the top right. */}
      <ThemedText
        type="overline"
        accessibilityRole="header"
        className="min-h-[44px] pr-[56px] pt-[12px] text-content-muted dark:text-content-muted-dark"
      >
        {title}
      </ThemedText>
      <View className="flex-row items-start gap-[14px]">
        <DimensionToken dimensionId={dimensionId} size={44} />
        <View className="flex-1 gap-[4px]">
          <ThemedText type="heading">{actionTitle}</ThemedText>
          <DimensionLabel dimensionId={dimensionId} name={dimensionName} />
        </View>
      </View>
      {feel ? (
        <Card className="gap-[4px] bg-canvas dark:bg-canvas-dark">
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {feelLabel}
          </ThemedText>
          <ThemedText type="label">{feel}</ThemedText>
        </Card>
      ) : null}
      {why || sources?.length ? (
        <View className="gap-[6px]">
          <ThemedText
            type="caption"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {whyLabel}
          </ThemedText>
          {why ? <ThemedText type="body">{why}</ThemedText> : null}
          {sources?.map((citation) => (
            <ThemedText
              key={citation}
              type="caption"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {citation}
            </ThemedText>
          ))}
        </View>
      ) : null}
      <View className="flex-row items-center gap-[6px]">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-[18px] w-[18px] items-center justify-center rounded-full bg-done-face dark:bg-done-face-dark"
        >
          <Icon name="check" size={12} color={Families.done[scheme].on} />
        </View>
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {keptLabel}
        </ThemedText>
      </View>
    </>
  );
}
