import { useState, type ReactNode, type Ref } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { tileScaleAt } from "@/components/table/cascade-pose";
import { hopAt } from "@/components/table/deal-pose";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { tileState, weekDays, weekOf, type TileState } from "@/utils/program/tile-state";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";
import { Tile } from "./tile";

type WeekTrackProps = {
  /** The program's current day, 1-based. One past the last day means all kept. */
  day: number;
  /** Today's action is done: today's tile is `just`, tomorrow's is `next`. */
  keptToday: boolean;
  /** Under the track, beside the week pips: "Week 2 · Showing up". */
  caption: string;
  /** Spoken for each tile: "Day 3, kept". */
  tileLabel: (day: number, state: TileState) => string;
  /** Makes the kept tiles (and today's, once done) presses; gets the day. */
  onPressKept?: (day: number) => void;
  /** Default 20. Sets how many week pips there are. */
  totalDays?: number;
  /** A new day arrived: today's tile sends one ring out (`today-ring-pulse`). */
  pulseToday?: boolean;
  /** The deal's clock and its contact: the tiles hop as the card lands,
   *  nearest the card first (`deal-in`'s week track). */
  hop?: { t: SharedValue<number>; at: number };
  /** Today's tile's cell (state `today` or `just`): the commit's toss lands
   *  here, and the cascade's figures and chips leave from it. */
  focusRef?: Ref<View>;
  /**
   * The cascade's clock (`celebrate-action`): the tile just kept is pressed in
   * at T0 and released on `spring.pop`, and the others hop, nearest it first.
   */
  landing?: SharedValue<number>;
  /**
   * Makes the pips the Board piece (see `BoardSlot`). Without it the pips are
   * drawn bare (the gallery).
   */
  board?: BoardSlot;
};

/**
 * The Board piece in the caption row. Live on Today: it pans down to the
 * board, takes no press while `disabled` (spec §6, "Inert while busy"), and
 * is spoken by `label` ("Board, week 2 of 4"). `"inert"`: the same chip, the
 * same 24 dp, but no press and nothing for the screen reader — the bridge's
 * track, carried onto Today's on the hand-off, so the copy in flight is the
 * height and the look of the track it becomes.
 */
export type BoardSlot =
  | {
      onPress: () => void;
      disabled?: boolean;
      label: (week: number, weeks: number) => string;
    }
  | "inert";

const noop = () => {};

/** The gap between tiles, `gap-[10px]` below. */
const GAP = 10;
const TILES = 5;

/**
 * The current week as five tiles (`weekTrack`), the caption and a pip for each
 * week of the program: mint for a week kept, lavender for this one.
 */
export function WeekTrack({
  day,
  keptToday,
  caption,
  tileLabel,
  onPressKept,
  totalDays = 20,
  pulseToday = false,
  hop,
  focusRef,
  landing,
  board,
}: WeekTrackProps) {
  const onNavy = useOnNavy();
  const [rowWidth, setRowWidth] = useState(0);
  // Each tile's distance from the row's centre — under it sits the card.
  const pitch = (rowWidth + GAP) / TILES;
  const centreOf = (i: number) => i * pitch + (pitch - GAP) / 2;
  const distance = (i: number) => Math.abs(centreOf(i) - rowWidth / 2);
  const week = weekOf(day, totalDays);
  const weeks = Math.max(1, Math.ceil(totalDays / 5));
  // One past the last day: every week is kept, the last pip included.
  const allKept = day > totalDays;
  return (
    <View className="gap-[12px]">
      <View
        className="flex-row items-end gap-[10px]"
        onLayout={hop || landing ? (e) => setRowWidth(e.nativeEvent.layout.width) : undefined}
      >
        {weekDays(day, totalDays).map((n, i, days) => {
          // A short last week (a program not a multiple of five) keeps its
          // cells, so the tiles stay the width of every other week's, but
          // draws no day past the program's end.
          if (n > totalDays) return <View key={n} className="flex-1" />;
          const state = tileState(n, day, keptToday);
          const pressable = onPressKept && (state === "kept" || state === "just");
          const focus = state === "today" || state === "just";
          if (landing) {
            const mark = days.findIndex((d) => tileState(d, day, keptToday) === "just");
            return (
              <LandingCell
                key={n}
                t={landing}
                mark={i === mark}
                distance={Math.abs(centreOf(i) - centreOf(Math.max(mark, 0)))}
                cellRef={focus ? focusRef : undefined}
              >
                <Tile
                  day={n}
                  state={state}
                  accessibilityLabel={tileLabel(n, state)}
                  onPress={pressable ? () => onPressKept(n) : undefined}
                />
              </LandingCell>
            );
          }
          return (
            <HopCell key={n} hop={hop} distance={distance(i)} cellRef={focus ? focusRef : undefined}>
              <Tile
                day={n}
                state={state}
                accessibilityLabel={tileLabel(n, state)}
                onPress={pressable ? () => onPressKept(n) : undefined}
                pulse={pulseToday && state === "today"}
              />
            </HopCell>
          );
        })}
      </View>
      <View className="flex-row items-center justify-between gap-[12px]">
        <ThemedText
          type="caption"
          className={cn(
            "shrink",
            onNavy
              ? "text-navy-muted dark:text-navy-muted-dark"
              : "text-content-muted dark:text-content-muted-dark",
          )}
        >
          {caption}
        </ThemedText>
        {board === "inert" ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <BoardPiece
              week={week}
              weeks={weeks}
              allKept={allKept}
              onPress={noop}
              disabled
              accessibilityLabel=""
            />
          </View>
        ) : board ? (
          <BoardPiece
            week={week}
            weeks={weeks}
            allKept={allKept}
            onPress={board.onPress}
            disabled={board.disabled}
            accessibilityLabel={board.label(week, weeks)}
          />
        ) : (
          <WeekPips week={week} weeks={weeks} allKept={allKept} />
        )}
      </View>
    </View>
  );
}

