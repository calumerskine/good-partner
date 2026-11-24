// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs
// Which move the onboarding table plays between two steps (`table-flow`), and
// the throw's and the pan's poses. A wrong answer here is a card thrown off a
// screen that is not a card, or a welcome that never goes back to night.
import assert from 'node:assert/strict'
import test from 'node:test'
import { layerMoves, panOffset, throwPose, transitionFor } from './step-transition.ts'

const welcome = { type: 'welcomeStep' }
const preamble = { type: 'quizStep', part: 'preamble' }
const q = { type: 'quizStep' }
const scores = { type: 'resultsStep', part: 'scores' }
const program = { type: 'resultsStep', part: 'program' }
const overview = { type: 'programOverviewStep' }
const bridge = { type: 'bridgeStep' }

test('a jump is a cut, whatever the steps', () => {
  assert.equal(transitionFor(q, q, 'jump'), 'cut')
  assert.equal(transitionFor(welcome, preamble, 'jump'), 'cut')
})

test('leaving welcome is night-exit; coming back to it is night-return', () => {
  assert.equal(transitionFor(welcome, preamble, 'forward'), 'night-exit')
  assert.equal(transitionFor(preamble, welcome, 'back'), 'night-return')
})

test('question to question is the deck, both ways', () => {
  assert.equal(transitionFor(q, q, 'forward'), 'deck')
  assert.equal(transitionFor(q, q, 'back'), 'deck')
})

test('the last question is thrown and the scores arrive; back brings it up again', () => {
  assert.equal(transitionFor(q, scores, 'forward'), 'throw')
  assert.equal(transitionFor(scores, q, 'back'), 'unthrow')
})

test('the preamble to the first question draws it; back puts it back in the deck', () => {
  assert.equal(transitionFor(preamble, q, 'forward'), 'draw')
  assert.equal(transitionFor(q, preamble, 'back'), 'undraw')
})

test('reading steps pan across the table', () => {
  assert.equal(transitionFor(scores, program, 'forward'), 'pan')
  assert.equal(transitionFor(program, scores, 'back'), 'pan')
  assert.equal(transitionFor(overview, bridge, 'forward'), 'pan')
})

test('each layer knows its part in the deck, by direction', () => {
  assert.deepEqual(layerMoves('deck', 'forward'), { out: 'throw', in: 'draw' })
  assert.deepEqual(layerMoves('deck', 'back'), { out: 'undraw', in: 'unthrow' })
  assert.deepEqual(layerMoves('throw', 'forward'), { out: 'throw', in: 'rest' })
  assert.deepEqual(layerMoves('unthrow', 'back'), { out: 'fade', in: 'unthrow' })
  assert.deepEqual(layerMoves('draw', 'forward'), { out: 'fade', in: 'draw' })
  assert.deepEqual(layerMoves('undraw', 'back'), { out: 'undraw', in: 'rest' })
  assert.deepEqual(layerMoves('pan', 'forward'), { out: 'pan', in: 'pan' })
  assert.deepEqual(layerMoves('night-exit', 'forward'), { out: 'night-out', in: 'rest' })
  assert.deepEqual(layerMoves('night-return', 'back'), { out: 'night-leave', in: 'night-in' })
})

const T = { ms: 380, x: -80, y: 600, rx: 26, rz: -20, sx: 0.1 }
const linear = [0, 0, 1, 1]

test('the throw starts at rest and ends gone', () => {
  const a = throwPose(0, T, linear)
  assert.deepEqual(a, { x: 0, y: 0, rx: 0, rz: 0, sx: 1, opacity: 1 })
  const b = throwPose(380, T, linear)
  assert.equal(b.x, -80)
  assert.equal(b.y, 600)
  assert.equal(b.opacity, 0)
})

test('a pan holds the two layers side by side, one screen apart', () => {
  // Forward: the old one leaves left, the new one arrives from the right.
  assert.equal(panOffset('out', 1, 0, 390), 0)
  assert.equal(panOffset('in', 1, 0, 390), 390)
  assert.equal(panOffset('out', 1, 1, 390), -390)
  assert.equal(panOffset('in', 1, 1, 390), 0)
  // Back: mirrored.
  assert.equal(panOffset('in', -1, 0, 390), -390)
  assert.equal(panOffset('out', -1, 1, 390), 390)
})
