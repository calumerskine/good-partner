// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/flatten-steps.check.mjs
// The onboarding resume contract: getStepId writes the SQLite cursor, flattenSteps rebuilds
// the list the cursor is looked up in. Drift between them silently restarts the quiz.
import assert from 'node:assert/strict'
import { flattenSteps, getStepId } from './flatten-steps.ts'

const quiz = (key, questionKeys, extra = {}) => ({
  _type: 'quizStep',
  _key: key,
  title: key,
  preamble: { title: 'Ready?', ctaText: 'Start' },
  questions: questionKeys.map((k) => ({ key: k, title: k, type: 'select_one' })),
  ...extra,
})

const welcome = { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' }
const paywall = { _type: 'paywallStep', _key: 'pw', title: 'Pro', features: [], ctaLabel: 'Buy' }

// --- one question per screen -------------------------------------------------

{
  const flat = flattenSteps([quiz('q1', ['a', 'b', 'c'])], false)
  assert.equal(flat.length, 3, 'three questions become three steps')
  assert.deepEqual(
    flat.map((s) => s.questions.map((q) => q.key)),
    [['a'], ['b'], ['c']],
    'one question each, in order',
  )
}

{
  const flat = flattenSteps([welcome, quiz('q1', ['a', 'b']), paywall], false)
  assert.deepEqual(
    flat.map((s) => s._type),
    ['welcomeStep', 'quizStep', 'quizStep', 'paywallStep'],
    'non-quiz steps pass through in place',
  )
  assert.equal(flat[0], welcome, 'a non-quiz step is passed through by reference, unmodified')
}

// --- preamble ----------------------------------------------------------------

{
  const flat = flattenSteps([quiz('q1', ['a', 'b', 'c'])], false)
  assert.equal(flat[0].preamble?.ctaText, 'Start', 'preamble rides on the first question')
  assert.equal(flat[1].preamble, undefined, 'and on no other')
  assert.equal(flat[2].preamble, undefined)
}

{
  // A returning session has already seen the preamble; showing it again reads as a restart.
  const flat = flattenSteps([quiz('q1', ['a', 'b'])], true)
  assert.equal(flat[0].preamble, undefined, 'skipPreamble suppresses it entirely')
}

{
  const flat = flattenSteps([quiz('q1', ['a'], { showPreamble: false })], false)
  assert.equal(flat[0].preamble, undefined, 'showPreamble: false is honoured')
}

{
  // Only an explicit false suppresses it — an unset field is authored-default-on.
  const flat = flattenSteps([quiz('q1', ['a'], { showPreamble: undefined })], false)
  assert.equal(flat[0].preamble?.ctaText, 'Start', 'unset showPreamble still shows it')
}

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
  const flat = flattenSteps([quiz('q1', ['a', 'b'])], false)
  assert.equal(getStepId(flat[0]), 'q1:a', 'a split quizStep is keyed by step and question')
  assert.equal(getStepId(flat[1]), 'q1:b')
  assert.equal(getStepId(welcome), 'w', 'a non-quiz step is keyed by _key alone')
}

{
  // _key alone would collide across every question of a quizStep, so a resume would land on
  // the first one and silently re-ask the rest.
  const flat = flattenSteps([welcome, quiz('q1', ['a', 'b', 'c']), quiz('q2', ['d']), paywall], false)
  const ids = flat.map(getStepId)
  assert.equal(new Set(ids).size, ids.length, 'ids are unique across the flattened flow')
  assert.deepEqual(ids, ['w', 'q1:a', 'q1:b', 'q1:c', 'q2:d', 'pw'])
}

{
  // The contract itself: an id saved on one launch must resolve on the next. The session flag
  // differs between the two (saved mid-quiz signed out, resumed signed in), and must not
  // shift the ids.
  const steps = [welcome, quiz('q1', ['a', 'b', 'c']), paywall]
  const saved = flattenSteps(steps, false).map(getStepId)
  const onResume = flattenSteps(steps, true).map(getStepId)
  assert.deepEqual(onResume, saved, 'ids are stable across flattens, preamble state aside')
  assert.equal(onResume.indexOf('q1:b'), 2, 'a saved cursor still resolves to its step')
}

console.log('flatten-steps: 20 checks passed')
