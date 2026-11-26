// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/author-rounds-plan.check.mjs   (from studio-gp/)
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {planRounds, SUMMARIES} from './author-rounds-plan.ts'
import {checkRounds} from '../../good-partner/src/components/onboarding/rounds.ts'

const DIMS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability'].map(
  (id) => ({id, name: id[0].toUpperCase() + id.slice(1)}),
)

const q = (key, extra = {}) => ({
  _key: `k-${key}`,
  key,
  title: `Question ${key}`,
  type: 'select_one',
  options: [
    {value: 'a', label: 'A', score: 1},
    {value: 'b', label: 'B', score: 4},
  ],
  ...extra,
})

// Two per dimension, deliberately not grouped, so the planner has to sort them.
const scored = [
  ...DIMS.map((d) => q(`${d.id}-1`, {dimension: d.id})),
  ...[...DIMS].reverse().map((d) => q(`${d.id}-2`, {dimension: d.id})),
]
const blind = q('blind', {
  isBlindSpot: true,
  options: DIMS.map((d) => ({value: d.id, label: d.name, mapsToDimension: d.id})),
})
const note = q('note', {type: 'text', isOpenText: true, options: undefined})

const makeFlow = () => ({
  _id: 'onboardingFlow',
  title: 'Onboarding',
  steps: [
    {_type: 'welcomeStep', _key: 'w', title: 'Welcome', ctaText: 'Go'},
    {_type: 'quizStep', _key: 'rel', title: 'About you', questions: [q('rel-1'), q('rel-2'), q('rel-3')]},
    {
      _type: 'quizStep',
      _key: 'scored',
      title: 'How you show up',
      subtitle: 'Twelve quick ones',
      showPreamble: true,
      showProgressBar: true,
      preamble: {title: 'Before we start', subtitle: 'Go with your gut', estimatedTime: '3', ctaText: 'Begin'},
      controlsConfig: {showControls: true},
      questions: [...scored, blind, note],
    },
    {_type: 'resultsStep', _key: 'res', title: 'Results', programCards: []},
  ],
})

let n = 0
const newKey = () => `fresh${++n}`
const plan = (flow = makeFlow()) => planRounds(flow, DIMS, newKey)

test('the scored step becomes six rounds in config order, then a cards step for the tail', () => {
  const {steps} = plan()
  const rounds = steps.filter((s) => s.layout === 'round')
  assert.deepEqual(
    rounds.map((s) => s.dimension),
    DIMS.map((d) => d.id),
  )
  assert.ok(rounds.every((s) => s.questions.length === 2 && s.questions.every((x) => x.dimension === s.dimension)))
  assert.equal(rounds[0].showPreamble, true)
  assert.ok(rounds[0].preamble)
  assert.ok(rounds.slice(1).every((s) => !s.preamble && s.showPreamble === false))
  const tail = steps[steps.indexOf(rounds[5]) + 1]
  assert.equal(tail.layout, 'cards')
  assert.deepEqual(
    tail.questions.map((x) => (x.isBlindSpot ? 'blind' : x.isOpenText ? 'note' : 'other')),
    ['blind', 'note'],
  )
})

test('every question key survives, and nothing else in the flow moves', () => {
  const before = makeFlow()
  const {steps} = plan(before)
  const keys = (list) => list.flatMap((s) => (s.questions ?? []).map((x) => x.key)).sort()
  assert.deepEqual(keys(steps), keys(before.steps))
  // questions are moved verbatim: same contents, same _key
  const flat = steps.flatMap((s) => s.questions ?? [])
  for (const orig of before.steps.flatMap((s) => s.questions ?? [])) {
    assert.deepEqual(flat.find((x) => x.key === orig.key), orig)
  }
  // the steps that were not the scored step are deep-equal, in the same order, at the ends
  const untouched = (list) => list.filter((s) => ['w', 'rel', 'res'].includes(s._key))
  assert.deepEqual(untouched(steps), untouched(before.steps))
  assert.deepEqual(
    steps.map((s) => s._key).filter((k) => ['w', 'rel', 'res'].includes(k)),
    ['w', 'rel', 'res'],
  )
  assert.equal(steps[0]._key, 'w')
  assert.equal(steps[1]._key, 'rel')
  assert.equal(steps.at(-1)._key, 'res')
})

