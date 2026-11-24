import assert from 'node:assert/strict'
import test from 'node:test'
import { tileState, weekOf, weekDays } from './tile-state.ts'

test('tiles before today are kept; today is today until it is done', () => {
  assert.equal(tileState(3, 4, false), 'kept')
  assert.equal(tileState(4, 4, false), 'today')
  assert.equal(tileState(4, 4, true), 'just')
  assert.equal(tileState(5, 4, true), 'next')
  assert.equal(tileState(5, 4, false), 'future')
})

test('only the day after a kept today is next; the rest stay future', () => {
  assert.equal(tileState(6, 4, true), 'future')
  assert.equal(tileState(6, 4, false), 'future')
})

test('past the end of the program every tile is kept', () => {
  assert.equal(tileState(20, 21, false), 'kept')
  assert.equal(tileState(1, 21, true), 'kept')
})

test('a week is five days', () => {
  assert.equal(weekOf(1), 1)
  assert.equal(weekOf(5), 1)
  assert.equal(weekOf(6), 2)
  assert.equal(weekOf(20), 4)
  assert.equal(weekOf(21, 20), 4)
  assert.deepEqual(weekDays(8), [6, 7, 8, 9, 10])
})

test('a day below one still sits in week one', () => {
  assert.equal(weekOf(0), 1)
  assert.deepEqual(weekDays(0), [1, 2, 3, 4, 5])
})

test('a longer program has more weeks, capped at its own length', () => {
  assert.equal(weekOf(25, 30), 5)
  assert.equal(weekOf(31, 30), 6)
  assert.deepEqual(weekDays(31, 30), [26, 27, 28, 29, 30])
  assert.deepEqual(weekDays(21), [16, 17, 18, 19, 20])
})
