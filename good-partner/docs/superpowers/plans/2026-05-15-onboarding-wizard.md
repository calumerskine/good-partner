# Onboarding Wizard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Evolve the Sanity schema to support a polymorphic onboarding flow and build a Sanity-driven step-by-step wizard in the Expo app that renders quiz questions with native inputs and stubs all other step types, outputting collected answers as JSON at the end.

**Architecture:** Sanity owns step order and content via a polymorphic `steps[]` array on `onboardingFlow`; each item's `_type` is the discriminator. The app holds a `STEP_REGISTRY` mapping `_type` strings to screen components. A `Wizard` component drives step state (`currentStep`, `answers`) and delegates rendering to the registry. Only `quizStep` is fully implemented; all other step types are clearly labelled stubs.

**Tech Stack:** Sanity (schema), `@sanity/client` (GROQ query), React Native + `@expo/ui` (native components), `react-query` v3, Expo Router, TypeScript

**Note on testing:** This project has no test framework configured. Each task ends with a manual verification step instead of automated tests.

---

## File Map

### `studio-gp/schemaTypes/` — create

- `quizStep.ts` — quiz step type with nested `onboardingQuestion[]`
- `accountCreationStep.ts` — account creation step type
- `spiderGraphStep.ts` — spider graph + dimension config step type
- `programGenerationStep.ts` — loading screen with testimonials step type
- `programDisplayStep.ts` — program display step type
- `commitmentContractStep.ts` — commitment contract step type
- `paywallStep.ts` — paywall step type

### `studio-gp/schemaTypes/` — modify

- `onboardingFlow.ts` — change `steps[]` from `onboardingQuestion[]` to polymorphic array of all step types
- `index.ts` — register all 7 new step types

### `good-partner/src/utils/sanity/types/`

- `onboarding.ts` — replace with discriminated union of all step types

### `good-partner/src/utils/sanity/queries/`

- `onboarding.ts` — update to fetch single flow (`[0]`) with all step fields

### `good-partner/src/utils/sanity/api/`

- `onboarding-steps.ts` — rename to singular fetch (`fetchOnboardingFlow`, `onboardingFlowQueryKey`)

### `good-partner/src/hooks/`

- `use-onboarding-steps.ts` — update to `useOnboardingFlow` (singular)

### `good-partner/src/components/onboarding/` — create (new directory)

- `step-types.ts` — `StepScreenProps` type shared by all step components
- `step-registry.ts` — `STEP_REGISTRY` record + `getStepComponent()` helper
- `wizard.tsx` — wizard state + dispatcher
- `inputs/select-one-input.tsx` — single-select pressable list
- `inputs/select-many-input.tsx` — multi-select pressable list
- `inputs/number-input.tsx` — numeric TextInput
- `steps/quiz-step.tsx` — fully implemented quiz step
- `steps/account-creation-step.tsx` — stub
- `steps/spider-graph-step.tsx` — stub
- `steps/program-generation-step.tsx` — stub
- `steps/program-display-step.tsx` — stub
- `steps/commitment-contract-step.tsx` — stub
- `steps/paywall-step.tsx` — stub

### `good-partner/src/app/`

- `onboarding.tsx` — replace body with `<Wizard />`

---

## Task 1: Create Sanity step schema types

**Files:**
- Create: `studio-gp/schemaTypes/quizStep.ts`
- Create: `studio-gp/schemaTypes/accountCreationStep.ts`
- Create: `studio-gp/schemaTypes/spiderGraphStep.ts`
- Create: `studio-gp/schemaTypes/programGenerationStep.ts`
- Create: `studio-gp/schemaTypes/programDisplayStep.ts`
- Create: `studio-gp/schemaTypes/commitmentContractStep.ts`
- Create: `studio-gp/schemaTypes/paywallStep.ts`

- [ ] **Step 1: Create `quizStep.ts`**

```typescript
// studio-gp/schemaTypes/quizStep.ts
import {defineField, defineType} from 'sanity'

export const quizStep = defineType({
  name: 'quizStep',
  title: 'Quiz Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'questions',
      title: 'Questions',
      type: 'array',
      of: [{type: 'onboardingQuestion'}],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Quiz: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 2: Create `accountCreationStep.ts`**

```typescript
// studio-gp/schemaTypes/accountCreationStep.ts
import {defineField, defineType} from 'sanity'

