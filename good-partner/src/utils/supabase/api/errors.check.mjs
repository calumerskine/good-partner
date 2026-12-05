import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DB_ERROR, dbErrorKind } from './errors.ts'

const migration = readFileSync(
  new URL('../../../../../supabase/migrations/20261205000001_v1_revision.sql', import.meta.url),
  'utf8',
)

test('each code maps to its key', () => {
  for (const [key, code] of Object.entries(DB_ERROR)) {
    assert.equal(dbErrorKind({ code, message: 'x' }), key, code)
  }
})

test('42501 is denied: a row-security refusal or no session, never a sign-out', () => {
  assert.equal(dbErrorKind({ code: '42501', message: 'new row violates row-level security policy for table "user_days"' }), 'denied')
  assert.equal(dbErrorKind({ code: '42501', message: 'email_in_use: not signed in' }), 'denied')
  assert.ok(!('notSignedIn' in DB_ERROR))
})

test('anything without a known code is other', () => {
  assert.equal(dbErrorKind(new Error('boom')), 'other')
  assert.equal(dbErrorKind(null), 'other')
  assert.equal(dbErrorKind(undefined), 'other')
  assert.equal(dbErrorKind('GP001'), 'other')
  assert.equal(dbErrorKind({ code: 'XX' }), 'other')
  assert.equal(dbErrorKind({ code: 1 }), 'other')
})

test('the codes are unique', () => {
  const codes = Object.values(DB_ERROR)
  assert.equal(new Set(codes).size, codes.length)
})

test('every code is raised by the migration', () => {
  for (const [key, code] of Object.entries(DB_ERROR)) {
    assert.ok(migration.includes(`errcode = '${code}'`), `${key} (${code}) is not raised in the migration`)
  }
})

test('every code the migration raises is listed', () => {
  const raised = new Set([...migration.matchAll(/errcode = '([^']+)'/g)].map((m) => m[1]))
  const listed = new Set(Object.values(DB_ERROR))
  for (const code of raised) assert.ok(listed.has(code), `${code} is raised but not in DB_ERROR`)
})
