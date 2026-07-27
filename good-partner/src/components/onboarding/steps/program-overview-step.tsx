import { useCallback, useState } from "react";
import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";
import type { Program } from "@/utils/sanity/types/program";

export function ProgramOverviewStepScreen({
  step,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  const selectedProgram = answers.selectedProgram as Program | null | undefined;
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

  // Hooks must run before any early return, or the hook order changes
  // between renders when the step type does.
  if (step._type !== "programOverviewStep") return null;
  const s = step;

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.freeWeekCta}
      backLabel={s.backCtaLabel}
      controlsConfig={s.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      {s.tagline ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="opacity-60 text-center">
            {s.tagline}
          </ThemedText>
        </FadeIn>
      ) : null}
      {selectedProgram ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * (s.tagline ? 2 : 1)}>
          <View className="gap-2">
            <ThemedText type="title" className="text-center">
              {selectedProgram.name}
            </ThemedText>
            {selectedProgram.weeks.map((week) => (
              <View
                key={week.weekNumber}
                className="bg-canvas dark:bg-canvas-dark rounded-xl p-4 border border-stone-200 dark:border-stone-700"
              >
                <ThemedText className="font-semibold">
                  Week {week.weekNumber}: {week.theme}
                </ThemedText>
                <ThemedText type="small" className="opacity-60">
                  {week.primaryFocus}
                </ThemedText>
                {week.supportingFocus ? (
                  <ThemedText type="small" className="opacity-40">
                    {week.supportingFocus}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </View>
        </FadeIn>
      ) : null}
      {s.firstActionPreview ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 3}>
          <ThemedText type="small" className="opacity-40 text-center">
            {s.firstActionPreview}
          </ThemedText>
        </FadeIn>
      ) : null}
    </ScreenShell>
  );
}
