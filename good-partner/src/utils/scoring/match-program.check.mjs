// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/match-program.check.mjs
// rankPrograms decides which program a new user is offered first on the results screen.
import assert from 'node:assert/strict'
import { matchCoverage, programOffer, rankPrograms } from './match-program.ts'

const program = (name, primary, supporting, eligibility, minCompletedPrograms, nextPrograms) => ({
  _id: name,
  programId: Number(name.replace(/\D/g, '')) || 0,
  name,
  primaryDimension: primary,
  supportingDimension: supporting,
  ...(eligibility ? { eligibilityCriteria: eligibility } : {}),
  ...(minCompletedPrograms !== undefined ? { minCompletedPrograms } : {}),
  ...(nextPrograms ? { nextPrograms } : {}),
  weeks: [],
})

// presence is weakest, curiosity second-weakest.
const scores = { presence: 20, curiosity: 40, expression: 80 }
const names = (ranked) => ranked.map((r) => r.program.name)

// --- dimension fit -----------------------------------------------------------

{
  const p1 = program('p1', 'expression', 'expression')
  const p2 = program('p2', 'presence', 'expression') // primary === weakest
  const ranked = rankPrograms({ dimensionScores: scores, relationshipState: 'drifting', programs: [p1, p2] })
  assert.deepEqual(names(ranked), ['p2', 'p1'], 'primary on the weakest dimension wins')
  assert.equal(ranked[0].score, 2, 'primary === weakest scores 2')
  assert.equal(ranked[1].score, 0, 'no dimension match scores 0')
}

{
  const p1 = program('p1', 'presence', 'expression') // +2
  const p2 = program('p2', 'expression', 'presence') // +1 supporting
  const ranked = rankPrograms({ dimensionScores: scores, relationshipState: 'drifting', programs: [p1, p2] })
  assert.deepEqual(names(ranked), ['p1', 'p2'], 'primary outranks supporting')
  assert.equal(ranked[1].score, 1, 'supporting === weakest scores 1')
}

{
  const p1 = program('p1', 'curiosity', 'expression') // primary === second-weakest
  const ranked = rankPrograms({ dimensionScores: scores, relationshipState: 'drifting', programs: [p1] })
  assert.equal(ranked[0].score, 1, 'primary === second-weakest scores 1')
}

{
  // The two bonuses stack only this way round — primary on the second-weakest (+1) while
  // supporting covers the weakest (+1). 2 is therefore the ceiling for an eligible program:
  // primary cannot be both the weakest and the second-weakest dimension.
  const stacked = program('p1', 'curiosity', 'presence')
  const primaryWeakest = program('p2', 'presence', 'expression')
  const ranked = rankPrograms({
    dimensionScores: scores,
    relationshipState: 'drifting',
    programs: [stacked, primaryWeakest],
  })
  assert.equal(ranked[0].score, 2, 'supporting-weakest plus primary-second-weakest scores 2')
  assert.equal(ranked[1].score, 2, 'primary-weakest also scores 2 — the ceiling')
}

// --- eligibility -------------------------------------------------------------

{
  // The -10 has to dominate every dimension bonus, or a user is handed a program written
  // for a different relationship state.
  const fitButWrongState = program('p1', 'curiosity', 'presence', ['thriving']) // 2 - 10
  const poorFitRightState = program('p2', 'expression', 'expression', ['strained']) // 0
  const ranked = rankPrograms({
    dimensionScores: scores,
    relationshipState: 'strained',
    programs: [fitButWrongState, poorFitRightState],
  })
  assert.deepEqual(names(ranked), ['p2', 'p1'], 'eligible outranks a better-fitting ineligible')
  assert.equal(ranked[0].eligible, true)
  assert.equal(ranked[1].eligible, false)
  assert.equal(ranked[1].score, -8, 'ineligible carries the -10 penalty')
}

