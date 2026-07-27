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

console.log(`compute-day: ${cases.length + 1} checks passed`)
