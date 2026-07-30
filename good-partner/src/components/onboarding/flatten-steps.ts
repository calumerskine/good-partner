// The onboarding resume contract. `useOnboardingState` persists `getStepId(step)` to SQLite;
// on relaunch the wizard looks that string up in a freshly flattened list. If either function
// drifts the lookup returns -1 and the user restarts the quiz with their answers still saved,
// so both are covered by flatten-steps.check.mjs.
//
// `import type` is load-bearing: that check loads this module in plain Node, which erases type
// imports but cannot resolve the `@/` alias at runtime.
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

/**
 * One question per screen: every quizStep explodes into one step per question. The step's
 * preamble rides on the first of them only — and not at all for a returning session, which
 * has already seen it.
 */
export function flattenSteps(
  steps: OnboardingStep[],
  skipPreamble: boolean,
): OnboardingStep[] {
  return steps.flatMap((step): OnboardingStep[] => {
    if (step._type !== 'quizStep') return [step]
    const questions = step.questions ?? []
    if (questions.length === 0) return []
    const showPreamble = step.showPreamble !== false
    const first = {
      ...step,
      questions: [questions[0]],
      preamble: showPreamble && !skipPreamble ? step.preamble : undefined,
    }
    const rest = questions.slice(1).map((q) => ({
      ...step,
      questions: [q],
      preamble: undefined,
    }))
    return [first, ...rest]
  })
}

/** Stable identity for a flattened step. `_key` alone would collide across a split quizStep. */
export function getStepId(step: OnboardingStep): string {
  if (step._type === 'quizStep' && step.questions.length === 1) {
    return `${step._key}:${step.questions[0].key}`
  }
  return step._key
}
