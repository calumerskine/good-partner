// The onboarding resume contract. `useOnboardingState` persists `getStepId(step)` to SQLite;
// on relaunch the wizard resolves that string against a freshly flattened list with
// `resolveSavedStep`. If either function drifts the lookup returns -1 and the user restarts
// the quiz with their answers still saved, so all three are covered by flatten-steps.check.mjs.
//
// `import type` is load-bearing: that check loads this module in plain Node, which erases type
// imports but cannot resolve the `@/` alias at runtime.
import type { OnboardingStep } from '@/utils/sanity/types/onboarding'

/** Which screen of a step that spans several: a quiz's preamble, or one half of the results. */
export type StepPart = 'preamble' | 'scores' | 'program'

/** A round card's place in the quiz: which round, which card of it, and how many it has. */
export type RoundPos = {
  /** 0-based round number in flow order. */
  index: number
  /** 0-based card within the round. */
  card: number
  /** Cards in the round. */
  of: number
  dimension: string
}

export type FlatStep = OnboardingStep & { part?: StepPart; round?: RoundPos }

/**
 * One screen per entry. A quizStep explodes into its preamble (when it has one and the
 * session has not already seen it) followed by one step per question; a resultsStep splits
 * into its scores and the program it recommends. No second Sanity step is needed for either.
 * A `round` quizStep numbers itself in flow order and each of its question steps knows its
 * place (`round`); its preamble is not a card of the round.
 */
export function flattenSteps(steps: OnboardingStep[], skipPreamble: boolean): FlatStep[] {
  let roundIndex = 0
  return steps.flatMap((step): FlatStep[] => {
    if (step._type === 'resultsStep') {
      return [
        { ...step, part: 'scores' },
        { ...step, part: 'program' },
      ]
    }
    if (step._type !== 'quizStep') return [step]
    const questions = step.questions ?? []
    if (questions.length === 0) return []
    const showPreamble = step.showPreamble !== false && !skipPreamble && !!step.preamble
    const isRound = step.layout === 'round'
    const index = isRound ? roundIndex++ : 0
    const perQuestion = questions.map((q, card): FlatStep => ({
      ...step,
      questions: [q],
      preamble: undefined,
      ...(isRound && {
        round: { index, card, of: questions.length, dimension: step.dimension ?? '' },
      }),
    }))
    return showPreamble
      ? [{ ...step, questions: [], part: 'preamble' }, ...perQuestion]
      : perQuestion
  })
}

/**
 * The list a retake walks. A retaker has already been offered the trial, so the paywall never
 * shows twice. A retaker with a program keeps it: the retake ends on the scores, with no second
 * pick and no second commit. Welcome stays; the wizard's `minStep` steps over it for a session.
 */
export function retakeSteps(steps: FlatStep[], hasProgram: boolean): FlatStep[] {
  const kept = steps.filter((s) => s._type !== 'paywallStep')
  if (!hasProgram) return kept
  const scores = kept.findIndex((s) => s._type === 'resultsStep' && s.part === 'scores')
  return scores >= 0 ? kept.slice(0, scores + 1) : kept
}

/** Stable identity for a flattened step. `_key` alone would collide across a split step. */
export function getStepId(step: FlatStep): string {
  if (step.part) return `${step._key}:${step.part}`
  if (step._type === 'quizStep' && step.questions.length === 1) {
    return `${step._key}:${step.questions[0].key}`
  }
  return step._key
}

/**
 * Where a saved id lands in the current list, or -1. Two ids written by an earlier shape of
 * the flow still resolve: a bare resultsStep key (from before the results split) resumes at
 * its scores, and a preamble id resumes at the first question once the preamble is skipped.
 */
export function resolveSavedStep(savedId: string, steps: FlatStep[]): number {
  const ids = steps.map(getStepId)
  const exact = ids.indexOf(savedId)
  if (exact >= 0) return exact
  const legacy = ids.indexOf(`${savedId}:scores`)
  if (legacy >= 0) return legacy
  if (savedId.endsWith(':preamble')) {
    const key = savedId.slice(0, -':preamble'.length)
    return steps.findIndex((s) => s._type === 'quizStep' && s._key === key)
  }
  return -1
}
