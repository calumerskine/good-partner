import { useCallback, useState } from "react";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import type { StepScreenProps } from "../step-types";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";

export function WelcomeStepScreen({
  step,
  onNext,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "welcomeStep") return null;
  const s = step;

  const [visible, setVisible] = useState(true);

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  return (
    <ScreenShell
      onNext={handleNext}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaText}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      <FadeIn visible={visible}>
        <ThemedText className="text-center">{s.subtitle}</ThemedText>
      </FadeIn>
    </ScreenShell>
  );
}
