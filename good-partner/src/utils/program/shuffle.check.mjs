import assert from 'node:assert/strict'
import test from 'node:test'
import { exchangeDays, shuffleChoices, weekAuthoredIds } from './shuffle.ts'

const program = {
  weeks: [
    { theme: 'one', actions: ['action-a1', 'action-a2', 'action-a3', 'action-a4', 'action-a5'] },
    { theme: 'two', actions: ['action-b1', 'action-b2', 'action-b3', 'action-b4', 'action-b5'] },
  ],
}

test('offers the later days of the open day’s week, with their cards', () => {
  assert.deepEqual(shuffleChoices(3, 10, program), [
    { day: 4, actionId: 'a4' },
    { day: 5, actionId: 'a5' },
  ])
  assert.deepEqual(shuffleChoices(6, 10, program).map((c) => c.day), [7, 8, 9, 10])
})

test('the week’s last day offers nothing', () => {
  assert.deepEqual(shuffleChoices(5, 10, program), [])
  assert.deepEqual(shuffleChoices(10, 10, program), [])
})

test('never past the program’s last day', () => {
  assert.deepEqual(shuffleChoices(7, 8, program).map((c) => c.day), [8])
})

test('offers the cards as swapped', () => {
  assert.deepEqual(shuffleChoices(4, 10, program, { 5: 'ldr5' }), [{ day: 5, actionId: 'ldr5' }])
})

test('exchanges two days, so the week keeps every card', () => {
  assert.deepEqual(exchangeDays(2, { day: 4, actionId: 'a4' }, program, null), { 2: 'a4', 4: 'a2' })
})

test('keeps other swaps, and carries a living-situation swap across', () => {
  const swaps = { 4: 'ldr4', 9: 'ldr9' }
  assert.deepEqual(exchangeDays(2, { day: 4, actionId: 'ldr4' }, program, swaps), {
    2: 'ldr4',
    4: 'a2',
    9: 'ldr9',
  })
})

test('exchanging back drops the entries', () => {
  const once = exchangeDays(2, { day: 4, actionId: 'a4' }, program, null)
  assert.deepEqual(exchangeDays(2, { day: 4, actionId: 'a2' }, program, once), {})
})

test('a week’s authored ids', () => {
  assert.deepEqual(weekAuthoredIds(7, program), ['b1', 'b2', 'b3', 'b4', 'b5'])
})
