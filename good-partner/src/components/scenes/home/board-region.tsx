import type { ReactNode } from "react";
import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Board } from "@/components/ui/board";
import { fill } from "@/utils/fill";
import { tileLabelFor, type TodayController } from "./today-controller";

/**
 * The board: the region one screen below Today, where the week's celebration
 * drops the camera and the program's finale lays out the 4 × 5 board (spec §9).
 *
 * The whole program as it stands, from Today's controller — the same day, the
 * same kept tiles, the same kept-day sheet behind a tap. The camera comes here
 * only for a celebration, which draws its own end state instead: the week's
 * pop-up page, or the program's night board.
 */
export function BoardRegion({
  today,
  celebration,
}: {
  today: TodayController;
  celebration?: ReactNode;
}) {
  if (celebration) return <>{celebration}</>;
  const { copy, program } = today;
  if (!program || today.totalDays === 0) return <View className="flex-1" />;
  const label = tileLabelFor(copy);
  return (
    <ScreenShell>
      <View className="flex-1 justify-center">
        <Board
          day={today.kind === "program-complete" ? today.totalDays + 1 : today.day}
          keptToday={today.keptToday}
          totalDays={today.totalDays}
          tileLabel={label}
          weekLabel={(week) => fill(copy.boardWeekLabel, { week })}
          onPressKept={today.openKept}
        />
      </View>
    </ScreenShell>
  );
}
