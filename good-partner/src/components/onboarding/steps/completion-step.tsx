import { useCallback, useState } from "react";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";

export function CompletionStepScreen({
  step,
  onComplete,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "completionStep") return null;
  const s = step;

  const [visible, setVisible] = useState(true);

  const handleComplete = useCallback(() => {
    if (!onComplete) return;
    setVisible(false);
    setTimeout(onComplete, Motion.duration.base);
  }, [onComplete]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  return (
    <ScreenShell
      onNext={handleComplete}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaLabel}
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
    </ScreenShell>
  );
}
