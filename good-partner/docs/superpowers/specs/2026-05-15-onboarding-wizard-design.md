# Onboarding Wizard Design

**Date:** 2026-05-15  
**Scope:** Sanity schema evolution + Expo app wizard skeleton  
**Out of scope:** Auth integration, payment processing, backend answer submission, SQLite persistence

---

## Overview

A fully Sanity-driven onboarding wizard for the Good Partner app. Sanity controls the step order, types, and all content/copy. The app pre-builds a screen component for each step type and dispatches to it via a step registry. Only the quiz step is fully implemented; all others are labelled stubs.

Answers are collected in local state as a flat `Record<string, any>` keyed by question `key`. At the end of the flow the wizard renders the collected JSON — backend integration is a future concern.

---

## Sanity Schema (`studio-gp`)

### Evolution

`onboardingFlow.steps` changes from `array of onboardingQuestion` to a polymorphic array of typed step objects. Each item's `_type` is the discriminator used by the app registry.

`onboardingQuestion` is unchanged and is now nested inside `quizStep`.

### New schema types

| Schema type | `_type` value | Key fields |
|---|---|---|
| `quizStep` | `quizStep` | `title: string`, `subtitle?: string`, `questions: onboardingQuestion[]` |
| `accountCreationStep` | `accountCreationStep` | `title: string`, `subtitle?: string` |
| `spiderGraphStep` | `spiderGraphStep` | `title: string`, `subtitle?: string`, `dimensions: { key, label }[]` |
| `programGenerationStep` | `programGenerationStep` | `title: string`, `testimonials: { quote, author }[]` |
| `programDisplayStep` | `programDisplayStep` | `title: string`, `subtitle?: string` |
| `commitmentContractStep` | `commitmentContractStep` | `title: string`, `body: string`, `ctaLabel: string` |
| `paywallStep` | `paywallStep` | `title: string`, `subtitle?: string`, `features: string[]`, `ctaLabel: string` |

### `onboardingFlow` evolution

```typescript
defineField({
  name: 'steps',
  title: 'Onboarding Steps',
  type: 'array',
  of: [
    { type: 'quizStep' },
    { type: 'accountCreationStep' },
    { type: 'spiderGraphStep' },
    { type: 'programGenerationStep' },
    { type: 'programDisplayStep' },
    { type: 'commitmentContractStep' },
    { type: 'paywallStep' },
  ],
})
```

### Files to create/modify in `studio-gp/schemaTypes/`

- `quizStep.ts` — new
- `accountCreationStep.ts` — new
- `spiderGraphStep.ts` — new
- `programGenerationStep.ts` — new
- `programDisplayStep.ts` — new
- `commitmentContractStep.ts` — new
- `paywallStep.ts` — new
- `onboardingFlow.ts` — update `steps` field to polymorphic array
- `index.ts` — register all new types

---

## TypeScript Types (`good-partner`)

### `src/utils/sanity/types/onboarding.ts`

Replace the current types with a discriminated union:

```typescript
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

// Unchanged
export type OnboardingQuestionInputType = 'select_one' | 'select_many' | 'number'
export type OnboardingQuestionOption = { value: string; label: string }
export type OnboardingQuestion = {
  _key?: string
  key: string
  title: string
  type: OnboardingQuestionInputType
  options?: OnboardingQuestionOption[]
}
```

---

## GROQ Query

`src/utils/sanity/queries/onboarding.ts` — fetch first flow, all step types in one projection:

```groq
*[_type == "onboardingFlow"][0] {
  _id,
  title,
  steps[] {
    _type,
    _key,
    title,
    subtitle,
    // quizStep
    questions[] {
      _key,
      key,
      title,
      type,
      options[] { value, label }
    },
    // spiderGraphStep
    dimensions[] { key, label },
    // programGenerationStep
    testimonials[] { quote, author },
    // commitmentContractStep
    body,
    ctaLabel,
    // paywallStep
    features
  }
}
```

