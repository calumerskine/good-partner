// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs
// Which move the onboarding table plays between two steps (`table-flow`), and
// the throw's and the pan's poses. A wrong answer here is a card thrown off a
// screen that is not a card, or a welcome that never goes back to night.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  layerMoves,
  panOffset,
  risePose,
  takesPick,
  throwPose,
  transitionFor,
  transitionMs,
  turnPose,
} from './step-transition.ts'
import { RISE, TURN } from '../../constants/motion-rounds.ts'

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

test('question to question rises, and back it sinks: no deck before the program', () => {
  assert.equal(transitionFor(q, q, 'forward'), 'rise')
  assert.equal(transitionFor(q, q, 'back'), 'sink')
})

test('the scores rise like any card; back they sink', () => {
  assert.equal(transitionFor(q, scores, 'forward'), 'rise')
  assert.equal(transitionFor(scores, q, 'back'), 'sink')
})

test('the preamble to the first question: it rises in; back it sinks out', () => {
  assert.equal(transitionFor(preamble, q, 'forward'), 'rise-in')
  assert.equal(transitionFor(q, preamble, 'back'), 'sink-out')
})

test('a card to a screen that is not one lifts out; back it comes down again', () => {
  assert.equal(transitionFor(q, overview, 'forward'), 'lift-out')
  assert.equal(transitionFor(overview, q, 'back'), 'unlift-in')
})

test('reading steps pan across the table', () => {
  assert.equal(transitionFor(scores, program, 'forward'), 'pan')
  assert.equal(transitionFor(program, scores, 'back'), 'pan')
  assert.equal(transitionFor(overview, bridge, 'forward'), 'pan')
})

test('each layer knows its part in Rise', () => {
  assert.deepEqual(layerMoves('rise', 'forward'), { out: 'lift', in: 'rise' })
  assert.deepEqual(layerMoves('sink', 'back'), { out: 'sink', in: 'unlift' })
  assert.deepEqual(layerMoves('rise-in', 'forward'), { out: 'fade', in: 'rise' })
  assert.deepEqual(layerMoves('sink-out', 'back'), { out: 'sink', in: 'rest' })
  assert.deepEqual(layerMoves('lift-out', 'forward'), { out: 'lift', in: 'rest' })
  assert.deepEqual(layerMoves('unlift-in', 'back'), { out: 'fade', in: 'unlift' })
})

