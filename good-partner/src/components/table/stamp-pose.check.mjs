// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/stamp-pose.check.mjs
// The commit as a function of its clock (`mark-done-commit`, `stampClip` in
// effects-table.js): at rest before the press, lifted then slammed, mint and
// waiting at the gate, and exactly on today's tile, at its size, when it lands.
import assert from 'node:assert/strict'
import test from 'node:test'
import { stampDip, stampPose, stampTimes } from './stamp-pose.ts'

const shape = {
  lift: { ms: 110, y: 12, scale: 0.04 },
  slam: { ms: 60, y: 16, scale: 0.075 },
  thudY: 3,
  mint: { ms: 110 },
  checkAt: 200,
  ink: { ms: 340, grow: 0.09, alpha: 0.9 },
  dip: { px: 3, tau: 80, period: 40 },
  waitAt: 520,
  toss: { ms: 310, arc: 70, rx: 38 },
  footprint: 120,
  shadow: { rest: 0.18, peak: 0.07, liftAtPress: 0.35 },
}
const springs = {
  thud: { damping: 13, stiffness: 520, mass: 1 },
  pop: { damping: 16, stiffness: 340, mass: 1 },
}
const curves = { out: [0.33, 1, 0.68, 1], in: [0.32, 0, 0.67, 0], inOut: [0.37, 0, 0.63, 1] }
const geom = { dx: -40, dy: -260, sx: 0.18, sy: 0.17 }
const pose = (t) => stampPose(t, shape, springs, curves, geom)
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps

test('the beats: contact after lift and slam, the landing a toss after the gate', () => {
  assert.deepEqual(stampTimes(shape), { contact: 170, wait: 520, land: 830 })
})

test('before the press the card is at rest, plain, on the table', () => {
  const p = pose(0)
  assert.ok(near(p.x, 0))
  assert.ok(near(p.y, 0))
  assert.ok(near(p.sx, 1))
  assert.equal(p.mint, 0)
  assert.equal(p.inkOpacity, 0)
  assert.equal(p.opacity, 1)
})

test('the press frame lifts it: up and a little larger', () => {
  const p = pose(110)
  assert.ok(near(p.y, -12))
  assert.ok(near(p.sx, 1.04))
})

test('at the gate it is pressed into the table, mint, the ink ring gone', () => {
  const p = pose(520)
  assert.equal(p.mint, 1)
  assert.ok(near(p.sx, 1 + 0.04 - 0.075))
  assert.ok(p.y > 0, 'pressed down')
  assert.ok(near(p.x, 0))
  assert.ok(p.inkOpacity < 0.01)
  assert.equal(p.footprint, 0)
})

test('it lands exactly on the tile, at the tile size, and is gone', () => {
  const p = pose(830)
  assert.ok(near(p.x, geom.dx))
  assert.ok(near(p.sx, geom.sx))
  assert.ok(near(p.sy, geom.sy))
  assert.ok(near(p.rx, 0, 1e-9))
  assert.equal(p.opacity, 0)
  assert.equal(p.footprint, 1)
  // dy lands too, less the lift's 12px and plus the slam's 16 (as the
  // reference): the arc is spent.
  assert.ok(near(p.y, geom.dy + 4, 1e-6))
})

test('the toss goes up through its arc, highest in the middle', () => {
  const mid = pose(520 + 155)
  assert.ok(mid.air > 0.95)
  assert.ok(mid.rx > 30)
})

test('the table dips down after contact and settles', () => {
  assert.equal(stampDip(170, shape), 0)
  assert.ok(stampDip(230, shape) > 0, 'down first')
  assert.ok(Math.abs(stampDip(830, shape)) < 0.01)
})
