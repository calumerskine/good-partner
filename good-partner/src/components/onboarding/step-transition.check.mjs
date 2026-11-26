// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs
// Which move the onboarding table plays between two steps (`table-flow`), and
// the throw's and the pan's poses. A wrong answer here is a card thrown off a
// screen that is not a card, or a welcome that never goes back to night.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  layerMoves,
  panOffset,
  peekPose,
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

test('the tuck: card 1 dips to the tuck pose, its face gone by 120, itself gone by 170', () => {
  assert.deepEqual(turnPose('turn-out', 0, TURN, E), { x: 0, y: 0, rz: 0, scale: 1, opacity: 1, face: 1 })
  const down = turnPose('turn-out', 120, TURN, E)
  assert.deepEqual([down.x, down.y, down.rz, down.scale, down.face, down.opacity], [12, 40, 2.8, 0.97, 0, 1])
  assert.equal(turnPose('turn-out', 170, TURN, E).opacity, 0)
  // Its face fades between 30 and 120, not before.
  assert.equal(turnPose('turn-out', 30, TURN, E).face, 1)
})

test('card 2 comes forward from the peek in 240 and goes back to it in 200', () => {
  assert.deepEqual(turnPose('turn-in', 0, TURN, E), { x: 7, y: 10, rz: 2.2, scale: 1, opacity: 1, face: 1 })
  assert.deepEqual(turnPose('turn-in', 240, TURN, E), { x: 0, y: 0, rz: 0, scale: 1, opacity: 1, face: 1 })
  assert.deepEqual(turnPose('unturn-out', 200, TURN, E), { x: 7, y: 10, rz: 2.2, scale: 1, opacity: 1, face: 1 })
})

test('the untuck: card 1 hidden while the peek dips, blank at the tuck by 140, flat with its face by 250', () => {
  assert.equal(turnPose('unturn-in', 0, TURN, E).opacity, 0)
  assert.equal(turnPose('unturn-in', 100, TURN, E).opacity, 0)
  const swapped = turnPose('unturn-in', 140, TURN, E)
  assert.deepEqual([swapped.x, swapped.y, swapped.opacity, swapped.face], [12, 40, 1, 0])
  assert.deepEqual(turnPose('unturn-in', 250, TURN, E), { x: 0, y: 0, rz: 0, scale: 1, opacity: 1, face: 1 })
})

test('the card behind card 2: hidden until the swap, then from the tuck pose to the peek', () => {
  assert.equal(peekPose('rest', 0, TURN, E), null)
  assert.equal(peekPose('turn-in', 100, TURN, E).opacity, 0)
  assert.equal(peekPose('turn-in', 170, TURN, E).opacity, 1)
  // On the table (its frame plus card 2's): at the tuck pose at the swap, at the peek by 300.
  const at = (t) => {
    const p = peekPose('turn-in', t, TURN, E)
    const c = turnPose('turn-in', t, TURN, E)
    return { x: p.x + c.x, y: p.y + c.y, scale: p.scale }
  }
  const s = at(120)
  assert.ok(Math.abs(s.x - 12) < 1e-9 && Math.abs(s.y - 40) < 1e-9 && s.scale === 0.97)
  const e = at(300)
  assert.ok(Math.abs(e.x - 7) < 1e-9 && Math.abs(e.y - 10) < 1e-9 && e.scale === 1)
  // Back: from the peek to the tuck, gone by 140.
  assert.equal(peekPose('unturn-out', 0, TURN, E).opacity, 1)
  assert.equal(peekPose('unturn-out', 140, TURN, E).opacity, 0)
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

test('clip lengths: the tuck 300, the untuck 250, Rise 340 forward and 240 back', () => {
  const MS = {
    throwMs: 380, drawAt: 160, drawTotal: 450, undrawMs: 350, panMs: 400, nightMs: 600,
    turnMs: 300, unturnMs: 250, riseMs: 340, liftMs: 160, sinkMs: 200, unliftMs: 240,
  }
  assert.equal(transitionMs('turn', MS), 300)
  assert.equal(transitionMs('unturn', MS), 250)
  assert.equal(transitionMs('rise', MS), 340)
  assert.equal(transitionMs('sink', MS), 240)
  assert.equal(transitionMs('rise-in', MS), 340)
  assert.equal(transitionMs('sink-out', MS), 200)
  assert.equal(transitionMs('lift-out', MS), 160)
  assert.equal(transitionMs('unlift-in', MS), 240)
  // The tuck's budget is its own shape's.
  assert.equal(TURN.down + TURN.settle, 300)
  assert.equal(TURN.back.down + TURN.back.swap + TURN.back.up, 250)
})