export const accountCreationStep = defineType({
  name: 'accountCreationStep',
  title: 'Account Creation Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Account: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 3: Create `spiderGraphStep.ts`**

```typescript
// studio-gp/schemaTypes/spiderGraphStep.ts
import {defineField, defineType} from 'sanity'

export const spiderGraphStep = defineType({
  name: 'spiderGraphStep',
  title: 'Spider Graph Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'dimensions',
      title: 'Dimensions',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'key', title: 'Key', type: 'string'},
            {name: 'label', title: 'Label', type: 'string'},
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Spider Graph: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 4: Create `programGenerationStep.ts`**

```typescript
// studio-gp/schemaTypes/programGenerationStep.ts
import {defineField, defineType} from 'sanity'

export const programGenerationStep = defineType({
  name: 'programGenerationStep',
  title: 'Program Generation Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({
      name: 'testimonials',
      title: 'Testimonials',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'quote', title: 'Quote', type: 'text'},
            {name: 'author', title: 'Author', type: 'string'},
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Program Generation: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 5: Create `programDisplayStep.ts`**

```typescript
// studio-gp/schemaTypes/programDisplayStep.ts
import {defineField, defineType} from 'sanity'

export const programDisplayStep = defineType({
  name: 'programDisplayStep',
  title: 'Program Display Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Program Display: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 6: Create `commitmentContractStep.ts`**

```typescript
// studio-gp/schemaTypes/commitmentContractStep.ts
import {defineField, defineType} from 'sanity'

export const commitmentContractStep = defineType({
  name: 'commitmentContractStep',
  title: 'Commitment Contract Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'body', title: 'Body', type: 'text'}),
    defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Commitment: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 7: Create `paywallStep.ts`**

```typescript
// studio-gp/schemaTypes/paywallStep.ts
import {defineField, defineType} from 'sanity'

export const paywallStep = defineType({
  name: 'paywallStep',
  title: 'Paywall Step',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'string'}),
    defineField({
      name: 'features',
      title: 'Features',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({name: 'ctaLabel', title: 'CTA Label', type: 'string'}),
  ],
  preview: {
    select: {title: 'title'},
    prepare: ({title}) => ({title: `Paywall: ${title ?? 'Untitled'}`}),
  },
})
```

- [ ] **Step 8: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp
git add schemaTypes/quizStep.ts schemaTypes/accountCreationStep.ts schemaTypes/spiderGraphStep.ts schemaTypes/programGenerationStep.ts schemaTypes/programDisplayStep.ts schemaTypes/commitmentContractStep.ts schemaTypes/paywallStep.ts
git commit -m "feat(schema): add polymorphic onboarding step types"
```

---

## Task 2: Wire step types into onboardingFlow and register in index

**Files:**
- Modify: `studio-gp/schemaTypes/onboardingFlow.ts`
- Modify: `studio-gp/schemaTypes/index.ts`

- [ ] **Step 1: Replace `onboardingFlow.ts`**

Replace the entire file:

```typescript
// studio-gp/schemaTypes/onboardingFlow.ts
import {defineField, defineType} from 'sanity'

export const onboardingFlow = defineType({
  name: 'onboardingFlow',
  title: 'Onboarding Flow',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Flow Title',
      type: 'string',
      initialValue: 'Main Onboarding Flow',
    }),
    defineField({
      name: 'steps',
      title: 'Onboarding Steps',
      type: 'array',
      of: [
        {type: 'quizStep'},
        {type: 'accountCreationStep'},
        {type: 'spiderGraphStep'},
        {type: 'programGenerationStep'},
        {type: 'programDisplayStep'},
        {type: 'commitmentContractStep'},
        {type: 'paywallStep'},
      ],
    }),
  ],
})
```

- [ ] **Step 2: Replace `index.ts`**

```typescript
// studio-gp/schemaTypes/index.ts
import {onboardingQuestion} from './onboardingQuestion'
import {onboardingFlow} from './onboardingFlow'
import {quizStep} from './quizStep'
import {accountCreationStep} from './accountCreationStep'
import {spiderGraphStep} from './spiderGraphStep'
import {programGenerationStep} from './programGenerationStep'
import {programDisplayStep} from './programDisplayStep'
import {commitmentContractStep} from './commitmentContractStep'
import {paywallStep} from './paywallStep'

export const schemaTypes = [
  onboardingFlow,
  onboardingQuestion,
  quizStep,
  accountCreationStep,
  spiderGraphStep,
  programGenerationStep,
  programDisplayStep,
  commitmentContractStep,
  paywallStep,
]
```

- [ ] **Step 3: Verify the studio starts**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp
bun run dev
```

Expected: Studio starts on `localhost:3333` with no TypeScript or schema errors. Open the studio, navigate to a `onboardingFlow` document, add a step — you should see all 7 step types as options in the "Add item" menu.

- [ ] **Step 4: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/studio-gp
git add schemaTypes/onboardingFlow.ts schemaTypes/index.ts
git commit -m "feat(schema): wire polymorphic steps into onboardingFlow"
```

---

## Task 3: Update TypeScript types in good-partner

**Files:**
- Modify: `good-partner/src/utils/sanity/types/onboarding.ts`

- [ ] **Step 1: Replace `onboarding.ts` with discriminated union**

```typescript
// good-partner/src/utils/sanity/types/onboarding.ts
export type OnboardingQuestionInputType = 'select_one' | 'select_many' | 'number'

export type OnboardingQuestionOption = {
  value: string
  label: string
}

export type OnboardingQuestion = {
  _key?: string
  key: string
  title: string
  type: OnboardingQuestionInputType
  options?: OnboardingQuestionOption[]
}

export type QuizStep = {
  _type: 'quizStep'
  _key: string
  title: string
  subtitle?: string
  questions: OnboardingQuestion[]
}

export type AccountCreationStep = {
  _type: 'accountCreationStep'
  _key: string
  title: string
  subtitle?: string
}

export type SpiderGraphStep = {
  _type: 'spiderGraphStep'
  _key: string
  title: string
  subtitle?: string
  dimensions: { key: string; label: string }[]
}

export type ProgramGenerationStep = {
  _type: 'programGenerationStep'
  _key: string
  title: string
  testimonials: { quote: string; author: string }[]
}

export type ProgramDisplayStep = {
  _type: 'programDisplayStep'
  _key: string
  title: string
  subtitle?: string
}

export type CommitmentContractStep = {
  _type: 'commitmentContractStep'
  _key: string
  title: string
  body: string
  ctaLabel: string
}

export type PaywallStep = {
  _type: 'paywallStep'
  _key: string
  title: string
  subtitle?: string
  features: string[]
  ctaLabel: string
}

export type OnboardingStep =
  | QuizStep
  | AccountCreationStep
  | SpiderGraphStep
  | ProgramGenerationStep
  | ProgramDisplayStep
  | CommitmentContractStep
  | PaywallStep

export type OnboardingFlow = {
  _id: string
  title: string
  steps: OnboardingStep[]
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/utils/sanity/types/onboarding.ts
git commit -m "feat(types): discriminated union for onboarding step types"
```

---

## Task 4: Update GROQ query, API function, and hook

**Files:**
- Modify: `good-partner/src/utils/sanity/queries/onboarding.ts`
- Modify: `good-partner/src/utils/sanity/api/onboarding-steps.ts`
- Modify: `good-partner/src/hooks/use-onboarding-steps.ts`

- [ ] **Step 1: Replace `queries/onboarding.ts`**

```typescript
// good-partner/src/utils/sanity/queries/onboarding.ts
export const onboardingFlowQuery = /* groq */ `
  *[_type == "onboardingFlow"][0] {
    _id,
    title,
    steps[] {
      _type,
      _key,
      title,
      subtitle,
      questions[] {
        _key,
        key,
        title,
        type,
        options[] { value, label }
      },
      dimensions[] { key, label },
      testimonials[] { quote, author },
      body,
      ctaLabel,
      features
    }
  }
`
```

- [ ] **Step 2: Replace `api/onboarding-steps.ts`**

```typescript
// good-partner/src/utils/sanity/api/onboarding-steps.ts
import { client } from '@/utils/sanity/client'
import { onboardingFlowQuery } from '@/utils/sanity/queries/onboarding'
import type { OnboardingFlow } from '@/utils/sanity/types/onboarding'

export const onboardingFlowQueryKey = ['onboarding-flow'] as const

export async function fetchOnboardingFlow(): Promise<OnboardingFlow | null> {
  return client.fetch<OnboardingFlow | null>(onboardingFlowQuery)
}
```

- [ ] **Step 3: Replace `hooks/use-onboarding-steps.ts`**

```typescript
// good-partner/src/hooks/use-onboarding-steps.ts
import { useQuery } from 'react-query'
import { fetchOnboardingFlow, onboardingFlowQueryKey } from '@/utils/sanity/api/onboarding-steps'

export function useOnboardingFlow() {
  return useQuery(onboardingFlowQueryKey, fetchOnboardingFlow)
}
```

- [ ] **Step 4: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/utils/sanity/queries/onboarding.ts src/utils/sanity/api/onboarding-steps.ts src/hooks/use-onboarding-steps.ts
git commit -m "feat(api): update onboarding query and hook to singular flow"
```

---

## Task 5: Create shared step props type and input components

**Files:**
- Create: `good-partner/src/components/onboarding/step-types.ts`
- Create: `good-partner/src/components/onboarding/inputs/select-one-input.tsx`
- Create: `good-partner/src/components/onboarding/inputs/select-many-input.tsx`
- Create: `good-partner/src/components/onboarding/inputs/number-input.tsx`

- [ ] **Step 1: Create `step-types.ts`**

```typescript
// good-partner/src/components/onboarding/step-types.ts
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

export type StepScreenProps = {
  step: OnboardingStep
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack: () => void
  isFirst: boolean
  isLast: boolean
}
```

- [ ] **Step 2: Create `inputs/select-one-input.tsx`**

```typescript
// good-partner/src/components/onboarding/inputs/select-one-input.tsx
import { Pressable, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import type { OnboardingQuestionOption } from '@/utils/sanity/types/onboarding'

type Props = {
  options: OnboardingQuestionOption[]
  value: string | undefined
  onChange: (value: string) => void
}

export function SelectOneInput({ options, value, onChange }: Props) {
  const theme = useTheme()
  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          style={[
            styles.option,
            {
              backgroundColor:
                option.value === value ? theme.backgroundSelected : theme.backgroundElement,
            },
          ]}
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  option: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
```

- [ ] **Step 3: Create `inputs/select-many-input.tsx`**

```typescript
// good-partner/src/components/onboarding/inputs/select-many-input.tsx
import { Pressable, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import type { OnboardingQuestionOption } from '@/utils/sanity/types/onboarding'

type Props = {
  options: OnboardingQuestionOption[]
  value: string[]
  onChange: (value: string[]) => void
}

export function SelectManyInput({ options, value, onChange }: Props) {
  const theme = useTheme()

  function toggle(optionValue: string) {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => toggle(option.value)}
          style={[
            styles.option,
            {
              backgroundColor: value.includes(option.value)
                ? theme.backgroundSelected
                : theme.backgroundElement,
            },
          ]}
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  option: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
```

- [ ] **Step 4: Create `inputs/number-input.tsx`**

```typescript
// good-partner/src/components/onboarding/inputs/number-input.tsx
import { StyleSheet, TextInput } from 'react-native'
import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

type Props = {
  value: number | undefined
  onChange: (value: number) => void
}

export function NumberInput({ value, onChange }: Props) {
  const theme = useTheme()
  return (
    <TextInput
      style={[
        styles.input,
        { backgroundColor: theme.backgroundElement, color: theme.text },
      ]}
      keyboardType="numeric"
      value={value !== undefined ? String(value) : ''}
      onChangeText={(text) => {
        const num = parseInt(text, 10)
        if (!isNaN(num)) onChange(num)
      }}
      placeholder="Enter a number"
      placeholderTextColor={theme.textSecondary}
    />
  )
}

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
    fontSize: 16,
  },
})
```

- [ ] **Step 5: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/components/onboarding/step-types.ts src/components/onboarding/inputs/
git commit -m "feat(onboarding): add StepScreenProps type and input components"
```

---

## Task 6: Create quiz-step.tsx (fully implemented)

**Files:**
- Create: `good-partner/src/components/onboarding/steps/quiz-step.tsx`

- [ ] **Step 1: Create `steps/quiz-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/quiz-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Spacing } from '@/constants/theme'
import { SelectOneInput } from '../inputs/select-one-input'
import { SelectManyInput } from '../inputs/select-many-input'
import { NumberInput } from '../inputs/number-input'
import type { StepScreenProps } from '../step-types'
import type { OnboardingQuestion, QuizStep } from '@/utils/sanity/types/onboarding'

function renderQuestion(
  question: OnboardingQuestion,
  value: any,
  onChange: (v: any) => void,
) {
  switch (question.type) {
    case 'select_one':
      return (
        <SelectOneInput
          options={question.options ?? []}
          value={value}
          onChange={onChange}
        />
      )
    case 'select_many':
      return (
        <SelectManyInput
          options={question.options ?? []}
          value={value ?? []}
          onChange={onChange}
        />
      )
    case 'number':
      return <NumberInput value={value} onChange={onChange} />
  }
}

export function QuizStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const quizStep = step as QuizStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{quizStep.title}</ThemedText>
      {quizStep.subtitle ? (
        <ThemedText themeColor="textSecondary">{quizStep.subtitle}</ThemedText>
      ) : null}
      <View style={styles.questions}>
        {(quizStep.questions ?? []).map((question) => (
          <View key={question._key ?? question.key} style={styles.question}>
            <ThemedText type="smallBold">{question.title}</ThemedText>
            {renderQuestion(
              question,
              answers[question.key],
              (v) => onAnswer(question.key, v),
            )}
          </View>
        ))}
      </View>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}>
            <ThemedText>Back</ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}>
          <ThemedText>Continue</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  questions: { gap: Spacing.four },
  question: { gap: Spacing.two },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 2: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/components/onboarding/steps/quiz-step.tsx
