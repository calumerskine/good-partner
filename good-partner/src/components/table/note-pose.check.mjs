// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/note-pose.check.mjs
// The sealed letter's three scenes (14 §5.2): the seal, the envelope coming back, and the opening. The numbers
// are SEAL, BACK and OPEN's (components/ending/motion.ts); the springs and curves are Motion's.
import assert from 'node:assert/strict'
import test from 'node:test'
import { arrivePose, openCues, openPose, sealCues, sealPose } from './note-pose.ts'

const ease = { in: [0.32, 0, 0.67, 0], out: [0.33, 1, 0.68, 1], inOut: [0.37, 0, 0.63, 1] }
const bounce = { damping: 16, stiffness: 200, mass: 1 }
const settle = { damping: 20, stiffness: 180, mass: 1 }
const LEAN = -1.2
const SEAL = {
  chrome: { ms: 150 },
  fold: { ms: 420, scale: 0.42, y: 70, fromRz: LEAN, toRz: -6, fadeAt: 280 },
  envelope: { at: 300, ms: 520, fade: 120, y: -34, fromRz: -11, from: 0.9, restRz: -6 },
  disc: { at: 860, ms: 140, y: -40, fade: 80 },
  press: { at: 1000, ms: 90, dip: 3 },
  label: { at: 1200, ms: 300 },
  go: 2600,
  hitStop: 70,
  spring: { bounce, settle },
  ease,
}
const BACK = { at: 120, ms: 520, fade: 120, y: -34, rz: -5, from: 0.9, restRz: -6, spring: bounce, ease }
const OPEN = {
  restRz: -6,
  disc: { at: 90, ms: 120, lift: 6 },
  flap: { at: 180, ms: 120 },
  envelope: { at: 260, ms: 520, drop: 150, rz: -14, to: 0.8 },
  note: { at: 300, ms: 560, y: 46, from: 0.42, fromRz: -6, rz: LEAN },
  head: 700,
  foot: 860,
  end: 960,
  ease,
}

const negZero = (v, path = 'pose') => {
  if (typeof v === 'number') assert.ok(!Object.is(v, -0), `${path} is -0`)
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) negZero(x, `${path}.${k}`)
}

test('the seal at 0: the card at rest, no envelope, the chrome shown; the card gone by the end of its fold', () => {
  const p = sealPose(0, SEAL)
  assert.deepEqual(p.card, { scale: 1, opacity: 1, text: 1, rz: LEAN, y: 0 })
  assert.equal(p.envelope.opacity, 0)
  assert.equal(p.chrome, 1)
  assert.equal(sealPose(SEAL.chrome.ms, SEAL).chrome, 0)
  assert.equal(sealPose(SEAL.fold.ms, SEAL).card.opacity, 0)
  assert.equal(sealPose(SEAL.fold.ms, SEAL).card.rz, SEAL.fold.toRz)
})

test('the envelope: unseen before it lands, whole after its fade, at rest shut at restRz', () => {
  assert.equal(sealPose(SEAL.envelope.at - 1, SEAL).envelope.opacity, 0)
  assert.equal(sealPose(SEAL.envelope.at + SEAL.envelope.fade, SEAL).envelope.opacity, 1)
  const rest = sealPose(SEAL.go, SEAL).envelope
  assert.deepEqual(
    { x: rest.x, y: rest.y, rz: rest.rz, scale: rest.scale, flap: rest.flap },
    { x: 0, y: 0, rz: SEAL.envelope.restRz, scale: 1, flap: 1 },
  )
  for (let t = 0; t <= SEAL.go; t += 25) assert.equal(sealPose(t, SEAL).envelope.flap, 1, 'it arrives shut')
})

test('the seal is pressed at contact, the dip released by go, the label risen', () => {
  const contact = SEAL.press.at
  assert.equal(sealPose(contact - 1, SEAL).envelope.disc.press, 0)
  assert.equal(sealPose(contact + SEAL.press.ms, SEAL).envelope.disc.press, 1)
  assert.ok(sealPose(contact + 1, SEAL).envelope.y > 0, 'the envelope dips at contact')
  assert.equal(sealPose(SEAL.go, SEAL).envelope.y, 0)
  assert.equal(sealPose(SEAL.label.at, SEAL).envelope.label, 0)
  assert.equal(sealPose(SEAL.label.at + SEAL.label.ms, SEAL).envelope.label, 1)
  assert.equal(sealPose(SEAL.disc.at - 1, SEAL).envelope.disc.opacity, 0)
  assert.equal(sealPose(SEAL.disc.at + SEAL.disc.ms, SEAL).envelope.disc.y, 0)
})

