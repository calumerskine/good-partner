import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, type ColorToken } from "@/theme";
import { cn } from "@/utils/cn";
import { rulerTicks } from "@/utils/program/ruler-ticks";
import type { ProgressStyle } from "@/utils/theme/visual-style";

type RulerProgressProps = {
  /** 1-based day being shown. */
  currentStep: number;
  totalSteps: number;
  /** Days per week — every Nth tick is drawn taller. */
  weekLength?: number;
  variant?: ProgressStyle;
  /** Which `Colors` entry marks the current step. */
  accentToken?: ColorToken;
  /** Mono caption beside the numeral, e.g. "of twenty · 5 min". */
  label?: string;
  /** Mono caption pinned right, e.g. the week's theme. */
  meta?: string;
  className?: string;
};

const TICK_HEIGHT = { past: 13, current: 19, future: 9 } as const;
const WEEK_END_BONUS = 5;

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
  variant = "ruler",
  accentToken = "accent",
  label,
  meta,
  className,
}: RulerProgressProps) {
  const scheme = useColorScheme();
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const accent = c[accentToken];
  const ticks = rulerTicks(currentStep, totalSteps, weekLength);

  const tickColor = { past: c.content, current: accent, future: c.border };

  // Pad against the widest step so the numeral never reflows: "08", not "8".
  const numeral = String(Math.max(currentStep, 0)).padStart(
    String(Math.max(totalSteps, 1)).length,
    "0",
  );

  return (
    <View
      className={cn("gap-3", className)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: totalSteps, now: currentStep }}
    >
      {ticks.length > 0 ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {variant === "ruler" ? (
            <>
              <View style={{ height: 1, backgroundColor: c.borderStrong }} />
              <View className="flex-row items-start justify-between">
                {ticks.map((t) => (
                  <View
                    key={t.day}
                    style={{
                      width: t.state === "current" ? 2.5 : 1.5,
                      height:
                        TICK_HEIGHT[t.state] + (t.weekEnd ? WEEK_END_BONUS : 0),
                      backgroundColor: tickColor[t.state],
                    }}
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
        <ThemedText type="numeralSerif" style={{ color: accent }}>
          {numeral}
        </ThemedText>
        {label ? (
          <ThemedText
            type="labelMono"
            className="flex-shrink text-content-muted dark:text-content-muted-dark"
            numberOfLines={1}
          >
            {label}
          </ThemedText>
        ) : null}
        {meta ? (
          <ThemedText
            type="labelMono"
            numberOfLines={1}
            className="ml-auto flex-shrink text-content-muted dark:text-content-muted-dark"
          >
            {meta}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}
