// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/welcome-field-layout.check.mjs
// The welcome field (`welcome-ambient`): a seeded layout that never puts a shape
// behind the copy, and each shape's life — in, drift, out — on its own cycle.
import assert from 'node:assert/strict'
import test from 'node:test'
import { fieldLayout, lifeAt } from './welcome-field-layout.ts'

const base = { w: 390, h: 844, n: 34, seed: 9, min: 18, max: 92, tempo: 8000, spread: 0.3, pad: 24 }
const linear = [0, 0, 1, 1]

test('the same seed lays out the same field', () => {
  assert.deepEqual(fieldLayout({ ...base, quiet: null }), fieldLayout({ ...base, quiet: null }))
  assert.equal(fieldLayout({ ...base, quiet: null }).length, 34)
})

test('nothing sits behind the copy, drift room included', () => {
  const quiet = { y: 420, height: 160 }
  for (const p of fieldLayout({ ...base, quiet })) {
    const top = p.y - 16 // the most it drifts up
    const bottom = p.y + p.size + 16
    assert.ok(bottom + base.pad <= quiet.y || top - base.pad >= quiet.y + quiet.height, `piece at ${p.y}`)
  }
})

test('sizes, lives and phases stay in their ranges', () => {
  for (const p of fieldLayout({ ...base, quiet: null })) {
    assert.ok(p.size >= 18 && p.size <= 92)
    assert.ok(p.life >= 8000 * 0.7 - 1e-9 && p.life <= 8000 * 1.3 + 1e-9)
    assert.ok(p.phase >= 0 && p.phase < 1)
    assert.ok(['circle', 'square', 'ring'].includes(p.shape))
  }
})

test('a shape fades in, holds, drifts on and fades out', () => {
  const a = lifeAt(0, 0.22, 0.7, linear)
  assert.deepEqual(a, { opacity: 0, travel: 0, scale: 0.7, turn: 0 })
  const b = lifeAt(0.22, 0.22, 0.7, linear)
  assert.equal(b.opacity, 1)
  assert.ok(Math.abs(b.travel - 0.3) < 1e-9)
  assert.equal(b.scale, 1)
  assert.equal(lifeAt(0.5, 0.22, 0.7, linear).opacity, 1)
  const e = lifeAt(1, 0.22, 0.7, linear)
  assert.equal(e.opacity, 0)
  assert.equal(e.travel, 1)
  assert.equal(e.turn, 1)
})
