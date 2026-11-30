import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import { Rise, useSnapOnTouch } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { useShelve } from "@/components/onboarding/use-shelve";
import { SHELVED } from "../shelved";
import { matchReason, ProgramHero } from "@/components/program/program-offer";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DimensionLabel, DimensionToken } from "@/components/ui/dimension-token";
import { EffortMeter } from "@/components/ui/effort-meter";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useChrome } from "@/hooks/use-app-config";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { Program, ProgramWeek } from "@/utils/sanity/types/program";
import { weakestTwo } from "@/utils/scoring/weakest";
import type { StepScreenProps } from "../step-types";

/** A week's dimension: its own focus, or the program's lead. */
const weekDimension = (week: ProgramWeek, program: Program) =>
  week.focusDimension ?? program.primaryDimension;

/**
 * `mini-track-pop`: disc `k` scales from `scale.popFrom` (0.4) to 1 on
 * `spring.pop`, `stagger.tile` × k after the overview arrives, left to right.
 * The connectors are static. A touch-down lands them; Reduce Motion: Snap.
 */
function PopDisc({ index, children }: { index: number; children: React.ReactNode }) {
  const reduceMotion = useReduceMotion();
  // 0 → 1 drives the pop, so a touch can land it with the rest of the arrival.
  const pop = useSharedValue(reduceMotion ? 1 : 0);
  useSnapOnTouch([pop]);
  useEffect(() => {
    if (reduceMotion) return;
    pop.set(withDelay(Motion.stagger.tile * index, withSpring(1, Motion.spring.pop)));
  }, [reduceMotion, index, pop]);
  const style = useAnimatedStyle(() => {
    const p = pop.get();
    return { transform: [{ scale: Motion.scale.popFrom + (1 - Motion.scale.popFrom) * p }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * The four weeks at a glance (`miniTrack`): each week's dimension as a disc
 * with its number, joined by a rule. Flat; the discs pop in on arrival.
 */
function MiniTrack({ program }: { program: Program }) {
  return (
    <View
      className="flex-row items-center"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {program.weeks.map((week, i) => (
        <View key={week.weekNumber} className={i === 0 ? "flex-row items-center" : "flex-1 flex-row items-center"}>
          {i > 0 ? <View className="h-[4px] flex-1 bg-border-strong dark:bg-border-strong-dark" /> : null}
          <PopDisc index={i}>
            <DimensionToken
              dimensionId={weekDimension(week, program)}
              size={44}
              label={String(week.weekNumber)}
            />
          </PopDisc>
        </View>
      ))}
    </View>
  );
}

/**
 * The plan, week by week (`pathV2`): a numbered disc on a rule down the left,
 * and a flat card with the week's theme, what you do, its dimension and its
 * effort. The disc wears a ring of paper so the rule stops short of it.
 */
function WeekPath({ program, dimensions }: { program: Program; dimensions: AppDimension[] }) {
  const chrome = useChrome();
  return (
    <View className="gap-[12px]">
      <View
        pointerEvents="none"
        className="rounded-[4px] bg-border-strong dark:bg-border-strong-dark"
        style={{ position: "absolute", left: 18, top: 24, bottom: 24, width: 4 }}
      />
      {program.weeks.map((week) => {
        const dimensionId = weekDimension(week, program);
        const name = dimensions.find((d) => d.id === dimensionId)?.name ?? "";
        return (
          <View key={week.weekNumber} className="flex-row items-start gap-[12px]">
            <View className="pt-[16px]">
              {/* The paper ring takes no room: it only cuts the rule behind the disc. */}
              <View className="-m-[4px] rounded-full bg-canvas p-[4px] dark:bg-canvas-dark">
                <DimensionToken dimensionId={dimensionId} size={40} label={String(week.weekNumber)} />
              </View>
            </View>
            <Card className="flex-1 gap-[4px]">
              <ThemedText type="subhead">{week.theme}</ThemedText>
              <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
                {week.outcome ?? week.primaryFocus}
              </ThemedText>
              <View className="mt-[6px] flex-row items-center justify-between gap-[12px]">
                <DimensionLabel dimensionId={dimensionId} name={name} />
                {week.intensityTarget ? (
                  <EffortMeter
                    level={week.intensityTarget}
                    label={chrome.effort[week.intensityTarget]}
                  />
                ) : null}
              </View>
            </Card>
          </View>
        );
      })}
    </View>
  );
}

/**
 * The chosen program before the account ("Preview"). Its top is the program's
 * card on its deck, the same shape as on the results (`ProgramHero` without
 * its buttons), so it arrives with the pan from the results looking like the
 * card that was there, and the deck is on screen to be shelved from here too
 * (`onboarding-arrivals-lab.html`).
 * Under it, the four weeks as a track, then the path. Nothing on it presses
 * but the footer, which shelves the card into the corner deck as it goes on.
 */
export function ProgramOverviewStepScreen({
  step,
  answers,
  dimensions,
  onAnswer,
  onNext,
  isFirst,
}: StepScreenProps) {
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  const s = step._type === "programOverviewStep" ? step : undefined;
  // The results' copy for the card: the same words as where it came from.
  const results = useOnboardingFlow().data?.steps.find((x) => x._type === "resultsStep");
  const r = Copy.results;
  const scores = answers.dimensionScores as Record<string, number> | undefined;
  const weakest = scores ? weakestTwo(scores, dimensions) : [];
  const shelve = useShelve();
  const going = useRef(false);
  const goOn = () => {
    if (going.current) return;
    going.current = true;
    // The card and its deck leave on the press for the corner deck; a back to
    // here brings it out again (the wizard's shelve carry).
    onAnswer(SHELVED, true);
    shelve(onNext);
  };

  // Every hook runs before the early return below.
  useStepHud({
    showBack: !isFirst,
    showTray: false,
    night: false,
    footer: s
      ? {
          label: s.controlsConfig?.ctaLabel || s.freeWeekCta || Copy.overview.freeWeekCta,
          state: "ready",
          onPress: goOn,
        }
      : null,
  });

  if (!s) return null;

  return (
    <ScreenShell>
      {selectedProgram ? (
        // Not a rise: the card arrives with the pan, drawn as it was on the results.
        <View>
          <ProgramHero
            program={selectedProgram}
            bestMatch
            bestMatchLabel={(results?._type === "resultsStep" ? results.bestMatchLabel : undefined) ?? r.bestMatchLabel}
            reason={matchReason(selectedProgram, dimensions, weakest, {
              weakest: (results?._type === "resultsStep" ? results.matchReasonWeakest : undefined) ?? r.matchReasonWeakest,
              fallback: (results?._type === "resultsStep" ? results.matchReasonDefault : undefined) ?? r.matchReasonDefault,
            })}
            deck="rest"
            nameIsHeader
          />
        </View>
      ) : null}
      {s.tagline ? (
        <Rise index={0}>
          <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
            {s.tagline}
          </ThemedText>
        </Rise>
      ) : null}
      {selectedProgram ? (
        <>
          <Rise index={1}>
            <MiniTrack program={selectedProgram} />
          </Rise>
          <Rise index={2}>
            <WeekPath program={selectedProgram} dimensions={dimensions} />
          </Rise>
        </>
      ) : null}
    </ScreenShell>
  );
}
