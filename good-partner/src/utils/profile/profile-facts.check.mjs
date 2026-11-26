import assert from 'node:assert/strict'
import test from 'node:test'
import { blindSpotFact, feltSummary, yearsTogether } from './profile-facts.ts'

const NOW = new Date('2026-11-25')

test('years together: months given plus months since onboarding, floored', () => {
  assert.equal(yearsTogether(18, '2026-05-25', NOW), 2)
  assert.equal(yearsTogether(6, '2026-05-25', NOW), 1)
})

test('years together: a part-month since onboarding does not count', () => {
  assert.equal(yearsTogether(18, '2026-05-26', NOW), 1)
})

test('years together: unknown or under a year is null', () => {
  assert.equal(yearsTogether(null, '2026-05-25', NOW), null)
  assert.equal(yearsTogether(18, null, NOW), null)
  assert.equal(yearsTogether(3, '2026-11-01', NOW), null)
  assert.equal(yearsTogether(18, 'not a date', NOW), null)
})

const r = (reflection, dimensionId = null) => ({ reflection, dimensionId })

test('felt: under five reflections is null, unreflected days do not count', () => {
  const four = [r('easy'), r('easy'), r('insightful'), r('challenging')]
  assert.equal(feltSummary(four), null)
  assert.equal(feltSummary([...four, r(null), r(null)]), null)
})

test('felt: five reflections give the counts', () => {
  const s = feltSummary([r('easy'), r('easy'), r('insightful'), r('challenging'), r('easy'), r(null)])
  assert.deepEqual(s.counts, { insightful: 1, easy: 3, challenging: 1 })
  assert.equal(s.pattern, null)
})

test('felt: a word two ahead on one dimension is the pattern', () => {
  const s = feltSummary([
    r('insightful', 'curiosity'),
    r('insightful', 'curiosity'),
    r('insightful', 'curiosity'),
    r('easy', 'curiosity'),
    r('easy', 'presence'),
    r('challenging', 'presence'),
  ])
  assert.deepEqual(s.pattern, { word: 'insightful', dimensionId: 'curiosity' })
})

test('felt: a lead of one is no pattern', () => {
  const s = feltSummary([
    r('easy', 'presence'),
    r('easy', 'presence'),
    r('insightful', 'presence'),
    r('challenging', 'curiosity'),
    r('easy', 'curiosity'),
    r('insightful', 'curiosity'),
  ])
  assert.equal(s.pattern, null)
})

test('felt: days with no known dimension count but never make a pattern', () => {
  const s = feltSummary([r('easy'), r('easy'), r('easy'), r('easy'), r('easy')])
  assert.equal(s.counts.easy, 5)
  assert.equal(s.pattern, null)
})

test('felt: the widest lead wins across dimensions', () => {
  const s = feltSummary([
    r('easy', 'presence'),
    r('easy', 'presence'),
    r('challenging', 'resilience'),
    r('challenging', 'resilience'),
    r('challenging', 'resilience'),
  ])
  assert.deepEqual(s.pattern, { word: 'challenging', dimensionId: 'resilience' })
})

const order = ['presence', 'expression', 'initiative']

test('blind spot: named is not the lowest', () => {
  const scores = { presence: 40, expression: 20, initiative: 60 }
  assert.deepEqual(blindSpotFact('presence', scores, order), {
    kind: 'differ',
    picked: 'presence',
    lowest: 'expression',
  })
})

test('blind spot: named is the lowest', () => {
  const scores = { presence: 40, expression: 20, initiative: 60 }
  assert.deepEqual(blindSpotFact('expression', scores, order), {
    kind: 'match',
    picked: 'expression',
    lowest: 'expression',
  })
})

test('blind spot: a tie at the bottom goes by config order, unless the named one is in it', () => {
  const scores = { presence: 40, expression: 20, initiative: 20 }
  assert.deepEqual(blindSpotFact('presence', scores, order), {
    kind: 'differ',
    picked: 'presence',
    lowest: 'expression',
  })
  assert.equal(blindSpotFact('initiative', scores, order).kind, 'match')
})

test('blind spot: nothing named or no scores is null', () => {
  assert.equal(blindSpotFact(null, { presence: 40 }, order), null)
  assert.equal(blindSpotFact('presence', null, order), null)
  assert.equal(blindSpotFact('presence', {}, order), null)
  assert.equal(blindSpotFact('curiosity', { presence: 40 }, order), null)
})
