import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import { Motion } from "@/constants/motion";
import { usePrograms } from "@/hooks/use-programs";
import { rankPrograms } from "@/utils/scoring/match-program";
import type { StepScreenProps } from "../step-types";
import type { Program } from "@/utils/sanity/types/program";
import type { AppDimension, ScoreBand } from "@/utils/sanity/types/app-config";

function LoadingSkeleton() {
  return (
    <View className="flex-1 items-center justify-center p-6">
      <ActivityIndicator size="large" />
      <ThemedText className="mt-4 text-content-muted dark:text-content-muted-dark">
        Loading your results…
      </ThemedText>
    </View>
  );
}

function getScoreCopy(score: number, bands?: ScoreBand[]): string | undefined {
  return bands?.find((b) => score >= b.min && score <= b.max)?.copy;
}

/** Score bands read as sentence fragments ("suggests you're often…"). */
function scoreSentence(name: string, copy: string) {
  return `Your ${name.toLowerCase()} score ${copy}`;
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
    <View
      className="gap-2"
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${score} out of ${maxScore}. ${copy ?? ""}`}
    >
      <View className="flex-row items-baseline justify-between">
        <ThemedText className="font-gabarito-semi-bold text-base">
          {label}
        </ThemedText>
        <ThemedText className="font-gabarito-bold text-base">
          {score}
          <ThemedText className="text-sm text-content-muted dark:text-content-muted-dark">
            {" "}
            / {maxScore}
          </ThemedText>
        </ThemedText>
      </View>
      <View className="w-full h-2.5 bg-track dark:bg-track-dark rounded-full overflow-hidden">
        <View
          className="h-full bg-primary dark:bg-primary-dark rounded-full"
          style={{ width: `${pct * 100}%` }}
        />
      </View>
      {copy ? (
        <ThemedText
          type="small"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {scoreSentence(label, copy)}
        </ThemedText>
      ) : null}
    </View>
  );
}

const nameOf = (dimensions: AppDimension[], id: string) =>
  dimensions.find((d) => d.id === id)?.name ?? id;

/** The two dimensions the user scored lowest on, weakest first. */
function weakestTwo(scores: Record<string, number>, dimensions: AppDimension[]) {
  return dimensions
    .map((d) => ({ id: d.id, name: d.name, score: scores[d.id] ?? 0 }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);
}

/** "Recommended because …" line under the best-match program name. */
function matchReason(
  program: Program,
  dimensions: AppDimension[],
  weakest: { id: string }[],
) {
  const primary = nameOf(dimensions, program.primaryDimension);
  const supporting = nameOf(dimensions, program.supportingDimension);
  const hitsWeakest = weakest.some((w) => w.id === program.primaryDimension);
  return hitsWeakest
    ? `Recommended because ${primary} is where you scored lowest — this program works it with ${supporting}.`
    : `Built around ${primary}, supported by ${supporting}.`;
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
  const relationshipState = (answers.relationship_state as string) ?? "";
  const rankedPrograms = useMemo(() => {
    if (!dimensionScores || !programs || programs.length === 0) return [];
    return rankPrograms({
      dimensionScores,
      relationshipState,
      programs,
    });
  }, [dimensionScores, relationshipState, programs]);

  const weakest = useMemo(
    () => (dimensionScores ? weakestTwo(dimensionScores, dimensions) : []),
    [dimensionScores, dimensions],
  );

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
  const recommended = topPrograms[0]?.program;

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
          <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
            {step.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (step.subtitle ? 2 : 1)}
      >
        <View className="gap-5">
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

      {weakest.length === 2 && recommended ? (
        <FadeIn
          visible={visible}
          delay={Motion.stagger.base * (step.subtitle ? 3 : 2)}
        >
          <Surface>
            <ThemedText
              type="eyebrow"
              className="mb-2 text-content-muted dark:text-content-muted-dark"
            >
              Where to start
            </ThemedText>
            <ThemedText className="text-base">
              {weakest[0].name} ({weakest[0].score}) and {weakest[1].name} (
              {weakest[1].score}) are your lowest scores.{" "}
              <ThemedText className="font-gabarito-semi-bold text-base">
                {recommended.name}
              </ThemedText>{" "}
              is the program built around them.
            </ThemedText>
          </Surface>
        </FadeIn>
      ) : null}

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
            {topPrograms.map(({ program, eligible }, index) => {
              const programCard = step.programCards?.[index];
              const isBestMatch = index === 0 && eligible;
              return (
                <Surface key={program._id} emphasized={isBestMatch}>
                  <ThemedText
                    type="eyebrow"
                    className={
                      isBestMatch
                        ? "mb-2 text-primary dark:text-primary-dark"
                        : "mb-2 text-content-muted dark:text-content-muted-dark"
                    }
                  >
                    {isBestMatch ? "Best match" : "Alternative"}
                  </ThemedText>
                  <ThemedText className="text-xl font-gabarito-bold leading-7">
                    {program.name}
                  </ThemedText>
                  <ThemedText
                    type="small"
                    className="mt-1 text-content-muted dark:text-content-muted-dark"
                  >
                    {matchReason(program, dimensions, weakest)}
                  </ThemedText>
                  <ThemedText
                    type="small"
                    className="mt-3 mb-4 text-content-muted dark:text-content-muted-dark"
                  >
                    {program.weeks.length}{" "}
                    {program.weeks.length === 1 ? "week" : "weeks"} ·{" "}
                    {program.weeks.reduce(
                      (n, w) => n + (w.actions?.length ?? 0),
                      0,
                    )}{" "}
                    daily actions
                  </ThemedText>
                  <Button
                    variant={isBestMatch ? "filled" : "outline"}
                    intent={isBestMatch ? "primary" : "neutral"}
                    onPress={() => handleSelectProgram(program)}
                  >
                    {programCard?.ctaLabel ??
                      (isBestMatch ? "Choose this program" : "Preview")}
                  </Button>
                </Surface>
              );
            })}
          </View>
        </FadeIn>
      )}
    </ScreenShell>
  );
}
