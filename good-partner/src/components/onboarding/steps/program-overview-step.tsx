import { View } from "react-native";
import { Rise } from "@/components/animation";
import { ProgramMeta } from "@/components/onboarding/program-meta";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useStepHud } from "@/components/onboarding/step-hud";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DimensionLabel, DimensionToken } from "@/components/ui/dimension-token";
import { EffortMeter } from "@/components/ui/effort-meter";
import { Copy } from "@/constants/copy";
import { useChrome } from "@/hooks/use-app-config";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { Program, ProgramWeek } from "@/utils/sanity/types/program";
import type { StepScreenProps } from "../step-types";

/** A week's dimension: its own focus, or the program's lead. */
const weekDimension = (week: ProgramWeek, program: Program) =>
  week.focusDimension ?? program.primaryDimension;

/**
 * The four weeks at a glance (`miniTrack`): each week's dimension as a disc
 * with its number, joined by a rule. Static and flat.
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
          <DimensionToken
            dimensionId={weekDimension(week, program)}
            size={44}
            label={String(week.weekNumber)}
          />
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
 * The chosen program before the account: its name and length, the four
 * weeks as a track, then the path. Nothing on it presses but the footer.
 */
export function ProgramOverviewStepScreen({
  step,
  answers,
  dimensions,
  onNext,
  isFirst,
}: StepScreenProps) {
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
  const s = step._type === "programOverviewStep" ? step : undefined;

  // Every hook runs before the early return below.
  useStepHud({
    showBack: !isFirst,
    showBar: false,
    night: false,
    footer: s
      ? {
          label: s.controlsConfig?.ctaLabel || s.freeWeekCta || Copy.overview.freeWeekCta,
          state: "ready",
          onPress: onNext,
        }
      : null,
  });

  if (!s) return null;

  return (
    <ScreenShell>
      <Rise index={0}>
        <View className="gap-[4px]">
          <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
            {s.title}
          </ThemedText>
          {selectedProgram ? (
            <ThemedText type="display" accessibilityRole="header">
              {selectedProgram.name}
            </ThemedText>
          ) : null}
          {s.tagline ? (
            <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
              {s.tagline}
            </ThemedText>
          ) : null}
          {selectedProgram ? (
            <View className="mt-[4px]">
              <ProgramMeta program={selectedProgram} />
            </View>
          ) : null}
        </View>
      </Rise>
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
