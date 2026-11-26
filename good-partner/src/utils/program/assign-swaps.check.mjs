import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { assignProgramSwaps, assignSwaps } from './assign-swaps.ts'

const a = (id, o = {}) => ({
  id,
  primaryDimensionTag: 'presence',
  livingSituationTags: ['cohabitants'],
  relationshipStateTags: ['all'],
  momentTag: 'presence',
  intensityLevel: 'easy',
  estimatedMinutes: 10,
  ...o,
})
const ldr = { livingSituationTags: ['ldr'] }

test('a cohabitants-only day gets a same-dimension ldr sibling', () => {
  const lib = [a('home'), a('call', ldr), a('other-dim', { ...ldr, primaryDimensionTag: 'expression' })]
  assert.deepEqual(assignSwaps(['home'], 'ldr', lib), { 1: 'call' })
})

test('keys are 1-based day numbers; days that fit get no entry', () => {
  const lib = [a('home'), a('fits', { livingSituationTags: ['all'] }), a('call', ldr)]
  assert.deepEqual(assignSwaps(['fits', 'home'], 'ldr', lib), { 2: 'call' })
})

test('a sibling is never used twice', () => {
  const lib = [a('h1'), a('h2'), a('call', ldr)]
  assert.deepEqual(assignSwaps(['h1', 'h2'], 'ldr', lib), { 1: 'call' })
})

test('a sibling never comes from the program\'s own days', () => {
  const lib = [a('home'), a('own-call', ldr)]
  assert.deepEqual(assignSwaps(['home', 'own-call'], 'ldr', lib), {})
})

test('effort never rises', () => {
  const lib = [a('home', { intensityLevel: 'moderate' }), a('hard', { ...ldr, intensityLevel: 'vulnerable' })]
  assert.deepEqual(assignSwaps(['home'], 'ldr', lib), {})
  const lower = [...lib, a('soft', { ...ldr, intensityLevel: 'easy' })]
  assert.deepEqual(assignSwaps(['home'], 'ldr', lower), { 1: 'soft' })
})

test('ranking: same moment, then nearest minutes, then the situation over all, then id', () => {
  const home = a('home', { momentTag: 'conversation', estimatedMinutes: 10 })
  const pick = (...sibs) => assignSwaps(['home'], 'ldr', [home, ...sibs])[1]
  assert.equal(
    pick(a('near', { ...ldr, momentTag: 'solo', estimatedMinutes: 10 }), a('same', { ...ldr, momentTag: 'conversation', estimatedMinutes: 30 })),
    'same',
  )
  assert.equal(
    pick(a('far', { ...ldr, estimatedMinutes: 30 }), a('close', { ...ldr, estimatedMinutes: 12 })),
    'close',
  )
  assert.equal(
    pick(a('b-all', { livingSituationTags: ['all'] }), a('c-ldr', ldr)),
    'c-ldr',
  )
  assert.equal(pick(a('z', ldr), a('m', ldr)), 'm')
})

test('no living situation means no swaps', () => {
  assert.deepEqual(assignSwaps(['home'], null, [a('home'), a('call', ldr)]), {})
})

test('no candidate means no entry, never an empty day', () => {
  assert.deepEqual(assignSwaps(['home'], 'ldr', [a('home')]), {})
})

test('a missing moment or minutes on the authored day still ranks', () => {
  const lib = [a('home', { momentTag: undefined, estimatedMinutes: undefined }), a('call', ldr)]
  assert.deepEqual(assignSwaps(['home'], 'ldr', lib), { 1: 'call' })
})

test('the real library: program 3 covers 6 of its 8 long-distance misfit days', () => {
  const json = JSON.parse(
    readFileSync(new URL('../../../../studio-gp/data/library-v4.json', import.meta.url), 'utf8'),
  )
  const lib = json.actions.map(({ actionId, ...rest }) => ({ id: actionId, ...rest }))
  const program = json.programs.find((p) => p.programId === 3)
  const days = program.weeks.flatMap((w) => w.actions).map((id) => id.replace(/^action-/, ''))
  assert.equal(days.length, 20)
  const byId = new Map(lib.map((x) => [x.id, x]))
  const misfits = days.filter((id) => {
    const t = byId.get(id).livingSituationTags
    return !t.includes('all') && !t.includes('ldr')
  })
  assert.equal(misfits.length, 8)
  const swaps = assignSwaps(days, 'ldr', lib)
  assert.equal(Object.keys(swaps).length, 6)
  for (const [day, id] of Object.entries(swaps)) {
    assert.ok(misfits.includes(days[Number(day) - 1]))
    assert.ok(!days.includes(id))
  }
  assert.equal(new Set(Object.values(swaps)).size, 6)
})

test('assignProgramSwaps slots days by week, five to a week, even when a week is short', () => {
  const lib = [a('h1'), a('h2'), a('h3'), a('call', ldr), a('call2', ldr)]
  const program = {
    weeks: [
      { actions: ['action-h1', 'action-h2'] }, // days 1-2; days 3-5 are empty slots
      { actions: ['action-h3'] }, // day 6, not day 3
    ],
  }
  assert.deepEqual(assignProgramSwaps(program, 'ldr', lib), { 1: 'call', 2: 'call2' })
  const second = { weeks: [{ actions: ['action-h1'] }, { actions: ['action-h3'] }] }
  assert.deepEqual(assignProgramSwaps(second, 'ldr', lib), { 1: 'call', 6: 'call2' })
  assert.deepEqual(assignProgramSwaps({ weeks: [{}] }, 'ldr', lib), {})
  assert.deepEqual(assignProgramSwaps(second, null, lib), {})
})
