// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/rounds.check.mjs
// The token tray and the flow's round rules, both pure. A wrong `filled` or `now` draws the
// tray one socket off; a wrong checkRounds lets content that breaks the rounds reach the app.
import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenSteps, getStepId } from './flatten-steps.ts'
import { checkRounds, doneBefore, roundEndAt, trayFor, trayHeld } from './rounds.ts'

const ORDER = ['presence', 'expression', 'initiative', 'curiosity', 'reliability', 'resilience']
const DIMS = ORDER.map((id) => ({ id, summary: `${id} line` }))

const question = (key, extra = {}) => ({ key, title: key, type: 'select_one', ...extra })
const quiz = (key, questions, extra = {}) => ({
  _type: 'quizStep',
  _key: key,
  title: key,
  questions,
  ...extra,
})
const roundStep = (key, dimension, extra = {}) =>
  quiz(key, [question('c1', { dimension }), question('c2', { dimension })], {
    layout: 'round',
    dimension,
    ...extra,
  })

const welcome = { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' }
const results = { _type: 'resultsStep', _key: 'results', title: 'Results', programCards: [] }

const rel = quiz('rel', [question('a'), question('b'), question('c')])
const rounds = ORDER.map((dim, i) => roundStep(`r${i + 1}`, dim))
rounds[0] = { ...rounds[0], preamble: { title: 'Ready?', ctaText: 'Start' } }
const tail = quiz('tail', [
  question('blind', { isBlindSpot: true }),
  question('note', { type: 'text', isOpenText: true }),
])
const flow = [welcome, rel, ...rounds, tail, results]

const flat = flattenSteps(flow, false)
const ids = flat.map(getStepId)
const idOf = (id) => {
  const i = ids.indexOf(id)
  assert.notEqual(i, -1, `no step ${id}`)
  return i
}
const step = (id) => flat[idOf(id)]
const withQuestionDimension = (steps, key, index, dimension) =>
  steps.map((s) =>
    s._key === key
      ? { ...s, questions: s.questions.map((q, i) => (i === index ? { ...q, dimension } : q)) }
      : s,
  )

test('the tray is six empty sockets with no ring before round 1', () => {
  for (const at of [1, 2, 3, 4, idOf('r1:preamble')]) {
    assert.deepEqual(trayFor(flat, at), { filled: 0, now: null }, `at ${at}`)
  }
})

test('on a round the ring is on it and earlier rounds are filled', () => {
  assert.deepEqual(trayFor(flat, idOf('r1:c1')), { filled: 0, now: 0 })
  assert.deepEqual(trayFor(flat, idOf('r4:c2')), { filled: 3, now: 3 })
})

test('after round 6 the tray is full with no ring', () => {
  assert.deepEqual(trayFor(flat, idOf('tail:blind')), { filled: 6, now: null })
  assert.deepEqual(trayFor(flat, idOf('tail:note')), { filled: 6, now: null })
})

test('no tray off the quiz', () => {
  assert.equal(trayFor(flat, idOf('results:scores')), null)
  assert.equal(trayFor(flat, 0), null)
  assert.equal(trayFor(flat, 999), null)
})

test('the HUD holds trayFor on the quiz, and the rounds behind it off the quiz', () => {
  assert.deepEqual(trayHeld(flat, idOf('r4:c2')), { filled: 3, now: 3 })
  assert.deepEqual(trayHeld(flat, 0), { filled: 0, now: null }, 'welcome: before the quiz')
  assert.deepEqual(
    trayHeld(flat, idOf('results:scores')),
    { filled: 6, now: null },
    'the scores: the leaving pill still holds every token, on a relaunch too',
  )
  assert.deepEqual(trayHeld(flat, 999), { filled: 6, now: null })
})

test('roundEndAt: the last card of round n into anything next is round n', () => {
  assert.equal(roundEndAt(step('r2:c2'), step('r3:c1')), 1)
  assert.equal(roundEndAt(step('r6:c2'), step('tail:blind')), 5)
  assert.equal(roundEndAt(step('r2:c1'), step('r2:c2')), null)
  assert.equal(roundEndAt(step('r2:c2'), step('r2:c2')), null, 'a step into itself is not a move')
  assert.equal(roundEndAt(step('rel:a'), step('rel:b')), null)
})

test('doneBefore names the round just finished, for the plate/blind-spot label', () => {
  assert.equal(doneBefore(flat, idOf('r1:c1')), null)
  assert.equal(doneBefore(flat, idOf('r2:c1')), 0)
  assert.equal(doneBefore(flat, idOf('tail:blind')), 5)
  assert.equal(doneBefore(flat, idOf('r2:c2')), null)
  assert.equal(doneBefore(flat, 0), null)
})

test('checkRounds passes a good flow', () => {
  assert.deepEqual(checkRounds(flow, DIMS), [])
})

const messages = (steps, dims = DIMS) => checkRounds(steps, dims).join('\n')

test('checkRounds names a round whose question scores another dimension', () => {
  const bad = withQuestionDimension(flow, 'r4', 1, 'presence')
  assert.match(messages(bad), /round "r4".*curiosity/)
})

test('checkRounds wants exactly two scored questions in a round', () => {
  const one = flow.map((s) => (s._key === 'r2' ? { ...s, questions: s.questions.slice(0, 1) } : s))
  assert.match(messages(one), /round "r2".*1 scored/)
  const three = flow.map((s) =>
    s._key === 'r2' ? { ...s, questions: [...s.questions, question('extra', { dimension: 'expression' })] } : s,
  )
  assert.match(messages(three), /round "r2".*3 scored/)
})

test('checkRounds wants one round per dimension', () => {
  const twice = flow.map((s) => (s._key === 'r6' ? roundStep('r6', 'presence') : s))
  const out = messages(twice)
  assert.match(out, /presence.*2 rounds/)
  assert.match(out, /resilience.*no round/)
})

test('checkRounds wants the rounds to follow each other', () => {
  const split = [welcome, rel, ...rounds.slice(0, 3), quiz('between', [question('x')]), ...rounds.slice(3), tail, results]
  assert.match(messages(split), /consecutive/)
})

test('checkRounds wants the rounds in config order', () => {
  const swapped = flow.map((s) => (s._key === 'r2' ? rounds[2] : s._key === 'r3' ? rounds[1] : s))
  assert.match(messages(swapped), /config order/)
})

test('checkRounds wants a round to name a dimension', () => {
  const nameless = flow.map((s) => (s._key === 'r4' ? { ...s, dimension: undefined } : s))
  assert.match(messages(nameless), /round "r4".*no dimension/)
})

test('checkRounds wants the note to be the last question before results', () => {
  const early = [welcome, rel, ...rounds, quiz('tail', [question('note', { isOpenText: true }), question('blind', { isBlindSpot: true })]), results]
  assert.match(messages(early), /last question/)
  const two = [welcome, rel, ...rounds, quiz('tail', [question('n1', { isOpenText: true }), question('n2', { isOpenText: true })]), results]
  assert.match(messages(two), /2 open-text/)
})

test('checkRounds wants every dimension to have a summary', () => {
  const dims = DIMS.map((d) => (d.id === 'curiosity' ? { id: 'curiosity' } : d))
  assert.match(messages(flow, dims), /dimension "curiosity".*summary/)
  const blank = DIMS.map((d) => (d.id === 'curiosity' ? { id: 'curiosity', summary: '  ' } : d))
  assert.match(messages(flow, blank), /dimension "curiosity".*summary/)
})
