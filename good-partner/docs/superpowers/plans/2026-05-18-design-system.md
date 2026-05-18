# Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace ad-hoc StyleSheet styling with a centrally-configured design system: motion constants, animation primitives, ScreenShell, NativeWind migration, and Sanity brand color tokens.

**Architecture:** Shell-first — build ScreenShell + animation primitives, then migrate step screens to use the shell (the NativeWind migration is a byproduct), then add Sanity color tokens as a final clean layer. SpiderGraph is special-cased due to its full-screen Skia canvas layout.

**Tech Stack:** Expo 56, React Native 0.85, NativeWind v5, Reanimated v4, `@expo/ui`, Sanity, React Query, expo-router

---

## File Map

**Create:**
- `src/constants/motion.ts` — animation timing/spring values
- `src/components/animation.tsx` — `FadeIn` and `SlideUp` Reanimated primitives
- `src/components/onboarding/screen-shell.tsx` — shared onboarding layout shell
- `src/contexts/theme-context.tsx` — React context for merged CMS + local colors
- `src/utils/sanity/types/brand-theme.ts` — TypeScript types for CMS color tokens
- `src/utils/sanity/queries/brand-theme.ts` — GROQ query
- `src/utils/sanity/api/brand-theme.ts` — fetch function + React Query hook

**Modify:**
- `src/hooks/use-theme.ts` — read from ThemeContext instead of Colors directly
- `src/components/onboarding/step-types.ts` — add `transitionDirection` prop
- `src/components/onboarding/wizard.tsx` — add direction tracking + `key` remount
- `src/components/onboarding/step-registry.tsx` — update PlaceholderStepScreen
- `src/components/onboarding/spider-graph.tsx` — replace Spacing + use @expo/ui Button in nav
- `src/components/onboarding/steps/welcome-step.tsx`
- `src/components/onboarding/steps/account-creation-step.tsx`
- `src/components/onboarding/steps/commitment-contract-step.tsx`
- `src/components/onboarding/steps/program-display-step.tsx`
- `src/components/onboarding/steps/program-generation-step.tsx`
- `src/components/onboarding/steps/paywall-step.tsx`
- `src/components/onboarding/steps/completion-step.tsx`
- `src/components/onboarding/steps/quiz-step.tsx`
- `src/components/onboarding/steps/dimensions-step.tsx`
- `src/components/onboarding/steps/spider-graph-step.tsx`
- `src/app/_layout.tsx` — fetch brand theme, provide via ThemeContext
- `src/constants/theme.ts` — retire `Spacing` export

---

## Task 1: Motion constants

**Files:**
- Create: `src/constants/motion.ts`

- [ ] **Step 1: Create motion constants file**

```ts
// src/constants/motion.ts
export const Motion = {
  duration: {
    fast: 150,
    base: 250,
    slow: 400,
  },
  spring: {
    damping: 20,
    stiffness: 180,
  },
  stagger: 80,        // ms between FadeIn children
  slideDistance: 12,  // px — upward slide distance on FadeIn entrance
} as const;
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/constants/motion.ts
git commit -m "feat: add motion constants"
```

---

## Task 2: Animation primitives

**Files:**
- Create: `src/components/animation.tsx`

- [ ] **Step 1: Create FadeIn and SlideUp components**

```tsx
// src/components/animation.tsx
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated'
import { useEffect } from 'react'
import { Motion } from '@/constants/motion'

type FadeInProps = {
  children: React.ReactNode
  delay?: number
  slide?: boolean
}

export function FadeIn({ children, delay = 0, slide = true }: FadeInProps) {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration: Motion.duration.base }))
  }, [])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: slide
      ? [{ translateY: (1 - progress.value) * Motion.slideDistance }]
      : [],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}

type SlideUpProps = {
  children: React.ReactNode
  delay?: number
}

export function SlideUp({ children, delay = 0 }: SlideUpProps) {
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration: Motion.duration.slow }))
  }, [])

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 40 }],
  }))

  return <Animated.View style={style}>{children}</Animated.View>
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/animation.tsx
git commit -m "feat: add FadeIn and SlideUp animation primitives"
```

