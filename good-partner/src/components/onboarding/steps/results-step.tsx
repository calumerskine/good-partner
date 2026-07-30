import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { Surface } from "@/components/ui/surface";
import { Motion } from "@/constants/motion";
import { usePrograms } from "@/hooks/use-programs";
import { calculateScores } from "@/utils/scoring/calculate-scores";
import { rankPrograms } from "@/utils/scoring/match-program";
import type { StepScreenProps } from "../step-types";
import type { Program } from "@/utils/sanity/types/program";
import type { AppDimension, ScoreBand } from "@/utils/sanity/types/app-config";

function LoadingSkeleton() {
  return (
    <View className="flex-1 items-center justify-center gap-4 p-6">
      <ActivityIndicator size="large" />
      <ThemedText
        type="labelMono"
        className="text-content-muted dark:text-content-muted-dark"
      >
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

/** One score, one line: name — rule — figure. */
function ScoreRow({
  label,
  score,
  maxScore = 100,
}: {
  label: string;
  score: number;
  maxScore?: number;
}) {
  const pct = Math.min(score / maxScore, 1);
  return (
    <View
      className="flex-row items-center gap-4"
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${score} out of ${maxScore}.`}
    >
      <ThemedText type="labelSans" className="w-24">
        {label}
      </ThemedText>
      <View className="flex-1 h-0.5 bg-track dark:bg-track-dark overflow-hidden">
        <View
          className="h-full bg-accent dark:bg-accent-dark"
          style={{ width: `${pct * 100}%` }}
        />
      </View>
      {/* The denominator stays muted — the score is the figure, the scale is
          just the caption on it. */}
      <ThemedText type="ledgerNumber" className="w-[68px] text-right">
        {score}
        <ThemedText
          type="ledgerNumber"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {" / "}
          {maxScore}
        </ThemedText>
      </ThemedText>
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

/** The one-line why, under a program's name. */
function matchReason(
  program: Program,
  dimensions: AppDimension[],
  weakest: { id: string }[],
) {
  const primary = nameOf(dimensions, program.primaryDimension);
  const supporting = nameOf(dimensions, program.supportingDimension);
  const hitsWeakest = weakest.some((w) => w.id === program.primaryDimension);
  return hitsWeakest
    ? `Works ${primary}, your lowest score, with ${supporting}.`
    : `Built around ${primary} and ${supporting}.`;
}

function programLength(program: Program) {
  const weeks = program.weeks.length;
  const actions = program.weeks.reduce((n, w) => n + (w.actions?.length ?? 0), 0);
  return `${weeks} ${weeks === 1 ? "week" : "weeks"} · ${actions} daily actions`;
}

export function ResultsStepScreen({
  step,
  dimensions,
  answers,
  allQuestions,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const [visible, setVisible] = useState(true);
  const { data: programs, isLoading: programsLoading } = usePrograms();

  // Every hook below must stay unconditional: `dimensionScores` can be absent
  // on the first render, so returning early before these would change the hook
  // count between renders and crash React.

  // The wizard computes these when leaving the last quiz question. Recomputing
  // is the recovery path for a session resumed from a SQLite row written before
  // that was saved correctly — otherwise this screen never leaves its skeleton.
  const dimensionScores = useMemo(() => {
    const saved = answers.dimensionScores as Record<string, number> | undefined;
    if (saved) return saved;
    const recomputed = calculateScores({ questions: allQuestions, answers })
      .dimensionScores;
    return Object.keys(recomputed).length > 0 ? recomputed : undefined;
  }, [answers, allQuestions]);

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
      // Carry recovered scores back into the answers, or completion writes a
      // profile with no dimension_scores and the spider graph comes up empty.
      if (!answers.dimensionScores && dimensionScores) {
        onAnswer("dimensionScores", dimensionScores);
      }
      onAnswer("selectedProgram", program);
      setVisible(false);
      setTimeout(onNext, Motion.duration.base);
    },
    [answers.dimensionScores, dimensionScores, onAnswer, onNext],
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

  // Two, not three: the third card was a second identical "Alternative" that
  // only added scroll. Bump it back if the catalog ever justifies a shortlist.
  const topPrograms = rankedPrograms.slice(0, 2);
  const recommended = topPrograms[0]?.program;
  const weakestCopy = weakest[0]
    ? getScoreCopy(
        weakest[0].score,
        dimensions.find((d) => d.id === weakest[0].id)?.scoreBands,
      )
    : undefined;

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={step.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="displaySerif">{step.title}</ThemedText>
      </FadeIn>
      {step.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText
            type="bodySans"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {step.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}

      {/* Scores and their reading are one block, not two competing ones. */}
      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (step.subtitle ? 2 : 1)}
      >
        <Section label="Your scores" className="gap-4 pt-6">
          <View className="gap-3.5">
            {dimensions.map((d) => (
              <ScoreRow
                key={d.id}
                label={d.name}
                score={dimensionScores[d.id] ?? 0}
              />
            ))}
          </View>

          {weakest.length === 2 && recommended ? (
            // Set as a note rather than a card: an accent rule down the side,
            // like the "why this matters" aside on Today's action.
            <View className="mt-2 gap-2 border-l-2 border-accent dark:border-accent-dark pl-4">
              <ThemedText
                type="labelMono"
                className="text-content-muted dark:text-content-muted-dark"
              >
                Where to start
              </ThemedText>
              <ThemedText type="bodySans">
                {weakest[0].name} ({weakest[0].score}) and {weakest[1].name} (
                {weakest[1].score}) are your lowest scores.{" "}
                <ThemedText type="labelSans">{recommended.name}</ThemedText> is
                the program built around them.
              </ThemedText>
              {weakestCopy ? (
                <ThemedText
                  type="captionSans"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {scoreSentence(weakest[0].name, weakestCopy)}
                </ThemedText>
              ) : null}
            </View>
          ) : null}
        </Section>
      </FadeIn>

      <FadeIn
        visible={visible}
        delay={Motion.stagger.base * (step.subtitle ? 3 : 2)}
      >
        <Section label="Your program" className="gap-5 pt-6">
          {programsLoading ? (
            <ActivityIndicator />
          ) : (
            topPrograms.map(({ program, eligible }, index) => {
              const programCard = step.programCards?.[index];
              const isBestMatch = index === 0 && eligible;
              return (
                // Boxed on purpose — the one screen whose job is comparing
                // several things side by side.
                <Surface
                  key={program._id}
                  emphasized={isBestMatch}
                  className={isBestMatch ? "gap-5 p-6" : "gap-4 p-5"}
                >
                  <ThemedText
                    type="labelMono"
                    className={
                      isBestMatch
                        ? "text-accent dark:text-accent-dark"
                        : "text-content-muted dark:text-content-muted-dark"
                    }
                  >
                    {isBestMatch ? "Best match" : "Alternative"}
                  </ThemedText>
                  <View className="gap-2">
                    <ThemedText
                      type="subheadSerif"
                      className={
                        isBestMatch
                          ? undefined
                          : "text-content-muted dark:text-content-muted-dark"
                      }
                    >
                      {program.name}
                    </ThemedText>
                    <ThemedText
                      type="captionSans"
                      className="text-content-muted dark:text-content-muted-dark"
                    >
                      {matchReason(program, dimensions, weakest)}
                    </ThemedText>
                  </View>
                  <ThemedText
                    type="labelMono"
                    className="text-content-muted dark:text-content-muted-dark"
                  >
                    {programLength(program)}
                  </ThemedText>
                  <Button
                    variant={isBestMatch ? "filled" : "text"}
                    intent={isBestMatch ? "primary" : "neutral"}
                    onPress={() => handleSelectProgram(program)}
                  >
                    {programCard?.ctaLabel ??
                      (isBestMatch ? "Choose this program" : "Preview")}
                  </Button>
                </Surface>
              );
            })
          )}
        </Section>
      </FadeIn>
    </ScreenShell>
  );
}
