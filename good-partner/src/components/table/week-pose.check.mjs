// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/week-pose.check.mjs
// `celebrate-week` as pure maths (`DEFS["celebrate-week"]` in effects-table.js):
// every piece is a function of the clip's clock, so the start hides what has
// not arrived, the end is the at-rest board (Task 18's WeekEnd), and a skip to
// the end lands exactly there.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  badgeAt,
  doorAngleAt,
  doorsAt,
  figureAt,
  fileAt,
  ringAt,
  riseAt,
  slabAt,
  sweepAt,
  tileAt,
  tileDropAt,
  weekCues,
} from './week-pose.ts'

const S = {
  rise: 600, open: 840, pop: 930, sweep: 1160, file: 1300, badge: 1800, end: 2250,
  from: 0.28, bob: 0.05, bobAt: 120, bobMs: 140, doorsOut: { at: 280, ms: 140 }, door: 114,
  tileFrom: 0.8, tileAt: 20, slab: { ms: 340, y: 14 }, ring: { ms: 400, from: 0.7, to: 1.35, alpha: 0.9 },
  figures: { at: 20, apart: 40, from: 88, fade: 70 },
  sweeps: { apart: 30, ms: 760, less: 60, last: 460, from: -2.6, to: 5.6 },
  files: { apart: 90, rise: 6, from: 0.55 },
  text: { title: 60, line: 140, ms: 250, rise: 12 },
}
const bounce = { damping: 16, stiffness: 200, mass: 1 }
const hinge = { damping: 17, stiffness: 150, mass: 1 }
const stand = { damping: 15, stiffness: 190, mass: 1 }
const pop = { damping: 16, stiffness: 340, mass: 1 }
const curves = { out: [0.33, 1, 0.68, 1], in: [0.32, 0, 0.67, 0], inOut: [0.37, 0, 0.63, 1] }
const near = (a, b, eps = 0.02) => Math.abs(a - b) <= eps

test('before the page rises nothing of it is on the table', () => {
  assert.equal(doorsAt(0, S, bounce, { dx: 40, dy: 300 }).opacity, 0)
  assert.equal(tileAt(0, S, bounce).opacity, 0)
  assert.equal(figureAt(0, 0, S, stand).opacity, 0)
  assert.equal(badgeAt(0, S, bounce), 0)
  assert.equal(riseAt(0, S.pop + S.text.title, S, curves).opacity, 0)
})

test('the closed page starts on the week row, small, and rises to the tile', () => {
  const from = { dx: 40, dy: 300 }
  const start = doorsAt(S.rise + 1, S, bounce, from)
  assert.ok(near(start.x, 40, 1) && near(start.y, 300, 1))
  assert.ok(near(start.scale, S.from, 0.05))
  const open = doorsAt(S.open, S, bounce, from)
  // `spring-bounce` overshoots about 10% here: past the tile, then back.
  assert.ok(Math.abs(open.x) < 6 && Math.abs(open.y) < 40, `rose: ${open.x}, ${open.y}`)
})

test('the doors hinge out from shut and are gone once open', () => {
  assert.equal(doorAngleAt(S.open, S, hinge), 0)
  assert.ok(doorAngleAt(S.open + 360, S, hinge) > 90)
  assert.equal(doorsAt(S.open + 280 + 140, S, bounce, { dx: 0, dy: 0 }).opacity, 0)
})

test('the lead tile pops at its slab and the ring spreads once', () => {
  assert.equal(tileAt(S.open + 19, S, bounce).opacity, 0)
  assert.equal(tileAt(S.open + 20, S, bounce).opacity, 1)
  assert.ok(near(tileAt(S.pop, S, bounce).scale, 0.8))
  assert.ok(slabAt(S.pop + 170, S).y > 13)
  assert.equal(slabAt(S.pop + 340, S).opacity, 0)
  assert.equal(ringAt(S.pop - 1, S, curves).opacity, 0)
  assert.ok(ringAt(S.pop + 1, S, curves).opacity > 0.8)
  assert.equal(ringAt(S.pop + 400, S, curves).opacity, 0)
})

test('the figures stand up back to front, 40 ms apart', () => {
  const at = (i) => S.open + S.figures.at + S.figures.apart * i
  assert.equal(figureAt(at(3) - 1, 3, S, stand).opacity, 0)
  assert.ok(near(figureAt(at(3), 3, S, stand).rotateX, 88, 0.5))
  assert.ok(figureAt(at(3) + 70, 3, S, stand).opacity === 1)
  assert.ok(figureAt(at(0) + 200, 0, S, stand).rotateX < figureAt(at(6) + 100, 6, S, stand).rotateX)
})

test('one sweep crosses each layer, the tile last and fastest', () => {
  assert.ok(near(sweepAt(S.sweep, 0, 8, S, curves), S.sweeps.from, 1e-9))
  assert.ok(near(sweepAt(S.sweep + 760, 0, 8, S, curves), S.sweeps.to, 1e-9))
  // the tile is the last layer: it starts 7 × 30 ms later and runs 460
  assert.ok(near(sweepAt(S.sweep + 210 + 460, 7, 8, S, curves), S.sweeps.to, 1e-9))
  assert.ok(sweepAt(S.sweep + 210 + 230, 7, 8, S, curves) < S.sweeps.to)
})

test("the week's five tiles are filed 90 ms apart, each on its tick", () => {
  assert.equal(fileAt(S.file - 1, 0, S, pop).filed, false)
  assert.equal(fileAt(S.file, 0, S, pop).filed, true)
  assert.equal(fileAt(S.file + 4 * 90 - 1, 4, S, pop).filed, false)
  assert.deepEqual(
    weekCues(S).map((c) => [c.at, c.id]),
    [[930, 'success'], [1300, 'tick0'], [1390, 'tick1'], [1480, 'tick2'], [1570, 'tick3'], [1660, 'tick4']],
  )
})

test('at the end every piece is at rest: the WeekEnd frame', () => {
  const t = S.end
  assert.equal(doorsAt(t, S, bounce, { dx: 40, dy: 300 }).opacity, 0)
  const tile = tileAt(t, S, bounce)
  assert.ok(tile.opacity === 1 && near(tile.scale, 1))
  for (let i = 0; i < 7; i++) {
    const f = figureAt(t, i, S, stand)
    assert.ok(f.opacity === 1 && Math.abs(f.rotateX) < 2 && Math.abs(f.dx) < 0.3, `figure ${i}`)
  }
  for (let i = 0; i < 5; i++) {
    const f = fileAt(t, i, S, pop)
    assert.ok(f.filed && near(f.scale, 1) && Math.abs(f.y) < 0.1, `tile ${i}`)
  }
  // the badge dropped 450 ms before the end: within its last few percent
  assert.ok(near(badgeAt(t, S, bounce), 1, 0.05))
  assert.equal(riseAt(t, S.pop + S.text.line, S, curves).opacity, 1)
  assert.equal(slabAt(t, S).opacity, 0)
  assert.equal(ringAt(t, S, curves).opacity, 0)
})

test('the flat fallback drops the tile into the same rest state', () => {
  assert.equal(tileDropAt(S.pop - 1, S, bounce).opacity, 0)
  const end = tileDropAt(S.end, S, bounce)
  assert.ok(end.opacity === 1 && near(end.scale, 1))
})
