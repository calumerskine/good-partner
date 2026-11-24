import type { ReactNode, Ref } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";
import { tileState, type TileState } from "@/utils/program/tile-state";
import { useOnNavy } from "./navy";
import { Tile } from "./tile";

type BoardProps = {
  /** The program's current day, 1-based. One past the last day means all kept. */
  day: number;
  keptToday: boolean;
  /** The program's length: a row of five per week. */
  totalDays: number;
  /** Spoken for each tile: "Day 3, kept". */
  tileLabel: (day: number, state: TileState) => string;
  /** The row's name: "W1". */
  weekLabel: (week: number) => string;
  /** Makes the kept tiles (and today's, once done) presses; gets the day. */
  onPressKept?: (day: number) => void;
  /**
   * `celebrate-week` filing a week's row: each of that row's five tiles goes
   * through `wrap` (its index in the row, its day, the tile at rest), and
   * `anchor` is set on the row's middle tile — where the pop-up page rises
   * from.
   */
  filing?: {
    week: number;
    wrap: (index: number, day: number, tile: ReactNode) => ReactNode;
    anchor?: Ref<View>;
  };
  /**
   * `celebrate-program` gathering the board into the book and laying it back
   * out: every tile goes through `wrap` (its 0-based index on the board, the
   * tile at rest).
   */
  wrapTile?: (index: number, tile: ReactNode) => ReactNode;
};

/**
 * The whole program (`board`): a row of five tiles per week, each row led by
 * its week's name. Shown at program end and on the program screen.
 */
export function Board({
  day,
  keptToday,
  totalDays,
  tileLabel,
  weekLabel,
  onPressKept,
  filing,
  wrapTile,
}: BoardProps) {
  const onNavy = useOnNavy();
  const weeks = Math.max(1, Math.ceil(totalDays / 5));
  return (
    <View className="gap-[8px]">
      {Array.from({ length: weeks }, (_, w) => (
        <View key={w} className="flex-row items-center gap-[8px]">
          <ThemedText
            type="caption"
            className={cn(
              "w-[24px]",
              onNavy
                ? "text-navy-muted dark:text-navy-muted-dark"
                : "text-content-muted dark:text-content-muted-dark",
            )}
          >
            {weekLabel(w + 1)}
          </ThemedText>
          {Array.from({ length: 5 }, (_, i) => {
            const n = w * 5 + i + 1;
            if (n > totalDays) return <View key={n} className="flex-1" />;
            const state = tileState(n, day, keptToday);
            const pressable = onPressKept && (state === "kept" || state === "just");
            const tile = (
              <Tile
                day={n}
                state={state}
                size="board"
                accessibilityLabel={tileLabel(n, state)}
                onPress={pressable ? () => onPressKept(n) : undefined}
              />
            );
            const filed = filing?.week === w + 1;
            return (
              <View
                key={n}
                ref={filed && i === 2 ? filing.anchor : undefined}
                collapsable={false}
                className="flex-1"
              >
                {filed ? filing.wrap(i, n, tile) : wrapTile ? wrapTile(n - 1, tile) : tile}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
