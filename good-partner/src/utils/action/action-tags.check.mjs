import assert from 'node:assert/strict'
import test from 'node:test'
import { actionTags } from './action-tags.ts'

const labels = {
  minutesUnit: 'min',
  moments: { solo: 'On your own', presence: 'Together', conversation: 'A conversation' },
  effort: { easy: 'Easy', moderate: 'Moderate', vulnerable: 'Vulnerable' },
}
const action = (over = {}) => ({
  estimatedMinutes: 15,
  momentTag: 'conversation',
  intensityLevel: 'vulnerable',
  ...over,
})

test('moment "all" is omitted', () => {
  const tags = actionTags(action({ momentTag: 'all' }), labels)
  assert.equal(tags.moment, null)
  assert.equal(tags.a11y, ', 15 minutes, Vulnerable')
})

test('each moment carries its icon and word', () => {
  assert.deepEqual(actionTags(action({ momentTag: 'solo' }), labels).moment, { icon: 'user', label: 'On your own' })
  assert.deepEqual(actionTags(action({ momentTag: 'presence' }), labels).moment, { icon: 'pair', label: 'Together' })
  assert.deepEqual(actionTags(action({ momentTag: 'conversation' }), labels).moment, { icon: 'chat', label: 'A conversation' })
})

test('missing minutes is omitted', () => {
  const tags = actionTags(action({ estimatedMinutes: undefined }), labels)
  assert.equal(tags.minutes, null)
  assert.equal(tags.a11y, ', A conversation, Vulnerable')
})

test('zero minutes is omitted too', () => {
  assert.equal(actionTags(action({ estimatedMinutes: 0 }), labels).minutes, null)
})

test('minutes read "{n} {unit}"', () => {
  assert.equal(actionTags(action(), labels).minutes, '15 min')
})

test('effort maps easy→1 moderate→2 vulnerable→3', () => {
  const level = (intensityLevel) => actionTags(action({ intensityLevel }), labels).effort
  assert.deepEqual(level('easy'), { level: 1, word: 'Easy' })
  assert.deepEqual(level('moderate'), { level: 2, word: 'Moderate' })
  assert.deepEqual(level('vulnerable'), { level: 3, word: 'Vulnerable' })
})

test('a11y reads ", 15 minutes, A conversation, Vulnerable"', () => {
  assert.equal(actionTags(action(), labels).a11y, ', 15 minutes, A conversation, Vulnerable')
})

test('the widest visible text is "15 min" + "A conversation"', () => {
  const tags = actionTags(action(), labels)
  assert.ok(tags.minutes.length + tags.moment.label.length <= 22)
})

test('a missing momentTag is omitted, like "all"', () => {
  const tags = actionTags(action({ momentTag: undefined }), labels)
  assert.equal(tags.moment, null)
  assert.equal(tags.a11y, ', 15 minutes, Vulnerable')
})

test('an unknown momentTag is omitted', () => {
  const tags = actionTags(action({ momentTag: 'elsewhere' }), labels)
  assert.equal(tags.moment, null)
  assert.ok(!tags.a11y.includes('undefined'))
})

test('a missing intensityLevel gives no effort and no "undefined" in the label', () => {
  const tags = actionTags(action({ intensityLevel: undefined }), labels)
  assert.equal(tags.effort, null)
  assert.equal(tags.a11y, ', 15 minutes, A conversation')
  assert.ok(!tags.a11y.includes('undefined'))
})

test('an unknown intensityLevel gives no effort', () => {
  const tags = actionTags(action({ intensityLevel: 'extreme' }), labels)
  assert.equal(tags.effort, null)
  assert.ok(!tags.a11y.includes('undefined'))
})

test('an action with none of the three has an empty line and label', () => {
  const tags = actionTags({}, labels)
  assert.deepEqual(tags, { minutes: null, moment: null, effort: null, a11y: '' })
})