---

## Task 3: ScreenShell

**Files:**
- Create: `src/components/onboarding/screen-shell.tsx`

**Context:** Every onboarding step screen currently duplicates ScrollView + safe area insets + padding + nav buttons. ScreenShell centralises all of this. `BottomTabInset` (50 iOS / 80 Android) is in `src/constants/theme.ts`. Colors via `useTheme()`.

- [ ] **Step 1: Create ScreenShell**

```tsx
// src/components/onboarding/screen-shell.tsx
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '@expo/ui'
import { FadeIn } from '@/components/animation'
import { BottomTabInset } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

type ScreenShellProps = {
  children: React.ReactNode
  onNext: () => void
  onBack?: () => void
  isFirst?: boolean
  isLast?: boolean
  nextLabel?: string
  background?: React.ReactNode
}

export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  background,
}: ScreenShellProps) {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const bottomPad = insets.bottom + BottomTabInset + 16

  return (
    <View className="flex-1" style={{ backgroundColor: theme.background }}>
      {background && (
        <View className="absolute inset-0" pointerEvents="none">
          {background}
        </View>
      )}
      <ScrollView
        className="flex-1"
        contentInset={{
          top: insets.top,
          left: insets.left,
          right: insets.right,
          bottom: bottomPad,
        }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ padding: 24, gap: 24 }}
      >
        <FadeIn>{children}</FadeIn>
      </ScrollView>
      <View
        className="flex-row justify-between px-6 pt-2"
        style={{ paddingBottom: bottomPad }}
      >
        {!isFirst && onBack ? (
          <Button label="Back" onPress={onBack} variant="text" />
        ) : (
          <View />
        )}
        <Button
          label={nextLabel ?? (isLast ? 'Get Started' : 'Continue')}
          onPress={onNext}
        />
      </View>
    </View>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/screen-shell.tsx
git commit -m "feat: add ScreenShell for onboarding steps"
```

---

## Task 4: Wizard — direction tracking + key remount

**Files:**
- Modify: `src/components/onboarding/step-types.ts`
- Modify: `src/components/onboarding/wizard.tsx`

**Context:** Adding `transitionDirection` to StepScreenProps lets ScreenShell know which way to slide. Adding `key={getStepId(step)}` to the Wizard's rendered step component causes React to unmount/remount it on step change, which triggers ScreenShell's FadeIn entrance animation automatically.

- [ ] **Step 1: Add transitionDirection to StepScreenProps**

Replace `src/components/onboarding/step-types.ts` with:

```ts
// src/components/onboarding/step-types.ts
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

export type TransitionDirection = 'forward' | 'back'

export type StepScreenProps = {
  step: OnboardingStep
  dimensions: AppDimension[]
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  onBack: () => void
  onComplete: () => void
  isFirst: boolean
  isLast: boolean
  transitionDirection: TransitionDirection
}
```

- [ ] **Step 2: Update Wizard to track direction and force remount**

Replace `src/components/onboarding/wizard.tsx` with:

