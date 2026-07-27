# Onboarding Validation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add validation rules to Sanity `onboardingQuestion` schema fields and block quiz-step progression in the app when the current question is unanswered.

**Architecture:** Two independent changes — Sanity Studio validation rules (content-authoring-time) and app-side answer gating (runtime). No new files. No new types. Error display is local state in `QuizStepScreen`, cleared on answer change.

**Tech Stack:** Sanity v3 (validation callbacks), React Native, NativeWind (Tailwind classes)

---

## Files

| Action | Path | Responsibility |
|---|---|---|
| Modify | `studio-gp/schemaTypes/onboarding/onboardingQuestion.ts` | Sanity Studio field-level validation rules |
| Modify | `good-partner/src/components/onboarding/steps/quiz-step.tsx` | App answer validation + error display |

---

### Task 1: Sanity schema validation on `onboardingQuestion`

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/onboardingQuestion.ts`

- [ ] **Step 1: Replace the full file content**

Replace `studio-gp/schemaTypes/onboarding/onboardingQuestion.ts` with:

```typescript
import {defineField, defineType} from 'sanity'

const SNAKE_CASE = /^[a-z][a-z0-9_]*$/

const dimensionList = [
  {title: 'Presence', value: 'presence'},
  {title: 'Expression', value: 'expression'},
  {title: 'Initiative', value: 'initiative'},
  {title: 'Resilience', value: 'resilience'},
  {title: 'Curiosity', value: 'curiosity'},
  {title: 'Reliability', value: 'reliability'},
]

export const onboardingQuestion = defineType({
  name: 'onboardingQuestion',
  title: 'Onboarding Question',
  type: 'object',
  fields: [
    defineField({
      name: 'key',
      title: 'Data Key',
      type: 'string',
      description:
        'The exact key sent to the backend (e.g., "living_situation", "relationship_state")',
      validation: (Rule) =>
        Rule.required()
          .regex(SNAKE_CASE, {name: 'snake_case'})
          .error('Required. Must be snake_case (e.g. "living_situation").'),
    }),
    defineField({
      name: 'title',
      title: 'Screen Title',
      type: 'string',
      description: 'The text displayed to the user (e.g., "What is your living situation?")',
      validation: (Rule) => Rule.required().error('Title is required.'),
    }),
    defineField({
      name: 'subtext',
      title: 'Subtext',
      type: 'string',
      description: 'Secondary text shown below the title',
    }),
    defineField({
      name: 'type',
      title: 'Input Type',
      type: 'string',
      options: {
        list: [
          {title: 'Multiple Choice (Select One)', value: 'select_one'},
          {title: 'Multiple Choice (Select Many)', value: 'select_many'},
          {title: 'Number Input', value: 'number'},
          {title: 'Free Text Input', value: 'text'},
        ],
      },
      validation: (Rule) => Rule.required().error('Input type is required.'),
    }),
    defineField({
      name: 'placeholder',
      title: 'Placeholder Text',
      type: 'string',
      description: 'Placeholder for text input',
      hidden: ({parent}) => parent?.type !== 'text',
    }),
    defineField({
      name: 'isOpenText',
      title: 'Is Open Text',
      type: 'boolean',
      description: 'Q13-style narrative question',
      hidden: ({parent}) => parent?.type !== 'text',
    }),
    defineField({
      name: 'dimension',
      title: 'Dimension',
      type: 'string',
      description: 'Which dimension this question scores',
      options: {
        list: dimensionList,
      },
      hidden: ({parent}) => parent?.type !== 'select_one',
    }),
    defineField({
      name: 'isBlindSpot',
      title: 'Is Blind Spot Question',
      type: 'boolean',
      description: 'Q12-style question where options map to dimensions for penalty',
      hidden: ({parent}) => parent?.type !== 'select_one',
    }),
    defineField({
      name: 'options',
      title: 'Answer Options',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'value',
              title: 'Value (Code)',
              type: 'string',
              validation: (Rule) => Rule.required().error('Option value is required.'),
            },
            {
              name: 'label',
              title: 'Label (Display Text)',
              type: 'string',
              validation: (Rule) => Rule.required().error('Option label is required.'),
            },
            {name: 'score', title: 'Score (10/35/62/90)', type: 'number'},
            {
              name: 'mapsToDimension',
              title: 'Maps To Dimension',
              type: 'string',
              options: {
                list: dimensionList,
              },
            },
          ],
        },
      ],
      hidden: ({parent}) => parent?.type === 'number' || parent?.type === 'text',
      validation: (Rule) =>
        Rule.custom((options, context) => {
          const parent = context.parent as {type?: string} | undefined
          if (parent?.type !== 'select_one' && parent?.type !== 'select_many') return true
          if (!options || (options as unknown[]).length < 2) {
            return 'Select questions require at least 2 options.'
          }
          return true
        }),
    }),
  ],
})
```

- [ ] **Step 2: Verify TypeScript compiles in the studio**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp && npx tsc --noEmit
```

Expected: no errors (or only pre-existing errors unrelated to this file).

- [ ] **Step 3: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp
git add studio-gp/schemaTypes/onboarding/onboardingQuestion.ts
git commit -m "feat(studio): add validation rules to onboardingQuestion schema"
```

---

### Task 2: App-side answer validation in quiz-step

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/quiz-step.tsx`

- [ ] **Step 1: Replace the full file content**

Replace `good-partner/src/components/onboarding/steps/quiz-step.tsx` with:

```tsx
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
      return value ? null : "Please select an option.";
    case "select_many":
      return Array.isArray(value) && value.length > 0
        ? null
        : "Please select at least one option.";
    case "number":
      return value !== undefined && value !== null && isFinite(value)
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
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner && npx tsc --noEmit
```

Expected: no new errors.

- [ ] **Step 3: Manual smoke test — verify validation fires**

Start the app (`npx expo start` or however the project runs), navigate to a quiz step, and tap Continue without answering. Confirm:
- The error message appears below the input
- The wizard does not advance
- Selecting/entering an answer clears the error
- Answering and tapping Continue advances normally

- [ ] **Step 4: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp
git add good-partner/src/components/onboarding/steps/quiz-step.tsx
git commit -m "feat(onboarding): validate quiz answers before advancing"
```
