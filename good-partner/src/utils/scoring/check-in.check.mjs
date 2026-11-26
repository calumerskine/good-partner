// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/scoring/check-in.check.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateScores, scoreDimension } from './calculate-scores.ts'
import {
  checkInBlindspot,
  checkInOffers,
  checkInOutcome,
  checkInQuestions,
  currentScores,
  handQuestions,
  weekCheckIn,
} from './check-in.ts'

const q = (key, dimension, scores, extra = {}) => ({
  key,
  title: key,
  type: 'select_one',
  dimension,
  options: scores.map((score, i) => ({ value: `${key}-${i}`, label: `${i}`, score })),
  ...extra,
})
const pick = (key, i) => `${key}-${i}`

const blind = {
  key: 'blind',
  title: 'blind',
  type: 'select_one',
  isBlindSpot: true,
  options: [
    { value: 'blind-0', label: 'a', mapsToDimension: 'presence' },
    { value: 'blind-1', label: 'b', mapsToDimension: 'curiosity' },
  ],
}
const openText = { key: 'open', title: 'open', type: 'text', isOpenText: true, dimension: 'presence' }
const questions = [
  q('a', 'presence', [20, 80]),
  q('b', 'presence', [40, 60]),
  q('c', 'curiosity', [50, 70]),
  blind,
  openText,
]

test('scoreDimension on the blind-spot dimension equals the onboarding score', () => {
  const answers = { a: pick('a', 1), b: pick('b', 0), c: pick('c', 1), blind: 'blind-0' }
  const { dimensionScores, blindspotDimension } = calculateScores({ questions, answers })
  assert.equal(blindspotDimension, 'presence')
  assert.equal(dimensionScores.presence, 45) // 60 - 15
  assert.equal(
    scoreDimension({ questions, answers, dimension: 'presence', blindspotDimension }),
    dimensionScores.presence,
  )
})

test('a dimension that is not the blind spot has no penalty', () => {
  const answers = { a: pick('a', 1), b: pick('b', 0), c: pick('c', 1), blind: 'blind-0' }
  const { dimensionScores } = calculateScores({ questions, answers })
  assert.equal(
    scoreDimension({ questions, answers, dimension: 'curiosity', blindspotDimension: 'presence' }),
    70,
  )
  assert.equal(dimensionScores.curiosity, 70)
})

test('the penalty floors at 10', () => {
  const qs = [q('a', 'presence', [12])]
  assert.equal(
    scoreDimension({ questions: qs, answers: { a: pick('a', 0) }, dimension: 'presence', blindspotDimension: 'presence' }),
    10,
  )
})

test('no scored answers is null; no blind spot is no penalty', () => {
  assert.equal(scoreDimension({ questions, answers: {}, dimension: 'presence', blindspotDimension: null }), null)
  assert.equal(
    scoreDimension({ questions, answers: { a: pick('a', 1), b: pick('b', 0) }, dimension: 'presence', blindspotDimension: null }),
    60,
  )
})

test('checkInQuestions are the dimension\'s scored questions, never blind spot or open text', () => {
  assert.deepEqual(checkInQuestions(questions, 'presence').map((x) => x.key), ['a', 'b'])
  assert.deepEqual(checkInQuestions(questions, 'resilience'), [])
})

test('currentScores: the latest check-in per dimension wins over the baseline', () => {
  const baseline = { presence: 40, curiosity: 55 }
  assert.deepEqual(currentScores(baseline, []), baseline)
  const now = currentScores(baseline, [
    { dimension: 'presence', score: 60, created_at: '2026-02-01T00:00:00Z' },
    { dimension: 'presence', score: 52, created_at: '2026-03-01T00:00:00Z' },
    { dimension: 'presence', score: 70, created_at: '2026-01-01T00:00:00Z' },
  ])
  assert.deepEqual(now, { presence: 52, curiosity: 55 })
  assert.deepEqual(baseline, { presence: 40, curiosity: 55 }, 'the baseline is not rewritten')
})

const week = (n, dim) => ({ weekNumber: n, theme: `w${n}`, primaryFocus: 'x', focusDimension: dim })
const program = {
  _id: 'p',
  programId: 1,
  name: 'P',
  primaryDimension: 'presence',
  supportingDimension: 'curiosity',
  weeks: [week(1, 'presence'), week(2, 'expression'), week(3, 'curiosity'), week(4, 'resilience')],
}
const offers = (day, keptToday, taken = [], complete = false) =>
  checkInOffers({ day, totalDays: 20, keptToday, complete, program, taken })

test('day 5 kept offers week 1 on Today', () => {
  const o = offers(5, true)
  assert.deepEqual(o.today, { week: 1, dimension: 'presence' })
  assert.deepEqual(o.board, [], 'the board never repeats the week Today offers')
  assert.equal(o.profileWeek4, null)
})

test('day 5 on screen but not kept offers nothing', () => {
  const o = offers(5, false)
  assert.equal(o.today, null)
  assert.deepEqual(o.board, [])
})

