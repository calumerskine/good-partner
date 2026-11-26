// Self-check for compute-day. No test runner in this repo by design:
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/program/compute-day.check.mjs
import assert from 'node:assert/strict'
import { computeCurrentDayInfo } from './compute-day.ts'

const program = {
  weeks: [1, 2, 3, 4].map((weekNumber) => ({
    weekNumber,
    theme: `Week ${weekNumber}`,
    // Sanity stores these prefixed; the app strips `action-` before querying.
    actions: [1, 2, 3, 4, 5].map((d) => `action-w${weekNumber}d${d}`),
  })),
}

// day -> [weekNumber, dayInWeek, dayNumber, actionId]
const cases = [
  [1, 1, 1, 1, 'w1d1'],
  [5, 1, 5, 5, 'w1d5'],
  [6, 2, 1, 6, 'w2d1'], // the boundary that made Today print "Day 1 of 20" on day 6
  [13, 3, 3, 13, 'w3d3'],
  [20, 4, 5, 20, 'w4d5'],
  [0, 1, 1, 1, 'w1d1'], // clamped low
  [99, 4, 5, 20, 'w4d5'], // clamped high
]

for (const [day, week, dayInWeek, dayNumber, actionId] of cases) {
  const info = computeCurrentDayInfo(day, program)
  assert.equal(info.weekNumber, week, `day ${day}: weekNumber`)
  assert.equal(info.dayInWeek, dayInWeek, `day ${day}: dayInWeek`)
  assert.equal(info.dayNumber, dayNumber, `day ${day}: dayNumber`)
  assert.equal(info.actionId, actionId, `day ${day}: actionId (action- prefix stripped)`)
}

// A program with no weeks must not throw — Today falls back to its empty card.
const empty = computeCurrentDayInfo(1, { weeks: [] })
assert.equal(empty.actionId, null)
assert.equal(empty.weekTheme, '')

// Swaps (spec §6.2): a swapped day is dealt the sibling; the authored id stays readable.
const swapped = computeCurrentDayInfo(7, program, { 7: 'sibling' })
assert.equal(swapped.actionId, 'sibling')
assert.equal(swapped.authoredActionId, 'w2d2')
const other = computeCurrentDayInfo(8, program, { 7: 'sibling' })
assert.equal(other.actionId, 'w2d3')
assert.equal(other.authoredActionId, 'w2d3')
assert.equal(computeCurrentDayInfo(7, program, null).actionId, 'w2d2')
assert.equal(computeCurrentDayInfo(1, { weeks: [] }, { 1: 'x' }).actionId, null, 'no card on an empty day')

console.log(`compute-day: ${cases.length + 8} checks passed`)
