// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/sanity/merge-copy.check.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COPY_BOUNDS, COPY_FALLBACK, COPY_LISTS } from '../../constants/copy/generated.ts'
import { COPY_CEILINGS, mergeCopy } from './merge-copy.ts'

const FALLBACK = {
  s: { line: 'Hello', at: '18:30', limit: 4 },
  pool: ['one', 'two'],
  reasons: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
  quotes: [],
  nested: { inner: { word: 'Word' } },
}
const SHAPE = { bounds: { 's.limit': { min: 1, max: 30, integer: true } }, lists: { quotes: ['quote', 'attribution'] } }
/** A shape that names nothing: numbers unbounded, no list fields. */
const NONE = { bounds: {}, lists: {} }

test('null, undefined, a string and [] return the fallback', () => {
  assert.equal(mergeCopy(FALLBACK, null, NONE), FALLBACK)
  for (const raw of [undefined, 'x', []]) assert.deepEqual(mergeCopy(FALLBACK, raw, NONE), FALLBACK)
})

test("a filled string wins; '', '   ', a number and null take the fallback", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { line: ' Hi ' } }, NONE).s.line, ' Hi ')
  for (const line of ['', '   ', 3, null]) assert.equal(mergeCopy(FALLBACK, { s: { line } }, NONE).s.line, 'Hello')
})

test("a clock takes '07:30' and refuses '7:30', '24:00' and 'soon'", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { at: '07:30' } }, NONE).s.at, '07:30')
  for (const at of ['7:30', '24:00', 'soon']) assert.equal(mergeCopy(FALLBACK, { s: { at } }, NONE).s.at, '18:30')
})

test("a number takes 0 and 12 and refuses '4', NaN and null", () => {
  assert.equal(mergeCopy(FALLBACK, { s: { limit: 0 } }, NONE).s.limit, 0)
  assert.equal(mergeCopy(FALLBACK, { s: { limit: 12 } }, NONE).s.limit, 12)
  for (const limit of ['4', NaN, null]) assert.equal(mergeCopy(FALLBACK, { s: { limit } }, NONE).s.limit, 4)
})

test('a number outside its schema bounds takes the fallback: zero, negative, too big, not whole', () => {
  assert.equal(mergeCopy(FALLBACK, { s: { limit: 12 } }, SHAPE).s.limit, 12)
  for (const limit of [0, -3, 31, 2.5]) assert.equal(mergeCopy(FALLBACK, { s: { limit } }, SHAPE).s.limit, 4)
})

test('the real bounds: a zero or negative wait, swap count or repeat window falls back', () => {
  const shape = { bounds: COPY_BOUNDS, lists: COPY_LISTS }
  const raw = structuredClone(COPY_FALLBACK)
  raw.paywall.variants.soft.waitSeconds = 0
  raw.today.swap.perProgram = -1
  raw.today.celebrationLines.noRepeatWithin = -2
  raw.onboarding.freeText.limit = 0
  const out = mergeCopy(COPY_FALLBACK, raw, shape)
  assert.equal(out.paywall.variants.soft.waitSeconds, COPY_FALLBACK.paywall.variants.soft.waitSeconds)
  assert.equal(out.today.swap.perProgram, COPY_FALLBACK.today.swap.perProgram)
  assert.equal(out.today.celebrationLines.noRepeatWithin, COPY_FALLBACK.today.celebrationLines.noRepeatWithin)
  assert.equal(out.onboarding.freeText.limit, COPY_FALLBACK.onboarding.freeText.limit)
  raw.paywall.variants.soft.waitSeconds = 6
  assert.equal(mergeCopy(COPY_FALLBACK, raw, shape).paywall.variants.soft.waitSeconds, 6)
})

test("a pool keeps its non-empty lines; [] and ['', ' '] take the fallback", () => {
  assert.deepEqual(mergeCopy(FALLBACK, { pool: ['a', '', 'b'] }, NONE).pool, ['a', 'b'])
  for (const pool of [[], ['', ' ']]) assert.deepEqual(mergeCopy(FALLBACK, { pool }, NONE).pool, ['one', 'two'])
})

test("choices keep the fallback's values and order, with each non-empty CMS label", () => {
  const raw = { reasons: [{ _key: 'b', value: 'b', label: 'Bee' }, { value: 'a', label: '' }, { value: 'x', label: 'X' }] }
  assert.deepEqual(mergeCopy(FALLBACK, raw, NONE).reasons, [{ value: 'a', label: 'A' }, { value: 'b', label: 'Bee' }])
})

test('quotes: [] stays []; a half-filled entry is dropped; _key and unknown fields are stripped', () => {
  assert.deepEqual(mergeCopy(FALLBACK, { quotes: [] }, SHAPE).quotes, [])
  const raw = { quotes: [{ _key: 'k', quote: 'Good.', attribution: 'Sam', extra: 'x' }, { quote: 'Half', attribution: '' }] }
  assert.deepEqual(mergeCopy(FALLBACK, raw, SHAPE).quotes, [{ quote: 'Good.', attribution: 'Sam' }])
})

test('a list merges by the fields its schema names, whatever they are', () => {
  const fb = { people: [] }
  const raw = { people: [{ name: 'A', role: 'B' }, { name: 'C' }] }
  assert.deepEqual(mergeCopy(fb, raw, { bounds: {}, lists: { people: ['name', 'role'] } }).people, [{ name: 'A', role: 'B' }])
  assert.deepEqual(COPY_LISTS['paywall.body.quotes'], ['quote', 'attribution'])
})

test("a key the fallback lacks is dropped; a nested section missing in the CMS is the fallback's", () => {
  const out = mergeCopy(FALLBACK, { extra: 'x', s: { line: 'Hi', stray: 1 }, nested: 'oops' }, NONE)
  assert.ok(!('extra' in out))
  assert.ok(!('stray' in out.s))
  assert.deepEqual(out.nested, FALLBACK.nested)
})

test('over the real COPY_FALLBACK, a full CMS merges to itself', () => {
  assert.deepEqual(mergeCopy(COPY_FALLBACK, structuredClone(COPY_FALLBACK), { bounds: COPY_BOUNDS, lists: COPY_LISTS }), COPY_FALLBACK)
})

// Final review M5: the swap trigger refuses a third swap (GP102), so a CMS figure above 2 is clamped to it, not shown
// as a link that fails.
test('the swaps per program are clamped to the database\'s 2; a lower figure stands', () => {
  const shape = { bounds: COPY_BOUNDS, lists: COPY_LISTS, ceilings: COPY_CEILINGS }
  const raw = structuredClone(COPY_FALLBACK)
  raw.today.swap.perProgram = 5
  assert.equal(mergeCopy(COPY_FALLBACK, raw, shape).today.swap.perProgram, 2)
  raw.today.swap.perProgram = 1
  assert.equal(mergeCopy(COPY_FALLBACK, raw, shape).today.swap.perProgram, 1)
  raw.today.swap.perProgram = 0
  assert.equal(mergeCopy(COPY_FALLBACK, raw, shape).today.swap.perProgram, 0)
})
