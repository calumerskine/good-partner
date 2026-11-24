import assert from 'node:assert/strict'
import test from 'node:test'
import { IDLE, currentTier, direct, isLast, recoveredDay } from './director.ts'

const run = (s, ...events) => events.reduce(direct, s)

test('a completion plays its tiers in order, one Continue each', () => {
  let s = direct(IDLE, { type: 'completed', tiers: ['action', 'week'] })
  assert.equal(s.phase, 'playing')
  assert.equal(s.source, 'completion')
  assert.equal(currentTier(s), 'action')
  assert.equal(isLast(s), false)

  s = direct(s, { type: 'continue' })
  assert.equal(currentTier(s), 'week')
  assert.equal(isLast(s), true)

  s = run(s, { type: 'continue' }, { type: 'left' })
  assert.equal(s.phase, 'idle')
  assert.equal(currentTier(s), null)
})

test('continue on the last tier leaves', () => {
  const s = run(IDLE, { type: 'completed', tiers: ['action'] }, { type: 'continue' })
  assert.equal(s.phase, 'leaving')
  // Still drawn while it leaves: the exit is the tier's own.
  assert.equal(currentTier(s), 'action')
  // A second Continue during the exit changes nothing.
  assert.deepEqual(direct(s, { type: 'continue' }), s)
  assert.equal(direct(s, { type: 'left' }).phase, 'idle')
})

test('a completion arriving while one is playing is ignored', () => {
  const playing = direct(IDLE, { type: 'completed', tiers: ['action', 'week'] })
  assert.deepEqual(direct(playing, { type: 'completed', tiers: ['action'] }), playing)
  assert.deepEqual(direct(playing, { type: 'recovered', tiers: ['program'] }), playing)
  const leaving = run(IDLE, { type: 'completed', tiers: ['action'] }, { type: 'continue' })
  assert.deepEqual(direct(leaving, { type: 'completed', tiers: ['action'] }), leaving)
})

test('a failure shows the error tier and leaves on continue', () => {
  let s = direct(IDLE, { type: 'completed', tiers: ['action', 'week'] })
  s = direct(s, { type: 'failed' })
  assert.equal(currentTier(s), 'error')
  assert.equal(isLast(s), true)
  s = direct(s, { type: 'continue' })
  assert.equal(s.phase, 'leaving')
  assert.equal(direct(s, { type: 'left' }).phase, 'idle')
  // From idle too: a recovered event with nothing to build it from.
  assert.equal(currentTier(direct(IDLE, { type: 'failed' })), 'error')
})

test('a recovery plays from launch and says so', () => {
  const s = direct(IDLE, { type: 'recovered', tiers: ['week'] })
  assert.equal(s.source, 'recovery')
  assert.equal(currentTier(s), 'week')
  assert.equal(isLast(s), true)
})

test('nothing to play stays idle; events with nothing to act on change nothing', () => {
  assert.deepEqual(direct(IDLE, { type: 'completed', tiers: [] }), IDLE)
  assert.deepEqual(direct(IDLE, { type: 'continue' }), IDLE)
  assert.deepEqual(direct(IDLE, { type: 'left' }), IDLE)
  const playing = direct(IDLE, { type: 'completed', tiers: ['action'] })
  assert.deepEqual(direct(playing, { type: 'left' }), playing)
})

test('a recovered plan finds its day and week in the rows it came from', () => {
  const row = (event_type, payload) => ({ event_type, payload })
  assert.deepEqual(recoveredDay([row('week_complete', { week_number: 2 })], 20), { day: 10, week: 2 })
  assert.deepEqual(
    recoveredDay([row('action_complete', { day_number: 10 }), row('week_complete', { week_number: 2 })], 20),
    { day: 10, week: 2 },
  )
  assert.deepEqual(recoveredDay([row('action_complete', { day_number: 7 })], 20), { day: 7, week: 2 })
  assert.deepEqual(recoveredDay([row('program_complete', { program_name: 'x' })], 20), { day: 20, week: 4 })
  // A payload that is not what it should be falls back, never NaN.
  assert.deepEqual(recoveredDay([row('action_complete', null)], 20), { day: 20, week: 4 })
})
