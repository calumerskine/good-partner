// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/match-program.check.mjs
// rankPrograms decides which program a new user is offered first on the results screen.
import assert from 'node:assert/strict'
import { rankPrograms } from './match-program.ts'

const program = (name, primary, supporting, eligibility) => ({
  _id: name,
  programId: Number(name.replace(/\D/g, '')) || 0,
  name,
  primaryDimension: primary,
  supportingDimension: supporting,
  ...(eligibility ? { eligibilityCriteria: eligibility } : {}),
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

console.log('match-program: 17 checks passed')