```tsx
// src/components/onboarding/wizard.tsx
import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { useOnboardingFlow } from '@/hooks/use-onboarding-steps'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { getStepComponent } from './step-registry'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'
import type { TransitionDirection } from './step-types'

function flattenSteps(steps: OnboardingStep[]): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
    if (step._type !== 'quizStep') return [step]
    return (step.questions ?? []).map((question) => ({
      ...step,
      questions: [question],
    }))
  })
}

function getStepId(step: OnboardingStep): string {
  if (step._type === 'quizStep' && step.questions.length === 1) {
    return `${step._key}:${step.questions[0].key}`
  }
  return step._key
}

type WizardProps = {
  dimensions: AppDimension[]
  onComplete: () => void
}

export function Wizard({ dimensions, onComplete }: WizardProps) {
  const { data: flow, isLoading: flowLoading, isError, error } = useOnboardingFlow()
  const { state: savedState, isLoading: stateLoading, saveState, error: sqliteError } = useOnboardingState()

  const steps = useMemo(() => flattenSteps(flow?.steps ?? []), [flow])

  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [hydrated, setHydrated] = useState(false)
  const [direction, setDirection] = useState<TransitionDirection>('forward')

  useEffect(() => {
    if (hydrated || flowLoading || stateLoading) return
    if (savedState && steps.length > 0) {
      const idx = steps.findIndex((s) => getStepId(s) === savedState.currentStep)
      if (idx >= 0) setCurrentStep(idx)
      setAnswers(savedState.answers)
    }
    setHydrated(true)
  }, [hydrated, flowLoading, stateLoading, savedState, steps])

  if (flowLoading || stateLoading || !hydrated) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>Loading…</ThemedText>
      </View>
    )
  }

  if (isError || sqliteError || !flow) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ThemedText>
          {sqliteError?.message ?? (error instanceof Error ? error.message : 'Failed to load onboarding flow')}
        </ThemedText>
      </View>
    )
  }

  if (currentStep >= steps.length) return null

  const step = steps[currentStep]
  const StepComponent = getStepComponent(step._type)

  function handleAnswer(key: string, value: unknown) {
    const updated = { ...answers, [key]: value }
    setAnswers(updated)
    saveState(getStepId(steps[currentStep]), updated)
  }

  function handleNext() {
    const next = currentStep + 1
    setDirection('forward')
    setCurrentStep(next)
    if (next < steps.length) {
      saveState(getStepId(steps[next]), answers)
    }
  }

  function handleBack() {
    if (currentStep === 0) return
    const prev = currentStep - 1
    setDirection('back')
    setCurrentStep(prev)
    saveState(getStepId(steps[prev]), answers)
  }

  return (
    <StepComponent
      key={getStepId(step)}
      step={step}
      dimensions={dimensions}
      answers={answers}
      onAnswer={handleAnswer}
      onNext={handleNext}
      onBack={handleBack}
      onComplete={onComplete}
      isFirst={currentStep === 0}
      isLast={currentStep === steps.length - 1}
      transitionDirection={direction}
    />
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: errors only in step screen files that haven't yet been updated to accept `transitionDirection`. That's fine — they'll be fixed in Tasks 5–10.

- [ ] **Step 4: Commit**

```bash
git add src/components/onboarding/step-types.ts src/components/onboarding/wizard.tsx
git commit -m "feat: add direction tracking and key remount to Wizard"
```

---

## Task 5: Migrate stub step screens to ScreenShell

**Files:**
- Modify: `src/components/onboarding/steps/welcome-step.tsx`
- Modify: `src/components/onboarding/steps/account-creation-step.tsx`
- Modify: `src/components/onboarding/steps/commitment-contract-step.tsx`
- Modify: `src/components/onboarding/steps/program-display-step.tsx`
- Modify: `src/components/onboarding/steps/program-generation-step.tsx`
- Modify: `src/components/onboarding/steps/paywall-step.tsx`
- Modify: `src/components/onboarding/steps/completion-step.tsx`

**Context:** These are all simple content screens. Each: (1) accepts `transitionDirection`, (2) uses ScreenShell for layout, (3) wraps content in FadeIn with staggered delays, (4) drops ScrollView/StyleSheet/Spacing. `completionStep` passes `onComplete` as `onNext` to the shell. `commitmentContractStep` and `paywallStep` use CMS `ctaLabel` for `nextLabel`.

- [ ] **Step 1: Migrate welcome-step.tsx**

```tsx
// src/components/onboarding/steps/welcome-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function WelcomeStepScreen({ step, onNext, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'welcomeStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaText}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger}>
        <ThemedText>{s.subtitle}</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Migrate account-creation-step.tsx**