git commit -m "feat(onboarding): implement quiz step with question input mapper"
```

---

## Task 7: Create stub step components

**Files:**
- Create: `good-partner/src/components/onboarding/steps/account-creation-step.tsx`
- Create: `good-partner/src/components/onboarding/steps/spider-graph-step.tsx`
- Create: `good-partner/src/components/onboarding/steps/program-generation-step.tsx`
- Create: `good-partner/src/components/onboarding/steps/program-display-step.tsx`
- Create: `good-partner/src/components/onboarding/steps/commitment-contract-step.tsx`
- Create: `good-partner/src/components/onboarding/steps/paywall-step.tsx`

Each stub renders the step title, a label showing its type, and Back/Continue navigation.

- [ ] **Step 1: Create `steps/account-creation-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/account-creation-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { AccountCreationStep } from '@/utils/sanity/types/onboarding'

export function AccountCreationStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as AccountCreationStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      <ThemedText themeColor="textSecondary">[Step type: accountCreationStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 2: Create `steps/spider-graph-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/spider-graph-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { SpiderGraphStep } from '@/utils/sanity/types/onboarding'

export function SpiderGraphStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as SpiderGraphStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      <ThemedText themeColor="textSecondary">[Step type: spiderGraphStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 3: Create `steps/program-generation-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/program-generation-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { ProgramGenerationStep } from '@/utils/sanity/types/onboarding'

export function ProgramGenerationStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as ProgramGenerationStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      <ThemedText themeColor="textSecondary">[Step type: programGenerationStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 4: Create `steps/program-display-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/program-display-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { ProgramDisplayStep } from '@/utils/sanity/types/onboarding'

export function ProgramDisplayStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as ProgramDisplayStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      <ThemedText themeColor="textSecondary">[Step type: programDisplayStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 5: Create `steps/commitment-contract-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/commitment-contract-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { CommitmentContractStep } from '@/utils/sanity/types/onboarding'

export function CommitmentContractStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as CommitmentContractStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      <ThemedText themeColor="textSecondary">[Step type: commitmentContractStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}>
          <ThemedText>{s.ctaLabel ?? 'Continue'}</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 6: Create `steps/paywall-step.tsx`**

```typescript
// good-partner/src/components/onboarding/steps/paywall-step.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { PaywallStep } from '@/utils/sanity/types/onboarding'

export function PaywallStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as PaywallStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      <ThemedText themeColor="textSecondary">[Step type: paywallStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}>
          <ThemedText>{s.ctaLabel ?? 'Continue'}</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
```

- [ ] **Step 7: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/components/onboarding/steps/
git commit -m "feat(onboarding): add stub step components for all non-quiz step types"
```

---

## Task 8: Create step-registry.ts

**Files:**
- Create: `good-partner/src/components/onboarding/step-registry.ts`

- [ ] **Step 1: Create `step-registry.ts`**

```typescript
// good-partner/src/components/onboarding/step-registry.ts
import type { ComponentType } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from './step-types'
import { QuizStepScreen } from './steps/quiz-step'
import { AccountCreationStepScreen } from './steps/account-creation-step'
import { SpiderGraphStepScreen } from './steps/spider-graph-step'
import { ProgramGenerationStepScreen } from './steps/program-generation-step'
import { ProgramDisplayStepScreen } from './steps/program-display-step'
import { CommitmentContractStepScreen } from './steps/commitment-contract-step'
import { PaywallStepScreen } from './steps/paywall-step'

function PlaceholderStepScreen({ step, onNext, onBack, isFirst }: StepScreenProps) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">Unknown Step</ThemedText>
      <ThemedText themeColor="textSecondary">[Unknown step type: {(step as any)._type}]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})

