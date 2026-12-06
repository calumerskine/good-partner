// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/sanity/normalise.check.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CONFIG_FALLBACK } from '../../constants/copy/generated.ts'
import { ContentError, inDesignOrder, SETUP_KEYS, toActions, toAppConfig, toOnboarding, toPrograms, toSequences } from './normalise.ts'

const DIMS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
const dim = (id, bands = [{ min: 0, max: 100, label: 'all', copy: 'x' }]) => ({ id, name: id, description: `${id}.`, bands })
const config = (dims = DIMS.map((d) => dim(d)), scoreSteps = { perAction: 2, completionBonus: 7 }) => ({ dimensions: dims, scoreSteps })

// The spider draws the dimensions in the config's order, and the order settles ties for Strongest and Where to grow:
// it must be the design's (`DIMS` in docs/design/ledge/tokens.js). The order is content; check:content holds it.
test("the design's dimension order: presence, expression, initiative, resilience, curiosity, reliability", () => {
  assert.equal(inDesignOrder(DIMS), true)
  assert.equal(inDesignOrder(['presence', 'expression', 'initiative', 'curiosity', 'reliability', 'resilience']), false)
  assert.equal(inDesignOrder(DIMS.slice(0, 5)), false)
})

test('config: five dimensions throws ContentError', () => {
  assert.throws(() => toAppConfig(config(DIMS.slice(0, 5).map((d) => dim(d)))), ContentError)
})

test('config: a duplicate dimension throws', () => {
  assert.throws(() => toAppConfig(config([...DIMS.map((d) => dim(d)), dim('presence')])), ContentError)
})

test('config: a missing document throws', () => {
  assert.throws(() => toAppConfig(null), ContentError)
})

test('config: bands are sorted by min and a missing label is empty', () => {
  const dims = DIMS.map((d) => dim(d, [{ min: 61, max: 100, copy: 'high' }, { min: 0, max: 39, label: 'low', copy: 'low' }, { min: 40, max: 60, label: 'mid', copy: 'mid' }]))
  const out = toAppConfig(config(dims))
  assert.deepEqual(out.dimensions[0].bands.map((b) => b.min), [0, 40, 61])
  assert.equal(out.dimensions[0].bands[2].label, '')
  assert.deepEqual(out.dimensions.map((d) => d.id), DIMS)
  assert.deepEqual(out.scoreSteps, { perAction: 2, completionBonus: 7 })
})

test('config: a scoreSteps value outside its schema bounds takes the fallback', () => {
  assert.deepEqual(toAppConfig(config(undefined, { perAction: -1, completionBonus: 99 })).scoreSteps, CONFIG_FALLBACK.scoreSteps)
})

test('config: scoreSteps missing takes CONFIG_FALLBACK, leaf by leaf', () => {
  assert.deepEqual(toAppConfig({ dimensions: DIMS.map((d) => dim(d)) }).scoreSteps, CONFIG_FALLBACK.scoreSteps)
  assert.equal(toAppConfig(config(undefined, { perAction: 3 })).scoreSteps.completionBonus, CONFIG_FALLBACK.scoreSteps.completionBonus)
})

const stage = (i, intensity = 'easy') => ({ theme: `T${i}`, intent: `I${i}`, intensity })
const program = (programId, extra = {}) => ({
  programId, name: `P${programId}`, primaryDimension: 'presence', supportingDimension: 'curiosity',
  eligibilityCriteria: ['thriving', 'healthy'], minCompletedPrograms: null, nextPrograms: [2, null, 'x'],
  reasonInDifficulty: 'Because.', stages: [1, 2, 3, 4].map((i) => stage(i)), ...extra,
})

test('programs: three stages, a bad intensity or a bad primary is dropped', () => {
  const out = toPrograms([
    program(1, { stages: [1, 2, 3].map((i) => stage(i)) }),
    program(2, { stages: [stage(1), stage(2), stage(3), stage(4, 'hard')] }),
    program(3, { primaryDimension: 'focus' }),
    program(4),
  ])
  assert.deepEqual(out.map((p) => p.programId), [4])
})

test("programs: reasonInDifficulty '' is null; eligibility filtered; defaults; sorted by id", () => {
  const out = toPrograms([program(5, { reasonInDifficulty: '' }), program(2)])
  assert.deepEqual(out.map((p) => p.programId), [2, 5])
  assert.equal(out[1].reasonInDifficulty, null)
  assert.equal(out[0].reasonInDifficulty, 'Because.')
  assert.deepEqual(out[0].eligibilityCriteria, ['thriving'])
  assert.equal(out[0].minCompletedPrograms, 0)
  assert.deepEqual(out[0].nextPrograms, [2])
  assert.equal(out[0].stages.length, 4)
})

const action = (actionId, extra = {}) => ({
  actionId, title: 'T', description: 'D', rationale: 'R', sources: 'A (1999); B (2010);  ',
  dimension: 'presence', moment: 'solo', intensity: 'easy', estimatedMinutes: 5, feedbackType: 'reaction', ...extra,
})

