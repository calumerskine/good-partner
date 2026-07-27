/** Local-midnight key for a timestamp. Local, not UTC — a streak is what the
 *  user experienced in their own timezone, not in Greenwich. */
function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * Consecutive calendar days ending today, or yesterday if today's action isn't
 * done yet — the streak is still alive until the day actually runs out.
 * Multiple completions on one day count once.
 */
export function computeStreak(
  completedAt: readonly string[],
  now: Date = new Date(),
): number {
  const days = new Set(
    completedAt.map((iso) => dayKey(new Date(iso))).filter((k) => !k.includes("NaN")),
  );
  if (days.size === 0) return 0;

  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor))) return 0;
  }

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
