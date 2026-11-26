// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/stage/carry-owners.check.mjs
// Who keeps a carry slot hidden: a hold placed before a flight is measured, or
// the flight itself. A release never un-hides what a later hold or a flight
// still owns; a flight ending clears the holds placed for it.
import assert from 'node:assert/strict'
import test from 'node:test'
import { disown, hiddenKeys, own, settle } from './carry-owners.ts'

const hold = (id) => ({ id, kind: 'hold' })
const flight = (id) => ({ id, kind: 'flight' })
const hidden = (o) => [...hiddenKeys(o)].sort()

test('a hold hides its keys and its release shows them', () => {
  let o = own(new Map(), ['tray/a', 'tray/b'], hold(1))
  assert.deepEqual(hidden(o), ['tray/a', 'tray/b'])
  o = disown(o, ['tray/a', 'tray/b'], 1)
  assert.deepEqual(hidden(o), [])
})

test('a flight ending clears the hold placed for it; the release is a no-op', () => {
  let o = own(new Map(), ['tray/a'], hold(1))
  o = own(o, ['step/a', 'tray/a'], flight(2))
  o = settle(o, ['step/a', 'tray/a'], 2)
  assert.deepEqual(hidden(o), [])
  o = disown(o, ['tray/a'], 1)
  assert.deepEqual(hidden(o), [])
})

test('a release leaves a key a flight still owns hidden', () => {
  let o = own(new Map(), ['tray/a'], hold(1))
  o = own(o, ['step/a', 'tray/a'], flight(2))
  o = disown(o, ['tray/a'], 1)
  assert.deepEqual(hidden(o), ['step/a', 'tray/a'])
})

test('a release leaves a key a later hold owns hidden', () => {
  let o = own(new Map(), ['tray/a'], hold(1))
  o = own(o, ['tray/a'], hold(2))
  o = disown(o, ['tray/a'], 1)
  assert.deepEqual(hidden(o), ['tray/a'])
  o = disown(o, ['tray/a'], 2)
  assert.deepEqual(hidden(o), [])
})

test('a flight ending keeps a hold placed after it started', () => {
  let o = own(new Map(), ['tray/a'], flight(1))
  o = own(o, ['tray/a'], hold(2))
  o = settle(o, ['tray/a'], 1)
  assert.deepEqual(hidden(o), ['tray/a'])
})

test('a flight that never left: its ending shows the destination, the source stays held', () => {
  // A snap during its wait: flight 2 never owned its keys. The caller's hold
  // on the destination (older) clears; the one `onLeave` placed on the source
  // in its stead (younger) stays.
  let o = own(new Map(), ['rows/a'], hold(1))
  o = own(o, ['tray/a'], hold(3))
  o = settle(o, ['tray/a', 'rows/a'], 2)
  assert.deepEqual(hidden(o), ['tray/a'])
})

test('a flight ending keeps another flight on the same key', () => {
  // A pan there and back: two flights over the same two slots.
  let o = own(new Map(), ['a/t', 'b/t'], flight(1))
  o = own(o, ['a/t', 'b/t'], flight(2))
  o = settle(o, ['a/t', 'b/t'], 1)
  assert.deepEqual(hidden(o), ['a/t', 'b/t'])
  o = settle(o, ['a/t', 'b/t'], 2)
  assert.deepEqual(hidden(o), [])
})

test('a flight clears only its own keys', () => {
  let o = own(new Map(), ['rows/a', 'rows/b'], hold(1))
  o = own(o, ['tray/a', 'rows/a'], flight(2))
  o = settle(o, ['tray/a', 'rows/a'], 2)
  assert.deepEqual(hidden(o), ['rows/b'])
})

test('owning twice is owning once', () => {
  let o = own(new Map(), ['k', 'k'], hold(1))
  o = own(o, ['k'], hold(1))
  assert.deepEqual(o.get('k'), [hold(1)])
  o = disown(o, ['k'], 1)
  assert.deepEqual(hidden(o), [])
})

test('the input is never changed', () => {
  const a = own(new Map(), ['k'], hold(1))
  const b = disown(a, ['k'], 1)
  assert.deepEqual(hidden(a), ['k'])
  assert.deepEqual(hidden(b), [])
})
