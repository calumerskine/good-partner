import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  toClock,
  toCompletionPatch,
  toCompletionRow,
  toDayPatch,
  toDayRow,
  toMilestoneEvent,
  toProfilePatch,
  toProfileRow,
  toRunRow,
  toSwapInsert,
  toSwapRow,
} from './rows.ts'

const SEQ = Array.from({ length: 20 }, (_, i) => `a${String(i + 1).padStart(2, '0')}`)
const T = '2026-12-05T09:15:00.123456+00:00'

const profileDb = (over = {}) => ({
  id: 'u1',
  living_situation: 'cohabitants',
  relationship_state: 'drifting',
  blindspot_dimension: 'expression',
  baseline_scores: { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 },
  relationship_age_months: 30,
  onboarding_completed_at: T,
  onboarding_free_text: 'we argue about chores',
  sealed_letter: 'be kind',
  sealed_letter_at: T,
  sealed_letter_opened_at: null,
  sealed_letter_asked_at: T,
  morning_time: '09:00:00',
  morning_time_changed_on: '2026-12-04',
  evening_time: '20:30:00',
  offers_opt_in: false,
  notification_asks: 1,
  soft_offer_seen_at: T,
  paywall_first_seen_at: null,
  subscription_status: 'free',
  created_at: T,
  ...over,
})

test('1 toClock', () => {
  assert.equal(toClock('09:00:00'), '09:00')
  assert.equal(toClock('20:30'), '20:30')
  assert.equal(toClock('07:05:00'), '07:05')
})

test('2 toRunRow maps every column and keeps the sequence order', () => {
  const r = toRunRow({
    id: 'r1', user_id: 'u1', program_id: 3, program_name: 'Showing up fully', profile: 'ldr-drifting',
    sequence: SEQ, status: 'active', enrolled_on: '2026-12-03', enrolled_at: T, completed_at: null,
  })
  assert.deepEqual(r, {
    id: 'r1', programId: 3, programName: 'Showing up fully', profile: 'ldr-drifting', sequence: SEQ,
    status: 'active', enrolledOn: '2026-12-03', enrolledAt: T, completedAt: null,
  })
  assert.notEqual(r.sequence, SEQ, 'the sequence is a copy')
})

test('3 toCompletionRow maps all eleven fields', () => {
  const r = toCompletionRow({
    id: 'c1', user_id: 'u1', user_program_id: 'r1', slot: 2, action_id: 'a02', dimension: 'presence',
    day_key: '2026-12-04', pulled_forward: false, feedback: 'noticed', note: 'coffee', celebration_line: null,
    completed_at: T,
  })
  assert.deepEqual(r, {
    id: 'c1', runId: 'r1', slot: 2, actionId: 'a02', dimension: 'presence', dayKey: '2026-12-04',
    pulledForward: false, feedback: 'noticed', note: 'coffee', celebrationLine: null, completedAt: T,
  })
  assert.equal(Object.keys(r).length, 11)
  assert.equal(r.pulledForward, false)
})

test('4 toCompletionPatch', () => {
  assert.deepEqual(toCompletionPatch({}), {})
  assert.deepEqual(toCompletionPatch({ note: null }), { note: null })
  assert.deepEqual(toCompletionPatch({ feedback: 'smiled' }), { feedback: 'smiled' })
  assert.deepEqual(toCompletionPatch({ feedback: undefined, note: 'x' }), { note: 'x' })
})

test('5 toDayPatch writes only what is given; null clears', () => {
  assert.deepEqual(toDayPatch({ runId: 'r1', dayKey: '2026-12-05', slot: 3 }),
    { user_program_id: 'r1', day_key: '2026-12-05', slot: 3 })
  const cleared = toDayPatch({ runId: 'r1', dayKey: '2026-12-05', slot: 3, remindAt: null })
  assert.equal(cleared.remind_at, null)
  assert.ok(Object.hasOwn(cleared, 'remind_at'))
  const partial = toDayPatch({ runId: 'r1', dayKey: '2026-12-05', slot: 3, state: 'active', onItAt: undefined })
  assert.equal(partial.state, 'active')
  assert.ok(!Object.hasOwn(partial, 'on_it_at'))
  assert.ok(!Object.hasOwn(partial, 'one_more'))
  const full = toDayPatch({ runId: 'r1', dayKey: 'd', slot: 4, state: 'closed', remindAt: T, onItAt: T,
    closedBy: 'notification', oneMore: true })
  assert.deepEqual(toDayRow({ ...full, user_id: 'u1' }),
    { runId: 'r1', dayKey: 'd', slot: 4, state: 'closed', remindAt: T, onItAt: T, closedBy: 'notification', oneMore: true })
})

