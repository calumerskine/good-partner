// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/landing.check.mjs
// A round's token lands on `spring.pop`-family springs from `popFrom` (§6.3):
// rounds 1 and 6 peak about 12% over, rounds 2-5 barely at all, and both are
// within 5% of rest by 180 ms after landing. The peaks are targets; the
// numbers printed here are the analytic model's, to be re-measured on device.
import assert from 'node:assert/strict'
import test from 'node:test'
import { ROUND, TRAY_LEAVE, TRAY_TO_ROWS } from '../../constants/motion-rounds.ts'
import { springAt } from './deal-pose.ts'

const BARS_AT = 870 // Motion.reveal.barsAt

const samples = (spring) =>
  Array.from({ length: 1500 }, (_, ms) => ROUND.popFrom + (1 - ROUND.popFrom) * springAt(spring, ms))
const peak = (spring) => Math.max(...samples(spring))
const settleMs = (spring) => {
  const v = samples(spring)
  let last = 0
  for (let ms = 0; ms < v.length; ms++) if (Math.abs(v[ms] - 1) > 0.05) last = ms + 1
  return last
}

test('rounds 1 and 6 land with a peak between 1.09 and 1.12', () => {
  const p = peak(ROUND.pop.full)
  console.log(`full  peak ${p.toFixed(4)}, settles ${settleMs(ROUND.pop.full)} ms`)
  assert.ok(p >= 1.09 && p <= 1.12, p)
})
test('rounds 2-5 land at 1.06 or less', () => {
  const p = peak(ROUND.pop.low)
  console.log(`low   peak ${p.toFixed(4)}, settles ${settleMs(ROUND.pop.low)} ms`)
  assert.ok(p <= 1.06, p)
})
test('both settle within 5% by 180 ms after landing', () => {
  assert.ok(settleMs(ROUND.pop.full) <= 180)
  assert.ok(settleMs(ROUND.pop.low) <= 180)
})
test('the tray leaves after the last token departs', () =>
  assert.equal(TRAY_LEAVE.at, TRAY_TO_ROWS.at + 5 * TRAY_TO_ROWS.apart))
test('bar i starts as token i lands', () => assert.equal(TRAY_TO_ROWS.at + TRAY_TO_ROWS.ms, BARS_AT))
test('the flight is full for rounds 1 and 6 and shorter between', () => {
  assert.ok(ROUND.flight.low < ROUND.flight.full)
  assert.ok(ROUND.lift.low < ROUND.lift.full)
})
