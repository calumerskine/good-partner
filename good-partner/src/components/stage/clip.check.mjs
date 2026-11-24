// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/stage/clip.check.mjs
// The one clock every Table moment runs on (spec §10 "How an effect is built"):
// hit-stops are freezes of the clock, cues fire once on the frame that crosses
// them, a skip fires the unfired peak once, and the arrival guard swallows
// touches that land while a moment is still arriving.
import assert from 'node:assert/strict'
import test from 'node:test'
import { clockAt, dueCues, guarded, realAt, skipCues } from './clip.ts'

test('the clock holds for a hit-stop and then carries on', () => {
  const f = [{ at: 110, ms: 70 }]
  assert.equal(clockAt(100, f), 100)
  assert.equal(clockAt(150, f), 110)
  assert.equal(clockAt(180, f), 110)
  assert.equal(clockAt(200, f), 130)
})

test('two hit-stops each hold the clock in turn', () => {
  // The commit: one freeze at the slam, one at the landing.
  const f = [{ at: 400, ms: 70 }, { at: 110, ms: 70 }]
  assert.equal(clockAt(110, f), 110)
  assert.equal(clockAt(180, f), 110)
  assert.equal(clockAt(470, f), 400)
  assert.equal(clockAt(540, f), 400)
  assert.equal(clockAt(560, f), 420)
})

test('with no hit-stops the clock is real time', () => {
  assert.equal(clockAt(0, []), 0)
  assert.equal(clockAt(1234, []), 1234)
})

test('a cue fires once, on the frame that crosses it', () => {
  assert.deepEqual(dueCues([{ at: 420, id: 'success' }], 410, 426), ['success'])
  assert.deepEqual(dueCues([{ at: 420, id: 'success' }], 426, 442), [])
})

test('a cue at zero fires on the first frame', () => {
  assert.deepEqual(dueCues([{ at: 0, id: 'press' }], -1, 16), ['press'])
})

test('cues crossed in one long frame fire together, in order', () => {
  const cues = [{ at: 200, id: 'b' }, { at: 100, id: 'a' }, { at: 400, id: 'c' }]
  assert.deepEqual(dueCues(cues, 50, 300), ['a', 'b'])
})

test('a frozen clock fires nothing new', () => {
  assert.deepEqual(dueCues([{ at: 110, id: 'thud' }], 110, 110), [])
})

test('skipping fires an unfired peak once and drops the rest', () => {
  assert.deepEqual(
    skipCues([{ at: 100, id: 'tick1' }, { at: 420, id: 'success' }], 50, ['success']),
    ['success'],
  )
  assert.deepEqual(skipCues([{ at: 420, id: 'success' }], 500, ['success']), [])
})

test('a peak listed twice on the timeline still fires once on skip', () => {
  // The finale's two heavies are two cues of one peak.
  const cues = [{ at: 2000, id: 'heavy' }, { at: 2140, id: 'heavy' }]
  assert.deepEqual(skipCues(cues, 100, ['heavy']), ['heavy'])
  // One already fired: the peak has been felt, the second is dropped.
  assert.deepEqual(skipCues(cues, 2050, ['heavy']), [])
})

test('touches inside the arrival guard are ignored', () => {
  assert.equal(guarded(120, 150), true)
  assert.equal(guarded(150, 150), false)
  assert.equal(guarded(0, 0), false)
})

test('realAt is the inverse of the clock, counting the freezes before it', () => {
  const f = [{ at: 110, ms: 70 }, { at: 400, ms: 70 }]
  assert.equal(realAt(100, f), 100)
  assert.equal(realAt(110, f), 110)
  assert.equal(realAt(300, f), 370)
  for (const clock of [0, 50, 110, 250, 399, 400, 520]) assert.equal(clockAt(realAt(clock, f), f), clock)
})
