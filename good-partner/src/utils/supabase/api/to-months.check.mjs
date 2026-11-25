import assert from 'node:assert/strict'
import test from 'node:test'

import { toMonths } from './to-months.ts'

test('toMonths reads numbers and numeric strings as whole months', () => {
  assert.equal(toMonths('18'), 18)
  assert.equal(toMonths(18), 18)
  assert.equal(toMonths(18.6), 18)
  assert.equal(toMonths(0), 0)
  assert.equal(toMonths(' 7 '), 7)
})

test('toMonths rejects anything unusable', () => {
  assert.equal(toMonths(-1), null)
  assert.equal(toMonths('x'), null)
  assert.equal(toMonths(''), null)
  assert.equal(toMonths(undefined), null)
  assert.equal(toMonths(null), null)
  assert.equal(toMonths(NaN), null)
  assert.equal(toMonths(Infinity), null)
  assert.equal(toMonths(40000), null)
})