/** A pip for each week of the program: mint for a week kept, lavender for this one. */
function WeekPips({ week, weeks, allKept }: { week: number; weeks: number; allKept: boolean }) {
  const onNavy = useOnNavy();
  return (
    <View
      className="flex-row gap-[4px]"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: weeks }, (_, i) => (
        <View
          key={i}
          className={cn(
            "h-[6px] w-[18px] rounded-full",
            i + 1 < week || allKept
              ? "bg-done-face dark:bg-done-face-dark"
              : i + 1 === week
                ? "bg-action-face dark:bg-action-face-dark"
                : onNavy
                  ? "bg-navy-track dark:bg-navy-track-dark"
                  : "bg-track dark:bg-track-dark",
          )}
        />
      ))}
    </View>
  );
}

type BoardPieceProps = {
  /** The week the pips light, 1-based. */
  week: number;
  weeks: number;
  /** Every week kept: every pip mint (the program complete). */
  allKept: boolean;
  onPress: () => void;
  /** Inert while Today is busy. Drawn as it is, not dimmed: a press during
   *  the commit or a deal does nothing, and the piece does not flicker. */
  disabled?: boolean;
  /** "Board, week 2 of 4". No word on screen. */
  accessibilityLabel: string;
};

/**
 * The Board piece (spec §4, §6.6): the week's pips in a slab chip with a
 * chevron, at the right end of the week caption row. 24 dp in all, the
 * `press-sm` slab included, so the caption row grows by 8; `Ledge` brings the
 * hit area to 44 × 44 and plays `ledge-press` and `tap` on the press frame.
 * Pressed, the camera pans down to the board.
 */
export function BoardPiece({
  week,
  weeks,
  allKept,
  onPress,
  disabled = false,
  accessibilityLabel,
}: BoardPieceProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Ledge
      family="neutral"
      tone="soft"
      depth="sm"
      radius="pill"
      fit
      onPress={onPress}
      disabled={disabled}
      faded={false}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      faceClassName="h-[20px] flex-row items-center gap-[6px] pl-[8px] pr-[6px]"
    >
      <WeekPips week={week} weeks={weeks} allKept={allKept} />
      <Icon name="chev" size={12} color={Colors[scheme].contentMuted} />
    </Ledge>
  );
}

/** One cell of the track; with `hop`, it jolts up as the dealt card lands. */
function HopCell({
  hop,
  distance,
  cellRef,
  children,
}: {
  hop?: { t: SharedValue<number>; at: number };
  distance: number;
  cellRef?: Ref<View>;
  children: ReactNode;
}) {
  if (!hop)
    return (
      // Not flattened: a measured cell must exist natively on Android.
      <View ref={cellRef} collapsable={false} className="flex-1">
        {children}
      </View>
    );
  return (
    <HoppingCell hop={hop} distance={distance} cellRef={cellRef}>
      {children}
    </HoppingCell>
  );
}

function HoppingCell({
  hop,
  distance,
  cellRef,
  children,
}: {
  hop: { t: SharedValue<number>; at: number };
  distance: number;
  cellRef?: Ref<View>;
  children: ReactNode;
}) {
  const { t, at } = hop;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: hopAt(t.get(), at, distance, Motion.deal.hop) }],
  }));
  return (
    <Animated.View ref={cellRef} collapsable={false} className="flex-1" style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * A cell under the cascade (`celebrate-action`): the tile just kept is
 * pressed in from T0 and released, from its foot; the others hop from T0,
 * the nearest first.
 */
function LandingCell({
  t,
  mark,
  distance,
  cellRef,
  children,
}: {
  t: SharedValue<number>;
  mark: boolean;
  distance: number;
  cellRef?: Ref<View>;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() =>
    mark
      ? { transform: [{ scale: tileScaleAt(t.get(), Motion.cascade, Motion.spring.pop) }] }
      : { transform: [{ translateY: hopAt(t.get(), 0, distance, Motion.cascade.hop) }] },
  );
  return (
    <Animated.View
      ref={cellRef}
      collapsable={false}
      className="flex-1"
      style={[mark ? { transformOrigin: "50% 100%" } : null, style]}
    >
      {children}
    </Animated.View>
  );
}
