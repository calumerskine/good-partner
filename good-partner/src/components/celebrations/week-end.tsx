import { useWindowDimensions, View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { PopupPage } from "@/components/table/popup-page";
import { WeekBadge } from "@/components/table/week-badge";
import { ThemedText } from "@/components/themed-text";
import { Board } from "@/components/ui/board";
import { ScreenGutter } from "@/theme";
import type { TileState } from "@/utils/program/tile-state";

type WeekEndProps = {
  /** "Program · your board". */
  overline: string;
  leadDimensionId: string | null;
  /** "W2". */
  badge: string;
  heading: string;
  body: string;
  board: {
    day: number;
    keptToday: boolean;
    totalDays: number;
    tileLabel: (day: number, state: TileState) => string;
    weekLabel: (week: number) => string;
  };
};

/**
 * `celebrate-week` at rest, on the board one screen below Today (`r-board`):
 * the pop-up page open on the program's lead tile, the week badge beside
 * "Week 2 kept", and the board with the week's row filed. The camera has
 * dropped here; Continue (the scene's footer) brings it back up.
 *
 * The board is not pressable here: the kept-day sheet belongs to the table,
 * not to a celebration.
 */
export function WeekEnd({ overline, leadDimensionId, badge, heading, body, board }: WeekEndProps) {
  const { width } = useWindowDimensions();
  return (
    <ScreenShell>
      <View className="gap-[18px]">
        <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
          {overline}
        </ThemedText>
        <PopupPage dimensionId={leadDimensionId} width={width - ScreenGutter * 2} />
        <View className="flex-row items-center gap-[14px]">
          <WeekBadge label={badge} />
          <View className="flex-1 gap-[4px]">
            <ThemedText type="heading" accessibilityRole="header">
              {heading}
            </ThemedText>
            <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
              {body}
            </ThemedText>
          </View>
        </View>
        <Board {...board} />
      </View>
    </ScreenShell>
  );
}
