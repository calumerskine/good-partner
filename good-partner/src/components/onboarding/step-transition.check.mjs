// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs
// Which move the onboarding table plays between two steps (`table-flow`), and
// the throw's and the pan's poses. A wrong answer here is a card thrown off a
// screen that is not a card, or a welcome that never goes back to night.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  layerMoves,
  panOffset,
  takesPick,
  throwPose,
  transitionFor,
  transitionMs,
  turnPose,
} from './step-transition.ts'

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

test('the scores are drawn from the deck like any card; back puts them back', () => {
  assert.equal(transitionFor(q, scores, 'forward'), 'deck')
  assert.equal(transitionFor(scores, q, 'back'), 'deck')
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

const r = (index, card) => ({ type: 'quizStep', round: { index, card } })

test('card to card in one round is the turn, and back is the unturn', () => {
  assert.equal(transitionFor(r(2, 0), r(2, 1), 'forward'), 'turn')
  assert.equal(transitionFor(r(2, 1), r(2, 0), 'back'), 'unturn')
})

test('across rounds it stays the deck', () => {
  assert.equal(transitionFor(r(2, 1), r(3, 0), 'forward'), 'deck')
  assert.equal(transitionFor(r(3, 0), r(2, 1), 'back'), 'deck')
})

test('layer moves for the turn', () => {
  assert.deepEqual(layerMoves('turn', 'forward'), { out: 'turn-out', in: 'turn-in' })
  assert.deepEqual(layerMoves('unturn', 'back'), { out: 'unturn-out', in: 'unturn-in' })
})

const E = { in: [0.42, 0, 1, 1], out: [0, 0, 0.58, 1], inOut: [0.42, 0, 0.58, 1] }
const TURN = {
  outMs: 180,
  inMs: 240,
  backOutMs: 200,
  backInMs: 240,
  x: -54,
  y: 22,
  rz: -6,
  peek: { x: 7, y: 10, rz: 2.2 },
}

test('turn poses start and end where §6.2 and §6.4 put them', () => {
  assert.deepEqual(turnPose('turn-in', 0, TURN, E), { x: 7, y: 10, rz: 2.2, opacity: 1 })
  assert.deepEqual(turnPose('turn-in', 240, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
  assert.deepEqual(turnPose('turn-out', 0, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
  assert.deepEqual(turnPose('turn-out', 180, TURN, E), { x: -54, y: 22, rz: -6, opacity: 0 })
  assert.deepEqual(turnPose('unturn-out', 0, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
  assert.deepEqual(turnPose('unturn-out', 200, TURN, E), { x: 7, y: 10, rz: 2.2, opacity: 1 })
  assert.deepEqual(turnPose('unturn-in', 0, TURN, E), { x: -54, y: 22, rz: -6, opacity: 0 })
  assert.deepEqual(turnPose('unturn-in', 240, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
})

test('a pick lands only past halfway', () => {
  const L = { turn: 120, draw: 385 }
  assert.equal(takesPick('turn', 119, L), false)
  assert.equal(takesPick('turn', 120, L), true)
  assert.equal(takesPick('unturn', 119, L), false)
  assert.equal(takesPick('unturn', 120, L), true)
  assert.equal(takesPick('deck', 384, L), false)
  assert.equal(takesPick('deck', 385, L), true)
  assert.equal(takesPick('draw', 384, L), false)
  assert.equal(takesPick('draw', 385, L), true)
  assert.equal(takesPick('unthrow', 384, L), false)
  assert.equal(takesPick('unthrow', 385, L), true)
  assert.equal(takesPick('pan', 0, L), true)
  assert.equal(takesPick('throw', 0, L), true)
})

test('the turn is the clip length §6.2 budgets', () => {
  const MS = { throwMs: 380, drawAt: 160, drawTotal: 450, undrawMs: 350, panMs: 400, nightMs: 600 }
  assert.equal(transitionMs('turn', { ...MS, turnMs: 240, unturnMs: 240 }), 240)
  assert.equal(transitionMs('unturn', { ...MS, turnMs: 240, unturnMs: 240 }), 240)
})
