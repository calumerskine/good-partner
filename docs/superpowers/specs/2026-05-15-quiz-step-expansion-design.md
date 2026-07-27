# Quiz Step Question-per-Screen Expansion

**Date:** 2026-05-15
**Status:** Approved

## Problem

The onboarding wizard treats each `quizStep` from the CMS as a single screen that renders all its questions in a scrollable list. The goal is to show each question on its own screen, in the order defined in the CMS.

## Approach

Flatten the CMS step list into a virtual step list inside the Wizard. Each `quizStep` with N questions becomes N virtual `QuizStep` entries — each with `questions: [singleQuestion]`. All other step types pass through unchanged.

This keeps the wizard as the sole owner of navigation state. `isFirst`, `isLast`, Back, and Continue work correctly across the entire flow without any hidden sub-state.

## Architecture

### `wizard.tsx` — `flattenSteps` utility

A pure function `flattenSteps(steps: OnboardingStep[]): OnboardingStep[]` transforms the raw step list:

- For each `quizStep`: produce one `QuizStep` per question, each with `questions: [question]`, preserving `_type` and `_key` (using question `_key` or `key` to ensure uniqueness).
- For all other step types: pass through as-is.

The wizard calls `flattenSteps(flow.steps ?? [])` and stores the result as `virtualSteps`. Navigation (`currentStep` index) operates on `virtualSteps`.

### `quiz-step.tsx` — simplified rendering

`QuizStepScreen` already maps over `quizStep.questions`, so it requires no structural change — it will simply always receive exactly one question.

The rendering change: `question.title` becomes the primary heading (the `subtitle`-sized `ThemedText` currently reserved for `quizStep.title`). The step-level `title` and `subtitle` fields are not rendered on per-question screens — they serve as CMS editorial labels for the step group but have no on-screen role when questions are split out.

### What is unchanged

- `StepScreenProps` — no new props
- `step-types.ts` — no changes
- `step-registry.tsx` — no changes
- All other step screens — untouched

## Data flow

```
CMS quizStep { title, questions: [q1, q2, q3] }
         ↓ flattenSteps
virtualSteps: [
  { _type: 'quizStep', questions: [q1] },
  { _type: 'quizStep', questions: [q2] },
  { _type: 'quizStep', questions: [q3] },
]
         ↓ wizard index
QuizStepScreen receives { questions: [q1] } → renders q1.title + q1 input
```

## Key decisions

- **Step-level title/subtitle unused on screen:** These fields exist in the CMS for editorial grouping. They are not shown per-question. If a future need arises to show a category label, it can be added without changing this architecture.
- **`_key` uniqueness:** Each virtual step uses the question's `_key` (or `key`) as its key to avoid duplicates from React's reconciler. The parent `quizStep._key` is still present on each virtual step for type correctness.
- **No new types:** Virtual steps are typed as `QuizStep` with a single-element `questions` array — no synthetic types required.
