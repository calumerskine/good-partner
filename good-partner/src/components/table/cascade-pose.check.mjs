// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/cascade-pose.check.mjs
// The day's cascade as a function of its clock (`celebrate-action`): the tile
// releases from its press, the plaque lands in the footprint, every chip is in
// the air only for its flight and arrives on its counter, the counters roll
// once, the camera leans and comes back, and every figure has left the table
// by the end.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BURST,
  burstAt,
  burstPieces,
  chipAt,
  counterAt,
  footprintAt,
  leanAt,
  pillAt,
  plaqueAt,
  seeded,
  shockAt,
  tileScaleAt,
} from './cascade-pose.ts'

const shape = {
  press: 0.86,
  shock: { ms: 460, to: 2.6, alpha: 0.75 },
  plaqueAt: 100,
  plaqueFrom: 0.16,
  plaqueTurn: -9,
  footprintOut: { at: 100, ms: 160 },
  chips: { arrive: [560, 650, 740], flight: 330, apart: 34, perGroup: 4 },
  roll: 220,
  counterPop: 1.24,
  newPop: 0.5,
  promptAt: 630,
  pills: { at: 650, apart: 70, rise: 52, turn: [-9, 4, 8], from: 0.8 },
  lean: { in: 320, outAt: 520, out: 580 },
  end: 1600,
}
const curves = { out: [0.33, 1, 0.68, 1], in: [0.32, 0, 0.67, 0], inOut: [0.37, 0, 0.63, 1] }
const pop = { damping: 16, stiffness: 340, mass: 1 }
const bounce = { damping: 16, stiffness: 200, mass: 1 }
const card = { damping: 18, stiffness: 170, mass: 1 }
const near = (a, b, eps = 1e-3) => Math.abs(a - b) <= eps

test('the tile is pressed in at T0 and released by the end', () => {
  assert.equal(tileScaleAt(0, shape, pop), 0.86)
  assert.ok(near(tileScaleAt(1240, shape, pop), 1))
  assert.equal(shockAt(0, shape, curves).opacity, 0)
  assert.ok(shockAt(100, shape, curves).opacity > 0)
  assert.equal(shockAt(460, shape, curves).opacity, 0)
})

test('the plaque starts small on the tile and lands in place', () => {
  const from = { x: 20, y: -180 }
  const start = plaqueAt(50, shape, bounce, from)
  assert.equal(start.opacity, 0)
  assert.deepEqual([start.x, start.y], [20, -180])
  const end = plaqueAt(1240, shape, bounce, from)
  assert.ok(near(end.x, 0, 0.5) && near(end.y, 0, 0.5) && near(end.scale, 1, 0.01))
  assert.equal(end.opacity, 1)
  assert.equal(footprintAt(0, shape), 1)
  assert.equal(footprintAt(260, shape), 0)
})

test('a chip is in the air only for its flight and lands on its counter', () => {
  const from = { x: 200, y: 140 }
  const to = { x: 60, y: 520 }
  // Chip 0 of the first group leaves first: 560 - 330 - 3 × 34.
  assert.equal(chipAt(127, 0, 560, from, to, shape, curves).opacity, 0)
  assert.ok(chipAt(200, 0, 560, from, to, shape, curves).opacity > 0)
  // The last chip of the group arrives exactly at the group's time.
  const late = chipAt(559, 3, 560, from, to, shape, curves)
  assert.ok(near(late.x, to.x, 2) && near(late.y, to.y, 2))
  assert.equal(chipAt(561, 3, 560, from, to, shape, curves).opacity, 0)
})

test('a counter rolls once its chips land, and pops back to its size', () => {
  assert.deepEqual(counterAt(500, 560, shape, curves, pop), { u: 0, scale: 1, opacity: 1 })
  const mid = counterAt(600, 560, shape, curves, pop)
  assert.ok(mid.u > 0 && mid.u < 1 && mid.scale > 1)
  const end = counterAt(1240, 560, shape, curves, pop)
  assert.equal(end.u, 1)
  assert.ok(near(end.scale, 1, 0.01))
  // A streak's first day brings the piece in from nothing.
  assert.equal(counterAt(600, 650, shape, curves, pop, true).opacity, 0)
  assert.equal(counterAt(1240, 650, shape, curves, pop, true).opacity, 1)
})

test('the pills are dealt in order and at rest by the end', () => {
  assert.equal(pillAt(650, 0, shape, card).opacity, 0)
  assert.ok(pillAt(700, 0, shape, card).opacity > 0)
  assert.equal(pillAt(700, 1, shape, card).opacity, 0)
  const end = pillAt(shape.end, 2, shape, card)
  assert.ok(near(end.y, 0, 1) && near(end.rotate, 0, 0.2))
})

test('the camera leans toward the track and comes back', () => {
  assert.equal(leanAt(0, 1.045, shape, curves), 1)
  assert.ok(near(leanAt(400, 1.045, shape, curves), 1.045))
  assert.ok(near(leanAt(1100, 1.045, shape, curves), 1, 1e-9))
})

test('every dimension has a vocabulary, and every figure is gone by the end', () => {
  const ids = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
  assert.deepEqual(ids.map((id) => BURST[id]), ['rings', 'fan', 'shoot', 'heavy', 'spiral', 'rows'])
  for (const id of ids) {
    const kind = BURST[id]
    const pieces = burstPieces(kind, id.length * 977 + 13)
    assert.ok(pieces.length >= 12, `${kind} throws a handful`)
    assert.ok(pieces.some((p) => burstAt(kind, p, 200, curves).opacity > 0), `${kind} shows`)
    for (const p of pieces) assert.equal(burstAt(kind, p, shape.end, curves).opacity, 0)
  }
})

test('the seeded generator repeats', () => {
  const a = seeded(42)
  const b = seeded(42)
  assert.deepEqual([a(), a(), a()], [b(), b(), b()])
})
