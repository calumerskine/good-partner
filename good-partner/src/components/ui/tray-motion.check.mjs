// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/tray-motion.check.mjs
// The tray's ring, pops and accessibility. A wrong answer here puts the ring on two sockets,
// pops a quiet round like round 6, or reads the empty tray aloud on the relationship cards.
import assert from 'node:assert/strict'
import test from 'node:test'
import { isBack, popKind, ringIn, ringOn, trayA11yHidden } from './tray-motion.ts'

const tray = (filled, now, landing = null) => ({ filled, now, landing })
const T = { ring: { at: 240, ms: 150 }, fast: 150, reduce: 100 }

test('the ring is on the current round only', () => {
  const t = tray(2, 2)
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => ringOn(i, t, false)), [false, false, true, false, false, false])
})

test('no ring before round 1 or after round 6', () => {
  for (const t of [tray(0, null), tray(6, null)]) {
    assert.ok([0, 1, 2, 3, 4, 5].every((i) => !ringOn(i, t, false)))
  }
})

test('a landing socket keeps its ring until the token shows, beside the next ring', () => {
  const t = tray(3, 3, 2)
  assert.equal(ringOn(2, t, false), true)
  assert.equal(ringOn(3, t, false), true)
  assert.equal(ringOn(2, t, true), false)
})

test('back: a token leaving or the ring stepping back', () => {
  assert.equal(isBack(tray(3, 3), tray(2, 2)), true)
  assert.equal(isBack(tray(2, 2), tray(2, 2)), false)
  assert.equal(isBack(tray(2, 2), tray(3, 3)), false)
  assert.equal(isBack(tray(0, 0), tray(0, null)), false)
  assert.equal(isBack(tray(0, null), tray(0, 0)), false)
})

test('round 1 fades its ring in at once over dur-fast', () => {
  assert.deepEqual(ringIn(0, false, false, T), { delay: 0, ms: 150 })
  assert.deepEqual(ringIn(0, true, false, T), { delay: 0, ms: 150 })
})

test('a later round waits for its hand; back moves the ring at once, inside 250 ms', () => {
  assert.deepEqual(ringIn(3, false, false, T), { delay: 240, ms: 150 })
  const back = ringIn(3, true, false, T)
  assert.deepEqual(back, { delay: 0, ms: 150 })
  assert.ok(back.delay + back.ms <= 250)
})

test('Reduce Motion: a plain fade, no wait', () => {
  for (const i of [0, 3]) assert.deepEqual(ringIn(i, false, true, T), { delay: 0, ms: 100 })
})

test('rounds 1 and 6 pop full, 2 to 5 pop low; "last" follows the socket count', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => popKind(i, 6)), ['full', 'low', 'low', 'low', 'low', 'full'])
  assert.equal(popKind(3, 4), 'full')
  assert.equal(popKind(5, 7), 'low')
})

test('hidden from assistive tech only before round 1', () => {
  assert.equal(trayA11yHidden({ filled: 0, now: null }), true)
  assert.equal(trayA11yHidden({ filled: 0, now: 0 }), false)
  assert.equal(trayA11yHidden({ filled: 6, now: null }), false)
})