```tsx
// src/components/onboarding/steps/account-creation-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function AccountCreationStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'accountCreationStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn delay={Motion.stagger * 2}>
        <ThemedText themeColor="textSecondary">[Step type: accountCreationStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 3: Migrate commitment-contract-step.tsx**

```tsx
// src/components/onboarding/steps/commitment-contract-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function CommitmentContractStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'commitmentContractStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger}>
        <ThemedText themeColor="textSecondary">[Step type: commitmentContractStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 4: Migrate program-display-step.tsx**

```tsx
// src/components/onboarding/steps/program-display-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function ProgramDisplayStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'programDisplayStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn delay={Motion.stagger * 2}>
        <ThemedText themeColor="textSecondary">[Step type: programDisplayStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 5: Migrate program-generation-step.tsx**

```tsx
// src/components/onboarding/steps/program-generation-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function ProgramGenerationStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'programGenerationStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger}>
        <ThemedText themeColor="textSecondary">[Step type: programGenerationStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 6: Migrate paywall-step.tsx**

```tsx
// src/components/onboarding/steps/paywall-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function PaywallStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'paywallStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn delay={Motion.stagger * 2}>
        <ThemedText themeColor="textSecondary">[Step type: paywallStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 7: Migrate completion-step.tsx**

Note: `completionStep` calls `onComplete` (not `onNext`) for the CTA — pass it as `onNext` to the shell.

```tsx
// src/components/onboarding/steps/completion-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function CompletionStepScreen({ step, onComplete, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'completionStep') return null
  const s = step
  return (
    <ScreenShell onNext={onComplete} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
```

- [ ] **Step 8: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors in these 7 files. Remaining errors will be in quiz-step, dimensions-step, spider-graph-step (fixed in later tasks).

- [ ] **Step 9: Run the app and verify onboarding renders**

```bash
bun run ios
```

Navigate through the welcome step and stub steps. Each screen should: fade in on mount, show Back/Continue buttons from `@expo/ui`, have consistent padding.

- [ ] **Step 10: Commit**

```bash
git add src/components/onboarding/steps/welcome-step.tsx \
        src/components/onboarding/steps/account-creation-step.tsx \
        src/components/onboarding/steps/commitment-contract-step.tsx \
        src/components/onboarding/steps/program-display-step.tsx \
        src/components/onboarding/steps/program-generation-step.tsx \
        src/components/onboarding/steps/paywall-step.tsx \
        src/components/onboarding/steps/completion-step.tsx
git commit -m "feat: migrate stub step screens to ScreenShell"
```

---

## Task 6: Migrate quiz-step to ScreenShell

**Files:**
- Modify: `src/components/onboarding/steps/quiz-step.tsx`

**Context:** Quiz step renders one question per screen (after `flattenSteps` in the Wizard). The inputs (SelectOne, SelectMany, NumberInput) are rendered inside the shell. Their StyleSheet usage will be cleaned up in Task 9.

- [ ] **Step 1: Rewrite quiz-step.tsx**

```tsx
// src/components/onboarding/steps/quiz-step.tsx
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import { SelectOneInput } from '../inputs/select-one-input'
import { SelectManyInput } from '../inputs/select-many-input'
import { NumberInput } from '../inputs/number-input'
import type { StepScreenProps } from '../step-types'
import type { OnboardingQuestion } from '@/utils/sanity/types/onboarding'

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
  isLast,
}: StepScreenProps) {
  if (step._type !== 'quizStep') return null
  const question = step.questions[0]
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{question.title}</ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger}>
        {renderQuestion(
          question,
          answers[question.key],
          (v) => onAnswer(question.key, v),
        )}
      </FadeIn>
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors in quiz-step.tsx.

- [ ] **Step 3: Run the app and verify quiz steps work**

```bash
bun run ios
```

Tap through quiz questions. Inputs should be selectable, Back/Continue should navigate correctly.

- [ ] **Step 4: Commit**

```bash
git add src/components/onboarding/steps/quiz-step.tsx
git commit -m "feat: migrate quiz step to ScreenShell"
```

---

## Task 7: Migrate dimensions-step to ScreenShell

**Files:**
- Modify: `src/components/onboarding/steps/dimensions-step.tsx`

- [ ] **Step 1: Rewrite dimensions-step.tsx**

```tsx
// src/components/onboarding/steps/dimensions-step.tsx
import { useEffect } from 'react'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { Collapsible } from '@/components/ui/collapsible'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'
import type { AppDimension } from '@/utils/sanity/types/app-config'

function generateDimensionScores(dimensions: AppDimension[]): Record<string, number> {
  return Object.fromEntries(
    dimensions.map((dimension) => [dimension.id, Math.floor(Math.random() * 100)]),
  )
}

export function DimensionsStepScreen({
  step,
  dimensions,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'dimensionsStep') return null
  const s = step

  useEffect(() => {
    onAnswer('dimensions', generateDimensionScores(dimensions))
  }, [dimensions])

  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger}>
          <ThemedText>{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      {dimensions.map((dimension, index) => (
        <FadeIn key={dimension.id} delay={Motion.stagger * (index + 2)}>
          {dimension.description ? (
            <Collapsible title={`${dimension.name}: ${answers.dimensions?.[dimension.id] ?? ''}`}>
              <ThemedText type="small" themeColor="textSecondary">
                {dimension.description}
              </ThemedText>
            </Collapsible>
          ) : null}
        </FadeIn>
      ))}
    </ScreenShell>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/onboarding/steps/dimensions-step.tsx
git commit -m "feat: migrate dimensions step to ScreenShell"
```

---

## Task 8: Update SpiderGraph and SpiderGraphStep

**Files:**
- Modify: `src/components/onboarding/spider-graph.tsx`
- Modify: `src/components/onboarding/steps/spider-graph-step.tsx`

**Context:** SpiderGraph owns its full-screen Skia canvas layout — it is NOT wrapped in ScreenShell (the canvas needs to measure the full available height). Instead: (1) replace `Spacing` references with inline numeric equivalents, (2) use `@expo/ui` Button for nav in `SpiderGraphStepScreen`, (3) remove `BottomTabInset`/`useSafeAreaInsets` from `spider-graph.tsx` and move them to `SpiderGraphStepScreen` which passes insets to SpiderGraph's nav via a `navInset` prop.

- [ ] **Step 1: Update spider-graph.tsx — replace Spacing, accept navInset prop**

In `src/components/onboarding/spider-graph.tsx`, make the following changes:

1. Remove `import { BottomTabInset, Spacing } from '@/constants/theme'`
2. Remove `import { useSafeAreaInsets } from 'react-native-safe-area-context'`
3. Add `navInset: number` to the `SpiderGraph` props type
4. Remove the `safeAreaInsets` and `insets` variables from inside the component
5. Replace `{ paddingBottom: insets.bottom }` in the nav View with `{ paddingBottom: navInset }`
6. Replace all `Spacing.X` values with their numeric equivalents:
   - `Spacing.four` → `24`
   - `Spacing.two` → `8`
   - `Spacing.three` → `16`

The full updated type for SpiderGraph:

```tsx
export function SpiderGraph({
  title,
  subtitle,
  dimensions,
  navigation,
  navInset,
}: {
  title: string;
  subtitle?: string;
  dimensions: DimensionWithAnswer[];
  navigation: React.ReactNode;
  navInset: number;
})
```

The nav View at the bottom of SpiderGraph becomes:
```tsx
<View style={[styles.nav, { paddingBottom: navInset }]}>
  {navigation}
</View>
```

Updated styles (replacing Spacing with numeric values):
```ts
const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 8,
  },
  chart: { flex: 1 },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  label: {
    position: 'absolute',
    width: 120,
    color: '#000',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
})
```

- [ ] **Step 2: Update spider-graph-step.tsx — use @expo/ui Button and pass navInset**

```tsx
// src/components/onboarding/steps/spider-graph-step.tsx
import { View } from 'react-native'
import { Button } from '@expo/ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThemedText } from '@/components/themed-text'
import { BottomTabInset } from '@/constants/theme'
import { SpiderGraph } from '../spider-graph'
import type { StepScreenProps } from '../step-types'
import type { AppDimension } from '@/utils/sanity/types/app-config'

function renderDimension(dimension: AppDimension & { answer?: number }) {
  return null
}

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'spiderGraphStep') return null
  const s = step
  const safeAreaInsets = useSafeAreaInsets()
  const navInset = safeAreaInsets.bottom + BottomTabInset + 8

  const dimensionScores = answers.dimensions as Record<string, number> | undefined
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }))

  return (
    <SpiderGraph
      title={s.title}
      subtitle={s.subtitle}
      dimensions={dimensionsWithAnswers}
      navInset={navInset}
      navigation={
        <>
          {!isFirst ? (
            <Button label="Back" onPress={onBack} variant="text" />
          ) : (
            <View />
          )}
          <Button label={isLast ? 'Get Started' : 'Continue'} onPress={onNext} />
        </>
      }
    />
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Run the app and verify spider graph step**

```bash
bun run ios
```

Navigate to the spider graph step. The graph should animate in, nav buttons should render correctly with `@expo/ui` styling.

- [ ] **Step 5: Commit**

```bash
git add src/components/onboarding/spider-graph.tsx \
        src/components/onboarding/steps/spider-graph-step.tsx
git commit -m "feat: update SpiderGraph to use @expo/ui buttons and remove Spacing dependency"
```

---

## Task 9: Clean up PlaceholderStepScreen and retire Spacing

**Files:**
- Modify: `src/components/onboarding/step-registry.tsx`
- Modify: `src/constants/theme.ts`

- [ ] **Step 1: Update step-registry.tsx PlaceholderStepScreen to use ScreenShell**

```tsx
// src/components/onboarding/step-registry.tsx
import type { ComponentType } from 'react'
import { ScreenShell } from './screen-shell'
import { ThemedText } from '@/components/themed-text'
import type { StepScreenProps } from './step-types'
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'
import { WelcomeStepScreen } from './steps/welcome-step'
import { QuizStepScreen } from './steps/quiz-step'
import { DimensionsStepScreen } from './steps/dimensions-step'
import { AccountCreationStepScreen } from './steps/account-creation-step'
import { SpiderGraphStepScreen } from './steps/spider-graph-step'
import { ProgramGenerationStepScreen } from './steps/program-generation-step'
import { ProgramDisplayStepScreen } from './steps/program-display-step'
import { CommitmentContractStepScreen } from './steps/commitment-contract-step'
import { PaywallStepScreen } from './steps/paywall-step'
import { CompletionStepScreen } from './steps/completion-step'

function PlaceholderStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <ThemedText type="subtitle">Unknown Step</ThemedText>
      <ThemedText themeColor="textSecondary">
        [Unknown step type: {(step as any)._type}]
      </ThemedText>
    </ScreenShell>
  )
}

