import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Keyframe,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Families } from "@/theme";
import { cn } from "@/utils/cn";
import { FAMILY } from "@/utils/theme/family";
import { Icon } from "./icon";
import { Ledge } from "./ledge";
import { useOnNavy } from "./navy";

type StreakPieceProps = {
  count: number;
  /** "day streak". The piece reads as "4 day streak". */
  label: string;
};

/**
 * `streak-roll`, the number's two halves: the old one leaves 20px up over
 * `dur-fast`, ease-in; the new one comes up from 20px below over `dur-base`,
 * ease-out, `roll.lag` later. Inside a clip one line high.
 */
const rollOut = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }] },
  100: { opacity: 0, transform: [{ translateY: -Motion.roll.distance }], easing: Motion.easing.in },
}).duration(Motion.duration.fast);

const rollIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: Motion.roll.distance }] },
  100: { opacity: 1, transform: [{ translateY: 0 }], easing: Motion.easing.out },
})
  .duration(Motion.duration.base)
  .delay(Motion.roll.lag);

/**
 * The streak (`streakPiece`): the two-shapes mark, the count and a label in a
 * pill. **Static** — no slab, it does not press. Nothing for a streak of
 * zero. It takes the width of its row, so place it in a row (`items-end`
 * beside the numeral), not a column that would stretch it. On navy the pill takes the `navy-2` face and a `navy-track` outline.
 */
export function StreakPiece({ count, label }: StreakPieceProps) {
  const onNavy = useOnNavy();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  // `streak-roll` plays only when the count goes up on a piece already on
  // screen: each rise is a new key, so the old number leaves and the new one
  // arrives. A drop or a reset keeps the key and snaps — a loss is never
  // animated. First mount never rolls.
  const [shown, setShown] = useState({ count, rolls: 0 });
  if (shown.count !== count) {
    setShown({ count, rolls: count > shown.count ? shown.rolls + 1 : shown.rolls });
  }
  const rolling = shown.rolls > 0 && !reduceMotion;
  // The piece squashes to `scale.squash` and springs back on `spring.pop`
  // with the new number (peak about 1.02).
  const squash = useSharedValue(1);
  useEffect(() => {
    if (shown.rolls === 0 || reduceMotion) return;
    squash.set(
      withDelay(
        Motion.roll.lag,
        withSequence(
          withTiming(Motion.scale.squash, { duration: Motion.duration.instant }),
          withSpring(1, Motion.spring.pop),
        ),
      ),
    );
  }, [shown.rolls, reduceMotion, squash]);
  const squashStyle = useAnimatedStyle(() => ({ transform: [{ scale: squash.get() }] }));
  if (count <= 0) return null;
  const ink = onNavy ? Colors[scheme].navyInk : Families.action[scheme].ink;
  // On navy the context already gives the navy ink.
  const inkText = onNavy ? undefined : FAMILY.action.inkText;
  return (
    // Auto-width: 9 → 10 grows on a layout transition rather than a jump.
    <Animated.View
      accessible
      accessibilityLabel={`${count} ${label}`}
      layout={LinearTransition}
      style={squashStyle}
    >
      <Ledge
        family="action"
        tone="soft"
        radius="pill"
        onNavy={onNavy}
        fit
        faceClassName={
          onNavy
            ? "flex-row items-center gap-[6px] border-navy-track bg-navy-2 py-[8px] pl-[10px] pr-[14px] dark:border-navy-track-dark dark:bg-navy-2-dark"
            : "flex-row items-center gap-[6px] py-[8px] pl-[10px] pr-[14px]"
        }
      >
        <Icon name="pair" size={22} color={ink} />
        <View className="h-[20px] overflow-hidden">
          <Animated.View
            key={shown.rolls}
            // A number only ever leaves on a rise (the key changes only then), and
            // it carries `exiting` from its own last render — so it is always set.
            entering={rolling ? rollIn : undefined}
            exiting={reduceMotion ? undefined : rollOut}
          >
            <ThemedText
              allowFontScaling={false}
              className={cn("text-[20px] leading-[20px] font-gabarito-black", inkText)}
            >
              {count}
            </ThemedText>
          </Animated.View>
        </View>
        <ThemedText
          allowFontScaling={false}
          className={cn("text-[14px] leading-[18px] font-gabarito-medium", inkText)}
        >
          {label}
        </ThemedText>
      </Ledge>
    </Animated.View>
  );
}
