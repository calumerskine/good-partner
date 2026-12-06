// node --test scripts/revision-sources.check.mjs   (from studio-gp/)
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readSources} from './revision-read.mjs'
import {
  applyMoves,
  DIMENSIONS,
  orderDimensions,
  EM_DASH_FIXES,
  MOVES,
  parseCsv,
  parseLibrary,
  parseSequences,
  pruneToFields,
  restructureSteps,
  SETUP_KEYS,
  titleKey,
} from './revision-sources.mjs'

test('csv: quotes, doubled quotes, commas and newlines inside a field', () => {
  const rows = parseCsv('a,b\r\n"one, two","say ""hi""\nthere"\n,\nlast,x\n')
  assert.deepEqual(rows, [{a: 'one, two', b: 'say "hi"\nthere'}, {a: 'last', b: 'x'}])
})

test('titles join across files whatever the apostrophe', () => {
  assert.equal(titleKey('Do One Small Thing That Says You’re  Still Here'), titleKey("do one small thing that says you're still here"))
})

test("the owner's files: 107 actions, 45 sequences of 20, four themes a program, no errors", () => {
  const src = readSources()
  assert.deepEqual(src.errors, [])
  assert.equal(src.actions.length, 107)
  assert.equal(src.actions.filter((a) => a.feedbackType === 'reaction').length, 82)
  assert.equal(src.actions.filter((a) => a.feedbackType === 'feeling').length, 25)
  assert.ok(src.actions.every((a) => a.estimatedMinutes === 5))
  assert.equal(src.sequences.length, 45)
  assert.ok(src.sequences.every((s) => s.slots.length === 20))
  assert.equal(src.sequences.filter((s) => s.programId === 8).length, 3)
  assert.deepEqual(src.themes[2].map((t) => t.theme), ['Stabilise', 'Stay open', 'Repair', 'Rebuild'])
  // The approved stage 1 order for program 1 (feedback doc, stage 1 order).
  const p1 = src.sequences.find((s) => s.programId === 1 && s.profile === 'canonical')
  assert.deepEqual(p1.slots.slice(0, 5).map((s) => s.action), [
    'Handle One Invisible Task', 'Morning Moment', 'Phone-Free First 10 Minutes', 'The Goodbye Ritual', 'Device-Free Meal',
  ])
})

test('the old vocabulary never reaches the CMS', () => {
  const {actions} = readSources()
  const states = new Set(actions.flatMap((a) => a.relationshipStateTags))
  assert.deepEqual([...states].sort(), ['all', 'drifting', 'strained', 'thriving'])
})

test('a bad row is an error, not a guess', () => {
  const head = 'Dimension,Old Category,Action Title,Living Sit.,Rel. State,Moment,Intensity,Description,Why it matters,Sources,Added,Feedback\n'
  const {errors} = parseLibrary(head + 'Presence,,A,all,happy,solo,easy,d,w,s,,reaction\n')
  assert.match(errors.join(), /state "happy"/)
  const swaps = 'Program,Profile,Slot,Stage,Action,Backup,Backup dimension,Alternate,Alternate dimension,Borrowed\n1. X,Canonical,1,1,A,B,,B,,no\n'
  const seq = parseSequences(swaps, ['A', 'B'])
  assert.match(seq.errors.join(), /backup equals alternate/)
  assert.match(seq.errors.join(), /not slots 1 to 20/)
})

test('every em dash rewrite removes the em dash', () => {
  for (const [from, to] of Object.entries(EM_DASH_FIXES)) {
    assert.ok(from.includes('—'), from)
    assert.ok(!to.includes('—'), to)
  }
})

// --- the v1 shape -----------------------------------------------------------------------------------------

const opt = (value, score, extra = {}) => ({_key: `o-${value}`, _type: 'object', value, label: value, score, ...extra})
const card = (key, dimension, extra = {}) => ({
  _key: `q-${key}`, _type: 'onboardingQuestion', key, title: `${key}?`, type: 'select_one', dimension, subtext: 'old',
  options: [opt('rarely', 10), opt('sometimes', 35), opt('often', 62), opt('almost_always', 90)], ...extra,
})
const DIMS = ['presence', 'expression', 'initiative', 'curiosity', 'reliability', 'resilience']
/** The 26 November shape: a setup quiz step, six rounds, a tail step (blind spot, free text), the paywall, the bridge. */
const oldSteps = () => [
  {_key: 'w', _type: 'welcomeStep', title: 'Welcome'},
  {_key: 's', _type: 'quizStep', title: 'Relationship', questions: SETUP_KEYS.map((k) => ({...card(k, undefined), type: k.endsWith('months') ? 'number' : 'select_one'}))},
  ...DIMS.map((d) => ({_key: `r-${d}`, _type: 'quizStep', layout: 'round', dimension: d, questions: [card(`${d}_1`, d), card(`${d}_2`, d)]})),
  {_key: 't', _type: 'quizStep', questions: [
    card('blind_spot', undefined, {isBlindSpot: true, options: DIMS.map((d) => opt(d, undefined, {mapsToDimension: d}))}),
    {_key: 'q-open', _type: 'onboardingQuestion', key: 'open_text', title: 'Old title', type: 'text', isOpenText: true, subtext: 's', placeholder: 'p'},
  ]},
  {_key: 'res', _type: 'resultsStep'}, {_key: 'ov', _type: 'programOverviewStep'}, {_key: 'acc', _type: 'accountCreationStep'},
  {_key: 'pay', _type: 'paywallStep'}, {_key: 'br', _type: 'bridgeStep'},
]

