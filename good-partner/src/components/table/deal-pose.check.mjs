// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/deal-pose.check.mjs
// The daily deal as a function of its clock (`deal-in`, `dealClip` in
// effects-table.js): it starts as the deck's top card, face down; it is face up
// by 60% of the flight; it lands exactly on its slot; and it is at rest when
// the settle is over. The springs and the tiles' hop are the reference's maths.
import assert from 'node:assert/strict'
import test from 'node:test'
import { bezierAt, dealContact, dealPose, hopAt, jolt, springAt } from './deal-pose.ts'

const shape = {
  wind: 90, flight: 340, arc: 26, sway: 2, tilt: 8, lift: 0.04, flipBy: 0.6,
  squash: 0.012, press: 1.5, rock: 0.4, settle: 520,
}
const springs = {
  thud: { damping: 13, stiffness: 520, mass: 1 },
  wobble: { damping: 9, stiffness: 230, mass: 1 },
}
const curves = { out: [0.33, 1, 0.68, 1], inOut: [0.37, 0, 0.63, 1], flight: [0.3, 0.55, 0.25, 1] }
const from = { dx: 120, dy: -420, sx: 0.43, sy: 0.63 }
const pose = (t) => dealPose(t, shape, springs, curves, from)
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps

test('a spring starts at 0 and settles at 1', () => {
  assert.equal(springAt(springs.thud, 0), 0)
  assert.ok(near(springAt(springs.thud, 3000), 1, 1e-4))
  // `thud` is underdamped: it overshoots before it settles.
  const peak = Math.max(...Array.from({ length: 300 }, (_, i) => springAt(springs.thud, i)))
  assert.ok(peak > 1)
})

test('a critically damped spring never overshoots', () => {
  const c = { damping: 2 * Math.sqrt(200), stiffness: 200, mass: 1 }
  const vals = Array.from({ length: 2000 }, (_, i) => springAt(c, i))
  assert.ok(Math.max(...vals) <= 1 + 1e-9)
  assert.ok(near(vals[1999], 1, 1e-3))
})

test('a bezier runs 0 to 1 and matches its ends', () => {
  assert.equal(bezierAt(curves.out, 0), 0)
  assert.equal(bezierAt(curves.out, 1), 1)
  assert.ok(bezierAt(curves.out, 0.5) > 0.5) // an ease-out is ahead at half time
  assert.ok(near(bezierAt([0.37, 0, 0.63, 1], 0.5), 0.5, 1e-3)) // symmetric in-out
})

test('the deal starts as the deck card, face down', () => {
  const p = pose(0)
  assert.equal(p.x, from.dx)
  assert.equal(p.y, from.dy)
  assert.equal(p.ry, 180)
  assert.equal(p.rz, 9)
  assert.ok(near(p.sx, from.sx) && near(p.sy, from.sy))
  assert.equal(p.lift, 0)
})

test('the card is face up by flipBy of the flight', () => {
  assert.equal(pose(shape.wind).ry, 180)
  assert.ok(near(pose(shape.wind + shape.flight * shape.flipBy).ry, 0))
  assert.ok(pose(shape.wind + shape.flight * 0.3).ry < 180)
})

test('the card rides an arc and lands on its slot', () => {
  const mid = pose(shape.wind + shape.flight / 2)
  const straight = from.dy - 9 + (0 - (from.dy - 9)) * bezierAt(curves.flight, 0.5)
  assert.ok(mid.y < straight) // above the straight line between deck and slot
  assert.ok(mid.lift > 0.9)
  const tc = dealContact(shape)
  assert.equal(tc, 430)
  const last = pose(tc - 1e-9)
  assert.ok(near(last.x, 0, 1e-3) && near(last.y, 0, 1e-3))
  assert.ok(near(last.sx, 1, 1e-3) && near(last.sy, 1, 1e-3))
})

test('contact dips and squashes, then the settle comes to rest', () => {
  const c = pose(dealContact(shape))
  assert.equal(c.y, shape.press)
  assert.ok(c.sx > 1 && c.sy < 1)
  assert.equal(c.ry, 0)
  const end = pose(dealContact(shape) + shape.settle)
  assert.ok(Math.abs(end.y) < 0.1)
  assert.ok(Math.abs(end.rz) < 0.1)
  assert.ok(near(end.sx, 1, 1e-3) && near(end.sy, 1, 1e-3))
})

test('a jolt is still before it starts and dies away', () => {
  assert.equal(jolt(0, 3), 0)
  assert.equal(jolt(-10, 3), 0)
  assert.ok(Math.abs(jolt(1000, 3)) < 1e-3)
})

test('the tiles hop nearest first', () => {
  const hop = { nudge: 1.5, lag: 26, lagPer: 60, tau: 80, period: 34, ms: 330 }
  // At contact the tile under the card has started and one 120 px away has not.
  const near0 = hopAt(500, 500 - 1, 0, hop)
  const far = hopAt(500, 500 + 40, 120, hop)
  assert.equal(far, 0)
  assert.notEqual(near0 + hopAt(520, 500, 0, hop), 0)
  // Past its length a hop is over.
  assert.equal(hopAt(2000, 500, 0, hop), 0)
})
