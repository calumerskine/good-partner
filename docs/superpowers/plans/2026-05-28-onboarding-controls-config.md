# Onboarding Controls Config Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make back button and CTA button label/visibility configurable per step across the onboarding journey via a shared `controlsConfig` object.

**Architecture:** Add a Sanity object type `controlsConfig` (showControls, showBack, backLabel, ctaLabel), embed it in all 6 step schemas, wire it through ScreenShell as a single prop, and update each step component to pass its step's config.

**Tech Stack:** Sanity CMS (studio-gp), React Native + TypeScript (good-partner/src)

---

### Task 1: Create controlsConfig Sanity schema type

**Files:**
- Create: `studio-gp/schemaTypes/onboarding/controlsConfig.ts`

- [ ] **Step 1: Create the controlsConfig schema file**

```typescript
// studio-gp/schemaTypes/onboarding/controlsConfig.ts
import {defineField, defineType} from 'sanity'

export const controlsConfig = defineType({
  name: 'controlsConfig',
  title: 'Controls Configuration',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'showControls',
      title: 'Show Controls',
      type: 'boolean',
      description: 'Show the bottom controls bar (back + CTA buttons). Disable for steps with custom action buttons.',
    }),
    defineField({
      name: 'showBack',
      title: 'Show Back Button',
      type: 'boolean',
      description: 'Override back button visibility. Enable to force-show (even on first step). Disable to force-hide. Unset = default (hidden on first step).',
    }),
    defineField({
      name: 'backLabel',
      title: 'Back Button Label',
      type: 'string',
      description: 'Custom label for the back button. Defaults to "Back".',
    }),
    defineField({
      name: 'ctaLabel',
      title: 'CTA Button Label',
      type: 'string',
      description: 'Custom label for the primary CTA button. Defaults to "Continue" or "Get Started" on the last step.',
    }),
  ],
})
```

- [ ] **Step 2: Verify the file was created**

Run: `ls -la studio-gp/schemaTypes/onboarding/controlsConfig.ts`
Expected: file exists, non-empty

---