const STEP_REGISTRY: Record<string, ComponentType<StepScreenProps>> = {
  quizStep: QuizStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  spiderGraphStep: SpiderGraphStepScreen,
  programGenerationStep: ProgramGenerationStepScreen,
  programDisplayStep: ProgramDisplayStepScreen,
  commitmentContractStep: CommitmentContractStepScreen,
  paywallStep: PaywallStepScreen,
}

export function getStepComponent(type: string): ComponentType<StepScreenProps> {
  return STEP_REGISTRY[type] ?? PlaceholderStepScreen
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/components/onboarding/step-registry.ts
git commit -m "feat(onboarding): add step registry and getStepComponent dispatcher"
```

---

## Task 9: Create wizard.tsx

**Files:**
- Create: `good-partner/src/components/onboarding/wizard.tsx`

- [ ] **Step 1: Create `wizard.tsx`**

```typescript
// good-partner/src/components/onboarding/wizard.tsx
import { useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { ThemedView } from '@/components/themed-view'
import { Spacing } from '@/constants/theme'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { getStepComponent } from './step-registry'

export function Wizard() {
  const { data: flow, isLoading, isError, error } = useOnboardingFlow()
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, any>>({})

  if (isLoading) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.center}>
        <ThemedText>Loading…</ThemedText>
      </ScrollView>
    )
  }

  if (isError || !flow) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.center}>
        <ThemedText>
          {error instanceof Error ? error.message : 'Failed to load onboarding flow'}
        </ThemedText>
      </ScrollView>
    )
  }

  const steps = flow.steps ?? []

  if (currentStep >= steps.length) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
        <ThemedText type="subtitle">All done!</ThemedText>
        <ThemedView type="backgroundElement" style={styles.jsonBlock}>
          <ThemedText type="code" selectable>
            {JSON.stringify(answers, null, 2)}
          </ThemedText>
        </ThemedView>
      </ScrollView>
    )
  }

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: any) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <StepComponent
      step={step}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={() => setCurrentStep((s) => s + 1)}
      onBack={() => setCurrentStep((s) => Math.max(0, s - 1))}
      isFirst={currentStep === 0}
      isLast={currentStep === steps.length - 1}
    />
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, padding: Spacing.four, alignItems: 'center', justifyContent: 'center' },
  container: { padding: Spacing.four, gap: Spacing.four },
  jsonBlock: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