test('each layer knows its part in the deck (the check-in), by direction', () => {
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

test('across rounds it rises (and sinks back)', () => {
  assert.equal(transitionFor(r(2, 1), r(3, 0), 'forward'), 'rise')
  assert.equal(transitionFor(r(3, 0), r(2, 1), 'back'), 'sink')
})

test('layer moves for the turn', () => {
  assert.deepEqual(layerMoves('turn', 'forward'), { out: 'turn-out', in: 'turn-in' })
  assert.deepEqual(layerMoves('unturn', 'back'), { out: 'unturn-out', in: 'unturn-in' })
})

const E = { in: [0.42, 0, 1, 1], out: [0, 0, 0.58, 1], inOut: [0.42, 0, 0.58, 1] }
const R = { ...RISE, rise: { ...RISE.rise } }

const W = 390

test('the slide: card 1 leaves one screen to the left in 220, turned -4 by the end', () => {
  assert.deepEqual(turnPose('turn-out', 0, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('turn-out', 220, TURN, E, W), { x: -390, y: 0, rz: -4 })
  const mid = turnPose('turn-out', 110, TURN, E, W)
  assert.ok(mid.x < 0 && mid.x > -390, 'on its way, never past either end')
})

test('card 2 comes forward from the peek in 240 and goes back to it in 200', () => {
  assert.deepEqual(turnPose('turn-in', 0, TURN, E, W), { x: 7, y: 10, rz: 2.2 })
  assert.deepEqual(turnPose('turn-in', 240, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('unturn-out', 0, TURN, E, W), { x: 0, y: 0, rz: 0 })
  assert.deepEqual(turnPose('unturn-out', 200, TURN, E, W), { x: 7, y: 10, rz: 2.2 })
})

test('back: card 1 comes in from one screen to the left in 240', () => {
  assert.deepEqual(turnPose('unturn-in', 0, TURN, E, W), { x: -390, y: 0, rz: -4 })
  assert.deepEqual(turnPose('unturn-in', 240, TURN, E, W), { x: 0, y: 0, rz: 0 })
})

test('the slide moves one way only: no card reverses mid-move', () => {
  for (const move of ['turn-out', 'unturn-in']) {
    let last = turnPose(move, 0, TURN, E, W).x
    for (let t = 10; t <= 240; t += 10) {
      const x = turnPose(move, t, TURN, E, W).x
      assert.ok(move === 'turn-out' ? x <= last : x >= last, `${move} at ${t}`)
      last = x
    }
  }
})

test('rise: from 56 low, opaque by 35% of the way, flat and in place by 340', () => {
  assert.deepEqual(risePose('rise', 0, R, E), { y: 56, rz: 1.2, scale: 1, opacity: 0 })
  assert.equal(risePose('rise', 60, R, E).opacity, 0)
  assert.equal(risePose('rise', 60 + 98, R, E).opacity, 1)
  assert.deepEqual(risePose('rise', 340, R, E), { y: 0, rz: 0, scale: 1, opacity: 1 })
  // No overshoot: it never passes its place.
  for (let t = 0; t <= 400; t += 5) assert.ok(risePose('rise', t, R, E).y >= 0)
})

test('lift, sink and unlift start and end where the lab puts them', () => {
  assert.deepEqual(risePose('lift', 0, R, E), { y: 0, rz: 0, scale: 1, opacity: 1 })
  assert.deepEqual(risePose('lift', 160, R, E), { y: -26, rz: 0, scale: 0.97, opacity: 0 })
  assert.deepEqual(risePose('sink', 200, R, E), { y: 40, rz: 0, scale: 1, opacity: 0 })
  assert.deepEqual(risePose('unlift', 0, R, E), { y: -26, rz: 0, scale: 1, opacity: 0 })
  assert.deepEqual(risePose('unlift', 240, R, E), { y: 0, rz: 0, scale: 1, opacity: 1 })
})

test('a pick lands only past halfway', () => {
  const L = { turn: 120, draw: 385, rise: 200 }
  assert.equal(takesPick('rise', 199, L), false)
  assert.equal(takesPick('rise', 200, L), true)
  assert.equal(takesPick('rise-in', 200, L), true)
  assert.equal(takesPick('sink', 119, L), false)
  assert.equal(takesPick('unlift-in', 120, L), true)
  assert.equal(takesPick('lift-out', 0, L), true)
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

test('clip lengths: the slide 240, the slide back 240, Rise 340 forward and 240 back', () => {
  const MS = {
    throwMs: 380, drawAt: 160, drawTotal: 450, undrawMs: 350, panMs: 400, nightMs: 600,
    turnMs: 240, unturnMs: 240, riseMs: 340, liftMs: 160, sinkMs: 200, unliftMs: 240,
  }
  assert.equal(transitionMs('turn', MS), 240)
  assert.equal(transitionMs('unturn', MS), 240)
  assert.equal(transitionMs('rise', MS), 340)
  assert.equal(transitionMs('sink', MS), 240)
  assert.equal(transitionMs('rise-in', MS), 340)
  assert.equal(transitionMs('sink-out', MS), 200)
  assert.equal(transitionMs('lift-out', MS), 160)
  assert.equal(transitionMs('unlift-in', MS), 240)
  // The slide's budget is its own shape's: the longer of card 1's and card 2's.
  assert.equal(Math.max(TURN.out.ms, TURN.inMs), 240)
  assert.equal(Math.max(TURN.backOutMs, TURN.back.ms), 240)
})