const STEP_REGISTRY: Record<OnboardingStep['_type'], ComponentType<StepScreenProps>> = {
  welcomeStep: WelcomeStepScreen,
  quizStep: QuizStepScreen,
  dimensionsStep: DimensionsStepScreen,
  accountCreationStep: AccountCreationStepScreen,
  spiderGraphStep: SpiderGraphStepScreen,
  programGenerationStep: ProgramGenerationStepScreen,
  programDisplayStep: ProgramDisplayStepScreen,
  commitmentContractStep: CommitmentContractStepScreen,
  paywallStep: PaywallStepScreen,
  completionStep: CompletionStepScreen,
}

export function getStepComponent(type: string): ComponentType<StepScreenProps> {
  return STEP_REGISTRY[type as OnboardingStep['_type']] ?? PlaceholderStepScreen
}
```

- [ ] **Step 2: Remove Spacing from src/constants/theme.ts**

In `src/constants/theme.ts`, delete the `Spacing` export block:

```ts
// DELETE this entire block:
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;
```

- [ ] **Step 3: Verify TypeScript compiles — expect zero errors**

```bash
bunx tsc --noEmit
```

Expected: no errors. If any `Spacing` references remain anywhere in the codebase, TypeScript will surface them here. Fix each one by substituting the numeric equivalent (half=2, one=4, two=8, three=16, four=24, five=32, six=64).

- [ ] **Step 4: Run the app and do a full onboarding walkthrough**

```bash
bun run ios
```

Walk through all steps end-to-end. Check: consistent padding, fade-in animations on each step, nav buttons work, completion calls markComplete.

- [ ] **Step 5: Commit**

```bash
git add src/components/onboarding/step-registry.tsx src/constants/theme.ts
git commit -m "feat: clean up PlaceholderStepScreen and retire Spacing constants"
```

---

## Task 10: Sanity brand color tokens

**Files:**
- Create: `src/utils/sanity/types/brand-theme.ts`
- Create: `src/utils/sanity/queries/brand-theme.ts`
- Create: `src/utils/sanity/api/brand-theme.ts`
- Create: `src/contexts/theme-context.tsx`
- Modify: `src/hooks/use-theme.ts`
- Modify: `src/app/_layout.tsx`

**Context:** A `brandTheme` singleton document in Sanity holds light/dark color pairs mirroring `Colors` in `constants/theme.ts`. At app start, `AppShell` fetches it and provides merged colors via `ThemeContext`. `useTheme()` reads from context. If the fetch fails, local `Colors` defaults are used — no runtime breakage. The Sanity Studio (`studio-gp`) needs a new `brandTheme` schema document type — that's a separate repo and out of scope for this plan; adding it there is a prerequisite for non-default values to appear.

- [ ] **Step 1: Create brand-theme types**

```ts
// src/utils/sanity/types/brand-theme.ts
export type BrandThemeColors = {
  text?: string
  background?: string
  backgroundElement?: string
  backgroundSelected?: string
  textSecondary?: string
}

