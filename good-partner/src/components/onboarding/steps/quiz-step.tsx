import { useCallback, useState } from "react";
import { View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { SelectOneInput } from "../inputs/select-one-input";
import { SelectManyInput } from "../inputs/select-many-input";
import { NumberInput } from "../inputs/number-input";
import { TextInput } from "../inputs/text-input";
import type { StepScreenProps } from "../step-types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

function validateAnswer(question: OnboardingQuestion, value: any): string | null {
  switch (question.type) {
    case "select_one":
      return typeof value === "string" && value.length > 0 ? null : "Please select an option.";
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

export function QuizStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "quizStep") return null;
  const question = step.questions[0];
  if (!question) return null;

  const [visible, setVisible] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleAnswer = useCallback(
    (v: any) => {
      onAnswer(question.key, v);
      setError(null);
    },
    [onAnswer, question.key],
  );

  const handleNext = useCallback(() => {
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

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {question.title}
        </ThemedText>
      </FadeIn>
      {question.subtext ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="opacity-60 text-center">
            {question.subtext}
          </ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn
        visible={visible}
        delay={
          question.subtext ? Motion.stagger.base * 2 : Motion.stagger.base
        }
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
