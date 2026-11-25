// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/keyboard-lift.check.mjs
// The footer rides above the keyboard (§6.5; acceptance 11).
import assert from 'node:assert/strict'
import test from 'node:test'
import { keyboardLift } from './keyboard-lift.ts'

test('no keyboard, no lift', () => {
  assert.equal(keyboardLift(800, null, 16), 0)
})

test('the footer content rises to sit the gap above the keyboard', () => {
  // A 780-tall window, the footer content ending at 748, a 320 keyboard.
  assert.equal(keyboardLift(748, 460, 16), 304)
})

test('a keyboard that does not reach the footer lifts nothing (a window that resized for it)', () => {
  assert.equal(keyboardLift(438, 460, 16), 0)
  assert.equal(keyboardLift(444, 460, 16), 0)
})

test('whole points only', () => {
  assert.equal(keyboardLift(748.2, 460, 16), 305)
})