export type BrandTheme = {
  _id: string
  light: BrandThemeColors
  dark: BrandThemeColors
}
```

- [ ] **Step 2: Create GROQ query**

```ts
// src/utils/sanity/queries/brand-theme.ts
export const brandThemeQuery = `
  *[_type == "brandTheme"][0] {
    _id,
    light { text, background, backgroundElement, backgroundSelected, textSecondary },
    dark { text, background, backgroundElement, backgroundSelected, textSecondary }
  }
`
```

- [ ] **Step 3: Create fetch function and React Query hook**

```ts
// src/utils/sanity/api/brand-theme.ts
import { useQuery } from 'react-query'
import { client } from '@/utils/sanity/client'
import { brandThemeQuery } from '@/utils/sanity/queries/brand-theme'
import type { BrandTheme } from '@/utils/sanity/types/brand-theme'

export const brandThemeQueryKey = ['brand-theme'] as const

export async function fetchBrandTheme(): Promise<BrandTheme | null> {
  return client.fetch<BrandTheme | null>(brandThemeQuery)
}

export function useBrandTheme() {
  return useQuery(brandThemeQueryKey, fetchBrandTheme)
}
```

- [ ] **Step 4: Create ThemeContext**

```tsx
// src/contexts/theme-context.tsx
import { createContext, useContext } from 'react'
import { Colors } from '@/constants/theme'
import type { BrandTheme } from '@/utils/sanity/types/brand-theme'

