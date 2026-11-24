import assert from 'node:assert/strict'
import { captureAnswers, todayFixture } from './capture-fixtures.ts'
import { isTodaysActionDone } from '../../utils/program/done-today.ts'
import { computeStreak } from '../../utils/program/streak.ts'

const now = new Date(2026, 8, 27, 12)
const program = {
  _id: 'p', programId: 1, name: 'Fixture', primaryDimension: 'presence', supportingDimension: 'curiosity',
  weeks: Array.from({ length: 4 }, (_, w) => ({
    weekNumber: w + 1, theme: `Week ${w + 1}`, primaryFocus: 'presence',
    actions: Array.from({ length: 5 }, (_, d) => `action-a-${w * 5 + d + 1}`),
  })),
}
const streakOf = (f) => computeStreak(f.completions.map((c) => c.completedAt), now)

const first = todayFixture('first-run', program, now)
assert.equal(first.progress.completedActions, 0, 'first run: nothing kept')
assert.equal(first.progress.currentDay, 1)
assert.equal(isTodaysActionDone(first.progress.lastCompletedAt, now), false)

const mid = todayFixture('mid-program', program, now)
assert.equal(mid.progress.completedActions, 7)
assert.equal(mid.progress.currentDay, 8)
assert.equal(isTodaysActionDone(mid.progress.lastCompletedAt, now), false, 'mid: today still open')
assert.equal(streakOf(mid), 7, 'mid: a live 7-day streak')
assert.ok(mid.completions.some((c) => c.reflection), 'mid: history shows reflection tags')
assert.equal(mid.completions[0].actionId, 'a-1', 'action ids lose the action- prefix, like computeCurrentDayInfo')

const done = todayFixture('done-today', program, now)
assert.equal(isTodaysActionDone(done.progress.lastCompletedAt, now), true, 'done: today is kept')
assert.equal(done.progress.currentDay, done.progress.completedActions + 1)

const week = todayFixture('week-kept', program, now)
assert.equal(week.progress.completedActions, 10, 'week: the second week filed')
assert.equal(isTodaysActionDone(week.progress.lastCompletedAt, now), true, 'week: day 10 kept today')

const complete = todayFixture('program-complete', program, now)
assert.equal(complete.progress.completedActions, complete.progress.totalActions)
assert.equal(complete.progress.totalActions, 20)

// Before 09:00 the "kept today" completion is still today, not tomorrow.
const early = new Date(2026, 8, 27, 6)
assert.equal(isTodaysActionDone(todayFixture('done-today', program, early).progress.lastCompletedAt, early), true, 'done: holds before 09:00')

console.log('capture-fixtures: checks passed')

// The account step syncs quiz answers to Supabase on mount when a session
// exists — its fixture must carry none, or capturing it writes real rows.
{
  const quiz = captureAnswers(program, 'quizStep')
  assert.ok(quiz.dimensionScores && quiz.selectedProgram, 'other steps get the full fixture')
  const account = captureAnswers(program, 'accountCreationStep')
  assert.equal(account.dimensionScores, undefined, 'account step: no scores to save')
  assert.equal(account.selectedProgram, undefined, 'account step: no program to enrol in')
  console.log('capture-fixtures: account answers checks passed')
}
