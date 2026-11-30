import type { ReactNode, Ref } from "react";
import { Pressable, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import type { BoardWeek } from "@/utils/program/board-weeks";
import { tileState, type TileState } from "@/utils/program/tile-state";
import { haptics } from "@/utils/haptics";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";
import { Tile } from "./tile";

/** What a theme line says and does (spec §6.6). */
export type WeekLines = {
  /** "now", after the current week's theme. */
  nowLabel: string;
  /** "Check in": a text button at the end of a line whose check-in waits. */
  checkInLabel: string;
  /** A future week's chip, spoken: "Week 3, Taking the lead. Opens on day 11." */
  futureLabel: (week: BoardWeek) => string;
  /**
   * A future week's chip, or the current week's, opens its sheet. Without it
   * the week is a plain line instead — its theme, and `futureDay` at the right
   * end — that takes no press (the bridge, before anything is kept).
   */
  onPressFuture?: (week: number) => void;
  /** The plain line's right end: "Day 6". Only read without `onPressFuture`. */
  futureDay?: (week: BoardWeek) => string;
  /** The check-in row's button. Without it the row isn't drawn. */
  onPressCheckIn?: (week: number) => void;
  /** Today is busy (spec §6): the chips and the button take no press. */
  disabled?: boolean;
};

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
  /**
   * The program's weeks: each draws a full-width theme line above its row. The
   * "W{n}" column and the tiles are the same with or without them. `weekLines`
   * says what the lines read and do.
   */
  weeks?: BoardWeek[];
  weekLines?: WeekLines;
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
  weeks: lines,
  weekLines,
  onPressKept,
  filing,
  wrapTile,
}: BoardProps) {
  const onNavy = useOnNavy();
  const weeks = Math.max(1, Math.ceil(totalDays / 5));
  // With theme lines each week is a group of its own, so the groups sit apart
  // and a line sits clear of its row. Without them the board stays compact.
  const roomy = lines !== undefined && weekLines !== undefined;
  return (
    <View className={roomy ? "gap-[24px]" : "gap-[8px]"}>
      {Array.from({ length: weeks }, (_, w) => (
        <View key={w} className={roomy ? "gap-[12px]" : "gap-[8px]"}>
          {lines?.[w] && weekLines ? (
            <WeekLine week={lines[w]} lines={weekLines} />
          ) : null}
          <View className="flex-row items-center gap-[8px]">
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
              const pressable =
                onPressKept && (state === "kept" || state === "just");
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
                  {filed
                    ? filing.wrap(i, n, tile)
                    : wrapTile
                      ? wrapTile(n - 1, tile)
                      : tile}
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * A week's theme line, above its row and level with its tiles (past the "W{n}"
 * column): a kept week's theme in muted caption; the current week's in bold
 * with a lavender dot and its outcome under it, on a slab chip with a chevron
 * that opens its sheet; a future week's as the same chip. A week whose check-in waits has the
 * text button at the end.
 */
function WeekLine({ week, lines }: { week: BoardWeek; lines: WeekLines }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const checkIn =
    week.checkIn && lines.onPressCheckIn ? (
      <Pressable
        accessibilityRole="button"
        disabled={lines.disabled}
        // A 20 dp caption line: 12 above and below make the 44 dp minimum.
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        onPress={() => {
          haptics.tap();
          lines.onPressCheckIn?.(week.week);
        }}
      >
        <ThemedText
          type="caption"
          className={cn("font-gabarito-semi-bold", FAMILY.action.inkText)}
        >
          {lines.checkInLabel}
        </ThemedText>
      </Pressable>
    ) : null;
  if (week.state === "future" && !lines.onPressFuture) {
    return (
      <View
        accessible
        accessibilityLabel={lines.futureLabel(week)}
        className="flex-row items-center justify-between gap-[12px] pl-[32px]"
      >
        <ThemedText type="caption" className="shrink text-content-muted dark:text-content-muted-dark">
          {week.theme}
        </ThemedText>
        {lines.futureDay ? (
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {lines.futureDay(week)}
          </ThemedText>
        ) : null}
      </View>
    );
  }
  if (week.state === "future") {
    return (
      <View className="flex-row items-center justify-between gap-[12px] pl-[32px]">
        <Ledge
          depth="sm"
          radius="pill"
          fit
          className="shrink"
          onPress={() => lines.onPressFuture?.(week.week)}
          disabled={lines.disabled}
          faded={false}
          accessibilityRole="button"
          accessibilityLabel={lines.futureLabel(week)}
          faceClassName="flex-row items-center gap-[6px] py-[4px] pl-[12px] pr-[8px]"
        >
          <ThemedText type="caption" className="shrink">
            {week.theme}
          </ThemedText>
          <Icon name="chev" size={12} color={Colors[scheme].contentMuted} />
        </Ledge>
        {checkIn}
      </View>
    );
  }
  const now = week.state === "now";
  return (
    <View className="gap-[6px] pl-[32px]">
      <View className="flex-row items-center justify-between gap-[12px]">
        {now ? (
          <Ledge
            depth="sm"
            radius="pill"
            fit
            className="shrink"
            onPress={() => lines.onPressFuture?.(week.week)}
            disabled={lines.disabled || !lines.onPressFuture}
            faded={false}
            accessibilityRole="button"
            accessibilityLabel={`${week.theme}, ${lines.nowLabel}`}
            faceClassName="flex-row items-center gap-[6px] py-[4px] pl-[12px] pr-[8px]"
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="h-[8px] w-[8px] rounded-full bg-action-face dark:bg-action-face-dark"
            />
            <ThemedText type="caption" className="shrink font-gabarito-bold">
              {`${week.theme} · ${lines.nowLabel}`}
            </ThemedText>
            <Icon name="chev" size={12} color={Colors[scheme].contentMuted} />
          </Ledge>
        ) : (
          <View
            accessible
            accessibilityLabel={week.theme}
            className="shrink flex-row items-center gap-[6px]"
          >
            <ThemedText
              type="caption"
              className="shrink text-content-muted dark:text-content-muted-dark"
            >
              {week.theme}
            </ThemedText>
          </View>
        )}
        {checkIn}
      </View>
      {now && week.outcome ? (
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {week.outcome}
        </ThemedText>
      ) : null}
    </View>
  );
}
