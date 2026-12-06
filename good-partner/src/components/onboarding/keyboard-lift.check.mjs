// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/keyboard-lift.check.mjs
// The footer rides above the keyboard (§6.5; acceptance 11).
import assert from 'node:assert/strict'
import test from 'node:test'
import { keyboardLift, keyboardPlan } from './keyboard-lift.ts'

test('a step that does not ask keeps the shipped behaviour: footer still, the body insets itself', () => {
  assert.deepEqual(keyboardPlan(false), { liftFooter: false, scrollInsets: true })
})

test('the note: the footer is lifted and the body does not inset too, so the room is never counted twice', () => {
  assert.deepEqual(keyboardPlan(true), { liftFooter: true, scrollInsets: false })
})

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

test("roomLift: a second frame change with the footer already lifted keeps the lift (the walk, D3)", async () => {
  const { roomLift } = await import("./keyboard-lift.ts");
  // Measured on device (390x844): the room's frame, unlifted, then lifted by 317 (it grows upward from a fixed bottom).
  assert.equal(roomLift({ y: 704, h: 106 }, 509, 16), 317);
  // Typing changes the keyboard's frame (its suggestion bar): the same keyboard, the room now 423 tall, same bottom.
  assert.equal(roomLift({ y: 387, h: 423 }, 509, 16), 317);
  assert.equal(roomLift({ y: 387, h: 423 }, null, 16), 0);
});

test("KeyboardRoom is wired to roomLift with the room as measured, never less the lift it already holds (review 19 M8, the walk's D3)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./onboarding-hud.tsx", import.meta.url), "utf8");
  assert.match(src, /import \{ roomLift \} from "@\/components\/onboarding\/keyboard-lift"/);
  assert.match(src, /measureInWindow\(\(_x, y, _w, h\) =>\s*\{\s*const next = roomLift\(\{ y, h \}, keyboardTop, Spacing\.md\)/s);
  // The measure is passed whole: no lift is taken off it before the call (that collapsed the lift on the second frame).
  assert.doesNotMatch(src, /roomLift\(\{[^}]*liftRef/);
  assert.doesNotMatch(src, /roomLift\([^)]*-\s*lift/);
});
