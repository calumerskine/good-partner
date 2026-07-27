import assert from 'node:assert/strict'
import { computeStreak } from './streak.ts'

const now = new Date(2026, 6, 27, 9, 30) // 27 Jul 2026, local
const at = (daysAgo, hour = 12) =>
  new Date(2026, 6, 27 - daysAgo, hour).toISOString()

assert.equal(computeStreak([], now), 0, 'no completions')
assert.equal(computeStreak([at(0)], now), 1, 'today only')
assert.equal(computeStreak([at(1)], now), 1, 'yesterday still counts — the day is not over')
assert.equal(computeStreak([at(2)], now), 0, 'two days ago is a broken streak')
assert.equal(computeStreak([at(0), at(1), at(2)], now), 3, 'three in a row')
assert.equal(computeStreak([at(1), at(2), at(3)], now), 3, 'run ending yesterday')
assert.equal(computeStreak([at(0), at(1), at(3)], now), 2, 'gap ends the run')
assert.equal(computeStreak([at(0, 8), at(0, 20)], now), 1, 'twice in one day counts once')
assert.equal(computeStreak([at(3), at(0), at(2), at(1)], now), 4, 'order does not matter')
assert.equal(computeStreak(['not-a-date', at(0)], now), 1, 'unparseable timestamps ignored')

// Crosses a month boundary: 1 Jul back into 30/29 Jun.
const julyFirst = new Date(2026, 6, 1, 9)
const iso = (m, d) => new Date(2026, m, d, 12).toISOString()
assert.equal(
  computeStreak([iso(6, 1), iso(5, 30), iso(5, 29)], julyFirst),
  3,
  'streak spans a month boundary',
)

console.log('streak: 11 checks passed')