test('restructureSteps: the old flow becomes the six v1 steps, 13 cards then the free text, retitled', () => {
  const {steps, errors} = restructureSteps(oldSteps(), 'New title')
  assert.deepEqual(errors, [])
  assert.deepEqual(steps.map((s) => s._type === 'flowStep' ? s.kind : s._key), ['welcome', 'setup', 'quiz', 'results', 'program', 'account'])
  const qs = steps[2].questions
  assert.equal(qs.length, 14)
  assert.ok(qs.slice(0, 13).every((q) => q.type === 'select_one' && !q.isOpenText))
  assert.equal(qs[12].key, 'blind_spot')
  assert.equal(qs[13].key, 'open_text')
  assert.equal(qs[13].title, 'New title')
  for (const q of qs) for (const k of ['subtext', 'placeholder']) assert.ok(!(k in q), `${q.key} keeps ${k}`)
  assert.ok(qs.every((q) => !SETUP_KEYS.includes(q.key)))
  assert.equal(qs[0].options[0]._key, 'o-rarely')
})

test('restructureSteps: an answer keeps only its schema fields', () => {
  const steps = oldSteps()
  steps[2].questions[0].options[0].weight = 3
  const {steps: out} = restructureSteps(steps, 'x')
  assert.deepEqual(Object.keys(out[2].questions[0].options[0]).sort(), ['_key', '_type', 'label', 'score', 'value'])
})

test('restructureSteps: over its own output it changes nothing', () => {
  const once = restructureSteps(oldSteps(), 'New title').steps
  const twice = restructureSteps(once, 'New title')
  assert.deepEqual(twice.errors, [])
  assert.deepEqual(twice.steps, once)
})

test('restructureSteps: 12 cards is an error', () => {
  const steps = oldSteps()
  steps[2].questions.pop()
  assert.match(restructureSteps(steps, 'x').errors.join(), /12 cards, expected 13/)
})

test('restructureSteps: two free-text questions is an error', () => {
  const steps = oldSteps()
  steps.at(-6).questions.push({_key: 'q-open2', key: 'open_2', type: 'text', isOpenText: true})
  assert.match(restructureSteps(steps, 'x').errors.join(), /exactly one free-text question, found 2/)
})

test('applyMoves: a blank target takes the source; a filled target keeps its value', () => {
  const doc = {_id: 'p', a: 'old a', b: {heading: 'old b'}, x: {y: 'kept'}}
  const {doc: out, moved} = applyMoves(doc, {'n.a': 'a', 'n.b': 'b.heading', 'x.y': 'a', 'n.c': 'missing'})
  assert.deepEqual(out.n, {a: 'old a', b: 'old b'})
  assert.equal(out.x.y, 'kept')
  assert.equal(moved.length, 2)
  assert.equal(doc.n, undefined, 'never mutates')
})

test('MOVES names an old source for every target, and no target twice', () => {
  for (const [id, moves] of Object.entries(MOVES)) {
    assert.ok(Object.keys(moves).length > 0, id)
    for (const [target, source] of Object.entries(moves)) assert.notEqual(target, source, `${id}.${target}`)
  }
})

test('pruneToFields: unknown keys and inline _type go, document underscore keys and arrays stay', () => {
  const defs = [
    {name: 'sec', type: 'object', fields: [{name: 'a', type: 'string'}, {name: 'st', type: 'object', fields: [{name: 'heading', type: 'string'}]}]},
    {name: 'list', type: 'array'},
  ]
  const doc = {_id: 'd', _type: 'page', old: 1, sec: {a: 'A', gone: 'x', st: {_type: 'screenState', heading: 'H', body: 'B'}}, list: [{_type: 'x', any: 1}]}
  const {value, removed} = pruneToFields(doc, defs, 'd')
  assert.deepEqual(value, {_id: 'd', _type: 'page', sec: {a: 'A', st: {heading: 'H'}}, list: [{_type: 'x', any: 1}]})
  assert.deepEqual(removed.sort(), ['d.old', 'd.sec.gone', 'd.sec.st._type', 'd.sec.st.body'])
})

test("config.dimensions are put in the design's order, every member and field kept, idempotent", () => {
  const dim = (id) => ({_key: `k-${id}`, _type: 'dimension', id: {current: id}, name: id, bands: [{_key: 'b', min: 0}]})
  const asHeld = ['presence', 'expression', 'initiative', 'curiosity', 'reliability', 'resilience'].map(dim)
  const ordered = orderDimensions(asHeld)
  assert.deepEqual(ordered.map((d) => d.id.current), DIMENSIONS)
  // A move, not a rebuild: the same objects, keys and all.
  for (const d of ordered) assert.equal(d, asHeld.find((x) => x._key === d._key))
  assert.deepEqual(orderDimensions(ordered), ordered)
  // An id outside the six keeps its place after them, so nothing is lost (the import's own checks report it).
  const stray = {_key: 'k-x', id: {current: 'stray'}}
  assert.deepEqual(orderDimensions([stray, ...asHeld]).map((d) => d.id.current), [...DIMENSIONS, 'stray'])
})
