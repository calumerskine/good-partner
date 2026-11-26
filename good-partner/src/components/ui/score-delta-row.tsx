import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ThemedText } from "@/components/themed-text";
import { bezierAt } from "@/components/table/deal-pose";
import { Motion } from "@/constants/motion";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { resolveDimension } from "@/utils/theme/dimension-style";
import { DimensionToken } from "./dimension-token";

type ScoreDeltaRowProps = {
  dimensionId: string;
  name: string;
  /** The day-1 score: where the bar starts, and where the tick stays. Null:
   *  nothing to compare with, so no tick and the bar is simply at `to`. */
  from: number | null;
  /** The check-in's score. */
  to: number;
  max: number;
  /** The result's clock, and when on it the bar moves. */
  t: SharedValue<number>;
  growAt: number;
  /** Higher than day 1: the bar grows and the number counts up. Otherwise both
   *  snap at `growAt` (rule 4: a loss is never animated). */
  grows: boolean;
  /** One spoken sentence: the row is one element to a screen reader. */
  accessibilityLabel: string;
};

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);
const GROW = Motion.duration.xslow;
const OUT = Motion.bezier.out;

/** The row's value at `now`: day 1 until `growAt`, then the score — grown on
 *  `score-bars-grow`'s ease-out when it is higher, at once when it isn't. */
function valueAt(now: number, from: number, to: number, growAt: number, grows: boolean): number {
  "worklet";
  if (now < growAt) return from;
  if (!grows) return to;
  const q = Math.min(1, (now - growAt) / GROW);
  return from + (to - from) * bezierAt(OUT, q);
}

/**
 * One dimension's score against day 1 (the check-in's result, spec §6.7): the
 * shipped `score-rows` row — token, name, bar, number — on a clock. The bar
 * stands at the day-1 value with a thin tick there; at `growAt` it grows to
 * the new value as the number counts up (`score-bars-grow`, `count-up`), or
 * both snap when the score is the same or lower. Reduce Motion: the clock is
 * at its end, so the bar is at the new value and the number shown.
 */
export function ScoreDeltaRow({
  dimensionId,
  name,
  from,
  to,
  max,
  t,
  growAt,
  grows,
  accessibilityLabel,
}: ScoreDeltaRowProps) {
  const { family } = resolveDimension(dimensionId);
  const start = from ?? to;
  const end = growAt + (grows ? GROW : 0);
  const pct = (v: number) => {
    "worklet";
    return max > 0 ? Math.min(1, Math.max(0, v / max)) * 100 : 0;
  };

  const fillStyle = useAnimatedStyle(() => ({
    width: `${pct(valueAt(t.get(), start, to, growAt, grows))}%`,
  }));
  // Once landed, the number is plain text: a re-render hands an animated input
  // its first text back over the count written on the UI thread.
  const [counted, setCounted] = useState(false);
  useAnimatedReaction(
    () => t.get() >= end,
    (done, before) => {
      if (done && !before) scheduleOnRN(setCounted, true);
    },
  );
  const countProps = useAnimatedProps(
    () =>
      ({ text: String(Math.round(valueAt(t.get(), start, to, growAt, grows))) }) as unknown as TextInputProps,
  );
  const countClass = "font-gabarito-semi-bold text-[14px] leading-[20px] tabular-nums text-content dark:text-content-dark";

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      className="flex-row items-center gap-[10px]"
    >
      <DimensionToken dimensionId={dimensionId} size={28} />
      <ThemedText type="label" numberOfLines={1} className="w-[112px]">
        {name}
      </ThemedText>
      <View className="flex-1 justify-center">
        <View className="h-[12px] overflow-hidden rounded-full bg-track dark:bg-track-dark">
          <Animated.View className={cn("h-full rounded-full", FAMILY[family].faceBg)} style={fillStyle} />
        </View>
        {/* Day 1, marked where it was: the bar leaves it, the tick stays. */}
        {from !== null ? (
          <View
            pointerEvents="none"
            className="absolute h-[18px] w-[2px] rounded-full bg-content dark:bg-content-dark"
            style={{ left: `${pct(from)}%`, marginLeft: -1 }}
          />
        ) : null}
      </View>
      {counted ? (
        <ThemedText className={cn("w-[28px] text-right", countClass)} style={{ includeFontPadding: false }}>
          {to}
        </ThemedText>
      ) : (
        <AnimatedTextInput
          editable={false}
          defaultValue={String(start)}
          animatedProps={countProps}
          underlineColorAndroid="transparent"
          className={cn("w-[28px]", countClass)}
          // `textAlign` inline: see `score-rows.tsx` (react-native-css's
          // TextInput mapping throws on a className alignment).
          style={{ padding: 0, includeFontPadding: false, textAlign: "right" }}
        />
      )}
    </View>
  );
}