type ColorPalette = typeof Colors.light
type ThemeColors = { light: ColorPalette; dark: ColorPalette }

export const ThemeContext = createContext<ThemeColors>(Colors)

export function useThemeColors(): ThemeColors {
  return useContext(ThemeContext)
}

export function mergeBrandTheme(base: ThemeColors, cms: BrandTheme | null | undefined): ThemeColors {
  if (!cms) return base
  return {
    light: { ...base.light, ...filterDefined(cms.light) },
    dark: { ...base.dark, ...filterDefined(cms.dark) },
  }
}

function filterDefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v != null),
  ) as Partial<T>
}
```

- [ ] **Step 5: Update useTheme to read from ThemeContext**

Replace `src/hooks/use-theme.ts` with:

```ts
// src/hooks/use-theme.ts
import { useThemeColors } from '@/contexts/theme-context'
import { useColorScheme } from '@/hooks/use-color-scheme'

export function useTheme() {
  const scheme = useColorScheme()
  const colors = useThemeColors()
  const theme = scheme === 'unspecified' ? 'light' : scheme
  return colors[theme]
}
```

- [ ] **Step 6: Update _layout.tsx to fetch brand theme and provide ThemeContext**

In `src/app/_layout.tsx`, update `AppShell` to fetch brand theme and wrap its return in `ThemeContext.Provider`:

```tsx
// src/app/_layout.tsx
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { useColorScheme, View } from 'react-native'
import { QueryClientProvider } from 'react-query'
import { useFonts } from 'expo-font'

