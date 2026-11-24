import assert from 'node:assert/strict'
import test from 'node:test'
import { eventsForCompletion, planFromQueue } from './celebration-plan.ts'

const row = (day_number) => ({ program_id: 1, day_number, action_id: 'a' })
const q = (id, event_type, created_at = '2026-07-27T09:00:00.000Z') => ({ id, event_type, created_at })

test('an ordinary day is the day alone', () => {
  assert.deepEqual(eventsForCompletion(row(3), 20), ['action'])
})

test('a fifth day adds the week', () => {
  assert.deepEqual(eventsForCompletion(row(5), 20), ['action', 'week'])
  assert.deepEqual(eventsForCompletion(row(10), 20), ['action', 'week'])
})

test('the last day plays day, week, then program', () => {
  assert.deepEqual(eventsForCompletion(row(20), 20), ['action', 'week', 'program'])
})

test('a program that is not a multiple of five still ends on the program', () => {
  assert.deepEqual(eventsForCompletion(row(7), 7), ['action', 'program'])
})

test('recovered events play in rank order whatever order they were stored in', () => {
  const plan = planFromQueue([q('w', 'week_complete'), q('a', 'action_complete')])
  assert.deepEqual(plan.tiers, ['action', 'week'])
  assert.deepEqual(plan.ackIds.toSorted(), ['a', 'w'])
})

test('a recovered program plays alone and everything is acknowledged', () => {
  const plan = planFromQueue([
    q('a', 'action_complete'),
    q('w', 'week_complete'),
    q('p', 'program_complete'),
  ])
  assert.deepEqual(plan.tiers, ['program'])
  assert.deepEqual(plan.ackIds.toSorted(), ['a', 'p', 'w'])
})

test('a pile of old day events plays the day once but acknowledges them all', () => {
  const plan = planFromQueue([
    q('a1', 'action_complete', '2026-07-25T09:00:00.000Z'),
    q('a2', 'action_complete', '2026-07-26T09:00:00.000Z'),
  ])
  assert.deepEqual(plan.tiers, ['action'])
  assert.deepEqual(plan.ackIds, ['a1', 'a2'])
})

test('an empty queue is an empty plan', () => {
  assert.deepEqual(planFromQueue([]), { tiers: [], ackIds: [] })
})
