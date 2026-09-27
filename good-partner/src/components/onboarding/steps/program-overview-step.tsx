import { useCallback, useState } from "react";
import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";
import type { Program, ProgramWeek } from "@/utils/sanity/types/program";

/**
 * One week of the plan, as a ledger row: ordinal in the margin, the
 * theme, the outcome under it, ruled off from the next.
 *
 * This replaced a timeline of dimension icons in circles joined by a track.
 * Six hand-mapped lucide glyphs were carrying no information the week's own
 * theme didn't already say, and every one of them was a decision the CMS
 * couldn't reach.
 */
function WeekRow({ week, isLast }: { week: ProgramWeek; isLast: boolean }) {
  return (
    <View
      className={
        isLast
          ? "flex-row gap-5 py-4"
          : "flex-row gap-5 border-b border-border dark:border-border-dark py-4"
      }
    >
      <ThemedText
        type="ledgerNumber"
        className="pt-1 text-content-muted dark:text-content-muted-dark"
      >
        {String(week.weekNumber).padStart(2, "0")}
      </ThemedText>
      <View className="flex-1 gap-2">
        <ThemedText type="subhead">{week.theme}</ThemedText>
        <ThemedText
          type="caption"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {week.outcome ?? week.primaryFocus}
        </ThemedText>
      </View>
    </View>
  );
}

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
        <ThemedText
          type="overline"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {s.title}
        </ThemedText>
      </FadeIn>
      {selectedProgram ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText type="display">{selectedProgram.name}</ThemedText>
        </FadeIn>
      ) : null}
      {s.tagline ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {s.tagline}
          </ThemedText>
        </FadeIn>
      ) : null}
      {selectedProgram ? (
        <FadeIn
          visible={visible}
          delay={Motion.stagger.base * (s.tagline ? 3 : 2)}
        >
          <View className="border-t border-border dark:border-border-dark">
            {selectedProgram.weeks.map((week, index) => (
              <WeekRow
                key={week.weekNumber}
                week={week}
                isLast={index === selectedProgram.weeks.length - 1}
              />
            ))}
          </View>
        </FadeIn>
      ) : null}
      {s.firstActionPreview ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 4}>
          {/* Same accent-ruled aside as Today's "why this matters". */}
          <View className="gap-2 border-l-2 border-accent dark:border-accent-dark pl-4">
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {s.firstActionLabel ?? Copy.overview.firstActionLabel}
            </ThemedText>
            <ThemedText type="body">{s.firstActionPreview}</ThemedText>
          </View>
        </FadeIn>
      ) : null}
    </ScreenShell>
  );
}
