// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/program-pose.check.mjs
// `celebrate-program` on one clock: it starts on the board as it was, ends on
// Task 18's rest state (the book open on its last spread, the emblem and the
// faces standing, the board laid out, no confetti), and its cues give one
// tick per row and the two heavies of one peak.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  bookAt,
  captionAt,
  captionWeek,
  confettiAt,
  ctaAt,
  emblemAt,
  faceAt,
  gatherAt,
  leafAt,
  programCues,
  textAt,
} from './program-pose.ts'
import { skipCues } from '../stage/clip.ts'

const S = {
  night: { at: 260, ms: 440 },
  rise: 900,
  open: 1680,
  coverMs: 300,
  turns: [1820, 1950, 2080, 2210],
  turnMs: 240,
  fin: 2460,
  book: { y: 90, from: 0.6, slide: 75, slideMs: 300, baseAt: 150 },
  gather: { at: 1000, row: 90, col: 14, ms: 360, arc: 40, tilt: 9, to: 0.32, swell: 0.12, fadeFrom: 0.85 },
  ticks: { at: 1360, apart: 90 },
  caption: { inAt: 150, inMs: 200, outAt: 40, outMs: 150 },
  emblem: { from: 86, fade: 8 },
  faces: { at: 60, apart: 40, from: 88, fade: 70 },
  heavy: [80, 220],
  text: { title: 140, line: 220, ms: 250, rise: 12 },
  lay: { at: 340, row: 80, from: 82, fade: 6 },
  cta: 440,
  confetti: { count: 54, at: 60, groups: 9, apart: 60, ms: 2400, from: -60, fall: 1.04, spin: 540, fadeIn: 0.08, fadeOut: 0.8 },
  end: 5400,
  style: 'book',
}
const bounce = { damping: 16, stiffness: 200, mass: 1 }
const pop = { damping: 16, stiffness: 340, mass: 1 }
const stand = { damping: 15, stiffness: 190, mass: 1 }
const inOut = [0.37, 0, 0.63, 1]
const out = [0.33, 1, 0.68, 1]
const fall = [0.2, 0.6, 0.4, 1]
const near = (a, b, eps = 0.5) => assert.ok(Math.abs(a - b) <= eps, `${a} is not near ${b}`)

test('at the start the board is as it was and the book is not there', () => {
  assert.equal(bookAt(0, S, bounce, inOut).opacity, 0)
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(gatherAt(0, i, { dx: 40, dy: -300 }, S, pop, inOut), { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, rotateX: 0 })
  }
  assert.equal(emblemAt(0, S, stand).opacity, 0)
  assert.equal(ctaAt(0, S, out).opacity, 0)
})

test('a tile flies into the spine and is gone as it lands', () => {
  const from = { dx: 40, dy: -300 }
  const landed = gatherAt(1000 + 360, 0, from, S, pop, inOut)
  assert.equal(landed.opacity, 0)
  near(landed.x, 40, 1e-6)
  near(landed.y, -300, 1e-6)
  // Mid-flight it is above the straight line (the arc) and turned by its column.
  const mid = gatherAt(1000 + 4 * 14 + 180, 4, from, S, pop, inOut)
  assert.ok(mid.y < from.dy * 0.5)
  assert.ok(mid.rotate > 0)
})

test('rows lift in order, ninety ms apart', () => {
  const lifted = (t, i) => gatherAt(t, i, { dx: 0, dy: -100 }, S, pop, inOut).y !== 0
  assert.equal(lifted(1010, 0), true)
  assert.equal(lifted(1010, 5), false)
  assert.equal(lifted(1100, 5), true)
})

test('the cover opens first, then a page a week, each to 180', () => {
  assert.equal(leafAt(S.open, 0, S, inOut), 0)
  assert.equal(leafAt(S.open + 300, 0, S, inOut), 180)
  assert.equal(leafAt(S.turns[0], 1, S, inOut), 0)
  assert.equal(leafAt(S.turns[3] + 240, 4, S, inOut), 180)
})

test('the caption counts the weeks and is gone before the last spread', () => {
  assert.equal(captionWeek(S.open, S), 1)
  assert.equal(captionWeek(S.turns[0] + 120, S), 2)
  assert.equal(captionWeek(S.turns[2] + 120, S), 4)
  assert.equal(captionAt(S.open, S), 0)
  assert.equal(captionAt(S.fin + 200, S), 0)
})

