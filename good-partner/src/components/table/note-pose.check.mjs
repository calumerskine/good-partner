// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/note-pose.check.mjs
// The seal (§6.5), the envelope's park in the corner (the arrivals lab) and its return
// on the last day (§6.7), at the tables' key frames, with the numbers the app
// ships (`NOTE` in motion-rounds.ts). The curves and the spring are what
// `Motion` hands the app; the pose functions take them in the shape.
import assert from 'node:assert/strict'
import test from 'node:test'
import { NOTE } from '../../constants/motion-rounds.ts'
import { arrivePose, exchangePose, headingLeave, openPose, parkedPose, sealPose } from './note-pose.ts'

const ease = { in: [0.32, 0, 0.67, 0], out: [0.33, 1, 0.68, 1], inOut: [0.37, 0, 0.63, 1] }
const settle = { damping: 20, stiffness: 180, mass: 1 }
const S = { ...NOTE.seal, spring: settle, ease }
const X = { ...NOTE.exchange, ease }
const A = { ...NOTE.arrive, ease }
const O = { ...NOTE.open, ease }
const TO = { dx: 120, dy: -420 }
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`)
const pick = (d) => ({ opacity: d.opacity, press: d.press })

test('the seal: folded by 220, flap shut by 360, disc up and still 510, pressed in at 600, turned and labelled by 860', () => {
  assert.equal(sealPose(0, S).card.scale, 1)
  assert.equal(sealPose(160, S).card.text, 0)
  assert.equal(sealPose(220, S).envelope.flap, -1)
  assert.equal(sealPose(360, S).envelope.flap, 1)
  assert.deepEqual(pick(sealPose(510, S).envelope.disc), { opacity: 1, press: 0 })
  assert.equal(sealPose(600, S).envelope.disc.press, 1)
  assert.equal(sealPose(860, S).envelope.disc.press, 1)
  assert.equal(sealPose(860, S).envelope.rz, -6)
  assert.equal(sealPose(850, S).envelope.label, 1)
  assert.equal(sealPose(700, S).envelope.label, 0)
  assert.equal(sealPose(860, S).titleAt, 760)
})

test('the seal: heading exits by 150, the card folds to 0.65 and is gone by 220', () => {
  assert.deepEqual(sealPose(0, S).heading, { opacity: 1, x: 0 })
  assert.deepEqual(sealPose(150, S).heading, { opacity: 0, x: -12 })
  assert.equal(sealPose(220, S).card.scale, 0.65)
  assert.equal(sealPose(140, S).card.opacity, 1)
  assert.equal(sealPose(220, S).card.opacity, 0)
  assert.equal(sealPose(0, S).card.rz, NOTE.tilt)
  assert.equal(sealPose(220, S).card.rz, 0)
})

test('the heading leave: the seal\'s exit leg on any clock, at rest before 0 and past 150', () => {
  assert.deepEqual(headingLeave(-20, S), { opacity: 1, x: 0 })
  assert.deepEqual(headingLeave(0, S), { opacity: 1, x: 0 })
  near(headingLeave(75, S).opacity, 0.5)
  assert.ok(headingLeave(75, S).x < 0 && headingLeave(75, S).x > -6, 'ease-in: under half the drift at half time')
  assert.deepEqual(headingLeave(150, S), { opacity: 0, x: -12 })
  assert.deepEqual(headingLeave(900, S), { opacity: 0, x: -12 })
  for (const t of [0, 40, 75, 120, 150]) assert.deepEqual(headingLeave(t, S), sealPose(t, S).heading)
})

test('the seal: the envelope fades in 140-220 and the disc fades in 360-400', () => {
  assert.equal(sealPose(140, S).envelope.opacity, 0)
  assert.equal(sealPose(220, S).envelope.opacity, 1)
  assert.equal(sealPose(360, S).envelope.disc.opacity, 0)
  assert.equal(sealPose(400, S).envelope.disc.opacity, 1)
  // The held beat: nothing about the disc moves between 400 and 510.
  assert.deepEqual(sealPose(400, S).envelope.disc, sealPose(510, S).envelope.disc)
})

test('the seal: the envelope dips 2 as the flap shuts and 3 on contact, then releases', () => {
  assert.ok(sealPose(350, S).envelope.y > 1.9)
  assert.equal(sealPose(360, S).envelope.y, 0)
  assert.equal(sealPose(599, S).envelope.y, 0)
  assert.equal(sealPose(600, S).envelope.y, 3)
  assert.ok(sealPose(640, S).envelope.y < 3)
  assert.equal(sealPose(860, S).envelope.y, 0)
})

test('the park: in the corner by 460, full size, on its side, solid, label gone by 120', () => {
  const from = exchangePose(0, X, TO)
  assert.deepEqual([from.x, from.y, from.scale, from.rz, from.opacity, from.label], [0, 0, 1, -6, 1, 1])
  assert.equal(exchangePose(120, X, TO).label, 0)
  // Above the straight line at the middle: it arcs up into the corner.
  const mid = exchangePose(230, X, TO)
  assert.ok(mid.y < -420 * 0.5)
  const end = exchangePose(460, X, TO)
  assert.deepEqual([end.x, end.y, end.scale, end.rz, end.opacity], [120, -420, 1, -81, 1])
  // Still sealed all the way: flap shut, disc down.
  assert.equal(end.flap, 1)
  assert.equal(end.disc.press, 1)
  for (let t = 0; t <= 460; t += 20) assert.equal(exchangePose(t, X, TO).opacity, 1)
})

test('parked is the end of the park, where it is', () => {
  const p = parkedPose(X)
  assert.deepEqual([p.x, p.y, p.rz, p.scale, p.opacity, p.label], [0, 0, -81, 1, 1, 0])
})

test('the arrival slides 40 down-right and straightens in 320', () => {
  const a = arrivePose(0, A)
  assert.deepEqual([a.x, a.y, a.rz, a.opacity], [-40, -40, -6, 0])
  const b = arrivePose(320, A)
  assert.deepEqual([b.x, b.y, b.rz, b.opacity, b.scale], [0, 0, 0, 1, 1])
  for (const t of [0, 100, 320]) {
    const p = arrivePose(t, A)
    assert.equal(p.flap, 1)
    assert.deepEqual(p.disc, { opacity: 1, y: 0, press: 0 })
    assert.equal(p.label, 1)
  }
})

test('opening: press, break, flap, note out by 660', () => {
  assert.equal(openPose(0, O).envelope.disc.press, 0)
  assert.equal(openPose(90, O).envelope.disc.press, 1)
  assert.equal(openPose(90, O).envelope.disc.opacity, 1)
  assert.equal(openPose(210, O).envelope.disc.opacity, 0)
  assert.equal(openPose(210, O).envelope.disc.y, -6)
  assert.equal(openPose(180, O).envelope.flap, 1)
  assert.equal(openPose(300, O).envelope.flap, -1)
  assert.deepEqual(openPose(0, O).note, { y: 60, scale: 0.9, rz: 0, opacity: 0 })
  assert.equal(openPose(260, O).note.opacity, 0)
  assert.deepEqual(openPose(660, O).note, { y: 0, scale: 1, rz: 1.6, opacity: 1 })
  assert.equal(openPose(260, O).envelope.opacity, 1)
  assert.equal(openPose(500, O).envelope.opacity, 0)
  assert.equal(openPose(500, O).envelope.y, 8)
})

test('everything is at rest past its end, and at its start before 0', () => {
  assert.deepEqual(sealPose(860 + 1000, S), sealPose(860, S))
  assert.deepEqual(sealPose(-50, S), sealPose(0, S))
  assert.deepEqual(exchangePose(460 + 1000, X, TO), exchangePose(460, X, TO))
  assert.deepEqual(exchangePose(-50, X, TO), exchangePose(0, X, TO))
  assert.deepEqual(arrivePose(320 + 1000, A), arrivePose(320, A))
  assert.deepEqual(arrivePose(-50, A), arrivePose(0, A))
  assert.deepEqual(openPose(660 + 1000, O), openPose(660, O))
  assert.deepEqual(openPose(-50, O), openPose(0, O))
})

test('no pose returns a negative zero', () => {
  const nums = (o) => (typeof o === 'number' ? [o] : Object.values(o).flatMap(nums))
  for (let t = -10; t <= 1000; t += 10) {
    for (const p of [sealPose(t, S), exchangePose(t, X, TO), arrivePose(t, A), openPose(t, O)]) {
      for (const n of nums(p)) assert.ok(!Object.is(n, -0), `t=${t}`)
    }
  }
})
