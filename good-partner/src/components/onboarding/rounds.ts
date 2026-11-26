// The quiz's six rounds, as pure functions of the flat step list: where the token tray stands,
// when a move closes a round, and which authored flows are broken. Covered by rounds.check.mjs.
//
// `import type` is load-bearing: that check loads this module in plain Node, which erases type
// imports but cannot resolve the `@/` alias at runtime.
import type { FlatStep } from '@/components/onboarding/flatten-steps'
import type { OnboardingStep, QuizStep } from '@/utils/sanity/types/onboarding'
import type { LayerMove } from './step-transition'

/** `filled` sockets are lit; `now` is the one the ring is on, or null between rounds. */
export type TrayState = { filled: number; now: number | null }

/**
 * The tray at a step, or null where there is none (anything that is not a quiz screen).
 * `filled` counts the rounds whose last card is behind `at`, so the relationship cards and a
 * round's preamble show six empty sockets, and everything after round six shows them full.
 */
export function trayFor(steps: FlatStep[], at: number): TrayState | null {
  const step = steps[at]
  if (!step || step._type !== 'quizStep') return null
  return { filled: roundsBefore(steps, at), now: step.round?.index ?? null }
}

/**
 * The tray the HUD holds at a step: `trayFor` on a quiz screen; off one, the rounds already
 * behind it and no ring. So the scores' leaving pill still holds its tokens, in a session and on
 * a relaunch onto the scores alike, and a step before the quiz holds six empty sockets.
 */
export function trayHeld(steps: FlatStep[], at: number): TrayState {
  return trayFor(steps, at) ?? { filled: roundsBefore(steps, at), now: null }
}

/** The rounds whose last card is behind `at`. */
function roundsBefore(steps: FlatStep[], at: number): number {
  let filled = 0
  for (let i = 0; i < Math.min(at, steps.length); i++) {
    const r = steps[i].round
    if (r && r.card === r.of - 1) filled++
  }
  return filled
}

/** The round that a move from `from` to `to` closes, or null: only a round's last card closes one. */
export function roundEndAt(from: FlatStep, to: FlatStep): number | null {
  const r = from.round
  if (!r || from === to || r.card !== r.of - 1) return null
  return r.index
}

/** The round just finished when `steps[at]` is the first step after it, else null. */
export function doneBefore(steps: FlatStep[], at: number): number | null {
  const prev = steps[at - 1]
  const r = prev?.round
  if (!steps[at] || !r || r.card !== r.of - 1) return null
  return r.index
}

/**
 * Whether the round's plate collapses to one line (§7): a short window or large type, decided
 * once from both at mount so it never jumps mid-round. The owner's phone (780 high at 1.15)
 * keeps the full plate.
 */
export function plateCompact(window: { height: number }, fontScale: number): boolean {
  return window.height < 700 || fontScale > 1.15
}

/**
 * `text` with the round just finished in front of it (§5): "Presence done. …", or `text` alone
 * when nothing was. `copy.done` is `quizMessages.trayDone` ("{dimension} done").
 */
export function withDone(done: string | null, text: string, copy: { done: string }): string {
  if (done === null) return text
  return `${copy.done.replace(/\{dimension\}/g, done)}. ${text}`
}

/**
 * The plate's one accessibility label: the round just done, then the dimension and its line
 * ("Presence done. Expression: Saying what you feel and need."). The summary is read here
 * even when a compact plate does not show it.
 */
export function plateLabel(
  p: { done: string | null; name: string; summary: string },
  copy: { done: string },
): string {
  const summary = p.summary.trim()
  return withDone(p.done, summary ? `${p.name}: ${summary}` : p.name, copy)
}

/**
 * What the plate does in a move (§6.1–6.4):
 * - `rise`: a round opens (its hand rises in): it rises and fades in.
 * - `rest`: still — at rest, card 2 coming forward (the same plate, in place), or Reduce Motion
 *   (the step's layer does the fade).
 * - `hidden`: the outgoing card of a turn: the incoming step's plate is the same one, in place.
 * - `textOut`: a round end (the hand lifts away): the name and line fade, the token is carried to the tray.
 * - `crossIn` / `crossOut`: back across a round's end (or off round 1): the plate cross-fades,
 *   the returning plate's token fading in as it leaves the tray.
 */
