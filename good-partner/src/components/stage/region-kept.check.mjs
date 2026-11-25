// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/stage/region-kept.check.mjs
// The regions kept mounted once visited. The board joins Today and Profile: it
// is a place the player pans to and back from, so its scroll and its state
// survive the trip (spec §6.6, "Reaching it").
import assert from 'node:assert/strict'
import test from 'node:test'
import { KEPT } from './region-kept.ts'

test('Today, the board and Profile are kept once visited', () => {
  assert.ok(KEPT.has('today'))
  assert.ok(KEPT.has('board'))
  assert.ok(KEPT.has('profile'))
})

test('the wizard is passed through, not kept', () => {
  assert.equal(KEPT.has('wizard'), false)
})
