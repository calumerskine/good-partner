import assert from 'node:assert/strict'
import { nextReminderDates, REMINDER_HORIZON_DAYS } from './reminder-dates.ts'
import { isTodaysActionDone } from '../program/done-today.ts'

// ── nextReminderDates ─────────────────────────────────────────────
// 27 Jul 2026, 09:30 local. The reminder time is 19:00, so today is still open.
const morning = new Date(2026, 6, 27, 9, 30)

const open = nextReminderDates(morning, '19:00', false)
assert.equal(open.length, REMINDER_HORIZON_DAYS, 'today is open — full horizon')
assert.equal(open[0].getDate(), 27, 'first date is today')
assert.equal(open[0].getHours(), 19, 'fires at the chosen hour')
assert.equal(open[0].getMinutes(), 0, 'fires at the chosen minute')
assert.equal(open[1].getDate(), 28, 'second date is tomorrow')
// 27 Jul + 13 days = 9 Aug.
const last = open[REMINDER_HORIZON_DAYS - 1]
assert.equal(last.getMonth(), 7, 'last date rolls into August')
assert.equal(last.getDate(), 9, 'last date is horizon-1 days out')

const done = nextReminderDates(morning, '19:00', true)
assert.equal(done.length, REMINDER_HORIZON_DAYS - 1, "today's action is done — today skipped")
assert.equal(done[0].getDate(), 28, 'first date is tomorrow when today is done')

// 27 Jul 2026, 21:00 — 19:00 has already gone by, so today can never fire.
const evening = new Date(2026, 6, 27, 21, 0)
const passed = nextReminderDates(evening, '19:00', false)
assert.equal(passed.length, REMINDER_HORIZON_DAYS - 1, 'time already passed — today skipped')
assert.equal(passed[0].getDate(), 28, 'first date is tomorrow when the time has passed')

// A date exactly equal to now is in the past by the time it is scheduled.
assert.equal(
  nextReminderDates(new Date(2026, 6, 27, 19, 0), '19:00', false)[0].getDate(),
  28,
  'exactly now does not count as future',
)

// Crosses a month boundary: today's action is done, so the window is
// 26 Jul - 7 Aug (13 dates) — it still lands in August.
const monthEdge = nextReminderDates(new Date(2026, 6, 25, 9, 0), '09:00', true)
assert.equal(monthEdge[monthEdge.length - 1].getMonth(), 7, 'window spans into August')

// Malformed times produce nothing rather than throwing.
for (const bad of ['', 'nope', '19', '19:0:0', '25:00', '19:60', '-1:00']) {
  assert.deepEqual(nextReminderDates(morning, bad, false), [], `rejects "${bad}"`)
}
assert.equal(nextReminderDates(morning, '09:05', false)[0].getMinutes(), 5, 'parses minutes')

// A zero horizon schedules nothing. `horizonDays` has no production caller —
// `applySync` gates on `completedActions >= totalActions` and never passes
// one — this just covers the boundary of the parameter itself.
assert.deepEqual(nextReminderDates(morning, '19:00', false, 0), [], 'zero horizon')

// ── isTodaysActionDone ────────────────────────────────────────────
const now = new Date(2026, 6, 27, 9, 30)
const at = (daysAgo, hour = 12) => new Date(2026, 6, 27 - daysAgo, hour).toISOString()

assert.equal(isTodaysActionDone(null, now), false, 'never completed')
assert.equal(isTodaysActionDone('not-a-date', now), false, 'unparseable timestamp')
assert.equal(isTodaysActionDone(at(0, 8), now), true, 'completed earlier today')
assert.equal(isTodaysActionDone(at(1, 12), now), false, 'completed yesterday midday')
assert.equal(isTodaysActionDone(at(2), now), false, 'two days ago')

// The grace window: completed 23:50, checked at 00:30 the next calendar day.
// The user calls that "tonight", so it must still count as done.
assert.equal(
  isTodaysActionDone(
    new Date(2026, 6, 26, 23, 50).toISOString(),
    new Date(2026, 6, 27, 0, 30),
  ),
  true,
  'late-night completion is still done just after midnight',
)
assert.equal(
  isTodaysActionDone(
    new Date(2026, 6, 26, 19, 0).toISOString(),
    new Date(2026, 6, 27, 0, 30),
  ),
  false,
  'an early-evening completion has expired by 00:30',
)

console.log('reminder-dates: 29 checks passed')
