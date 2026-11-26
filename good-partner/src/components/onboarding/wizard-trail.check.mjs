// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/wizard-trail.check.mjs
// The wizard's back history. A wrong pop re-runs sign-in sync (an account step landed on with a
// session), strands a signed-in user on welcome, or — with indices instead of ids — skips the
// trial when signing in shortens the flattened list.
import assert from 'node:assert/strict'
import test from 'node:test'
import { backTrail, hydrateTrail, nextLanding, pushTrail, trailTop } from './wizard-trail.ts'
import { acceptsPress } from './hud-guard.ts'
import { flattenSteps, getStepId } from './flatten-steps.ts'

const quiz = (key, questionKeys, preamble) => ({
  _type: 'quizStep',
  _key: key,
  title: key,
  preamble: preamble ? { title: 'Ready?', ctaText: 'Start' } : undefined,
  showPreamble: preamble,
  questions: questionKeys.map((k) => ({ key: k, title: k, type: 'select_one' })),
})

// The live order (spec §7): the account step follows the overview, not the welcome.
const flow = [
  { _type: 'welcomeStep', _key: 'w', title: 'Hi', ctaText: 'Go' },
  quiz('q1', ['a', 'b'], false),
  quiz('q2', ['c'], true),
  { _type: 'resultsStep', _key: 'r', title: 'Results', programCards: [] },
  { _type: 'programOverviewStep', _key: 'o', title: 'Overview', freeWeekCta: 'Go' },
  { _type: 'accountCreationStep', _key: 'acc', title: 'Account' },
  { _type: 'paywallStep', _key: 'trial', title: 'Trial' },
  { _type: 'bridgeStep', _key: 'bridge', title: 'Bridge' },
]
const listFor = (hasSession) =>
  flattenSteps(flow, hasSession).map((s) => ({ id: getStepId(s), type: s._type }))
const ids = (steps) => steps.map((s) => s.id)

test('back pops one step at a time', () => {
  const steps = listFor(false)
  const rules = { minStep: 0, hasSession: false }
  const trail = ['w', 'q1:a', 'q1:b']
  assert.deepEqual(backTrail(trail, steps, rules), ['w', 'q1:a'])
  assert.equal(backTrail(['w'], steps, rules), null, 'nothing before the first step')
})

test('back skips the account step once signed in', () => {
  const steps = listFor(true)
  const rules = { minStep: 1, hasSession: true }
  const trail = ['q1:a', 'o', 'acc', 'trial']
  assert.deepEqual(backTrail(trail, steps, rules), ['q1:a', 'o'])
})

test('back keeps the account step without a session', () => {
  const steps = listFor(false)
  const rules = { minStep: 0, hasSession: false }
  assert.deepEqual(backTrail(['o', 'acc', 'trial'], steps, rules), ['o', 'acc'])
})

test('a signed-in user never goes back to welcome', () => {
  const steps = listFor(true)
  const rules = { minStep: 1, hasSession: true }
  // Welcome → "Sign in" → signed in with no quiz data → restart at the first question.
  assert.equal(backTrail(['w', 'acc', 'q1:a'], steps, rules), null)
})

test('signing in on the account step does not move the wizard on', () => {
  // Before: the preamble is in the list. After: the session drops it, and every later index
  // shifts by one. The trail's top must still resolve to the account step, so Continue lands
  // on the trial rather than skipping it.
  const before = listFor(false)
  const after = listFor(true)
  assert.equal(before.length - after.length, 1, 'the session drops the preamble')
  const trail = ['w', 'q1:a', 'q1:b', 'q2:preamble', 'q2:c', 'r:scores', 'r:program', 'o', 'acc']
  const at = trailTop(trail, after)
  assert.equal(after[at].id, 'acc')
  assert.equal(after[at + 1].id, 'trial', 'next is the trial')
})

test('a removed step is dropped on the way back', () => {
  const after = listFor(true)
  const trail = ['q1:b', 'q2:preamble', 'q2:c']
  assert.deepEqual(backTrail(trail, after, { minStep: 1, hasSession: true }), ['q1:b'])
})

test('a resumed session rebuilds the straight-line trail', () => {
  const steps = listFor(true)
  const rules = { minStep: 1, hasSession: true }
  const trial = ids(steps).indexOf('trial')
  const trail = hydrateTrail(trial, steps, rules)
  assert.equal(trail[0], 'q1:a', 'starts at the first step a session sees')
  assert.equal(trail.at(-1), 'trial')
  assert.ok(!trail.includes('acc'), 'leaves out the account step it would skip anyway')
  assert.ok(!trail.includes('w'), 'leaves out welcome')
  assert.deepEqual(hydrateTrail(1, steps, rules), ['q1:a'], 'the first step alone has no history')
})

test('trailTop is -1 for an empty trail or a vanished step', () => {
  const steps = listFor(false)
  assert.equal(trailTop([], steps), -1)
  assert.equal(trailTop(['gone'], steps), -1)
})

test('advancing to the step already on top does not stack it', () => {
  assert.deepEqual(pushTrail(['w', 'q1:a'], 'q1:b'), ['w', 'q1:a', 'q1:b'])
  assert.deepEqual(pushTrail(['w', 'q1:a'], 'q1:a'), ['w', 'q1:a'], 'a double advance is one step')
  assert.deepEqual(pushTrail([], 'w'), ['w'])
})

test('the HUD ignores presses during a new step\'s arrival', () => {
  const window = 250
  assert.equal(acceptsPress(1000, null, window), true, 'before any step, presses count')
  assert.equal(acceptsPress(1000, 1000, window), false, 'the frame the step arrives')
  // The second tap of a double tap, 150–250 ms after the first, must not reach the next step.
  assert.equal(acceptsPress(1200, 1000, window), false)
  assert.equal(acceptsPress(1249, 1000, window), false)
  assert.equal(acceptsPress(1250, 1000, window), true, 'live once the arrival is over')
})

// Forward. Signed in, the account step is stepped over: landing on it started its sign-in
// pass-through mid-pan, a second pan over the first (the program pick's flash).
const at = (steps, id) => steps.findIndex((s) => s.id === id)
const OVERVIEW = ['programOverviewStep']

test('advance steps over the account step once signed in', () => {
  const steps = listFor(true)
  const rules = { minStep: 1, hasSession: true }
  // "Choose this program" (past the overview) and the overview's own footer.
  assert.equal(steps[nextLanding(at(steps, 'r:program'), steps, rules, OVERVIEW)].id, 'trial')
  assert.equal(steps[nextLanding(at(steps, 'o'), steps, rules)].id, 'trial')
  // "Preview" stops at the overview.
  assert.equal(steps[nextLanding(at(steps, 'r:program'), steps, rules)].id, 'o')
})

test('advance keeps the account step without a session', () => {
  const steps = listFor(false)
  const rules = { minStep: 0, hasSession: false }
  assert.equal(steps[nextLanding(at(steps, 'r:program'), steps, rules, OVERVIEW)].id, 'acc')
  assert.equal(steps[nextLanding(at(steps, 'o'), steps, rules)].id, 'acc')
})

test('advance off the last step is the end of the flow', () => {
  const steps = listFor(true)
  const rules = { minStep: 1, hasSession: true }
  assert.equal(nextLanding(steps.length - 1, steps, rules), steps.length)
  // A skipped account step as the last one ends the flow too.
  const short = steps.slice(0, at(steps, 'acc') + 1)
  assert.equal(nextLanding(at(short, 'o'), short, rules), short.length)
})
