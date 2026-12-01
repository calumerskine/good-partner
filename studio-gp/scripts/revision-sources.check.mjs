// node --test scripts/revision-sources.check.mjs   (from studio-gp/)
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readSources} from './revision-read.mjs'
import {EM_DASH_FIXES, parseCsv, parseLibrary, parseSequences, titleKey} from './revision-sources.mjs'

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
