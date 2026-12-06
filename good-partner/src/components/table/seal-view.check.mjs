// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/seal-view.check.mjs
// The letter's view of the seal: the pose while it plays, the writing state at mix 0, and the cross-fade
// between (Reduce Motion, and back from a failed write). The shape is SEAL's (components/ending/motion.ts).
import assert from 'node:assert/strict'
import test from 'node:test'
import { sealPose } from './note-pose.ts'
import { sealView } from './seal-view.ts'

const ease = { in: [0.32, 0, 0.67, 0], out: [0.33, 1, 0.68, 1], inOut: [0.37, 0, 0.63, 1] }
const spring = { bounce: { damping: 16, stiffness: 200, mass: 1 }, settle: { damping: 20, stiffness: 180, mass: 1 } }
const TILT = -1.2
const S = {
  chrome: { ms: 150 },
  fold: { ms: 420, scale: 0.42, y: 70, fromRz: TILT, toRz: -6, fadeAt: 280 },
  envelope: { at: 300, ms: 520, fade: 120, y: -34, fromRz: -11, from: 0.9, restRz: -6 },
  disc: { at: 860, ms: 140, y: -40, fade: 80 },
  press: { at: 1000, ms: 90, dip: 3 },
  label: { at: 1200, ms: 300 },
  go: 2600,
  hitStop: 70,
  spring,
  ease,
}
const END = sealPose(S.go, S)

test('mix 0 is the writing state whatever the clock says', () => {
  for (const t of [0, 300, S.go]) {
    const v = sealView(0, sealPose(t, S), TILT, TILT)
    assert.deepEqual(v.card, { scale: 1, opacity: 1, text: 1, rz: TILT })
    assert.deepEqual(v.heading, { opacity: 1, x: 0 })
    assert.equal(v.envelope.opacity, 0)
    assert.equal(v.title, 0)
  }
})

test('mix 1 at t 0 is the writing state too, so the seal starts without a jump', () => {
  const v = sealView(1, sealPose(0, S), TILT, TILT)
  assert.deepEqual(v.card, { scale: 1, opacity: 1, text: 1, rz: TILT })
  assert.deepEqual(v.heading, { opacity: 1, x: 0 })
  assert.equal(v.envelope.opacity, 0)
})

test('mix 1 plays the pose', () => {
  const p = sealPose(600, S)
  const v = sealView(1, p, TILT, TILT)
  assert.equal(v.card.scale, p.card.scale)
  assert.equal(v.card.opacity, p.card.opacity)
  assert.deepEqual(v.heading, p.heading)
  assert.deepEqual(v.envelope, p.envelope)
  assert.equal(v.title, 1)
})

test('a card straightened by focus folds from 0, with no jump to the tilt', () => {
  for (const t of [0, 100, 220]) assert.equal(sealView(1, sealPose(t, S), 0, TILT).card.rz, 0)
})

test('the fold turns the leaning card from the lean to the envelope\'s turn', () => {
  assert.equal(sealView(1, sealPose(0, S), TILT, TILT).card.rz, TILT)
  assert.equal(sealView(1, sealPose(S.fold.ms, S), TILT, TILT).card.rz, S.fold.toRz)
})

test('the cross-fade at the end: card and heading in at rest, envelope and title out, nothing travels', () => {
  const v = sealView(0.25, END, TILT, TILT)
  assert.deepEqual(v.card, { scale: 1, opacity: 0.75, text: 1, rz: TILT })
  assert.deepEqual(v.heading, { opacity: 0.75, x: 0 })
  assert.equal(v.envelope.opacity, 0.25)
  assert.equal(v.envelope.disc.press, 1)
  assert.equal(v.envelope.rz, END.envelope.rz)
  assert.equal(v.title, 0.25)
})

test('mix is clamped', () => {
  assert.deepEqual(sealView(-1, END, TILT, TILT), sealView(0, END, TILT, TILT))
  assert.deepEqual(sealView(2, END, TILT, TILT), sealView(1, END, TILT, TILT))
})
