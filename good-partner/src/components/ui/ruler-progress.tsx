import { ThemedText } from "@/components/themed-text";
import { useAppConfig } from "@/hooks/use-app-config";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors, type ColorToken } from "@/theme";
import { cn } from "@/utils/cn";
import {
  revealSchedule,
  type Reveal,
  type RevealEntry,
} from "@/utils/program/reveal-schedule";
import { rulerTicks } from "@/utils/program/ruler-ticks";
import { resolveProgressStyle } from "@/utils/theme/visual-style";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

type RulerProgressProps = {
  /** 1-based day being shown. */
  currentStep: number;
  totalSteps: number;
  /** Days per week — every Nth tick is drawn taller. */
  weekLength?: number;
  /** Replaces the figure — the program-complete count-up. Padded like the default. */
  numeral?: number;
  /** Which `Colors` entry marks the current step. */
  accentToken?: ColorToken;
  /** Caption beside the numeral, e.g. "of twenty · 5 min". */
  label?: string;
  /** Caption pinned right, e.g. the week's theme. */
  meta?: string;
  className?: string;
  /** Set only by celebration screens. Absent on Today, where the ruler is a
   *  static record rather than an event. */
  reveal?: Reveal;
  /** Fires once when the last tick of the reveal has settled. */
  onRevealSettled?: () => void;
};

const TICK_HEIGHT = { past: 13, current: 19, future: 9 } as const;
const WEEK_END_BONUS = 5;

/** How much taller a tick swells at the peak of a flare. */
const FLARE_SCALE = 0.35;

type RulerTickProps = {
  height: number;
  width: number;
  color: string;
  accent: string;
  /** Absent when this tick is not part of the reveal — it renders statically. */
  entry?: RevealEntry;
  reduceMotion: boolean;
  onSettled?: () => void;
};

/**
 * One mark. Animates `scaleY` from the top rather than `height`, so twenty of
 * these do not relayout the row on every frame.
 *
 * With no `entry` the shared values sit at their resting positions and this is
 * the same static `View` it has always been — which is what keeps Today
 * unchanged.
 */
function RulerTick({
  height,
  width,
  color,
  accent,
  entry,
  reduceMotion,
  onSettled,
}: RulerTickProps) {
  const grow = useSharedValue(entry?.motion === "grow" ? 0 : 1);
  const flare = useSharedValue(0);

  // Destructured to primitives so the effect depends on values, not on
  // `entry`'s object identity — `schedule`/`ticks` are rebuilt every render
  // with no useMemo, so a fresh-but-equal `entry` must not restart the
  // animation mid-flight.
  const revealDay = entry?.day;
  const revealDelay = entry?.delay;
  const revealMotion = entry?.motion;

  useEffect(() => {
    if (revealDay === undefined || revealDelay === undefined || !revealMotion)
      return;

    // Same end state, reached instantly. Still fire the settle callback so
    // whatever the caller does at the end of a reveal (a haptic) still
    // happens — guarded the same shape as the animated branches below
    // (`if (finished && onSettled)`), even though this path always
    // "finishes": no `runOnJS` needed, this callback already runs on the JS
    // thread inside the effect, unlike the UI-thread animation callbacks.
    if (reduceMotion) {
      grow.value = 1;
      flare.value = 0;
      if (onSettled) onSettled();
      return;
    }

    if (revealMotion === "grow") {
      grow.value = 0;
      grow.value = withDelay(
        revealDelay,
        withSpring(1, Motion.springBouncy, (finished) => {
          if (finished && onSettled) runOnJS(onSettled)();
        }),
      );
    } else {
      grow.value = 1;
      flare.value = 0;
      flare.value = withDelay(
        revealDelay,
        withSequence(
          withTiming(1, {
            duration: Motion.duration.fast,
            easing: Motion.easing.standard,
          }),
          withTiming(
            0,
            { duration: Motion.duration.slow, easing: Motion.easing.exit },
            (finished) => {
              if (finished && onSettled) runOnJS(onSettled)();
            },
          ),
        ),
      );
    }
  }, [
    revealDay,
    revealDelay,
    revealMotion,
    reduceMotion,
    grow,
    flare,
    onSettled,
  ]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: grow.value * (1 + flare.value * FLARE_SCALE) }],
    backgroundColor: interpolateColor(flare.value, [0, 1], [color, accent]),
  }));

  return (
    <Animated.View style={[{ width, height, transformOrigin: "top" }, style]} />
  );
}