{
  const anyState = program('p1', 'expression', 'expression')
  const empty = program('p2', 'expression', 'expression', [])
  const ranked = rankPrograms({ dimensionScores: scores, relationshipState: 'thriving', programs: [anyState, empty] })
  assert.equal(ranked.every((r) => r.eligible), true, 'absent or empty criteria means eligible for every state')
}

{
  const multi = program('p1', 'expression', 'expression', ['drifting', 'strained'])
  assert.equal(
    rankPrograms({ dimensionScores: scores, relationshipState: 'strained', programs: [multi] })[0].eligible,
    true,
    'any matching criterion is enough',
  )
  assert.equal(
    rankPrograms({ dimensionScores: scores, relationshipState: 'thriving', programs: [multi] })[0].eligible,
    false,
    'no matching criterion is ineligible',
  )
}

// --- determinism and edges ---------------------------------------------------

{
  // Programs arrive `programId asc` from the GROQ query; equal scores must keep that order
  // so the same quiz answers always surface the same program.
  const tied = [
    program('p1', 'expression', 'expression'),
    program('p2', 'expression', 'expression'),
    program('p3', 'expression', 'expression'),
  ]
  assert.deepEqual(
    names(rankPrograms({ dimensionScores: scores, relationshipState: 'drifting', programs: tied })),
    ['p1', 'p2', 'p3'],
    'ties preserve input order',
  )
}

assert.deepEqual(
  rankPrograms({ dimensionScores: scores, relationshipState: 'drifting', programs: [] }),
  [],
  'no programs returns an empty ranking, not a throw',
)

{
  // A user whose scores failed to save still has to be offered something.
  const p1 = program('p1', 'presence', 'curiosity', ['drifting'])
  const ranked = rankPrograms({ dimensionScores: {}, relationshipState: 'drifting', programs: [p1] })
  assert.equal(ranked.length, 1, 'empty scores still ranks every program')
  assert.equal(ranked[0].score, 0, 'no dimension bonus without scores')
}

{
  // A two-way tie for lowest where the scores' key order (jsonb's, shortest key first) and
  // config order disagree: the weakest is the config-order first, as `weakestTwo` picks it.
  const tiedScores = { presence: 70, curiosity: 30, expression: 30 }
  const order = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
  const pc = program('p1', 'curiosity', 'presence')
  const pe = program('p2', 'expression', 'presence')
  const ranked = rankPrograms({ dimensionScores: tiedScores, relationshipState: 'drifting', programs: [pc, pe], order })
  assert.deepEqual(names(ranked), ['p2', 'p1'], 'tie breaks in config order, not key order')
  assert.equal(ranked[0].score, 2, 'expression is the weakest: its primary scores 2')
  assert.equal(ranked[1].score, 1, 'curiosity is second-weakest: its primary scores 1')
}


// --- locks, completed programs and the offer ---------------------------------

const T = ['thriving', 'drifting']
const S = ['strained', 'drifting']
// The eight programs: dims, eligibility, minCompletedPrograms, nextPrograms.
const eight = () => [
  program('p1', 'presence', 'initiative', T, 0, [5, 6]),
  program('p2', 'resilience', 'presence', S, 0, [3, 1]),
  program('p3', 'expression', 'presence', T, 0, [5]),
  program('p4', 'initiative', 'reliability', T, 0, [5]),
  program('p5', 'curiosity', 'expression', T, 0, [8]),
  program('p6', 'reliability', 'initiative', T, 0, []),
  program('p7', 'resilience', 'expression', S, 0, []),
  program('p8', 'curiosity', 'reliability', ['thriving'], 2, []),
]
const DIMS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
// `lowest` are the weakest dimensions in order (weakest first); the rest sit at 100.
const lowAt = (...lowest) =>
  Object.fromEntries(DIMS.map((d) => [d, lowest.includes(d) ? lowest.indexOf(d) * 10 : 100]))