test('day 6 has no Today offer; week 1 waits on the board', () => {
  const o = offers(6, false)
  assert.equal(o.today, null)
  assert.deepEqual(o.board, [1])
  assert.deepEqual(offers(6, true).board, [1])
})

test('a taken week is not offered', () => {
  assert.deepEqual(offers(6, false, [1]).board, [])
  assert.equal(offers(5, true, [1]).today, null)
  assert.deepEqual(offers(16, false, [1, 3]).board, [2])
})

test('day 15 kept offers week 3 on Today', () => {
  const o = offers(15, true)
  assert.deepEqual(o.today, { week: 3, dimension: 'curiosity' })
  assert.deepEqual(o.board, [1, 2], 'week 3 is on Today, not the board')
})

test('day 20 complete offers week 4 on Profile and S5 until taken; the board closes', () => {
  const o = offers(20, true, [], true)
  assert.equal(o.today, null)
  assert.deepEqual(o.profileWeek4, { week: 4, dimension: 'resilience' })
  assert.deepEqual(o.board, [])
  assert.equal(offers(20, true, [4], true).profileWeek4, null)
})

test('day 20 not yet kept: no week 4, weeks 1-3 on the board', () => {
  const o = offers(20, false)
  assert.equal(o.profileWeek4, null)
  assert.deepEqual(o.board, [1, 2, 3])
})

test('a week without a focus dimension falls back to the program\'s primary', () => {
  const p = { ...program, weeks: program.weeks.map((w) => ({ ...w, focusDimension: undefined })) }
  const o = checkInOffers({ day: 5, totalDays: 20, keptToday: true, complete: false, program: p, taken: [] })
  assert.deepEqual(o.today, { week: 1, dimension: 'presence' })
})

test('complete on an earlier day: week 4 is offered until taken and the board stays closed', () => {
  const o = offers(20, false, [], true)
  assert.equal(o.today, null)
  assert.deepEqual(o.profileWeek4, { week: 4, dimension: 'resilience' })
  assert.deepEqual(o.board, [])
  assert.equal(offers(20, false, [4], true).profileWeek4, null)
})

// ── The hand and the result (Task 10) ─────────────────────────────────────

const steps = [
  { _type: 'welcomeStep' },
  { _type: 'quizStep', questions: [questions[0], blind] },
  { _type: 'quizStep', questions: [questions[1], questions[2], openText] },
  { _type: 'quizStep', questions: [q('n', 'presence', [], { type: 'number', options: undefined })] },
  { _type: 'resultsStep' },
]

test('handQuestions: the dimension\'s scored picks from every quiz step, in quiz order', () => {
  assert.deepEqual(handQuestions(steps, 'presence').map((x) => x.key), ['a', 'b'])
  assert.deepEqual(handQuestions(steps, 'curiosity').map((x) => x.key), ['c'])
  assert.deepEqual(handQuestions(steps, 'resilience'), [])
  assert.deepEqual(handQuestions(undefined, 'presence'), [], 'no flow loaded: no hand')
})

test('handQuestions scores like day 1: the same answers give the onboarding score', () => {
  const answers = { a: pick('a', 1), b: pick('b', 0), c: pick('c', 1), blind: 'blind-0' }
  const { dimensionScores, blindspotDimension } = calculateScores({ questions, answers })
  const hand = handQuestions(steps, 'presence')
  assert.equal(
    scoreDimension({ questions: hand, answers, dimension: 'presence', blindspotDimension }),
    dimensionScores.presence,
  )
})

test('checkInOutcome: up by n; same or lower is level (never animated); no day 1 is alone', () => {
  assert.deepEqual(checkInOutcome(40, 55), { kind: 'up', by: 15 })
  assert.deepEqual(checkInOutcome(55, 55), { kind: 'level' })
  assert.deepEqual(checkInOutcome(70, 55), { kind: 'level' })
  assert.deepEqual(checkInOutcome(null, 55), { kind: 'alone' })
  assert.deepEqual(checkInOutcome(undefined, 55), { kind: 'alone' })
})

test('weekCheckIn: the week\'s focus dimension, else the program\'s primary; the offers use it', () => {
  assert.deepEqual(weekCheckIn(program, 2), { week: 2, dimension: 'expression' })
  const bare = { ...program, weeks: program.weeks.map((w) => ({ ...w, focusDimension: undefined })) }
  assert.deepEqual(weekCheckIn(bare, 2), { week: 2, dimension: 'presence' })
  assert.deepEqual(weekCheckIn(program, 9), { week: 9, dimension: 'presence' }, 'no such week: primary')
  assert.deepEqual(offers(15, true).today, weekCheckIn(program, 3))
})

test('checkInBlindspot: only a read profile row scores a check-in; pending, failed or missing is undefined', () => {
  assert.equal(checkInBlindspot(undefined), undefined, 'pending or failed')
  assert.equal(checkInBlindspot(null), undefined, 'no row')
  assert.equal(checkInBlindspot({ blindspot_dimension: null }), null, 'read, no blind spot')
  assert.equal(checkInBlindspot({ blindspot_dimension: 'presence' }), 'presence')
})
