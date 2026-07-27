import { useCallback, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useProgressWidth } from "../quiz-progress-context";
import { SelectOneInput } from "../inputs/select-one-input";
import { SelectManyInput } from "../inputs/select-many-input";
import { NumberInput } from "../inputs/number-input";
import { TextInput } from "../inputs/text-input";
import type { StepScreenProps } from "../step-types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

function validateAnswer(
  question: OnboardingQuestion,
  value: any,
): string | null {
  switch (question.type) {
    case "select_one":
      return typeof value === "string" && value.length > 0
        ? null
        : "Please select an option.";
    case "select_many":
      return Array.isArray(value) && value.length > 0
        ? null
        : "Please select at least one option.";
    case "number":
      return typeof value === "number" && isFinite(value)
        ? null
        : "Please enter a number.";
    case "text":
      return typeof value === "string" && value.trim().length > 0
        ? null
        : "Please enter a response.";
    default:
      return null;
  }
}

function renderQuestion(
  question: OnboardingQuestion,
  value: any,
  onChange: (v: any) => void,
) {
  switch (question.type) {
    case "select_one":
      return (
        <SelectOneInput
          options={question.options ?? []}
          value={value}
          onChange={onChange}
        />
      );
    case "select_many":
      return (
        <SelectManyInput
          options={question.options ?? []}
          value={value ?? []}
          onChange={onChange}
        />
      );
    case "number":
      return <NumberInput value={value} onChange={onChange} />;
    case "text":
      return (
        <TextInput
          value={value}
          onChange={onChange}
          placeholder={question.placeholder}
        />
      );
  }
}

/**
 * Read-only view of the wizard's progress. The Wizard owns the shared value and
 * animates it as the step changes; a second writer here would fight that animation.
 */
function ProgressBar() {
  const progressWidth = useProgressWidth();

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  return (
    <View className="w-full h-1.5 bg-border dark:bg-border-dark rounded-full overflow-hidden">
      <Animated.View
        className="h-full bg-primary dark:bg-primary-dark rounded-full"
        style={animatedStyle}
      />
    </View>
  );
}

export function QuizStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  // Aliased so TypeScript still narrows `step` while every hook below stays
  // unconditional — an early return here would change hook order between renders.
  const isQuizStep = step._type === "quizStep";

  const [showPreamble, setShowPreamble] = useState(
    isQuizStep && !!step.preamble,
  );
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const question = isQuizStep ? step.questions[0] : undefined;

  const handleAnswer = useCallback(
    (v: any) => {
      if (!question) return;
      onAnswer(question.key, v);
      setError(null);
    },
    [onAnswer, question],
  );

  const handleStartQuiz = useCallback(() => {
    setShowPreamble(false);
    setVisible(true);
  }, []);

  const handleNext = useCallback(() => {
    if (!question) return;
    const validationError = validateAnswer(question, answers[question.key]);
    if (validationError) {
      setError(validationError);
      return;
    }
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [question, answers, onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  if (!isQuizStep) return null;

  // Preamble sub-screen
  if (showPreamble && step.preamble) {
    return (
      <ScreenShell
        onNext={handleStartQuiz}
        onBack={handleBack}
        isFirst={isFirst}
        isLast={isLast}
        nextLabel={step.preamble.ctaText}
        controlsConfig={step.controlsConfig}
      >
        <FadeIn visible={visible}>
          <ThemedText type="subtitle" className="text-center">
            {step.preamble.title}
          </ThemedText>
        </FadeIn>
        {step.preamble.subtitle ? (
          <FadeIn visible={visible} delay={Motion.stagger.base}>
            <ThemedText className="text-center text-content-muted dark:text-content-muted-dark">
              {step.preamble.subtitle}
            </ThemedText>
          </FadeIn>
        ) : null}
        {step.preamble.estimatedTime ? (
          <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
            <ThemedText
              type="small"
              className="text-center text-content-muted dark:text-content-muted-dark"
            >
              {step.preamble.estimatedTime}
            </ThemedText>
          </FadeIn>
        ) : null}
      </ScreenShell>
    );
  }

  // Question screen
  if (!question) return null;

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={step.controlsConfig}
    >
      {step.showProgressBar ? <ProgressBar /> : null}
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {question.title}
        </ThemedText>
      </FadeIn>
      {question.subtext ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="text-center text-content-muted dark:text-content-muted-dark">
            {question.subtext}
          </ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn
        visible={visible}
        delay={question.subtext ? Motion.stagger.base * 2 : Motion.stagger.base}
      >
        <View style={{ gap: 8 }}>
          {renderQuestion(question, answers[question.key], handleAnswer)}
          {error ? (
            <ThemedText type="small" className="text-red-500 dark:text-red-400">
              {error}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  );
}
