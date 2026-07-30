// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/calculate-scores.check.mjs
// Every user's dimension scores, program match and results graph come out of this function.
import assert from 'node:assert/strict'
import { calculateScores } from './calculate-scores.ts'

/** A scored quiz question: one dimension, options whose `value` maps to a `score`. */
const q = (key, dimension, scores) => ({
  key,
  title: key,
  type: 'select_one',
  dimension,
  options: scores.map((score, i) => ({ value: `${key}-${i}`, label: `${i}`, score })),
})

const pick = (key, i) => `${key}-${i}`

// --- averaging ---------------------------------------------------------------

{
  const questions = [q('a', 'presence', [20, 80]), q('b', 'presence', [40, 60])]
  const { dimensionScores } = calculateScores({
    questions,
    answers: { a: pick('a', 1), b: pick('b', 0) }, // 80, 40
  })
  assert.deepEqual(dimensionScores, { presence: 60 }, 'two answers average')
}

{
  // 33.33… must round, not truncate or leak a float into the DB column.
  const questions = [q('a', 'presence', [10]), q('b', 'presence', [30]), q('c', 'presence', [60])]
  const { dimensionScores } = calculateScores({
    questions,
    answers: { a: pick('a', 0), b: pick('b', 0), c: pick('c', 0) },
  })
  assert.equal(dimensionScores.presence, 33, 'average is rounded to an integer')
}

{
  const questions = [q('a', 'presence', [50]), q('b', 'curiosity', [70])]
  const { dimensionScores } = calculateScores({
    questions,
    answers: { a: pick('a', 0), b: pick('b', 0) },
  })
  assert.deepEqual(dimensionScores, { presence: 50, curiosity: 70 }, 'dimensions stay separate')
}

// --- questions that must not contribute --------------------------------------

{
  const questions = [q('a', 'presence', [50]), q('b', 'presence', [90])]
  // `b` unanswered: it must be skipped, not scored as 0 (which would halve the dimension).
  const { dimensionScores } = calculateScores({ questions, answers: { a: pick('a', 0) } })
  assert.deepEqual(dimensionScores, { presence: 50 }, 'unanswered question skipped')
}

{
  const questions = [q('a', 'presence', [50])]
  const { dimensionScores } = calculateScores({ questions, answers: { a: 'stale-value' } })
  assert.deepEqual(dimensionScores, {}, 'answer matching no option is skipped')
}

{
  // A content edit that drops `score` from one option must not score it as 0.
  const questions = [
    { ...q('a', 'presence', [50]), options: [{ value: 'a-0', label: '0', score: null }] },
    q('b', 'presence', [90]),
  ]
  const { dimensionScores } = calculateScores({
    questions,
    answers: { a: 'a-0', b: pick('b', 0) },
  })
  assert.deepEqual(dimensionScores, { presence: 90 }, 'option with a null score is skipped')
}

{
  const questions = [{ key: 'a', title: 'a', type: 'select_one', options: [{ value: 'x', label: 'x', score: 50 }] }]
  const { dimensionScores } = calculateScores({ questions, answers: { a: 'x' } })
  assert.deepEqual(dimensionScores, {}, 'question with no dimension is skipped')
}

assert.deepEqual(
  calculateScores({ questions: [], answers: {} }),
  { dimensionScores: {}, blindspotDimension: null, openText: null },
  'empty flow returns empty, does not throw',
)

// --- blindspot ---------------------------------------------------------------

const blindspot = (mapsTo) => ({
  key: 'bs',
  title: 'bs',
  type: 'select_one',
  isBlindSpot: true,
  options: [{ value: 'bs-0', label: '0', mapsToDimension: mapsTo }],
})

{
  const questions = [q('a', 'presence', [70]), blindspot('presence')]
  const { dimensionScores, blindspotDimension } = calculateScores({
    questions,
    answers: { a: pick('a', 0), bs: 'bs-0' },
  })
  assert.equal(blindspotDimension, 'presence', 'blindspot dimension reported')
  assert.equal(dimensionScores.presence, 55, 'blindspot costs 15')
}

{
  // The floor keeps the spider graph a shape rather than collapsing an axis to the centre.
  const questions = [q('a', 'presence', [12]), blindspot('presence')]
  const { dimensionScores } = calculateScores({
    questions,
    answers: { a: pick('a', 0), bs: 'bs-0' },
  })
  assert.equal(dimensionScores.presence, 10, 'penalty is clamped at 10')
}

{
  // Blindspot naming a dimension with no scored answers: reported, but no phantom key —
  // a 0-scored axis would read as "worst dimension" and swing the program match.
  const questions = [q('a', 'presence', [70]), blindspot('curiosity')]
  const { dimensionScores, blindspotDimension } = calculateScores({
    questions,
    answers: { a: pick('a', 0), bs: 'bs-0' },
  })
  assert.equal(blindspotDimension, 'curiosity', 'unscored blindspot dimension still reported')
  assert.deepEqual(dimensionScores, { presence: 70 }, 'no phantom dimension is invented')
}

{
  const questions = [q('a', 'presence', [70]), blindspot('presence')]
  const { dimensionScores, blindspotDimension } = calculateScores({
    questions,
    answers: { a: pick('a', 0) }, // blindspot unanswered
  })
  assert.equal(blindspotDimension, null, 'unanswered blindspot penalises nothing')
  assert.equal(dimensionScores.presence, 70)
}

// --- open text ---------------------------------------------------------------

const openText = { key: 'ot', title: 'ot', type: 'text', isOpenText: true }

assert.equal(
  calculateScores({ questions: [openText], answers: { ot: 'we argue about chores' } }).openText,
  'we argue about chores',
  'open text captured',
)
assert.equal(
  calculateScores({ questions: [openText], answers: { ot: '' } }).openText,
  null,
  'empty open text is null, not an empty string',
)
assert.equal(
  calculateScores({ questions: [openText], answers: {} }).openText,
  null,
  'unanswered open text is null',
)
assert.deepEqual(
  calculateScores({ questions: [{ ...openText, dimension: 'presence' }], answers: { ot: 'x' } })
    .dimensionScores,
  {},
  'open text never scores a dimension',
)

console.log('calculate-scores: 18 checks passed')
