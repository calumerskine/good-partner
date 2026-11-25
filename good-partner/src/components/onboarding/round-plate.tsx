import type { Ref } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { CarrySlot } from "@/components/stage/carry";
import { bezierAt } from "@/components/table/deal-pose";
import { ThemedText } from "@/components/themed-text";
import { DimensionToken } from "@/components/ui/dimension-token";
import { Motion } from "@/constants/motion";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import { platePhase } from "./rounds";
import type { StepMotion } from "./step-motion";

const P = Motion.table.round.plate;
const BACK = Motion.table.round.back;
/** The shortest a round's token is in the air. */
const FLOWN = Motion.table.round.flight.low;
const B = Motion.bezier;
/** The plate's cross-fade, back across a round's end (§6.4). */
const CROSS = Motion.duration.fast;
/** The token on the plate (§4), and on the one-line plate of a short screen (§7). */
const TOKEN = { full: 56, compact: 32 } as const;

const clamp01 = (v: number) => {
  "worklet";
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
};

type RoundPlateProps = {
  dimension: AppDimension;
  /** One line: a smaller token and the name, no summary (`plateCompact`). */
  compact: boolean;
  /** Read as one element (`plateLabel`): the round just done, the name, the line. */
  label: string;
  /** The step's part in the move under way; null off the wizard. */
  motion: StepMotion | null;
  /** Where focus goes when a round's first card arrives. */
  ref?: Ref<View>;
};

/**
 * A round's plate (§4): the dimension's token, its name and its one line,
 * above the hand, for both cards of the round. The token sits in a
 * `CarrySlot` (`tok:<id>`) so a round's end carries it to its socket in the
 * tray; the step's scope is the slot's.
 *
 * It moves on the wizard's clock with its card (`platePhase`): it rises in as
 * a round's hand is drawn (§6.1), stays still through the turn (§6.2), and at
 * a round's end its name and line fade while the token flies (§6.3). Back
 * across a round's end it cross-fades, its token fading in as it leaves the
 * tray (§6.4).
 */
export function RoundPlate({ dimension, compact, label, motion, ref }: RoundPlateProps) {
  const zero = useSharedValue(0);
  const t: SharedValue<number> = motion?.t ?? zero;
  const phase = motion ? platePhase(motion.role, motion.move, motion.reduced) : "rest";
  const size = compact ? TOKEN.compact : TOKEN.full;
  const summary = dimension.summary?.trim();

  const plateStyle = useAnimatedStyle(() => {
    const now = t.get();
    let opacity = 1;
    let y = 0;
    if (phase === "hidden") {
      opacity = 0;
    } else if (phase === "rise") {
      // Text and a flat token: ease-out, no overshoot.
      const u = bezierAt(B.out, clamp01((now - P.riseAt) / P.riseMs));
      opacity = u;
      y = P.rise * (1 - u);
    } else if (phase === "crossIn") {
      opacity = clamp01(now / CROSS);
    } else if (phase === "crossOut") {
      opacity = 1 - clamp01(now / CROSS);
    }
    return { opacity, transform: [{ translateY: y }] };
  });
  const textStyle = useAnimatedStyle(() => ({
    opacity: phase === "textOut" ? 1 - bezierAt(B.in, clamp01(t.get() / P.textOutMs)) : 1,
  }));
  // Back across a round's end the token comes home from the tray: it fades
  // in on the plate as it fades out of its socket. At a round's end the carry
  // hides it while it flies, and shows it again when the copy lands — by then
  // (no flight is shorter than `flight.low`) this plate has let it go.
  const [inFrom, inTo] = BACK.tokenIn;
  const tokenStyle = useAnimatedStyle(() => {
    const now = t.get();
    if (phase === "crossIn") return { opacity: clamp01((now - inFrom) / (inTo - inFrom)) };
    if (phase === "textOut") return { opacity: now >= FLOWN ? 0 : 1 };
    return { opacity: 1 };
  });

  return (
    <Animated.View style={plateStyle}>
      {/* A plain view takes focus (`sendAccessibilityEvent` wants a host view). */}
      <View
        ref={ref}
        accessible
        accessibilityLabel={label}
        className="flex-row items-center gap-[14px]"
      >
        <CarrySlot
          name={`tok:${dimension.id}`}
          render={() => <DimensionToken dimensionId={dimension.id} size={size} />}
        >
          <Animated.View style={tokenStyle}>
            <DimensionToken dimensionId={dimension.id} size={size} />
          </Animated.View>
        </CarrySlot>
        <Animated.View className="flex-1 gap-[2px]" style={textStyle}>
          <ThemedText type="heading">{dimension.name}</ThemedText>
          {!compact && summary ? (
            <ThemedText
              type="caption"
              numberOfLines={2}
              className="text-content-muted dark:text-content-muted-dark"
            >
              {summary}
            </ThemedText>
          ) : null}
        </Animated.View>
      </View>
    </Animated.View>
  );
}
