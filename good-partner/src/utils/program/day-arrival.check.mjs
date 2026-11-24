import assert from 'node:assert/strict'
import test from 'node:test'
import { dayArrival } from './day-arrival.ts'

const base = { dayNumber: 4, lastDealtDay: 3, coldStart: true, hasAction: true, errored: false }

test('a new day-number deals', () => {
  assert.equal(dayArrival(base), 'deal')
  assert.equal(dayArrival({ ...base, coldStart: false }), 'deal')
})

test('a day never dealt on this device deals', () => {
  assert.equal(dayArrival({ ...base, lastDealtDay: null }), 'deal')
})

test('the same day on a cold start fades; on resume does nothing', () => {
  assert.equal(dayArrival({ ...base, lastDealtDay: 4, coldStart: true }), 'fade')
  assert.equal(dayArrival({ ...base, lastDealtDay: 4, coldStart: false }), 'none')
})

test('no action, or an error, never deals and never consumes the deal', () => {
  assert.equal(dayArrival({ ...base, hasAction: false }), 'none')
  assert.equal(dayArrival({ ...base, errored: true }), 'none')
  assert.equal(dayArrival({ ...base, hasAction: false, errored: true, lastDealtDay: 4 }), 'none')
})
