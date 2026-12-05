// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/sanity/merge-copy.check.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COPY_FALLBACK } from '../../constants/copy/generated.ts'
import { mergeCopy } from './merge-copy.ts'

const FALLBACK = {
  s: { line: 'Hello', at: '18:30', limit: 4 },
  pool: ['one', 'two'],
  reasons: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
  quotes: [],
  nested: { inner: { word: 'Word' } },
}

test('null, undefined, a string and [] return the fallback', () => {
  assert.equal(mergeCopy(FALLBACK, null), FALLBACK)
  for (const raw of [undefined, 'x', []]) assert.deepEqual(mergeCopy(FALLBACK, raw), FALLBACK)
})

test("a filled string wins; '', '   ', a number and null take the fallback", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { line: ' Hi ' } }).s.line, ' Hi ')
  for (const line of ['', '   ', 3, null]) assert.equal(mergeCopy(FALLBACK, { s: { line } }).s.line, 'Hello')
})

test("a clock takes '07:30' and refuses '7:30', '24:00' and 'soon'", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { at: '07:30' } }).s.at, '07:30')
  for (const at of ['7:30', '24:00', 'soon']) assert.equal(mergeCopy(FALLBACK, { s: { at } }).s.at, '18:30')
})

test("a number takes 0 and 12 and refuses '4', NaN and null", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { limit: 0 } }).s.limit, 0)
  assert.equal(mergeCopy(FALLBACK, { s: { limit: 12 } }).s.limit, 12)
  for (const limit of ['4', NaN, null]) assert.equal(mergeCopy(FALLBACK, { s: { limit } }).s.limit, 4)
})

test("a pool keeps its non-empty lines; [] and ['', ' '] take the fallback", () => {
  assert.deepEqual(mergeCopy(FALLBACK, { pool: ['a', '', 'b'] }).pool, ['a', 'b'])
  for (const pool of [[], ['', ' ']]) assert.deepEqual(mergeCopy(FALLBACK, { pool }).pool, ['one', 'two'])
})

test("choices keep the fallback's values and order, with each non-empty CMS label", () => {
  const raw = { reasons: [{ _key: 'b', value: 'b', label: 'Bee' }, { value: 'a', label: '' }, { value: 'x', label: 'X' }] }
  assert.deepEqual(mergeCopy(FALLBACK, raw).reasons, [{ value: 'a', label: 'A' }, { value: 'b', label: 'Bee' }])
})

test('quotes: [] stays []; a half-filled entry is dropped; _key is stripped', () => {
  assert.deepEqual(mergeCopy(FALLBACK, { quotes: [] }).quotes, [])
  const raw = { quotes: [{ _key: 'k', quote: 'Good.', attribution: 'Sam' }, { quote: 'Half', attribution: '' }] }
  assert.deepEqual(mergeCopy(FALLBACK, raw).quotes, [{ quote: 'Good.', attribution: 'Sam' }])
})

test("a key the fallback lacks is dropped; a nested section missing in the CMS is the fallback's", () => {
  const out = mergeCopy(FALLBACK, { extra: 'x', s: { line: 'Hi', stray: 1 }, nested: 'oops' })
  assert.ok(!('extra' in out))
  assert.ok(!('stray' in out.s))
  assert.deepEqual(out.nested, FALLBACK.nested)
})

test('over the real COPY_FALLBACK, a full CMS merges to itself', () => {
  assert.deepEqual(mergeCopy(COPY_FALLBACK, structuredClone(COPY_FALLBACK)), COPY_FALLBACK)
})