/**
 * A measuring rule, not a progress bar.
 *
 * A percentage bar answers "how much is left", which is the wrong question for
 * a daily practice — the point is that each day is a discrete mark you made.
 * So: one tick per day, past days cut in ink, today in the accent, the days
 * ahead faint. Week boundaries stand taller because the week is a real unit
 * here (week themes, week-complete celebrations), not decoration.
 */
export function RulerProgress({
  currentStep,
  totalSteps,
  weekLength = 5,
  numeral,
  accentToken = "accent",
  label,
  meta,
  className,
  reveal,
  onRevealSettled,
}: RulerProgressProps) {
  // Global, not per-page: one look for every ruler in the app. Config is
  // loaded before the shell renders, so this never waits on a fetch.
  const { data: config } = useAppConfig();
  const variant = resolveProgressStyle(config?.progressStyle);
  const scheme = useColorScheme();
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const accent = c[accentToken];
  const ticks = rulerTicks(currentStep, totalSteps, weekLength);

  const reduceMotion = useReduceMotion();
  const schedule = reveal ? revealSchedule(ticks, reveal, weekLength) : [];
  const lastRevealedDay = schedule.at(-1)?.day;

  // Only the ruler animates a reveal. Dots and the bar still owe the caller its
  // settle callback — Today closes its first-run latch on it, and every
  // celebration fires its haptic from it.
  const settleNow = reveal !== undefined && variant !== "ruler";
  useEffect(() => {
    if (settleNow) onRevealSettled?.();
  }, [settleNow, onRevealSettled]);

  const tickColor = { past: c.content, current: accent, future: c.border };

  // Pad against the widest step so the figure never reflows: "08", not "8".
  const figure = String(Math.max(numeral ?? currentStep, 0)).padStart(
    String(Math.max(totalSteps, 1)).length,
    "0",
  );

  return (
    <View
      className={cn("gap-4", className)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: totalSteps, now: currentStep }}
    >
      {ticks.length > 0 ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {variant === "ruler" ? (
            <>
              <View style={{ height: 1, backgroundColor: c.borderStrong }} />
              <View className="flex-row items-start justify-between">
                {ticks.map((t) => (
                  <RulerTick
                    key={t.day}
                    width={t.state === "current" ? 2.5 : 1.5}
                    height={
                      TICK_HEIGHT[t.state] + (t.weekEnd ? WEEK_END_BONUS : 0)
                    }
                    color={tickColor[t.state]}
                    accent={accent}
                    entry={schedule.find((e) => e.day === t.day)}
                    reduceMotion={reduceMotion}
                    onSettled={
                      t.day === lastRevealedDay ? onRevealSettled : undefined
                    }
                  />
                ))}
              </View>
            </>
          ) : variant === "dots" ? (
            <View className="flex-row flex-wrap items-center gap-1.5 py-1.5">
              {ticks.map((t) => (
                <View
                  key={t.day}
                  style={{
                    width: t.state === "current" ? 9 : 6,
                    height: t.state === "current" ? 9 : 6,
                    borderRadius: 999,
                    backgroundColor: tickColor[t.state],
                  }}
                />
              ))}
            </View>
          ) : (
            <View
              className="h-0.5 overflow-hidden"
              style={{ backgroundColor: c.border }}
            >
              <View
                style={{
                  width: `${Math.min(Math.max(currentStep / Math.max(totalSteps, 1), 0), 1) * 100}%`,
                  height: "100%",
                  backgroundColor: accent,
                }}
              />
            </View>
          )}
        </View>
      ) : null}

      <View className="flex-row items-baseline gap-3">
        <ThemedText type="numeral" style={{ color: accent }}>
          {figure}
        </ThemedText>
        {label ? (
          <ThemedText
            type="overline"
            className="shrink-0 text-content-muted dark:text-content-muted-dark"
            numberOfLines={1}
          >
            {label}
          </ThemedText>
        ) : null}
        {meta ? (
          <ThemedText
            type="overline"
            numberOfLines={1}
            className="ml-auto shrink-0 text-content-muted dark:text-content-muted-dark"
          >
            {meta}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}
