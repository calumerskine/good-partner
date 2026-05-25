import { useCallback, useState } from "react";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { SpiderGraph } from "@/components/onboarding/spider-graph";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "spiderGraphStep") return null;
  const s = step;

  const dimensionScores = answers.dimensionScores as
    | Record<string, number>
    | undefined;
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }));

  const chartStaggerIndex = s.subtitle ? 2 : 1;

  const [visible, setVisible] = useState(true);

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
      <FadeIn visible={visible} delay={Motion.stagger.base * chartStaggerIndex}>
        <SpiderGraph dimensions={dimensionsWithAnswers} />
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="text-center">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
    </ScreenShell>
  );
}
