// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/content/format.check.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COPY_FALLBACK } from '../../constants/copy/generated.ts'
import { actionMeta, longDate, stageTitle } from './format.ts'

const copy = { ...COPY_FALLBACK, formats: { stageLine: 'S{n}: {theme}', meta: '{minutes}m, {moment}' } }
const action = (moment, estimatedMinutes = 7) => ({ actionId: 'a', title: 't', description: 'd', rationale: '', sources: [],
  dimension: 'presence', moment, intensity: 'easy', estimatedMinutes, feedbackType: 'reaction' })

test('stageTitle fills both tokens', () => {
  assert.equal(stageTitle(copy, 2, 'Stay open'), 'S2: Stay open')
  assert.equal(stageTitle(COPY_FALLBACK, 1, 'Begin'), 'Stage 1 · Begin')
})

test("actionMeta uses the action's minutes and the moment word for each moment", () => {
  for (const moment of ['solo', 'presence', 'conversation', 'all'])
    assert.equal(actionMeta(copy, action(moment)), `7m, ${COPY_FALLBACK.today.moments[moment]}`)
  assert.equal(actionMeta(copy, action('solo', 12)), `12m, ${COPY_FALLBACK.today.moments.solo}`)
})

test('an unknown token in the template is left visible', () => {
  assert.equal(stageTitle({ ...copy, formats: { ...copy.formats, stageLine: '{n} {oops}' } }, 3, 'x'), '3 {oops}')
})

test('longDate is the day and the month, en-GB, with no year (Me and the letter coming back share it)', () => {
  assert.equal(longDate('2026-12-06T12:00:00Z'), '6 December')
})
