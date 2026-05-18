import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { SelectOneInput } from "../inputs/select-one-input";
import { SelectManyInput } from "../inputs/select-many-input";
import { NumberInput } from "../inputs/number-input";
import type { StepScreenProps } from "../step-types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";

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
  return (
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
    >
      <FadeIn>
        <ThemedText type="subtitle" className="text-center">
          {question.title}
        </ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger.base}>
        {renderQuestion(question, answers[question.key], (v) =>
          onAnswer(question.key, v),
        )}
      </FadeIn>
    </ScreenShell>
  );
}
