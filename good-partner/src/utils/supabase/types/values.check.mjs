// The offline half of database.ts's diff rule: every check list in the SQL
// equals its tuple in values.ts, as a set.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as V from './values.ts'

const migrations = new URL('../../../../../supabase/migrations/', import.meta.url)
const revision = readFileSync(new URL('20261205000001_v1_revision.sql', migrations), 'utf8')
const initial = readFileSync(new URL('20260521000001_initial_schema.sql', migrations), 'utf8')

const values = (list) => [...list.matchAll(/'([^']*)'/g)].map((m) => m[1]).sort()
const sorted = (tuple) => [...tuple].sort()

/** The values of `constraint <name> check (<col> in (...))` in the revision migration. */
function named(name) {
  const m = revision.match(new RegExp(`constraint ${name}\\s+check \\((\\w+) in \\(([^)]*)\\)\\)`))
  assert.ok(m, `constraint ${name} not found as "check (<col> in (...))"`)
  return { column: m[1], values: values(m[2]) }
}

const NAMED = [
  ['profiles_blindspot_dimension_check', 'blindspot_dimension', V.DIMENSIONS],
  ['profiles_subscription_status_check', 'subscription_status', V.SUBSCRIPTION_STATUSES],
  ['user_programs_profile_check', 'profile', V.PROFILE_KEYS],
  ['user_programs_status_check', 'status', V.RUN_STATUSES],
  ['user_action_completions_dimension_check', 'dimension', V.DIMENSIONS],
  ['user_action_completions_feedback_check', 'feedback', V.FEEDBACKS],
  ['user_days_state_check', 'state', V.DAY_STATES],
  ['user_days_closed_by_check', 'closed_by', V.CLOSED_BY],
  ['user_swaps_profile_check', 'profile', V.PROFILE_KEYS],
  ['user_swaps_kind_check', 'kind', V.SWAP_KINDS],
  ['user_swaps_reason_check', 'reason', V.SWAP_REASONS],
  ['user_event_queue_event_type_check', 'event_type', V.EVENT_TYPES],
]

for (const [name, column, tuple] of NAMED) {
  test(`${name} allows exactly its tuple`, () => {
    const found = named(name)
    assert.equal(found.column, column)
    assert.deepEqual(found.values, sorted(tuple))
  })
}

// Unnamed in the first migration; matched by column.
for (const [column, tuple] of [
  ['living_situation', V.LIVING_SITUATIONS],
  ['relationship_state', V.RELATIONSHIP_STATES],
]) {
  test(`profiles.${column} (initial schema) allows exactly its tuple`, () => {
    const m = initial.match(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\)`))
    assert.ok(m, `${column} check not found`)
    assert.deepEqual(values(m[1]), sorted(tuple))
  })
}

test('private.valid_scores checks exactly the six dimensions', () => {
  const body = revision.slice(revision.indexOf('function private.valid_scores'))
  const m = body.match(/foreach k in array array\[([^\]]*)\]/)
  assert.ok(m, 'the key list in valid_scores not found')
  assert.deepEqual(values(m[1]), sorted(V.DIMENSIONS))
})

test('every tuple is free of repeats', () => {
  for (const [key, tuple] of Object.entries(V)) {
    assert.equal(new Set(tuple).size, tuple.length, key)
  }
})
