import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import type { Intensity } from "@/types/domain";
import { cn } from "@/utils/cn";
import { EFFORT_FILLED, EffortBars } from "./effort-meter";
import { Icon } from "./icon";
import { StageTiles, type StageTilesProps } from "./stage-tiles";

export type StageRowProps = {
  title: string;
  intent: string;
  intensity: Intensity;
  /** Shown beside the bars (the onboarding form only, FB 8). */
  intensityWord?: string;
  /** Spoken for the bars when no word is shown. */
  intensityLabel?: string;
  tiles: StageTilesProps["tiles"];
  locked?: boolean;
  /** Said before the title when locked ("Locked"). */
  lockLabel?: string;
  /** The onboarding form: a locked row keeps its intent at full strength and dims only its tiles. */
  preview?: boolean;
  /** The 2 px rule and 20 of padding above: every row after the first. */
  divider?: boolean;
  onPressDone?: (n: number) => void;
  tileLabel: StageTilesProps["label"];
};

const LOCKED_OPACITY = 0.55;

/**
 * One stage of the program screen (the lab's `stageRowR1`): its title and
 * intensity, its intent, and its five tiles. A locked stage shows a lock and
 * steps back; in `preview` it stays fully readable and only its tiles do.
 */
export function StageRow({
  title,
  intent,
  intensity,
  intensityWord,
  intensityLabel,
  tiles,
  locked = false,
  lockLabel,
  preview = false,
  divider = false,
  onPressDone,
  tileLabel,
}: StageRowProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const barsLabel = intensityWord ?? intensityLabel;
  return (
    <View
      className={cn(
        "gap-[10px]",
        divider && "border-t-[2px] border-border pt-[20px] dark:border-border-dark",
      )}
    >
      <View className="flex-row items-center justify-between gap-[10px]">
        <View
          className="shrink flex-row items-center"
          accessible
          accessibilityRole="header"
          accessibilityLabel={locked && lockLabel ? `${lockLabel} ${title}` : title}
        >
          {locked ? (
            <View className="mr-[6px]">
              <Icon name="lock" size={18} color={Colors[scheme].contentMuted} />
            </View>
          ) : null}
          <ThemedText type="subhead" className="shrink">
            {title}
          </ThemedText>
        </View>
        <View
          className="flex-row items-center gap-[6px]"
          accessible={barsLabel !== undefined}
          accessibilityRole={barsLabel !== undefined ? "image" : undefined}
          accessibilityLabel={barsLabel}
          accessibilityElementsHidden={barsLabel === undefined}
          importantForAccessibility={barsLabel === undefined ? "no-hide-descendants" : "yes"}
        >
          <EffortBars filled={EFFORT_FILLED[intensity]} tone="paper" />
          {intensityWord ? <ThemedText type="meta">{intensityWord}</ThemedText> : null}
        </View>
      </View>
      <ThemedText
        type="body"
        className="text-content-muted dark:text-content-muted-dark"
        style={locked && !preview ? { opacity: LOCKED_OPACITY } : undefined}
      >
        {intent}
      </ThemedText>
      <StageTiles
        tiles={tiles}
        variant="program"
        locked={locked}
        // A done tile still opens its action in a locked row (a lapsed subscriber's stage 3, 08 §4.2).
        onPressDone={onPressDone}
        label={tileLabel}
      />
    </View>
  );
}