### Task 2: Export controlsConfig from onboarding schema index

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/index.ts`

- [ ] **Step 1: Add import and export**

Edit `studio-gp/schemaTypes/onboarding/index.ts`:

```
import {controlsConfig} from './controlsConfig'
```

Add to the `onboardingSchemaTypes` array:

```
export const onboardingSchemaTypes = [
  controlsConfig,
  welcomeStep,
  ...
]
```

Exact edit:

Old:
```typescript
import {welcomeStep} from './welcomeStep'
```

New:
```typescript
import {controlsConfig} from './controlsConfig'
import {welcomeStep} from './welcomeStep'
```

Old:
```typescript
export const onboardingSchemaTypes = [
  welcomeStep,
```

New:
```typescript
export const onboardingSchemaTypes = [
  controlsConfig,
  welcomeStep,
```

---

### Task 3: Add controlsConfig field to welcomeStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/welcomeStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/welcomeStep.ts`. After the `ctaText` field definition (before the closing `]` of `fields`), add:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

---

### Task 4: Add controlsConfig field to quizStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/quizStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/quizStep.ts`. After the `questions` field definition, add the same `controlsConfig` field:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

---

### Task 5: Add controlsConfig field to resultsStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/resultsStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/resultsStep.ts`. After the `programCards` field definition, add:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

---

### Task 6: Add controlsConfig field to programOverviewStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/programOverviewStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/programOverviewStep.ts`. After the `firstActionPreview` field definition, add:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

Also update the `backCtaLabel` description to note it's superseded:

Old:
```typescript
    defineField({name: 'backCtaLabel', title: 'Back CTA Label', type: 'string', description: 'e.g. "Browse all programs" — shown as back button to return to program selection'}),
```

New:
```typescript
    defineField({name: 'backCtaLabel', title: 'Back CTA Label', type: 'string', description: 'e.g. "Browse all programs" — shown as back button. Superseded by controlsConfig.backLabel.'}),
```

---

### Task 7: Add controlsConfig field to accountCreationStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/accountCreationStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/accountCreationStep.ts`. After the `subtitle` field definition, add:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

---

### Task 8: Add controlsConfig field to paywallStep schema

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/paywallStep.ts`

- [ ] **Step 1: Add controlsConfig field**

Edit `studio-gp/schemaTypes/onboarding/paywallStep.ts`. After the `ctaLabel` field definition, add:

```typescript
    defineField({
      name: 'controlsConfig',
      title: 'Controls',
      type: 'controlsConfig',
    }),
```

---

### Task 9: Add ControlsConfig TypeScript type

**Files:**
- Modify: `good-partner/src/utils/sanity/types/onboarding.ts`

- [ ] **Step 1: Add ControlsConfig type and embed in all step types**

Edit `good-partner/src/utils/sanity/types/onboarding.ts`.

Add the type definition before existing step types:

```typescript
export type ControlsConfig = {
  showControls?: boolean;
  showBack?: boolean;
  backLabel?: string;
  ctaLabel?: string;
};
```

Add `controlsConfig?: ControlsConfig;` to each step type that doesn't already have it:

- `WelcomeStep` — add after `ctaText`
- `QuizStep` — add after `showProgressBar`
- `ResultsStep` — add after `programCards`
- `ProgramOverviewStep` — add after `firstActionPreview`
- `AccountCreationStep` — add after `subtitle`
- `PaywallStep` — add after `ctaLabel`

---

### Task 10: Update ScreenShell to accept controlsConfig prop

**Files:**
- Modify: `good-partner/src/components/onboarding/screen-shell.tsx`

- [ ] **Step 1: Update ScreenShellProps and implement logic**

Edit `good-partner/src/components/onboarding/screen-shell.tsx`:

Replace the `ScreenShellProps` type:

Old:
```typescript
type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  backLabel?: string;
  background?: React.ReactNode;
};
```

New:
```typescript
import type {ControlsConfig} from '@/utils/sanity/types/onboarding'

type ScreenShellProps = {
  children: React.ReactNode;
  onNext: () => void;
  onBack?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  nextLabel?: string;
  backLabel?: string;
  background?: React.ReactNode;
  controlsConfig?: ControlsConfig;
};
```

Update the component destructuring to include `controlsConfig`:

Old:
```typescript
export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  backLabel,
  background,
}: ScreenShellProps) {
```

New:
```typescript
export function ScreenShell({
  children,
  onNext,
  onBack,
  isFirst = false,
  isLast = false,
  nextLabel,
  backLabel,
  background,
  controlsConfig,
}: ScreenShellProps) {
```

Replace the `controls` variable:

Old:
```typescript
  const controls = (
    <>
      {!isFirst && onBack ? (
        <Button onPress={onBack} variant="text">
          {backLabel ?? "Back"}
        </Button>
      ) : (
        <View />
      )}
      <Button onPress={onNext} variant="primary">
        {nextLabel ?? (isLast ? "Get Started" : "Continue")}
      </Button>
    </>
  );
```

New:
```typescript
  const showControls = controlsConfig?.showControls ?? true;
  const showBackBtn = controlsConfig?.showBack === true
    ? !!onBack
    : controlsConfig?.showBack === false
      ? false
      : !isFirst && !!onBack;
  const ctaLabel = controlsConfig?.ctaLabel ?? nextLabel ?? (isLast ? "Get Started" : "Continue");
  const backBtnLabel = controlsConfig?.backLabel ?? backLabel ?? "Back";

  const controls = showControls ? (
    <>
      {showBackBtn ? (
        <Button onPress={onBack} variant="text">
          {backBtnLabel}
        </Button>
      ) : (
        <View />
      )}
      <Button onPress={onNext} variant="primary">
        {ctaLabel}
      </Button>
    </>
  ) : null;
```

---

### Task 11: Update welcome-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/welcome-step.tsx`

- [ ] **Step 1: Pass controlsConfig prop to ScreenShell**

Edit `good-partner/src/components/onboarding/steps/welcome-step.tsx`.

In the `<ScreenShell>` JSX, add `controlsConfig={s.controlsConfig}`:

Old:
```typescript
    <ScreenShell onNext={handleNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaText}>
```

New:
```typescript
    <ScreenShell onNext={handleNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaText} controlsConfig={s.controlsConfig}>
```

---

### Task 12: Update quiz-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/quiz-step.tsx`

- [ ] **Step 1: Pass controlsConfig to preamble ScreenShell**

In the preamble render (first `<ScreenShell>` in the file), add `controlsConfig`:

Old:
```typescript
      <ScreenShell
        onNext={handleStartQuiz}
        onBack={handleBack}
        isFirst={isFirst}
        isLast={isLast}
        nextLabel={step.preamble.ctaText}
      >
```

New:
```typescript
      <ScreenShell
        onNext={handleStartQuiz}
        onBack={handleBack}
        isFirst={isFirst}
        isLast={isLast}
        nextLabel={step.preamble.ctaText}
        controlsConfig={step.controlsConfig}
      >
```

- [ ] **Step 2: Pass controlsConfig to question ScreenShell**

In the question render (second `<ScreenShell>`), add `controlsConfig`:

Old:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
    >
```

New:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={step.controlsConfig}
    >
```

---

### Task 13: Update results-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/results-step.tsx`

- [ ] **Step 1: Pass controlsConfig prop to ScreenShell**

Old:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
    >
```

New:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={step.controlsConfig}
    >
```

---

### Task 14: Update program-overview-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/program-overview-step.tsx`

- [ ] **Step 1: Pass controlsConfig and keep step-specific fallbacks**

Old:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.freeWeekCta}
      backLabel={s.backCtaLabel}
    >
```

New:
```typescript
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.freeWeekCta}
      backLabel={s.backCtaLabel}
      controlsConfig={s.controlsConfig}
    >
```

---

### Task 15: Update account-creation-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/account-creation-step.tsx`

- [ ] **Step 1: Replace hardcoded showControls with controlsConfig**

Old:
```typescript
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      showControls={false}
    >
```

New:
```typescript
    <ScreenShell
      onNext={onNext}
      onBack={onBack}
      isFirst={isFirst}
      isLast={isLast}
      controlsConfig={s.controlsConfig}
    >
```

---

### Task 16: Update paywall-step to pass controlsConfig

**Files:**
- Modify: `good-partner/src/components/onboarding/steps/paywall-step.tsx`

- [ ] **Step 1: Pass controlsConfig prop to ScreenShell**

Old:
```typescript
    <ScreenShell onNext={handleNext} onBack={handleBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
```

New:
```typescript
    <ScreenShell onNext={handleNext} onBack={handleBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel} controlsConfig={s.controlsConfig}>
```

---

### Task 17: Verify TypeScript compilation

**Files:**
- No file changes

- [ ] **Step 1: Run type check**

Run: `cd good-partner && npx tsc --noEmit 2>&1 | head -50`
Expected: No type errors related to controlsConfig, ScreenShell, or step components

---

### Task 18: Verify Sanity schema compiles

**Files:**
- No file changes

- [ ] **Step 1: Run Sanity schema check**

Run: `cd studio-gp && npx sanity schema validate 2>&1 | head -30`
Expected: No schema validation errors
