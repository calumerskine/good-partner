/**
 * Whether the current day's action is already done.
 *
 * The 4-hour grace window is deliberate: a completion at 23:50 is still "today"
 * to the user at 00:30, even though the calendar date has rolled over. Shared by
 * the Today screen and the reminder scheduler — two definitions of "done today"
 * would drift the first time this window is tuned.
 */
export function isTodaysActionDone(
  lastCompletedAt: string | null,
  now: Date = new Date(),
): boolean {
  if (!lastCompletedAt) return false;
  const completed = new Date(lastCompletedAt).getTime();
  const hoursSinceCompletion = (now.getTime() - completed) / 1000 / 60 / 60;
  if (hoursSinceCompletion < 4) return true;
  return new Date(lastCompletedAt).toDateString() === now.toDateString();
}