const offer = (lowest, relationshipState, { completed = [], after, programs = eight(), alternatives } = {}) =>
  programOffer(
    rankPrograms({
      dimensionScores: lowAt(...lowest),
      relationshipState,
      programs,
      completedProgramIds: completed,
    }),
    { after, alternatives },
  )
const id = (r) => r?.program.programId
const ids = (list) => list.map(id)

{
  const o = offer(['curiosity'], 'thriving')
  assert.equal(id(o.best), 5, 'p8 locked at 0 completed: best is 5')
  assert.equal(ids(o.alternatives).includes(8), false, 'p8 locked at 0 completed: not an alternative')
  assert.equal(id(o.locked[0]), 8, 'p8 locked at 0 completed: it is listed as locked')
}

{
  const o = offer(['curiosity'], 'thriving', { completed: [1, 5], after: [8] })
  assert.equal(id(o.best), 8, 'p8 unlocks after two')
}

{
  const o = offer(['presence'], 'thriving', { completed: [1] })
  assert.notEqual(id(o.best), 1, 'completed programs are never best')
  assert.equal(ids(o.alternatives).includes(1), false, 'completed programs are never alternatives')
  assert.equal(ids(o.locked).includes(1), false, 'completed programs are never listed as locked')
}

{
  const programs = eight().filter((p) => p.programId === 1 || p.programId === 2)
  const o = offer(['presence'], 'thriving', { programs })
  assert.equal(id(o.best), 1, 'alternative must be eligible: best is P1')
  assert.deepEqual(o.alternatives, [], 'alternative must be eligible: ineligible P2 is not offered')
}

{
  const o = offer(['presence'], 'strained', { completed: [2, 7] })
  assert.equal(o.best, undefined, 'nothing left: no best')
  assert.deepEqual(o.alternatives, [], 'nothing left: no alternatives')
}

{
  const o = offer(['presence', 'initiative'], 'thriving', { completed: [1], after: [5, 6] })
  assert.equal(id(o.best), 5, 'transitions beat overlap: best follows the transitions')
  assert.equal(id(o.alternatives[0]), 6, 'transitions beat overlap: the other transition leads the alternatives')
  const plain = offer(['presence', 'initiative'], 'thriving', { completed: [1] })
  assert.equal(id(plain.best), 3, 'without transitions it is score-only (guards a regression to score-only)')
}

{
  const o = offer(['resilience', 'expression'], 'thriving', { completed: [2], after: [3, 1] })
  assert.equal(id(o.best), 3, '2 -> 3 when the state improves')
}

{
  const o = offer(['resilience', 'expression'], 'strained', { completed: [2], after: [3, 1] })
  assert.equal(id(o.best), 7, 'still strained after 2: falls back to 7')
}

{
  const o = offer(['curiosity', 'reliability'], 'thriving', { completed: [5], after: [8] })
  assert.equal(id(o.best), 6, 'locked transition falls back to the score ranking')
  assert.equal(id(o.locked[0]), 8, 'locked transition is still listed as locked')
}

{
  // Sanity returns null, not undefined, for a missing field.
  const nulls = eight().map((p) => ({ ...p, minCompletedPrograms: null, nextPrograms: null }))
  const ranked = rankPrograms({ dimensionScores: lowAt('curiosity'), relationshipState: 'thriving', programs: nulls })
  assert.equal(ranked.every((r) => !r.locked), true, 'null minCompletedPrograms reads as 0')
  assert.equal(ranked.every((r) => r.completed === false), true, 'no completedProgramIds means none completed')
}

{
  const p1 = eight()[0]
  assert.equal(matchCoverage(p1, ['initiative', 'curiosity']), 'one', 'matchCoverage: one')
  assert.equal(matchCoverage(p1, ['presence', 'initiative']), 'both', 'matchCoverage: both')
  assert.equal(matchCoverage(p1, ['curiosity', 'reliability']), 'none', 'matchCoverage: none')
}

console.log('match-program: checks passed')
