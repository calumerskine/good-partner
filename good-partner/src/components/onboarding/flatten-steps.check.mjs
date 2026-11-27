// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/flatten-steps.check.mjs
// The onboarding resume contract: getStepId writes the SQLite cursor, flattenSteps rebuilds
// the list the cursor is looked up in. Drift between them silently restarts the quiz.
import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenSteps, getStepId, resolveSavedStep, retakeSteps } from './flatten-steps.ts'

const quiz = (key, questionKeys, extra = {}) => ({
  _type: 'quizStep',
  _key: key,
  title: key,
  preamble: { title: 'Ready?', ctaText: 'Start' },
  questions: questionKeys.map((k) => ({ key: k, title: k, type: 'select_one' })),
  ...extra,
})

const round = (key, dimension, questionKeys, extra = {}) =>
  quiz(key, questionKeys, { layout: 'round', dimension, preamble: undefined, ...extra })

const welcome = { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' }
const results = { _type: 'resultsStep', _key: '59306c3aad74', title: 'Results', programCards: [] }
const paywall = { _type: 'paywallStep', _key: 'pw', title: 'Pro', features: [], ctaLabel: 'Buy' }

// --- one question per screen -------------------------------------------------

const questionsOf = (flat) => flat.filter((s) => s.part !== 'preamble')

{
  const flat = questionsOf(flattenSteps([quiz('q1', ['a', 'b', 'c'])], false))
  assert.equal(flat.length, 3, 'three questions become three steps')
  assert.deepEqual(
    flat.map((s) => s.questions.map((q) => q.key)),
    [['a'], ['b'], ['c']],
    'one question each, in order',
  )
}

{
  const flat = flattenSteps([welcome, quiz('q1', ['a', 'b']), paywall], true)
  assert.deepEqual(
    flat.map((s) => s._type),
    ['welcomeStep', 'quizStep', 'quizStep', 'paywallStep'],
    'non-quiz steps pass through in place',
  )
  assert.equal(flat[0], welcome, 'a non-quiz step is passed through by reference, unmodified')
}

// --- preamble ----------------------------------------------------------------

test('a preamble is its own step, before its first question', () => {
  const flat = flattenSteps([quiz('q1', ['a', 'b'])], false)
  assert.deepEqual(flat.map(getStepId), ['q1:preamble', 'q1:a', 'q1:b'])
  assert.equal(flat[0].part, 'preamble')
  assert.equal(flat[0].preamble?.ctaText, 'Start', 'the preamble step carries the preamble')
  assert.equal(flat[1].preamble, undefined, 'no question carries it')
  assert.equal(flat[1].part, undefined)
})

test('a preamble is absent when skipPreamble', () => {
  const flat = flattenSteps([quiz('q1', ['a', 'b'])], true)
  assert.deepEqual(flat.map(getStepId), ['q1:a', 'q1:b'])
})

test('showPreamble: false drops the preamble; unset keeps it', () => {
  assert.deepEqual(flattenSteps([quiz('q1', ['a'], { showPreamble: false })], false).map(getStepId), ['q1:a'])
  assert.deepEqual(
    flattenSteps([quiz('q1', ['a'], { showPreamble: undefined })], false).map(getStepId),
    ['q1:preamble', 'q1:a'],
  )
})

test('a quizStep with no preamble authored gets no preamble step', () => {
  const flat = flattenSteps([quiz('q1', ['a'], { preamble: undefined })], false)
  assert.deepEqual(flat.map(getStepId), ['q1:a'])
})

// --- results split -----------------------------------------------------------

test('a results step becomes scores then program', () => {
  const flat = flattenSteps([welcome, results, paywall], false)
  assert.deepEqual(flat.map(getStepId), ['w', '59306c3aad74:scores', '59306c3aad74:program', 'pw'])
  assert.deepEqual(flat.map((s) => s.part), [undefined, 'scores', 'program', undefined])
  assert.equal(flat[1].title, 'Results', 'both parts carry the step')
  assert.equal(flat[2].title, 'Results')
})

// --- degenerate content ------------------------------------------------------

{
  // An empty quizStep would otherwise render a step with no question and no way forward.
  const flat = flattenSteps([welcome, quiz('empty', []), paywall], false)
  assert.deepEqual(flat.map((s) => s._key), ['w', 'pw'], 'a question-less quizStep is dropped')
}

{
  const noQuestions = { _type: 'quizStep', _key: 'q1', title: 'q1' }
  assert.deepEqual(flattenSteps([noQuestions], false), [], 'a missing questions array is dropped')
}

assert.deepEqual(flattenSteps([], false), [], 'empty flow flattens to empty')

// --- step ids: the cursor written to SQLite ----------------------------------

{
  const flat = flattenSteps([quiz('q1', ['a', 'b'])], true)
  assert.equal(getStepId(flat[0]), 'q1:a', 'a split quizStep is keyed by step and question')
  assert.equal(getStepId(flat[1]), 'q1:b')
  assert.equal(getStepId(welcome), 'w', 'a non-quiz step is keyed by _key alone')
}

{
  // _key alone would collide across every question of a quizStep, so a resume would land on
  // the first one and silently re-ask the rest.
  const flat = flattenSteps([welcome, quiz('q1', ['a', 'b', 'c']), quiz('q2', ['d']), results, paywall], false)
  const ids = flat.map(getStepId)
  assert.equal(new Set(ids).size, ids.length, 'ids are unique across the flattened flow')
  assert.deepEqual(ids, [
    'w', 'q1:preamble', 'q1:a', 'q1:b', 'q1:c', 'q2:preamble', 'q2:d',
    '59306c3aad74:scores', '59306c3aad74:program', 'pw',
  ])
}

{
  // The contract itself: an id saved on one launch must resolve on the next. The session flag
  // differs between the two (saved mid-quiz signed out, resumed signed in), and must not
  // shift the ids of the steps both launches share.
  const steps = [welcome, quiz('q1', ['a', 'b', 'c']), paywall]
  const saved = flattenSteps(steps, false)
  const onResume = flattenSteps(steps, true)
  assert.equal(
    resolveSavedStep('q1:b', onResume),
    onResume.map(getStepId).indexOf('q1:b'),
    'a saved cursor still resolves to its step',
  )
  assert.equal(resolveSavedStep('q1:b', saved), saved.map(getStepId).indexOf('q1:b'))
}

// --- resuming ----------------------------------------------------------------

const flowSteps = flattenSteps([welcome, quiz('q1', ['a', 'b']), results, paywall], false)
const indexOf = (id) => flowSteps.map(getStepId).indexOf(id)

test('a saved id resolves to its index', () => {
  assert.equal(resolveSavedStep('q1:b', flowSteps), indexOf('q1:b'))
  assert.equal(resolveSavedStep('59306c3aad74:program', flowSteps), indexOf('59306c3aad74:program'))
})

test('a saved id from before the split resumes at scores', () => {
  assert.equal(resolveSavedStep('59306c3aad74', flowSteps), indexOf('59306c3aad74:scores'))
  assert.notEqual(indexOf('59306c3aad74:scores'), -1)
})

test('a saved preamble resumes at the first question once the preamble is skipped', () => {
  const skipped = flattenSteps([welcome, quiz('q1', ['a', 'b']), results], true)
  assert.equal(resolveSavedStep('q1:preamble', skipped), skipped.map(getStepId).indexOf('q1:a'))
})

test('an unknown saved id is -1', () => {
  assert.equal(resolveSavedStep('nope', flowSteps), -1)
  assert.equal(resolveSavedStep('nope:scores', flowSteps), -1)
  assert.equal(resolveSavedStep('', flowSteps), -1)
  assert.equal(resolveSavedStep('q1', flowSteps), -1, 'a bare quizStep key never resolved before and still does not')
})


// --- rounds ------------------------------------------------------------------

test('a round step flattens to one step per question, each knowing its place', () => {
  const flat = flattenSteps([round('r1', 'presence', ['p1', 'p2']), round('r2', 'expression', ['e1', 'e2'])], true)
  assert.deepEqual(flat.map(getStepId), ['r1:p1', 'r1:p2', 'r2:e1', 'r2:e2'])
  assert.deepEqual(flat.map((s) => s.round), [
    { index: 0, card: 0, of: 2, dimension: 'presence' },
    { index: 0, card: 1, of: 2, dimension: 'presence' },
    { index: 1, card: 0, of: 2, dimension: 'expression' },
    { index: 1, card: 1, of: 2, dimension: 'expression' },
  ])
})

test('a round with a preamble keeps it, and the preamble is not a round card', () => {
  const flat = flattenSteps(
    [round('r1', 'presence', ['p1', 'p2'], { preamble: { title: 'Ready?', ctaText: 'Start' } })],
    false,
  )
  assert.deepEqual(flat.map(getStepId), ['r1:preamble', 'r1:p1', 'r1:p2'])
  assert.equal(flat[0].round, undefined)
  assert.deepEqual(flat[1].round, { index: 0, card: 0, of: 2, dimension: 'presence' })
})

test('cards steps carry no round', () => {
  const flat = flattenSteps([quiz('q1', ['a'])], true)
  assert.equal(flat[0].round, undefined)
})

test('rounds are numbered in flow order, skipping cards steps between and before them', () => {
  const flat = flattenSteps(
    [quiz('rel', ['a']), round('r1', 'presence', ['p1', 'p2']), quiz('mid', ['m']), round('r2', 'expression', ['e1', 'e2'])],
    true,
  )
  assert.deepEqual(flat.map((s) => s.round?.index), [undefined, 0, 0, undefined, 1, 1])
})

// --- retake ------------------------------------------------------------------

const retakeFlow = [
  { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' },
  { _type: 'quizStep', _key: 'q1', title: 'q1', questions: [{ key: 'a' }, { key: 'b' }] },
  { _type: 'resultsStep', _key: 'r', title: 'Results', programCards: [] },
  { _type: 'programOverviewStep', _key: 'o', title: 'Overview' },
  { _type: 'accountCreationStep', _key: 'acc', title: 'Account' },
  { _type: 'paywallStep', _key: 'trial', title: 'Trial' },
  { _type: 'bridgeStep', _key: 'bridge', title: 'Bridge' },
]
const retakeIds = (hasProgram) =>
  retakeSteps(flattenSteps(retakeFlow, true), hasProgram).map(getStepId)

test('a retake with no program keeps the flow but drops the trial promise', () => {
  assert.deepEqual(retakeIds(false), ['w', 'q1:a', 'q1:b', 'r:scores', 'r:program', 'o', 'acc', 'bridge'])
})

test('a retake with a program ends on the scores: no second pick, no second commit', () => {
  assert.deepEqual(retakeIds(true), ['w', 'q1:a', 'q1:b', 'r:scores'])
})

test('a retake with a program and no results step only drops the trial', () => {
  const flat = flattenSteps(retakeFlow.filter((s) => s._type !== 'resultsStep'), true)
  assert.deepEqual(retakeSteps(flat, true).map(getStepId), ['w', 'q1:a', 'q1:b', 'o', 'acc', 'bridge'])
})