import { AnimatedSplashOverlay } from '@/components/animated-icon'
import AppTabs from '@/components/app-tabs'
import { ThemedText } from '@/components/themed-text'
import { Wizard } from '@/components/onboarding/wizard'
import { useAppConfig } from '@/hooks/use-app-config'
import { useOnboardingState } from '@/hooks/use-onboarding-state'
import { queryClient } from '@/utils/query-client'
import { DB_NAME, migrateDbIfNeeded } from '@/utils/sqlite/client'
import { ThemeContext, mergeBrandTheme } from '@/contexts/theme-context'
import { useBrandTheme } from '@/utils/sanity/api/brand-theme'
import { Colors } from '@/constants/theme'
import '@/global.css'

function AppShell() {
  const { completedAt, isLoading: stateLoading, markComplete } = useOnboardingState()
  const { data: config, isLoading: configLoading, isError: configError } = useAppConfig()
  const { data: brandTheme } = useBrandTheme()

  const mergedColors = mergeBrandTheme(Colors, brandTheme)

  if (stateLoading || configLoading) return null

  if (configError || !config) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ThemedText>Failed to load app config</ThemedText>
      </View>
    )
  }

  return (
    <ThemeContext.Provider value={mergedColors}>
      {!completedAt ? (
        <Wizard dimensions={config.dimensions} onComplete={markComplete} />
      ) : (
        <AppTabs />
      )}
    </ThemeContext.Provider>
  )
}

export default function TabLayout() {
  const colorScheme = useColorScheme()
  const [fontsLoaded] = useFonts({
    'Gabarito-Regular': require('@/assets/fonts/Gabarito-Regular.ttf'),
    'Gabarito-Medium': require('@/assets/fonts/Gabarito-Medium.ttf'),
    'Gabarito-SemiBold': require('@/assets/fonts/Gabarito-SemiBold.ttf'),
    'Gabarito-Bold': require('@/assets/fonts/Gabarito-Bold.ttf'),
    'Gabarito-ExtraBold': require('@/assets/fonts/Gabarito-ExtraBold.ttf'),
    'Gabarito-Black': require('@/assets/fonts/Gabarito-Black.ttf'),
  })
  if (!fontsLoaded) return null

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppShell />
        </ThemeProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  )
}
```

- [ ] **Step 7: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 8: Run the app and verify colors are unchanged**

```bash
bun run ios
```

The app should look identical to before — the brand theme fetch returns null (no Sanity document yet), so `mergeBrandTheme` falls back to local `Colors`. Verify light/dark mode switching still works.

- [ ] **Step 9: Commit**

```bash
git add src/utils/sanity/types/brand-theme.ts \
        src/utils/sanity/queries/brand-theme.ts \
        src/utils/sanity/api/brand-theme.ts \
        src/contexts/theme-context.tsx \
        src/hooks/use-theme.ts \
        src/app/_layout.tsx
git commit -m "feat: add Sanity brand theme color tokens with ThemeContext"
```

---

## Self-Review

**Spec coverage:**
- ✅ Motion constants in `motion.ts` — Task 1
- ✅ FadeIn + SlideUp primitives — Task 2
- ✅ ScreenShell with insets, scroll, nav, background slot, FadeIn — Task 3
- ✅ Wizard direction tracking + key remount — Task 4
- ✅ All stub step screens migrated — Task 5
- ✅ Quiz step migrated — Task 6
- ✅ Dimensions step migrated — Task 7
- ✅ SpiderGraph updated (special-cased, not shell-wrapped) — Task 8
- ✅ PlaceholderStepScreen cleaned up — Task 9
- ✅ Spacing retired — Task 9
- ✅ Sanity BrandTheme types + query + fetch + hook — Task 10
- ✅ ThemeContext + mergeBrandTheme — Task 10
- ✅ useTheme reads from context — Task 10
- ✅ _layout provides ThemeContext — Task 10
- ✅ @expo/ui Button used in ScreenShell and SpiderGraph nav — Tasks 3, 8

**Note — Studio:** The `brandTheme` Sanity document type needs to be added to `studio-gp` before any CMS colors can be set. That's a separate repo. The app-side fallback to local `Colors` means this can be done independently.
