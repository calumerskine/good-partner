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
            return (
              <View key={n} className="flex-1">
                <Tile
                  day={n}
                  state={state}
                  size="board"
                  accessibilityLabel={tileLabel(n, state)}
                  onPress={pressable ? () => onPressKept(n) : undefined}
                />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
