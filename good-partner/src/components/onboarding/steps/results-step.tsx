import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { usePrograms } from "@/hooks/use-programs";
import { rankPrograms } from "@/utils/scoring/match-program";
import type { StepScreenProps } from "../step-types";
import type { Program } from "@/utils/sanity/types/program";
import type { ScoreBand } from "@/utils/sanity/types/app-config";
import { Button } from "@/components/ui/button";

function LoadingSkeleton() {
  return (
    <View className="flex-1 items-center justify-center p-6">
      <ActivityIndicator size="large" />
      <ThemedText className="mt-4 opacity-60">Loading your results…</ThemedText>
    </View>
  );
}

function getScoreCopy(score: number, bands?: ScoreBand[]): string | undefined {
  return bands?.find((b) => score >= b.min && score <= b.max)?.copy;
}

function ScoreBar({
  label,
  score,
  maxScore = 100,
  copy,
}: {
  label: string;
  score: number;
  maxScore?: number;
  copy?: string;
}) {
  const pct = Math.min(score / maxScore, 1);
  return (
    <View className="gap-1">
      <View className="flex-row justify-between">
        <ThemedText type="small">{label}</ThemedText>
        <ThemedText type="small" className="opacity-60">
          {score}
        </ThemedText>
      </View>
      <View className="w-full h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
        <View
          className="h-full bg-primary dark:bg-primary-dark rounded-full"
          style={{ width: `${pct * 100}%` }}
        />
      </View>
      {copy ? (
        <ThemedText type="small" className="opacity-60">
          {copy}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function ResultsStepScreen({
  step,
  dimensions,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const dimensionScores = answers.dimensionScores as
    | Record<string, number>
    | undefined;
  const [visible, setVisible] = useState(true);
  const { data: programs, isLoading: programsLoading } = usePrograms();

  // Every hook below must stay unconditional: `dimensionScores` arrives
  // asynchronously, so returning early before these would change the hook
  // count between renders and crash React.
  const dimensionsWithAnswers = useMemo(
    () =>
      dimensions.map((d) => ({
        ...d,
        answer: dimensionScores?.[d.id],
      })),
    [dimensions, dimensionScores],
  );

  const relationshipState = (answers.relationship_state as string) ?? "";
  const rankedPrograms = useMemo(() => {
    if (!dimensionScores || !programs || programs.length === 0) return [];
    return rankPrograms({
      dimensionScores,
      relationshipState,
      programs,
    });
  }, [dimensionScores, relationshipState, programs]);

  const handleSelectProgram = useCallback(
    (program: Program) => {
      onAnswer("selectedProgram", program);
      setVisible(false);
      setTimeout(onNext, Motion.duration.base);
    },
    [onAnswer, onNext],
  );

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  if (step._type !== "resultsStep") return null;
  if (!dimensionScores) return <LoadingSkeleton />;

  const topPrograms = rankedPrograms.slice(0, 3);

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={step.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {step.title}
        </ThemedText>
      </FadeIn>
      {step.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="opacity-60 text-center">
            {step.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (step.subtitle ? 2 : 1)}
      >
        <SpiderGraph dimensions={dimensionsWithAnswers} />
      </FadeIn>

      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (step.subtitle ? 3 : 2)}
      >
        <View className="gap-4">
          {dimensions.map((d) => {
            const score = dimensionScores[d.id] ?? 0;
            return (
              <ScoreBar
                key={d.id}
                label={d.name}
                score={score}
                copy={getScoreCopy(score, d.scoreBands)}
              />
            );
          })}
        </View>
      </FadeIn>

      {programsLoading ? (
        <FadeIn visible={visible}>
          <ActivityIndicator />
        </FadeIn>
      ) : (
        <FadeIn
          visible={visible}
          delay={Motion.stagger.base * (step.subtitle ? 4 : 3)}
        >
          <View className="gap-4">
            {topPrograms.map(({ program, score, eligible }, index) => {
              const programCard = step.programCards?.[index];
              const isBestMatch = index === 0 && eligible;
              return (
                <View
                  key={program._id}
                  className="bg-canvas dark:bg-canvas-dark rounded-xl p-4 border border-stone-200 dark:border-stone-700"
                >
                  <View className="flex-row justify-between items-center mb-1">
                    <ThemedText type="default">{program.name}</ThemedText>
                    {isBestMatch ? (
                      <ThemedText type="small" className="opacity-60">
                        Best match
                      </ThemedText>
                    ) : !eligible ? (
                      <ThemedText type="small" className="opacity-40">
                        Alternative
                      </ThemedText>
                    ) : null}
                  </View>
                  <ThemedText type="small" className="opacity-60">
                    {program.primaryDimension} · {program.supportingDimension}
                  </ThemedText>
                  <ThemedText type="small" className="opacity-40 mb-2">
                    {program.weeks.length}{" "}
                    {program.weeks.length === 1 ? "week" : "weeks"}
                  </ThemedText>
                  <Button
                    variant="text"
                    intent="neutral"
                    onPress={() => handleSelectProgram(program)}
                  >
                    {programCard?.ctaLabel ?? "Start this program"}
                  </Button>
                </View>
              );
            })}
          </View>
        </FadeIn>
      )}
    </ScreenShell>
  );
}
