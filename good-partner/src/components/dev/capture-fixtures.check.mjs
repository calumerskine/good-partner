import assert from 'node:assert/strict'
import {
  captureAnswers,
  FIXTURE_SCORES,
  NEXT_PROGRAM_CASES,
  nextProgramFixtures,
  todayFixture,
} from './capture-fixtures.ts'
import { programOffer, rankPrograms } from '../../utils/scoring/match-program.ts'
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

// The next-program captures show what their names say: the fixture programs,
// ranked the way the screen ranks them, give each case its offer.
{
  const programs = nextProgramFixtures(program)
  assert.equal(programs.length, 8)
  assert.deepEqual(programs.map((p) => p.programId), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.ok(programs.every((p) => p.weeks === program.weeks), 'fixtures keep the real weeks')
  const offerFor = ({ ids, state }) => {
    const last = programs.find((p) => p.programId === ids[0])
    return programOffer(
      rankPrograms({
        dimensionScores: FIXTURE_SCORES,
        relationshipState: state,
        programs,
        completedProgramIds: [...ids],
      }),
      { alternatives: 2, after: last?.nextPrograms ?? [] },
    )
  }
  const ids = (rows) => rows.map((r) => r.program.programId)

  const offer = offerFor(NEXT_PROGRAM_CASES.offer)
  assert.equal(offer.best?.program.programId, 5, 'offer: after P1, P5 leads')
  assert.deepEqual(ids(offer.alternatives), [6, 3], 'offer: P6 heads "Or start with"')
  assert.deepEqual(ids(offer.locked), [8], 'offer: P8 is locked')
  assert.equal(
    offer.locked[0].program.minCompletedPrograms - NEXT_PROGRAM_CASES.offer.ids.length,
    1,
    'offer: "Unlocks after 1 more program"',
  )

  const locked = offerFor(NEXT_PROGRAM_CASES.locked)
  assert.equal(locked.best?.program.programId, 1, 'locked: 5 → 8 is locked, so scores pick P1')
  assert.deepEqual(ids(locked.locked), [8], 'locked: P8 shows as locked')

  const empty = offerFor(NEXT_PROGRAM_CASES.empty)
  assert.equal(empty.best, undefined, 'empty: nothing left for strained')
  assert.deepEqual(empty.locked, [], 'empty: P8 is not for strained, so no lock either')
  console.log('capture-fixtures: next-program cases checks passed')
}