```

- [ ] **Step 2: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/components/onboarding/wizard.tsx
git commit -m "feat(onboarding): add Wizard component"
```

---

## Task 10: Update onboarding.tsx and verify end-to-end

**Files:**
- Modify: `good-partner/src/app/onboarding.tsx`

- [ ] **Step 1: Replace `onboarding.tsx`**

```typescript
// good-partner/src/app/onboarding.tsx
import { Wizard } from '@/components/onboarding/wizard'

export default function OnboardingScreen() {
  return <Wizard />
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
git add src/app/onboarding.tsx
git commit -m "feat(onboarding): replace raw JSON dump with Wizard component"
```

- [ ] **Step 3: Start the app and verify**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
npx expo start
```

Open the Onboarding tab. Verify:

1. If no `onboardingFlow` document exists in Sanity yet: the screen shows "Failed to load onboarding flow". Go to the Sanity studio (`localhost:3333`), create an `onboardingFlow` document, add a `quizStep` with at least one `select_one` question with a few options, and one `number` question. Publish it.
2. Reload the app. The wizard now shows the quiz step with the question title and pressable options.
3. Tap an option — it highlights (changes background to `backgroundSelected`).
4. Tap Continue — moves to the next step (or the final JSON screen if it was the last step).
5. The final screen shows the collected answers as formatted JSON, e.g. `{ "living_situation": "alone" }`.
6. Add non-quiz step types in Sanity (e.g. `accountCreationStep`), publish, reload — the stub screen renders with the title and `[Step type: accountCreationStep]` label.
7. Add an item to the flow with a fictional `_type` value via GROQ patch — the wizard renders the `[Unknown step type: ...]` fallback without crashing.

- [ ] **Step 4: TypeScript check**

```bash
cd /Users/calumerskine/dev/apps/gp/good-partner
npx tsc --noEmit
```

Expected: no errors.
