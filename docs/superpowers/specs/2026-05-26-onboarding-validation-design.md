# Onboarding Validation Design

**Date:** 2026-05-26  
**Scope:** Add validation to Sanity onboarding schemas and app quiz-step components.

---

## Overview

Currently, onboarding quiz questions have no validation: content authors can save incomplete questions in Sanity Studio, and users can tap "Continue" in the app without answering. This spec covers:

1. Sanity Studio validation rules on `onboardingQuestion` schema fields
2. App-side answer validation in `quiz-step.tsx` with inline error feedback

---

## 1. Sanity Schema Validation

File: `studio-gp/schemaTypes/onboarding/onboardingQuestion.ts`

### Field-level rules

| Field | Rule |
|---|---|
| `key` | Required. Must match `/^[a-z][a-z0-9_]*$/` (snake_case). |
| `title` | Required. |
| `type` | Required. |
| `options` (array) | Required when `type` is `select_one` or `select_many`. Minimum 2 items. |
| `options[].value` | Required. Non-empty string. |
| `options[].label` | Required. Non-empty string. |
| `options[].score` | Optional. No constraint — content authors set it. |

These are implemented as Sanity `validation` callbacks on each `defineField`. No new schema fields are added; this is purely validation metadata that surfaces warnings/errors in Studio.

### Other schema files

No validation changes needed to `quizStep.ts`, `onboardingFlow.ts`, or other step schemas at this time. The `questions` array in `quizStep` will inherit validation from `onboardingQuestion` automatically.

---

## 2. App-Side Validation

### Where validation lives

`quiz-step.tsx` — in `handleNext`, before calling `onNext`.

No validation logic goes in individual input components (`SelectOneInput`, etc.) — they remain pure, stateless renderers. The quiz step owns when to block progression.

### Validation rules per question type

| Type | Required condition |
|---|---|
| `select_one` | `answers[question.key]` is a non-empty string |
| `select_many` | `answers[question.key]` is an array with ≥ 1 item |
| `number` | `answers[question.key]` is a finite number (not undefined, not NaN) |
| `text` | `answers[question.key]` trimmed is non-empty string |

### Error display

- Error state is local to `QuizStepScreen` (`useState<string | null>(null)`).
- Errors are **not shown on load** — only after the user first taps Continue.
- On a failed validation attempt: set the error string, do not advance.
- On a successful attempt (or when the user changes their answer): clear the error.
- Error rendered as a `ThemedText` in red/destructive color below the input, within the existing `FadeIn` structure.
- When the user changes their answer (`onAnswer` fires), clear the error immediately so it doesn't linger after they've fixed it.

### `ScreenShell` changes

None. The Continue button stays always visible and enabled — validation fires on press rather than disabling the button. This is a common mobile pattern that avoids confusion about why a button is greyed out.

---

## 3. What is NOT in scope

- Validation for non-quiz steps (welcome, dimensions, account creation, etc.) — these don't have user-input answers.
- `minSelections`/`maxSelections` configurable fields in Sanity — all `select_many` requires ≥ 1, hardcoded.
- `minLength`/`maxLength` for text — just non-empty.
- `min`/`max` for number — just any valid finite number.
- Backend/Supabase validation — out of scope.

---

## Files Changed

| File | Change |
|---|---|
| `studio-gp/schemaTypes/onboarding/onboardingQuestion.ts` | Add `validation` callbacks to `key`, `title`, `type`, `options`, option sub-fields |
| `good-partner/src/components/onboarding/steps/quiz-step.tsx` | Add answer validation in `handleNext`, local error state, error display |

No other files require changes.