test('the planner does not mutate its input', () => {
  const flow = makeFlow()
  const snapshot = JSON.stringify(flow)
  plan(flow)
  assert.equal(JSON.stringify(flow), snapshot)
})

test('each new step has a fresh unique _key', () => {
  const before = makeFlow()
  const {steps} = plan(before)
  const old = new Set(before.steps.map((s) => s._key))
  const fresh = steps.filter((s) => !old.has(s._key))
  assert.equal(fresh.length, 7) // six rounds and the tail
  assert.equal(new Set(steps.map((s) => s._key)).size, steps.length)
})

test('summaries match the design system plates and fit 40 characters', () => {
  const {summaries} = plan()
  const src = readFileSync(new URL('../../docs/design/ledge/screens-v2.js', import.meta.url), 'utf8')
  const block = src.match(/const SUMMARY = (\{[\s\S]*?\n\});/)[1]
  const SUMMARY = new Function(`return ${block}`)()
  assert.deepEqual(summaries, SUMMARY)
  assert.deepEqual(summaries, SUMMARIES)
  assert.ok(DIMS.every((d) => summaries[d.id] && summaries[d.id].length <= 40))
})

test('a flow already in rounds is returned unchanged', () => {
  const first = plan()
  const again = planRounds({...makeFlow(), steps: first.steps}, DIMS, newKey)
  assert.deepEqual(again.steps, first.steps)
  assert.deepEqual(again.summaries, first.summaries)
})

test('the planned flow satisfies the content check', () => {
  const {steps, summaries} = plan()
  const dims = DIMS.map((d) => ({id: d.id, summary: summaries[d.id]}))
  assert.deepEqual(checkRounds(steps, dims), [])
})

test('a flow it cannot re-author is refused, not guessed at', () => {
  const flow = makeFlow()
  flow.steps[2].questions.splice(0, 1) // presence now has one scored question
  assert.throws(() => plan(flow), /presence/)
})

// The live dataset (2026-11-25): the scored questions sit in three steps of four, the dimensions
// in config order are presence, expression, initiative, curiosity, reliability, resilience, and
// the blind spot and note already have a step of their own.
test('the live shape: three scored steps and an existing tail become six rounds then that tail', () => {
  const LIVE = ['presence', 'expression', 'initiative', 'curiosity', 'reliability', 'resilience'].map((id) => ({id, name: id}))
  const pair = (ids) => ids.flatMap((id) => [q(`${id}_1`, {dimension: id}), q(`${id}_2`, {dimension: id})])
  const tail = {_type: 'quizStep', _key: 'tail', title: 'One more thing', questions: [blind, note]}
  const flow = {
    _id: 'onboardingFlow',
    title: 'Onboarding',
    steps: [
      {_type: 'welcomeStep', _key: 'w', title: 'Welcome', ctaText: 'Go'},
      {_type: 'quizStep', _key: 'rel', title: 'Relationship', questions: [q('rel-1')]},
      {
        _type: 'quizStep',
        _key: 's1',
        title: 'How you show up',
        showPreamble: true,
        preamble: {title: 'Before we start', ctaText: 'Begin'},
        questions: pair(['presence', 'expression']),
      },
      {_type: 'quizStep', _key: 's2', title: 'How you invest', showPreamble: false, questions: pair(['initiative', 'curiosity'])},
      {_type: 'quizStep', _key: 's3', title: 'How you connect', showPreamble: false, questions: pair(['reliability', 'resilience'])},
      tail,
      {_type: 'resultsStep', _key: 'res', title: 'Results', programCards: []},
    ],
  }
  const {steps, summaries} = planRounds(flow, LIVE, newKey)
  assert.deepEqual(steps.map((s) => s._key).filter((k) => ['w', 'rel', 'tail', 'res'].includes(k)), ['w', 'rel', 'tail', 'res'])
  assert.equal(steps.length, 1 + 1 + 6 + 1 + 1)
  const rounds = steps.filter((s) => s.layout === 'round')
  assert.deepEqual(rounds.map((s) => s.dimension), LIVE.map((d) => d.id))
  assert.equal(rounds[0].showPreamble, true)
  assert.ok(rounds.slice(1).every((s) => !s.preamble && s.showPreamble === false))
  assert.equal(steps[steps.indexOf(rounds[5]) + 1], tail)
  assert.deepEqual(checkRounds(steps, LIVE.map((d) => ({id: d.id, summary: summaries[d.id]}))), [])
})