test('actions: estimatedMinutes null or a bad feedbackType is dropped', () => {
  const out = toActions([action('a'), action('b', { estimatedMinutes: null }), action('c', { feedbackType: 'reflection' })])
  assert.deepEqual(Object.keys(out), ['a'])
})

test('actions: sources split on ;, trimmed, blanks dropped; null gives []; rationale defaults', () => {
  const out = toActions([action('a'), action('b', { sources: null, rationale: null })])
  assert.deepEqual(out.a.sources, ['A (1999)', 'B (2010)'])
  assert.deepEqual(out.b.sources, [])
  assert.equal(out.b.rationale, '')
})

const slots = (n) => Array.from({ length: n }, (_, i) => ({ action: `a${i}`, backup: `b${i}`, alternate: `x${i}` }))

test("sequences: 19 slots or profile 'tension' is dropped", () => {
  const out = toSequences([
    { programId: 1, profile: 'canonical', slots: slots(20) },
    { programId: 1, profile: 'ldr', slots: slots(19) },
    { programId: 1, profile: 'tension', slots: slots(20) },
    { programId: 1, profile: 'drifting', slots: [...slots(19), { action: 'a', backup: null, alternate: 'x' }] },
  ])
  assert.deepEqual(out.map((s) => s.profile), ['canonical'])
})

const FREE = { key: 'open_text', title: 'Free?', type: 'text', isOpenText: true }
const card = (key, extra = {}) => ({
  key, title: `${key}?`, type: 'select_one', dimension: 'presence', isBlindSpot: null, isOpenText: null,
  options: [{ value: 'rarely', label: 'Rarely', score: 10, mapsToDimension: null }, { value: 'often', label: 'Often', score: 62 }], ...extra,
})

test('onboarding: an open-text question placed first comes out last, with its key', () => {
  const free = { key: 'open_text', title: 'Free?', type: 'text', isOpenText: true, options: null }
  const out = toOnboarding({ questions: [free, card('a'), card('b')] })
  assert.deepEqual(out.questions.map((q) => q.key), ['a', 'b', 'open_text'])
  assert.equal(out.keys.openText, 'open_text')
  assert.deepEqual(out.questions[2].options, [])
  assert.deepEqual(out.keys, { living: SETUP_KEYS.living, state: SETUP_KEYS.state, months: SETUP_KEYS.months, openText: 'open_text' })
  assert.deepEqual(Object.values(SETUP_KEYS), ['living_situation', 'relationship_state', 'relationship_age_months'])
})

test('onboarding: isBlindSpot null is false; the blind spot keeps mapsToDimension with score null', () => {
  const blind = card('blind_spot', {
    isBlindSpot: true, dimension: null,
    options: DIMS.map((d) => ({ value: d, label: d, mapsToDimension: d })),
  })
  const out = toOnboarding({ questions: [card('a'), blind, FREE] })
  assert.equal(out.questions[0].isBlindSpot, false)
  assert.equal(out.questions[0].isOpenText, false)
  assert.equal(out.questions[1].dimension, null)
  assert.deepEqual(out.questions[1].options.map((o) => o.mapsToDimension), DIMS)
  assert.ok(out.questions[1].options.every((o) => o.score === null))
})

test('programs: none usable throws ContentError', () => {
  assert.throws(() => toPrograms([]), ContentError)
  assert.throws(() => toPrograms(null), ContentError)
  assert.throws(() => toPrograms([program(1, { primaryDimension: 'focus' })]), ContentError)
})

test('actions: none usable throws ContentError', () => {
  assert.throws(() => toActions([]), ContentError)
  assert.throws(() => toActions([action('b', { estimatedMinutes: null })]), ContentError)
})

test('sequences: a program with no usable sequence throws ContentError', () => {
  assert.throws(() => toSequences([]), ContentError)
  assert.throws(() => toSequences([{ programId: 1, profile: 'canonical', slots: slots(19) }]), ContentError)
})

test('onboarding: a missing document, no cards or no free text throws ContentError', () => {
  assert.throws(() => toOnboarding(null), ContentError)
  assert.throws(() => toOnboarding({ questions: [FREE] }), ContentError)
  assert.throws(() => toOnboarding({ questions: [card('a')] }), ContentError)
})

test('onboarding: a second free text, a stray type and an undealable card are dropped', () => {
  const out = toOnboarding({ questions: [
    card('a'), card('n', { type: 'number' }), card('one', { options: [{ value: 'x', label: 'X' }] }),
    card('blank', { options: [{ value: '', label: 'X' }, { value: 'y', label: 'Y' }] }),
    FREE, { ...FREE, key: 'open_2' },
  ] })
  assert.deepEqual(out.questions.map((q) => q.key), ['a', 'open_text'])
})
