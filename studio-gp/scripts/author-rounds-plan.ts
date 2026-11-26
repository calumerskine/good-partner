/**
 * The pure half of `author-rounds.ts`: turn the live onboarding flow's one scored quiz step into
 * six rounds (one per dimension, in config order) and a tail step for the blind-spot and note
 * questions. No client, no I/O, so `author-rounds-plan.check.mjs` can run it on a fixture.
 *
 * Every question object is moved verbatim (same `_key`, `key`, options); only the steps around
 * them are new.
 */

type Question = {
  _key?: string
  key: string
  dimension?: string
  isBlindSpot?: boolean
  isOpenText?: boolean
} & Record<string, unknown>

export type FlowStep = {_type: string; _key: string; layout?: string; questions?: Question[]} & Record<
  string,
  unknown
>
export type FlowInput = {steps: FlowStep[]}
export type DimensionInput = {id: string; name?: string}

/** One line per dimension, from `SUMMARY` in docs/design/ledge/screens-v2.js (the retired onboarding lab's `LINES`). At most 40 characters. */
export const SUMMARIES: Record<string, string> = {
  presence: 'Being here, not just nearby.',
  expression: 'Saying what you feel and need.',
  initiative: 'Going first, without being asked.',
  resilience: 'Coming back after the hard moments.',
  curiosity: 'Still finding out who they are.',
  reliability: 'Doing what you said you would.',
}

const randomKey = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0')

const isScored = (q: Question) => !q.isBlindSpot && !q.isOpenText

export function planRounds(
  flow: FlowInput,
  dimensions: DimensionInput[],
  newKey: () => string = randomKey,
): {steps: unknown[]; summaries: Record<string, string>} {
  const summaries: Record<string, string> = {}
  for (const d of dimensions) {
    const line = SUMMARIES[d.id]
    if (!line) throw new Error(`no summary line for dimension "${d.id}"`)
    summaries[d.id] = line
  }

  // Already in rounds: nothing to re-author.
  if (flow.steps.some((s) => s._type === 'quizStep' && s.layout === 'round')) {
    return {steps: flow.steps, summaries}
  }

  const ids = dimensions.map((d) => d.id)
  const isScoredStep = (s: FlowStep) =>
    s._type === 'quizStep' &&
    (s.questions ?? []).some((q) => isScored(q) && !!q.dimension && ids.includes(q.dimension))
  // The live flow spreads the scored questions over several steps (four per step); a fixture may
  // hold them all in one. Either way they are consecutive, and the first step carries the intro.
  const olds = flow.steps.filter(isScoredStep)
  if (olds.length === 0) throw new Error('no quizStep holds the scored questions')
  const at = olds.map((s) => flow.steps.indexOf(s))
  if (at[at.length - 1] - at[0] + 1 !== olds.length) {
    throw new Error('the scored quiz steps are not consecutive; another step sits between them')
  }
  const old = olds[0]
  const questions = olds.flatMap((s) => s.questions ?? [])

  const scored = questions.filter(isScored)
  for (const q of scored) {
    if (!q.dimension || !ids.includes(q.dimension)) {
      throw new Error(
        `scored question "${q.key}" scores "${q.dimension ?? 'nothing'}", which is not in config (${ids.join('/')})`,
      )
    }
  }
  for (const id of ids) {
    const count = scored.filter((q) => q.dimension === id).length
    if (count !== 2) throw new Error(`dimension "${id}" has ${count} scored questions, expected exactly 2`)
  }
  // Blind-spot and note questions that sat inside the scored steps get a cards step of their own.
  // When they already have a step of their own (the live flow), that step is left exactly as it is.
  const tailQuestions = questions.filter((q) => !isScored(q))

  const taken = new Set(flow.steps.map((s) => s._key))
  const freshKey = () => {
    let k = newKey()
    while (taken.has(k)) k = newKey()
    taken.add(k)
    return k
  }

  // What every new step inherits from the step it replaces.
  const shared = {
    ...(old.showProgressBar !== undefined ? {showProgressBar: old.showProgressBar} : {}),
    ...(old.controlsConfig !== undefined ? {controlsConfig: old.controlsConfig} : {}),
  }

  const rounds = dimensions.map((d, i) => ({
    _type: 'quizStep',
    _key: freshKey(),
    title: d.name || d.id,
    // The intro (and the line under the old step's title) opens round one and is not repeated.
    ...(i === 0 && old.subtitle !== undefined ? {subtitle: old.subtitle} : {}),
    ...(i === 0 && old.preamble !== undefined ? {preamble: old.preamble} : {}),
    showPreamble: i === 0 && old.preamble !== undefined,
    ...shared,
    layout: 'round',
    dimension: d.id,
    questions: scored.filter((q) => q.dimension === d.id),
  }))

  const tail = {
    _type: 'quizStep',
    _key: freshKey(),
    title: (olds[olds.length - 1].title as string | undefined) ?? 'A few more',
    showPreamble: false,
    ...shared,
    layout: 'cards',
    questions: tailQuestions,
  }

  const steps: unknown[] = []
  for (const s of flow.steps) {
    if (s === old) steps.push(...rounds, ...(tailQuestions.length ? [tail] : []))
    else if (!olds.includes(s)) steps.push(s)
  }
  return {steps, summaries}
}
