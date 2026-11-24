import type { ReactNode } from "react";
import { View } from "react-native";
import { DayNumeral } from "@/components/ui/day-numeral";
import { StreakPiece } from "@/components/ui/streak-piece";

type TodayMastheadProps = {
  day: number;
  /** The program's name, above the numeral. */
  programName: string;
  /** "Day". */
  dayWord: string;
  /** Null when the completions could not be read: no piece rather than a 0. */
  streak: number | null;
  /** "day streak". */
  streakUnit: string;
  /** The week track, or the board once the program is complete. */
  children: ReactNode;
};

/**
 * Today's masthead (`masthead` in screens-v2.js): the day numeral with the
 * program's name above it, the streak piece on the numeral's baseline at the
 * right, and the track beneath. Paper, not a card: the dealt card below is the
 * screen's one navy object.
 */
export function TodayMasthead({
  day,
  programName,
  dayWord,
  streak,
  streakUnit,
  children,
}: TodayMastheadProps) {
  return (
    <View className="gap-[16px]">
      <View className="flex-row items-end justify-between gap-[12px]">
        <DayNumeral day={day} label={programName} dayWord={dayWord} />
        {streak !== null ? <StreakPiece count={streak} label={streakUnit} /> : null}
      </View>
      {children}
    </View>
  );
}