Fields not present on a given step type resolve to `null` — the TS discriminated union handles this safely.

Update `fetchOnboardingFlows` → `fetchOnboardingFlow` (singular, returns `OnboardingFlow | null`).

---

## App Architecture (`good-partner`)

### Wizard state

```typescript
type WizardState = {
  currentStep: number
  answers: Record<string, any>   // keyed by OnboardingQuestion.key
}
```

Managed with `useState` in `wizard.tsx`. No reducer needed at this scope.

### Step registry

`src/components/onboarding/step-registry.ts`

```typescript
export const STEP_REGISTRY: Record<string, ComponentType<StepScreenProps>> = {
  quizStep: QuizStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  spiderGraphStep: SpiderGraphStepScreen,
  programGenerationStep: ProgramGenerationStepScreen,
  programDisplayStep: ProgramDisplayStepScreen,
  commitmentContractStep: CommitmentContractStepScreen,
  paywallStep: PaywallStepScreen,
}
```

Unknown `_type` values render a `PlaceholderStep` that displays the type name.

### Shared step props

```typescript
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

### Wizard component (`wizard.tsx`)

1. Calls `useOnboardingFlow()` (updated hook, singular)
2. Renders loading/error states
3. Looks up `steps[currentStep]._type` in `STEP_REGISTRY`
4. Renders matched component with `StepScreenProps`
5. When `currentStep >= steps.length`, renders a final screen with the collected answers as formatted JSON

Navigation: Back/Continue buttons at the bottom of each step. Step components call `onNext`/`onBack` directly — no navigation stack involved, the wizard manages its own step index.

### Question input mapper (within `quiz-step.tsx`)

A `renderQuestion(question, value, onChange)` function with a `switch` on `type`:

- `select_one` → `SelectOneInput`: list of pressable rows, single selection
- `select_many` → `SelectManyInput`: list of pressable rows, multi selection with checkmarks  
- `number` → `NumberInput`: `TextInput` with `keyboardType="numeric"`

All inputs use `ThemedView`/`ThemedText` and the existing `Spacing`/`Colors` tokens. No custom design system.

### File layout

```
studio-gp/schemaTypes/
  quizStep.ts                    new
  accountCreationStep.ts         new
  spiderGraphStep.ts             new
  programGenerationStep.ts       new
  programDisplayStep.ts          new
  commitmentContractStep.ts      new
  paywallStep.ts                 new
  onboardingFlow.ts              modified
  onboardingQuestion.ts          unchanged
  index.ts                       modified

good-partner/src/
  components/onboarding/
    wizard.tsx
    step-registry.ts
    steps/
      quiz-step.tsx              fully implemented
      account-creation-step.tsx  stub
      spider-graph-step.tsx      stub
      program-generation-step.tsx stub
      program-display-step.tsx   stub
      commitment-contract-step.tsx stub
      paywall-step.tsx           stub
    inputs/
      select-one-input.tsx
      select-many-input.tsx
      number-input.tsx
  utils/sanity/
    types/onboarding.ts          modified
    queries/onboarding.ts        modified
    api/onboarding-steps.ts      modified (singular fetch)
  hooks/
    use-onboarding-steps.ts      modified (singular hook)
  app/
    onboarding.tsx               modified (mounts <Wizard />)
```

---

## Stub contract

All non-quiz step stubs must:
- Render `step.title` using `ThemedText type="subtitle"`
- Render a `[Step type: accountCreationStep]` label so it's obvious in the UI what's wired
- Render a Continue button that calls `onNext`
- Render a Back button (disabled if `isFirst`) that calls `onBack`

This ensures the wizard is navigable end-to-end immediately.

---

## Out of scope

- Auth (Google/email sign-in)
- Spider graph visualisation
- Program generation / AI calls
- Paywall / payment
- SQLite or any local persistence
- Backend answer submission
- Conditional step logic (skip steps based on answers)
