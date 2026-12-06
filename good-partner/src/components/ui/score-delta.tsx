import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { objectType, ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { cn } from "@/utils/cn";
import { Icon } from "./icon";
import { deltaFigure, deltaLook } from "./score-delta-look";

export type ScoreDeltaProps = {
  /** The dimension, by name. */
  name?: string;
  from: number;
  to: number;
  /** `success`: paper, Today's score strip. `mint`: the night ground, the program moment. */
  tone: "success" | "mint";
  /** Omitted: at rest. `false`: the name and `from` only. True at mount or turning true: `to` lands after `delay`. */
  play?: boolean;
  delay?: number;
  /** What a screen reader says in place of the figures. Without it the part is hidden from one. */
  accessibilityLabel?: string;
};

/** Lifts the arrow glyph off the baseline to where the lab's "→" sits. */
const ARROW_LIFT = 3;

/**
 * A score moving (the lab's `.scorestrip .delta` and `bonusR1`): where it
 * was, an arrow, where it is. When it plays, the new figure lands: it pops
 * from `scale.popFrom` on paper, or drops in from nothing on the night ground,
 * on `spring.pop`, once per value of `play`. Reduce Motion: it is there.
 */
export function ScoreDelta({ name, from, to, tone, play, delay = 0, accessibilityLabel }: ScoreDeltaProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const reduceMotion = useReduceMotion();
  const look = deltaLook(play, reduceMotion);
  const start = tone === "mint" ? 0 : Motion.scale.popFrom;
  const scale = useSharedValue(look.to === "lands" ? start : 1);
  const shown = useSharedValue(look.to === "rest" ? 1 : 0);
  const was = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    const before = was.current;
    was.current = play;
    // Lands once per value of `play`: a re-render while it is still true changes nothing.
    if (look.to === "lands" && before === true) return;
    cancelAnimation(scale);
    cancelAnimation(shown);
    if (look.to === "rest") {
      scale.set(1);
      shown.set(1);
      return;
    }
    if (look.to === "hidden") {
      shown.set(0);
      return;
    }
    scale.set(start);
    shown.set(0);
    shown.set(withDelay(delay, withTiming(1, { duration: Motion.duration.instant })));
    scale.set(withDelay(delay, withSequence(withTiming(start, { duration: Motion.duration.instant }), withSpring(1, Motion.spring.pop))));
  }, [play, look.to, delay, start, scale, shown]);

  // Gone: the landing stops with it.
  useEffect(
    () => () => {
      cancelAnimation(scale);
      cancelAnimation(shown);
    },
    [scale, shown],
  );

  const nowStyle = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: scale.get() }] }));

  const night = tone === "mint";
  const muted = night ? Colors[scheme].navyMuted : Colors[scheme].contentMuted;
  const mutedText = night ? "text-navy-muted dark:text-navy-muted-dark" : "text-content-muted dark:text-content-muted-dark";
  const delta = (
    <View className="flex-row items-baseline gap-[8px]">
      <ThemedText allowFontScaling={false} className={cn(night ? objectType.deltaWasNight : objectType.deltaWas, mutedText)}>
        {deltaFigure(from)}
      </ThemedText>
      <View style={{ opacity: look.arrow ? 1 : 0, marginBottom: ARROW_LIFT }}>
        <Icon name="arrow" size={16} color={muted} />
      </View>
      <Animated.View style={nowStyle}>
        <ThemedText
          allowFontScaling={false}
          className={cn(
            night ? objectType.deltaNowNight : objectType.deltaNow,
            night ? "text-done-face dark:text-done-face-dark" : "text-success dark:text-success-dark",
          )}
        >
          {deltaFigure(to)}
        </ThemedText>
      </Animated.View>
    </View>
  );

  return (
    <View
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={accessibilityLabel === undefined}
      importantForAccessibility={accessibilityLabel === undefined ? "no-hide-descendants" : "yes"}
      className={night ? "flex-row items-baseline gap-[10px]" : "gap-[4px]"}
    >
      {name ? (
        <ThemedText type="meta" className={night ? "text-navy-muted dark:text-navy-muted-dark" : undefined}>
          {name}
        </ThemedText>
      ) : null}
      {delta}
    </View>
  );
}
