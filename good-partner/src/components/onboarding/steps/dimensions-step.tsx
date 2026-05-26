import { useCallback, useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Collapsible } from "@/components/ui/collapsible";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { calculateScores } from "@/utils/scoring/calculate-scores";
import { saveOnboardingResults } from "@/utils/sqlite/onboarding";
import type { StepScreenProps } from "../step-types";
import type { AppDimension } from "@/utils/sanity/types/app-config";

function formatDimensionLabel(
  dimension: AppDimension,
  score: number | undefined,
): string {
  const value = score !== undefined && score !== null ? String(score) : "";
  return value ? `${dimension.name}: ${value}` : dimension.name;
}

function DimensionResultRow({
  dimension,
  score,
}: {
  dimension: AppDimension;
  score: number | undefined;
}) {
  const title = formatDimensionLabel(dimension, score);

  if (dimension.description) {
    return (
      <Collapsible title={title}>
        <ThemedText type="small">{dimension.description}</ThemedText>
      </Collapsible>
    );
  }

  return <ThemedText>{title}</ThemedText>;
}

export function DimensionsStepScreen({
  step,
  dimensions,
  allQuestions,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "dimensionsStep") return null;
  const s = step;

  const db = useSQLiteContext();

  const dimensionScores = answers.dimensionScores as
    | Record<string, number>
    | undefined;

  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const { dimensionScores: scores, blindspotDimension, openText } = calculateScores({
      questions: allQuestions,
      answers,
    });
    onAnswer("dimensionScores", scores);
    onAnswer("blindspotDimension", blindspotDimension);
    onAnswer("openText", openText);

    saveOnboardingResults(db, {
      dimensionScores: scores,
      blindspotDimension,
      openText,
      selectedProgramId: null,
    }).catch((err) => console.warn("Failed to persist dimension scores:", err));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="text-center">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      {dimensions.map((dimension, index) => (
        <FadeIn
          key={dimension.id}
          visible={visible}
          delay={Motion.stagger.base * (index + (s.subtitle ? 2 : 1))}
        >
          <DimensionResultRow
            dimension={dimension}
            score={dimensionScores?.[dimension.id]}
          />
        </FadeIn>
      ))}
    </ScreenShell>
  );
}
