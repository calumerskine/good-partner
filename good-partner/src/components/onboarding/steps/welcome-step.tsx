import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";

export function WelcomeStepScreen({
  step,
  onNext,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "welcomeStep") return null;
  const s = step;
  return (
    <ScreenShell
      onNext={onNext}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaText}
    >
      <FadeIn>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger.base}>
        <ThemedText className="text-center">{s.subtitle}</ThemedText>
      </FadeIn>
    </ScreenShell>
  );
}