export type PlatePhase = 'rest' | 'rise' | 'hidden' | 'textOut' | 'crossIn' | 'crossOut'

export function platePhase(
  role: 'rest' | 'in' | 'out',
  move: LayerMove,
  reduced: boolean,
): PlatePhase {
  if (role === 'rest' || reduced) return 'rest'
  if (role === 'in') {
    if (move === 'rise') return 'rise'
    if (move === 'unlift') return 'crossIn'
    return 'rest'
  }
  if (move === 'turn-out' || move === 'unturn-out') return 'hidden'
  if (move === 'lift') return 'textOut'
  if (move === 'sink') return 'crossOut'
  return 'rest'
}

const isScored = (q: QuizStep['questions'][number]) => !q.isBlindSpot && !q.isOpenText

/**
 * Whether the authored flow can be dealt as rounds: the rules `check:content` enforces against
 * live content. One message per broken rule, each naming the round's `_key` and dimension.
 */
export function checkRounds(
  steps: OnboardingStep[],
  dimensions: { id: string; summary?: string }[],
): string[] {
  const problems: string[] = []
  const order = dimensions.map((d) => d.id)

  for (const d of dimensions) {
    if (!d.summary?.trim()) {
      problems.push(`dimension "${d.id}" has no summary — the round's plate has no line under its name`)
    }
  }

  const roundSteps = steps.filter((s): s is QuizStep => s._type === 'quizStep' && s.layout === 'round')

  for (const step of roundSteps) {
    const label = `round "${step._key}"`
    if (!step.dimension) {
      problems.push(`${label} has no dimension — it cannot say which dimension it scores`)
      continue
    }
    const where = `${label} (${step.dimension})`
    if (!order.includes(step.dimension)) {
      problems.push(`${where} names a dimension that is not in config (${order.join('/')})`)
    }
    const scored = (step.questions ?? []).filter(isScored)
    if (scored.length !== 2) {
      problems.push(`${where} has ${scored.length} scored questions, expected exactly 2`)
    }
    for (const q of scored) {
      if (q.dimension !== step.dimension) {
        problems.push(
          `${where} question "${q.key}" scores "${q.dimension ?? 'nothing'}", expected "${step.dimension}"`,
        )
      }
    }
  }

  for (const id of order) {
    const count = roundSteps.filter((s) => s.dimension === id).length
    if (count === 0) problems.push(`dimension "${id}" has no round — its token is never dealt`)
    else if (count > 1) problems.push(`dimension "${id}" has ${count} rounds, expected exactly 1`)
  }

  // Consecutive: no other step between the first round and the last.
  const at = steps.flatMap((s, i) => (s._type === 'quizStep' && s.layout === 'round' ? [i] : []))
  if (at.length > 1 && at[at.length - 1] - at[0] + 1 !== at.length) {
    problems.push('the rounds are not consecutive — another step sits between two of them')
  }

  // Config order: socket i, score row i and preamble token i must be the same place.
  const seen = roundSteps.map((s) => s.dimension).filter((d): d is string => !!d && order.includes(d))
  const expected = order.filter((id) => seen.includes(id))
  const firstOfEach = seen.filter((d, i) => seen.indexOf(d) === i)
  if (firstOfEach.some((d, i) => d !== expected[i])) {
    problems.push(
      `the rounds run ${firstOfEach.join(', ')} but config order is ${order.join(', ')} — rounds must follow config order`,
    )
  }

  // The note: at most one open-text question, and it closes the quiz.
  const resultsAt = steps.findIndex((s) => s._type === 'resultsStep')
  const quizQuestions = (resultsAt === -1 ? steps : steps.slice(0, resultsAt)).flatMap((s) =>
    s._type === 'quizStep' ? (s.questions ?? []) : [],
  )
  const openText = quizQuestions.filter((q) => q.isOpenText)
  if (openText.length > 1) {
    problems.push(`${openText.length} open-text questions, expected at most 1`)
  } else if (openText.length === 1 && quizQuestions[quizQuestions.length - 1] !== openText[0]) {
    problems.push(
      `open-text question "${openText[0].key}" is not the last question before the results step`,
    )
  }

  return problems
}
