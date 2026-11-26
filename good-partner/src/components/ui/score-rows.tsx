import { useEffect, useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSnapOnTouch } from "@/components/animation";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { DimensionToken } from "./dimension-token";
import { CarrySlot } from "@/components/stage/carry";
import { Icon } from "./icon";
import { useOnNavy } from "./navy";

export type ScoreRow = { id: string; name: string; score: number; max: number };

type ScoreRowsProps = {
  rows: ScoreRow[];
  /** The dimensions to start with: a neutral wash, a heavier name and a star. */
  lowIds: string[];
  /** One spoken sentence per row. Required: the row is one element to a screen reader. */
  a11yLabel: (row: ScoreRow) => string;
  /**
   * Plays the results arrival from mount (`score-bars-grow`, `count-up`,
   * `start-here-highlight`). Without it the rows are drawn at their end state.
   */
  reveal?: boolean;
};

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * One row per dimension (`scoreRows`): token, name, a bar, the number. A
 * `lowIds` row takes the start-here treatment: a neutral wash, a heavier name
 * and a star. The wash is faint, so the star and the weight carry it.
 *
 * With `reveal`, the rows arrive in dimension order: each bar slides in from
 * fully hidden while its number counts up beside it, and each low row's wash,
 * weight and star land when its own bar ends. A touch-down anywhere in the
 * screen lands everything at once; under Reduce Motion it is drawn finished.
 */
export function ScoreRows({ rows, lowIds, a11yLabel, reveal = false }: ScoreRowsProps) {
  return (
    // The rows' own 8px padding is pulled back out, so a wash reaches past the
    // content edge and the content stays on it.
    <View className="-mx-[8px] gap-[4px]">
      {rows.map((row, i) => (
        <ScoreRowView
          key={row.id}
          row={row}
          index={i}
          low={lowIds.includes(row.id)}
          label={a11yLabel(row)}
          reveal={reveal}
        />
      ))}
    </View>
  );
}

