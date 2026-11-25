import type { ReactNode } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { useStreakPop, useStreakTarget } from "@/components/table/cascade";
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
  /** Under the cascade: the streak's first day, so its chips bring the piece in. */
  streakNew?: boolean;
  /**
   * The Board piece, for a masthead whose `children` is the whole board (the
   * program complete, S5): it sits under the board's right end, where the
   * week track's caption row holds it. A week track draws its own.
   */
  boardPiece?: ReactNode;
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
  streakNew = false,
  boardPiece,
}: TodayMastheadProps) {
  // A chip target under the cascade, popping as its chips land; inert at rest.
  const streakTarget = useStreakTarget();
  const streakPop = useStreakPop(streakNew);
  return (
    <View className="gap-[16px]">
      <View className="flex-row items-end justify-between gap-[12px]">
        <DayNumeral day={day} label={programName} dayWord={dayWord} />
        {streak !== null ? (
          <Animated.View ref={streakTarget} collapsable={false} style={streakPop}>
            <StreakPiece count={streak} label={streakUnit} />
          </Animated.View>
        ) : null}
      </View>
      {boardPiece ? (
        // The week track's own spacing: 12 from the tiles to the caption row.
        <View className="gap-[12px]">
          {children}
          <View className="flex-row justify-end">{boardPiece}</View>
        </View>
      ) : (
        children
      )}
    </View>
  );
}