test('swaps map both ways', () => {
  const insert = toSwapInsert({ runId: 'r1', slot: 4, originalActionId: 'a04', replacementActionId: 'x04',
    kind: 'backup', reason: null, programId: 1, profile: 'canonical' })
  assert.deepEqual(insert, { user_program_id: 'r1', slot: 4, program_id: 1, profile: 'canonical',
    original_action_id: 'a04', replacement_action_id: 'x04', kind: 'backup', reason: null })
  assert.deepEqual(toSwapRow({ ...insert, user_id: 'u1', created_at: T }), { runId: 'r1', slot: 4,
    originalActionId: 'a04', replacementActionId: 'x04', kind: 'backup', reason: null, createdAt: T })
})

test('6 toProfileRow maps all 21 fields and turns times into clocks', () => {
  const db = profileDb()
  const p = toProfileRow(db)
  assert.equal(Object.keys(p).length, 21)
  assert.equal(p.morningTime, '09:00')
  assert.equal(p.eveningTime, '20:30')
  assert.equal(p.baselineScores, db.baseline_scores)
  assert.equal(p.sealedLetter, 'be kind')
  assert.equal(p.morningTimeChangedOn, '2026-12-04')
  assert.equal(p.subscriptionStatus, 'free')
  assert.equal(p.paywallFirstSeenAt, null)
})

const PATCH_CASES = [
  ['livingSituation', 'ldr', 'living_situation'],
  ['relationshipState', 'strained', 'relationship_state'],
  ['blindspotDimension', 'curiosity', 'blindspot_dimension'],
  ['baselineScores', { presence: 1, expression: 2, initiative: 3, resilience: 4, curiosity: 5, reliability: 6 }, 'baseline_scores'],
  ['relationshipAgeMonths', 1200, 'relationship_age_months'],
  ['onboardingCompletedAt', T, 'onboarding_completed_at'],
  ['onboardingFreeText', 'free', 'onboarding_free_text'],
  ['sealedLetter', 'letter', 'sealed_letter'],
  ['sealedLetterAt', T, 'sealed_letter_at'],
  ['sealedLetterOpenedAt', T, 'sealed_letter_opened_at'],
  ['sealedLetterAskedAt', T, 'sealed_letter_asked_at'],
  ['morningTime', '07:30', 'morning_time'],
  ['morningTimeChangedOn', '2026-12-05', 'morning_time_changed_on'],
  ['eveningTime', '21:00', 'evening_time'],
  ['offersOptIn', true, 'offers_opt_in'],
  ['notificationAsks', 2, 'notification_asks'],
  ['softOfferSeenAt', T, 'soft_offer_seen_at'],
  ['paywallFirstSeenAt', T, 'paywall_first_seen_at'],
  ['subscriptionStatus', 'paid', 'subscription_status'],
]

test('7 toProfilePatch maps each key to its column', () => {
  assert.equal(PATCH_CASES.length, 19, 'every ProfileRow field but id and createdAt')
  for (const [key, value, column] of PATCH_CASES) {
    assert.deepEqual(toProfilePatch({ [key]: value }), { [column]: value }, key)
  }
  assert.deepEqual(toProfilePatch({ morningTime: '07:30' }), { morning_time: '07:30' })
  assert.deepEqual(toProfilePatch({ sealedLetter: undefined, offersOptIn: false }), { offers_opt_in: false })
  assert.deepEqual(toProfilePatch({ sealedLetter: null }), { sealed_letter: null })
  assert.deepEqual(toProfilePatch({}), {})
})

const eventDb = (over = {}) => ({
  id: 'e1', user_id: 'u1', event_type: 'stage_complete', payload: { user_program_id: 'r1', slot: 5 },
  created_at: T, processed_at: null, ...over,
})

test('8 toMilestoneEvent', () => {
  assert.deepEqual(toMilestoneEvent(eventDb()), { id: 'e1', type: 'stage_complete', runId: 'r1', slot: 5, createdAt: T })
  assert.deepEqual(toMilestoneEvent(eventDb({ event_type: 'program_complete', payload: { user_program_id: 'r1', slot: 20 } })),
    { id: 'e1', type: 'program_complete', runId: 'r1', slot: 20, createdAt: T })
  assert.equal(toMilestoneEvent(eventDb({ payload: { user_program_id: 'r1' } })), null, 'missing slot')
  assert.equal(toMilestoneEvent(eventDb({ payload: { slot: 5 } })), null, 'missing user_program_id')
  assert.equal(toMilestoneEvent(eventDb({ payload: { user_program_id: 'r1', slot: '5' } })), null, 'slot as a string')
  assert.equal(toMilestoneEvent(eventDb({ payload: null })), null, 'no payload')
  assert.equal(toMilestoneEvent(eventDb({ event_type: 'week_complete' })), null, 'an old event type')
})

test('9 round trip: a full patch comes back from toProfileRow', () => {
  const patch = Object.fromEntries(PATCH_CASES.map(([key, value]) => [key, value]))
  const back = toProfileRow({ ...profileDb(), ...toProfilePatch(patch) })
  for (const [key, value] of Object.entries(patch)) assert.deepEqual(back[key], value, key)
})