function ScoreRowView({
  row,
  index,
  low,
  label,
  reveal,
}: {
  row: ScoreRow;
  index: number;
  low: boolean;
  label: string;
  reveal: boolean;
}) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const onNavy = useOnNavy();
  const reduceMotion = useReduceMotion();
  const starColor = onNavy ? Colors[scheme].navyInk : Colors[scheme].accent;
  const { family } = resolveDimension(row.id);
  const fill = row.max > 0 ? Math.min(1, Math.max(0, row.score / row.max)) : 0;
  const animate = reveal && !reduceMotion;

  // Every beat is one value running 0 → 1, so a touch can land them all.
  const bar = useSharedValue(animate ? 0 : 1);
  const wash = useSharedValue(animate && low ? 0 : 1);
  const star = useSharedValue(animate && low ? 0 : 1);
  const trackWidth = useSharedValue(0);
  // The heavier name changes at once, on the frame the wash starts.
  const [weighted, setWeighted] = useState(!animate);
  useSnapOnTouch([bar, wash, star]);

  useEffect(() => {
    if (!animate) return;
    const { reveal: r, duration, easing } = Motion;
    const step = r.rowApart * index;
    // `score-bars-grow` and `count-up`: one value drives the bar and the number.
    bar.set(withDelay(r.barsAt + step, withTiming(1, { duration: duration.xslow, easing: easing.out })));
    if (!low) return;
    // `start-here-highlight`: when this row's own bar ends.
    wash.set(withDelay(r.washAt + step, withTiming(1, { duration: duration.base, easing: easing.out })));
    star.set(
      withDelay(
        r.washAt + step + r.starAfter,
        withSequence(
          withTiming(Motion.scale.popFrom, { duration: duration.instant }),
          withSpring(1, Motion.spring.pop),
        ),
      ),
    );
  }, [animate, low, index, bar, wash, star]);

  useAnimatedReaction(
    () => wash.get() > 0,
    (on, before) => {
      if (on && !before) scheduleOnRN(setWeighted, true);
    },
  );
  // Once counted, the number is plain text: a re-render hands an animated
  // input its first text ("0") back over the count written on the UI thread.
  const [counted, setCounted] = useState(!animate);
  useAnimatedReaction(
    () => bar.get() >= 1,
    (done, before) => {
      if (done && !before) scheduleOnRN(setCounted, true);
    },
  );

  // The fill slides from fully hidden inside the rounded track, so its leading
  // cap stays round (no `scaleX`).
  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(1 - bar.get()) * trackWidth.get() * fill }],
  }));
  const washStyle = useAnimatedStyle(() => ({ opacity: wash.get() }));
  const starStyle = useAnimatedStyle(() => ({
    opacity: star.get() > 0 ? 1 : 0,
    transform: [{ scale: star.get() }],
  }));
  const countClass = cn(
    "font-gabarito-semi-bold text-[14px] leading-[20px] tabular-nums",
    onNavy ? "text-navy-ink dark:text-navy-ink-dark" : "text-content dark:text-content-dark",
  );
  // `count-up`: integers only, tabular so the width holds still.
  const countProps = useAnimatedProps(
    () => ({ text: String(Math.round(bar.get() * row.score)) }) as unknown as TextInputProps,
  );

  return (
    <View
      accessible
      accessibilityLabel={label}
      className="flex-row items-center gap-[10px] rounded-[14px] px-[8px] py-[6px]"
    >
      {low ? (
        <Animated.View
          pointerEvents="none"
          className={
            onNavy
              ? "absolute inset-0 rounded-[14px] bg-navy-2 dark:bg-navy-2-dark"
              : "absolute inset-0 rounded-[14px] bg-canvas-subtle dark:bg-canvas-subtle-dark"
          }
          style={washStyle}
        />
      ) : null}
      {/* A piece that can travel: the tray's token lands here as its bar
          starts (§6.6; the wizard holds the slot until then, and there is no
          pop: the bar is the beat), and the two lowest go on to the program
          card (`table-flow`). */}
      <CarrySlot
        name={`tok:${row.id}`}
        render={() => <DimensionToken dimensionId={row.id} size={28} />}
      >
        <DimensionToken dimensionId={row.id} size={28} />
      </CarrySlot>
      <View className="w-[112px] flex-row items-center gap-[4px]">
        <ThemedText
          type="label"
          numberOfLines={1}
          className={cn("shrink", low && weighted && "font-gabarito-extra-bold")}
        >
          {row.name}
        </ThemedText>
        {low ? (
          <Animated.View style={starStyle}>
            <Icon name="star" size={13} color={starColor} />
          </Animated.View>
        ) : null}
      </View>
      <View
        onLayout={(e) => trackWidth.set(e.nativeEvent.layout.width)}
        className={cn(
          "h-[12px] flex-1 overflow-hidden rounded-full",
          onNavy ? "bg-navy-track dark:bg-navy-track-dark" : "bg-track dark:bg-track-dark",
        )}
      >
        <Animated.View
          className={cn("h-full rounded-full", FAMILY[family].faceBg)}
          style={[{ width: `${fill * 100}%` }, fillStyle]}
        />
      </View>
      {/* Not a re-rendered Text per frame: the number is the input's native
          text, written on the UI thread. Its final value is what a screen
          reader hears (the row's label carries it too). */}
      {counted ? (
        <ThemedText
          accessibilityLabel={String(row.score)}
          className={cn("w-[28px] text-right", countClass)}
          style={{ includeFontPadding: false }}
        >
          {row.score}
        </ThemedText>
      ) : (
        <AnimatedTextInput
          editable={false}
          defaultValue="0"
          animatedProps={countProps}
          accessibilityLabel={String(row.score)}
          underlineColorAndroid="transparent"
          className={cn("w-[28px]", countClass)}
          // `textAlign` stays inline: react-native-css 3.0.7's TextInput maps a
          // className `text-*` alignment with `nativeStyleMapping: { textAlign: true }`
          // and then calls `true.split(".")`, which throws on render.
          style={{ padding: 0, includeFontPadding: false, textAlign: "right" }}
        />
      )}
    </View>
  );
}
