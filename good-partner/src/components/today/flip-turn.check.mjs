// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/flip-turn.check.mjs
// The card flip's turn as a function of its side value. While it turns, the
// container turns by side × 180° and the back face is drawn pre-turned by 180°
// (so it reads the right way round). Once the flip settles, both drop to 0°:
// the face being read is drawn flat, not in a 3D-transformed layer, so its text
// is crisp (screen review today I-3). The Reduce Motion form never turns.
import assert from 'node:assert/strict'
import test from 'node:test'
import { flipTurn } from './flip-turn.ts'

test('at rest on the back, nothing is turned (the back face is drawn flat)', () => {
  assert.deepEqual(flipTurn(1, true), { card: 0, back: 0 })
})

test('at rest on the front, nothing is turned', () => {
  assert.deepEqual(flipTurn(0, true), { card: 0, back: 0 })
})

test('mid-flip, the card turns with the side and the back is pre-turned', () => {
  assert.deepEqual(flipTurn(0.25, true), { card: 45, back: 180 })
  assert.deepEqual(flipTurn(0.75, true), { card: 135, back: 180 })
})

test("a spring's overshoot past the back still turns", () => {
  assert.deepEqual(flipTurn(1.05, true), { card: 189, back: 180 })
})

test('the Reduce Motion form (a cross-fade) never turns', () => {
  assert.deepEqual(flipTurn(0.5, false), { card: 0, back: 0 })
})