test('any t past go is the pose at go', () => {
  assert.deepEqual(sealPose(SEAL.go + 1, SEAL), sealPose(SEAL.go, SEAL))
  assert.deepEqual(sealPose(99999, SEAL), sealPose(SEAL.go, SEAL))
})

test('sealCues: seal at contact, go at the end, one freeze at contact', () => {
  const c = sealCues(SEAL)
  assert.deepEqual(c.cues, [
    { at: 1000, id: 'seal' },
    { at: 2600, id: 'go' },
  ])
  assert.deepEqual(c.freezes, [{ at: 1000, ms: 70 }])
})

test('arrivePose: from nothing to rest at restRz, sealed', () => {
  assert.equal(arrivePose(0, BACK).opacity, 0)
  assert.equal(arrivePose(BACK.at - 1, BACK).opacity, 0)
  const rest = arrivePose(BACK.at + BACK.ms, BACK)
  assert.equal(rest.opacity, 1)
  assert.equal(rest.rz, BACK.restRz)
  assert.equal(rest.scale, 1)
  assert.equal(rest.y, 0)
  assert.equal(rest.disc.press, 1)
  assert.deepEqual(arrivePose(9999, BACK), rest)
})

test('openPose starts where the return rests and ends with the envelope gone and the note at rest', () => {
  assert.deepEqual(openPose(0, OPEN, bounce).envelope, arrivePose(BACK.at + BACK.ms, BACK))
  const end = openPose(OPEN.end, OPEN, bounce)
  assert.equal(end.envelope.opacity, 0)
  assert.equal(end.envelope.flap, -1)
  assert.deepEqual(end.note, { y: 0, scale: 1, rz: LEAN, opacity: 1 })
  assert.deepEqual(openPose(99999, OPEN, bounce), end)
  assert.equal(openPose(OPEN.note.at, OPEN, bounce).note.opacity, 0)
  const cues = openCues(OPEN)
  assert.deepEqual(cues.map((c) => c.id), ['note', 'head', 'foot'])
  for (let k = 1; k < cues.length; k++) assert.ok(cues[k - 1].at < cues[k].at)
})

test('no -0 in any pose at 0, at each cue, or at the end', () => {
  for (const t of [0, ...sealCues(SEAL).cues.map((c) => c.at), SEAL.go + 10]) negZero(sealPose(t, SEAL), `seal@${t}`)
  for (const t of [0, BACK.at, BACK.at + BACK.ms]) negZero(arrivePose(t, BACK), `arrive@${t}`)
  for (const t of [0, ...openCues(OPEN).map((c) => c.at), OPEN.end]) negZero(openPose(t, OPEN, bounce), `open@${t}`)
})

// Fix round 1, finding 7: the legs' `ms` govern the landings, so tuning them on the device changes the motion.
test('the envelope lands by envelope.at + envelope.ms, and a shorter leg lands sooner', () => {
  const landed = (t, s) => {
    const e = sealPose(t, s).envelope
    return { y: e.y, rz: e.rz, scale: e.scale }
  }
  const rest = { y: 0, rz: SEAL.envelope.restRz, scale: 1 }
  assert.deepEqual(landed(SEAL.envelope.at + SEAL.envelope.ms, SEAL), rest)
  assert.notDeepEqual(landed(SEAL.envelope.at + SEAL.envelope.ms - 200, SEAL), rest)
  const quick = { ...SEAL, envelope: { ...SEAL.envelope, ms: 360 } }
  assert.deepEqual(landed(quick.envelope.at + 360, quick), rest)
})

test('the note lands by note.at + note.ms, and a shorter leg lands sooner', () => {
  const rest = { y: 0, scale: 1, rz: OPEN.note.rz, opacity: 1 }
  assert.deepEqual(openPose(OPEN.note.at + OPEN.note.ms, OPEN, bounce).note, rest)
  const quick = { ...OPEN, note: { ...OPEN.note, ms: 400 } }
  assert.deepEqual(openPose(quick.note.at + 400, quick, bounce).note, rest)
  assert.notDeepEqual(openPose(OPEN.note.at + 400, OPEN, bounce).note, rest)
})
