/**
 * How many days ahead reminders are scheduled. iOS caps pending notifications
 * at 64, so 14 leaves plenty of headroom. If the app is not opened for longer
 * than this the reminders lapse — an acceptable ceiling for a local-only
 * feature, since re-engaging a two-week-lapsed user needs a server anyway.
 */
export const REMINDER_HORIZON_DAYS = 14;

/** "19:00" → `{ hours: 19, minutes: 0 }`; `null` when malformed. */
function parseTime(time: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

/**
 * The local dates a reminder should fire on, one per day.
 *
 * Today is included only when the time has not yet passed and the action is not
 * already done. Every later day is unconditional: whether it will be needed
 * cannot be known now, and the window is re-armed on every app open anyway.
 */
export function nextReminderDates(
  now: Date,
  time: string,
  doneToday: boolean,
  horizonDays: number = REMINDER_HORIZON_DAYS,
): Date[] {
  const parsed = parseTime(time);
  if (!parsed) return [];

  const dates: Date[] = [];
  for (let offset = 0; offset < horizonDays; offset++) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      parsed.hours,
      parsed.minutes,
      0,
      0,
    );
    if (offset === 0 && (date.getTime() <= now.getTime() || doneToday)) continue;
    dates.push(date);
  }
  return dates;
}
