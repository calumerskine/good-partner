import { useCallback, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useProgressWidth } from "../quiz-progress-context";
import { SelectOneInput } from "../inputs/select-one-input";
import { SelectManyInput } from "../inputs/select-many-input";
import { NumberInput } from "../inputs/number-input";
import { TextInput } from "../inputs/text-input";
import type { StepScreenProps } from "../step-types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

type QuizMessages = {
  selectOneError: string;
  selectManyError: string;
  numberError: string;
  textError: string;
};

function validateAnswer(
  question: OnboardingQuestion,
  value: any,
  messages: QuizMessages,
): string | null {
  switch (question.type) {
    case "select_one":
      return typeof value === "string" && value.length > 0
        ? null
        : messages.selectOneError;
    case "select_many":
      return Array.isArray(value) && value.length > 0
        ? null
        : messages.selectManyError;
    case "number":
      return typeof value === "number" && isFinite(value)
        ? null
        : messages.numberError;
    case "text":
      return typeof value === "string" && value.trim().length > 0
        ? null
        : messages.textError;
    default:
      return null;
  }
}

function renderQuestion(
  question: OnboardingQuestion,
  value: any,
  onChange: (v: any) => void,
  numberPlaceholder: string,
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
      return (
        <NumberInput
          value={value}
          onChange={onChange}
          placeholder={question.placeholder ?? numberPlaceholder}
        />
      );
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

  // A hairline rule that fills, not a rounded capsule: the same measuring line
  // `RulerProgress` draws on Today, and the accent is the system's progress
  // colour. The quiz's progress is continuous, so it stays a bar rather than
  // becoming ticks.
  return (
    <View className="w-full h-0.5 bg-track dark:bg-track-dark overflow-hidden">
      <Animated.View
        className="h-full bg-accent dark:bg-accent-dark"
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

  // Flow-level, not per step: the same five strings on every quiz screen.
  const quizCopy = useOnboardingFlow().data?.quizMessages;
  const numberPlaceholder =
    quizCopy?.numberPlaceholder ?? Copy.quiz.numberPlaceholder;

  // The preamble is its own flattened step: its CTA moves on like any other screen.
  const showPreamble = isQuizStep && step.part === "preamble";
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
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleNext = useCallback(() => {
    if (!question) return;
    const validationError = validateAnswer(
      question,
      answers[question.key],
      {
        selectOneError: quizCopy?.selectOneError ?? Copy.quiz.selectOneError,
        selectManyError: quizCopy?.selectManyError ?? Copy.quiz.selectManyError,
        numberError: quizCopy?.numberError ?? Copy.quiz.numberError,
        textError: quizCopy?.textError ?? Copy.quiz.textError,
      },
    );
    if (validationError) {
      setError(validationError);
      return;
    }
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [question, answers, onNext, quizCopy]);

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
          <ThemedText type="display">{step.preamble.title}</ThemedText>
        </FadeIn>
        {step.preamble.subtitle ? (
          <FadeIn visible={visible} delay={Motion.stagger.base}>
            <ThemedText
              type="body"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {step.preamble.subtitle}
            </ThemedText>
          </FadeIn>
        ) : null}
        {step.preamble.estimatedTime ? (
          <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
            {/* A duration is something you count — an overline, like every other. */}
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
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
        <ThemedText type="heading">{question.title}</ThemedText>
      </FadeIn>
      {question.subtext ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {question.subtext}
          </ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn
        visible={visible}
        delay={question.subtext ? Motion.stagger.base * 2 : Motion.stagger.base}
      >
        <View style={{ gap: 8 }}>
          {renderQuestion(
            question,
            answers[question.key],
            handleAnswer,
            numberPlaceholder,
          )}
          {error ? (
            <ThemedText
              type="caption"
              className="text-danger dark:text-danger-dark"
            >
              {error}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>
    </ScreenShell>
  );
}
