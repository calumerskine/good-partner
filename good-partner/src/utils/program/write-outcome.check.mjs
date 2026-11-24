import assert from 'node:assert/strict'
import test from 'node:test'
import { writeOutcome } from './write-outcome.ts'

test('no error is success', () => {
  assert.equal(writeOutcome({ errorCode: null, serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), 'success')
})

test('a duplicate-key error means the day is already kept', () => {
  assert.equal(writeOutcome({ errorCode: '23505', serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), 'success')
})

test('an error whose write landed anyway is success', () => {
  assert.equal(writeOutcome({ errorCode: 'network', serverHasRow: true, elapsedMs: 900, budgetMs: 10000 }), 'success')
})

test('an error inside the budget retries; past it, fails', () => {
  assert.equal(writeOutcome({ errorCode: 'network', serverHasRow: false, elapsedMs: 900, budgetMs: 10000 }), 'retry')
  assert.equal(writeOutcome({ errorCode: 'network', serverHasRow: false, elapsedMs: 10000, budgetMs: 10000 }), 'failed')
  assert.equal(writeOutcome({ errorCode: 'network', serverHasRow: false, elapsedMs: 12000, budgetMs: 10000 }), 'failed')
})

test('a row on the server wins even after the budget is spent', () => {
  assert.equal(writeOutcome({ errorCode: 'network', serverHasRow: true, elapsedMs: 15000, budgetMs: 10000 }), 'success')
})

test('an error no retry can fix fails at once', () => {
  for (const errorCode of ['42501', '23503', '23514', '23502', 'no-session']) {
    assert.equal(writeOutcome({ errorCode, serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), 'failed', errorCode)
  }
})

test('a permanent error whose write landed anyway is still success', () => {
  assert.equal(writeOutcome({ errorCode: '42501', serverHasRow: true, elapsedMs: 200, budgetMs: 10000 }), 'success')
})

test('an unknown or empty code is treated as transient', () => {
  assert.equal(writeOutcome({ errorCode: 'PGRST301', serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), 'retry')
  assert.equal(writeOutcome({ errorCode: 'timeout', serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), 'retry')
})