test('the end state is the rest state', () => {
  const t = S.end
  const book = bookAt(t, S, bounce, inOut)
  assert.equal(book.opacity, 1)
  assert.equal(book.base, 1)
  near(book.x, 0, 1e-6)
  near(book.y, 0)
  near(book.scale, 1, 0.01)
  for (let k = 0; k < 5; k++) assert.equal(leafAt(t, k, S, inOut), 180)
  const em = emblemAt(t, S, stand)
  assert.equal(em.opacity, 1)
  near(em.rotateX, 0)
  for (let i = 0; i < 6; i++) {
    const f = faceAt(t, i, S, stand)
    assert.equal(f.opacity, 1)
    near(f.rotateX, 0)
  }
  for (let i = 0; i < 20; i++) {
    const g = gatherAt(t, i, { dx: 40, dy: -300 }, S, pop, inOut)
    assert.equal(g.opacity, 1)
    near(g.rotateX, 0)
    assert.equal(g.x, 0)
  }
  for (let i = 0; i < 54; i++) assert.equal(confettiAt(t, i, 844, S, fall).opacity, 0)
  assert.equal(ctaAt(t, S, out).opacity, 1)
  assert.equal(textAt(t, S.fin + S.text.line, S, out).opacity, 1)
})

test('the emblem style leaves the board laid out throughout and ticks nothing', () => {
  const E = { ...S, style: 'emblem' }
  for (const t of [0, 1200, 2000, 3000]) {
    assert.equal(gatherAt(t, 7, { dx: 40, dy: -300 }, E, pop, inOut).opacity, 1)
  }
  assert.equal(programCues(E).some((c) => c.id.startsWith('tick')), false)
})

test('confetti falls once: hidden before its group, gone after its fall', () => {
  const first = confettiAt(S.fin + 59, 0, 844, S, fall)
  assert.equal(first.opacity, 0)
  const falling = confettiAt(S.fin + 60 + 300, 0, 844, S, fall)
  assert.equal(falling.opacity, 1)
  assert.ok(falling.y > 0)
  // 27 pieces still spread over the width.
  const half = { ...S, confetti: { ...S.confetti, count: 27 } }
  const xs = Array.from({ length: 27 }, (_, i) => confettiAt(0, i, 844, half, fall).x)
  assert.ok(Math.min(...xs) < 0.15 && Math.max(...xs) > 0.85)
})

test('cues: night, a tick per row, two heavies of one peak, the CTA', () => {
  const cues = programCues(S)
  assert.deepEqual(cues.map((c) => c.id), ['night', 'tick0', 'tick1', 'tick2', 'tick3', 'heavy', 'heavy', 'cta'])
  assert.deepEqual(cues.filter((c) => c.id === 'heavy').map((c) => c.at), [2540, 2680])
  // A skip before the emblem: one heavy, the night and the CTA, no ticks.
  assert.deepEqual(skipCues(cues, 100, ['night', 'heavy', 'cta']), ['night', 'heavy', 'cta'])
  // A skip between the two heavies: the peak was felt, the second is dropped.
  assert.deepEqual(skipCues(cues, 2600, ['night', 'heavy', 'cta']), ['cta'])
})

test('the note arrives at fin + 540, after the CTA, only with a note', () => {
  assert.ok(!programCues(S, false).some((c) => c.id === 'note'))
  const cues = programCues(S, true)
  assert.equal(cues.find((c) => c.id === 'note').at, S.fin + 540)
  assert.equal(cues.find((c) => c.id === 'cta').at, S.fin + S.cta) // the CTA's cue does not move
  // Not a peak: a skip before it lands the envelope at rest, sealed, and never fires it.
  assert.deepEqual(skipCues(cues, 2800, ['night', 'heavy', 'cta']), ['cta'])
})

test('the envelope is a button once its arrival has settled (fin + 540 + 320), never before', () => {
  assert.ok(!programCues(S, false).some((c) => c.id === 'noteSettled'))
  const cues = programCues(S, true)
  const settled = cues.find((c) => c.id === 'noteSettled')
  assert.equal(settled.at, S.fin + 540 + 320)
  assert.ok(settled.at > cues.find((c) => c.id === 'note').at)
  // Not a peak either: a skip during the slide fires neither note cue.
  assert.deepEqual(skipCues(cues, 3100, ['night', 'heavy', 'cta']), [])
})
