import { useCallback, useState } from "react";
import { View } from "react-native";
import {
  Anchor,
  Compass,
  Eye,
  MessageCircle,
  Shield,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Surface } from "@/components/ui/surface";
import { Motion } from "@/constants/motion";
import { TokenHex } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import type { StepScreenProps } from "../step-types";
import type { Program, ProgramWeek } from "@/utils/sanity/types/program";

const dimensionIcons: Record<string, LucideIcon> = {
  presence: Eye,
  expression: MessageCircle,
  initiative: Zap,
  resilience: Shield,
  curiosity: Compass,
  reliability: Anchor,
};

function WeekRow({
  week,
  fallbackDimension,
  isLast,
  iconColor,
}: {
  week: ProgramWeek;
  fallbackDimension: string;
  isLast: boolean;
  iconColor: string;
}) {
  const Icon =
    dimensionIcons[week.focusDimension ?? fallbackDimension] ?? Eye;

  return (
    <View className="flex-row gap-4">
      <View className="items-center">
        <View className="w-11 h-11 rounded-full items-center justify-center bg-canvas-subtle dark:bg-canvas-subtle-dark border border-border dark:border-border-dark">
          <Icon size={20} color={iconColor} />
        </View>
        {isLast ? null : (
          <View className="flex-1 w-0.5 my-1 bg-track dark:bg-track-dark" />
        )}
      </View>
      <Surface className={isLast ? "flex-1" : "flex-1 mb-3"}>
        <ThemedText
          type="eyebrow"
          className="text-content-muted dark:text-content-muted-dark"
        >
          Week {week.weekNumber}
        </ThemedText>
        <ThemedText className="mt-1 text-lg font-gabarito-semi-bold leading-6">
          {week.theme}
        </ThemedText>
        <ThemedText
          type="small"
          className="mt-2 text-content-muted dark:text-content-muted-dark"
        >
          {week.outcome ?? week.primaryFocus}
        </ThemedText>
      </Surface>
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
  const scheme = useColorScheme();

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
  const iconColor =
    scheme === "dark" ? TokenHex.dark.primary : TokenHex.light.primary;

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
          type="eyebrow"
          className="text-center text-content-muted dark:text-content-muted-dark"
        >
          {s.title}
        </ThemedText>
      </FadeIn>
      {selectedProgram ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText type="subtitle" className="text-center">
            {selectedProgram.name}
          </ThemedText>
        </FadeIn>
      ) : null}
      {s.tagline ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
            {s.tagline}
          </ThemedText>
        </FadeIn>
      ) : null}
      {selectedProgram ? (
        <FadeIn
          visible={visible}
          delay={Motion.stagger.base * (s.tagline ? 3 : 2)}
        >
          <View>
            {selectedProgram.weeks.map((week, index) => (
              <WeekRow
                key={week.weekNumber}
                week={week}
                fallbackDimension={selectedProgram.primaryDimension}
                isLast={index === selectedProgram.weeks.length - 1}
                iconColor={iconColor}
              />
            ))}
          </View>
        </FadeIn>
      ) : null}
      {s.firstActionPreview ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 4}>
          <Surface>
            <ThemedText
              type="eyebrow"
              className="text-content-muted dark:text-content-muted-dark"
            >
              Your first action
            </ThemedText>
            <ThemedText className="mt-2 text-base">
              {s.firstActionPreview}
            </ThemedText>
          </Surface>
        </FadeIn>
      ) : null}
    </ScreenShell>
  );
}
