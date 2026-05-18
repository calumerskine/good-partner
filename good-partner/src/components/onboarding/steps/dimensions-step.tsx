import { useEffect } from "react";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Collapsible } from "@/components/ui/collapsible";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";
import type { AppDimension } from "@/utils/sanity/types/app-config";

function generateDimensionScores(
  dimensions: AppDimension[],
): Record<string, number> {
  return Object.fromEntries(
    dimensions.map((dimension) => [
      dimension.id,
      Math.floor(Math.random() * 100),
    ]),
  );
}

export function DimensionsStepScreen({
  step,
  dimensions,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "dimensionsStep") return null;
  const s = step;

  useEffect(() => {
    onAnswer("dimensions", generateDimensionScores(dimensions));
  }, [dimensions]);

  return (
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
    >
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger.base}>
          <ThemedText>{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      {dimensions.map((dimension, index) => (
        <FadeIn key={dimension.id} delay={Motion.stagger.base * (index + 2)}>
          {dimension.description ? (
            <Collapsible
              title={`${dimension.name}: ${answers.dimensions?.[dimension.id] ?? ""}`}
            >
              <ThemedText themeColor="textSecondary">
                {dimension.description}
              </ThemedText>
            </Collapsible>
          ) : null}
        </FadeIn>
      ))}
    </ScreenShell>
  );
}
