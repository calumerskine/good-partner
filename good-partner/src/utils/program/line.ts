/** A line on a kept day is at most this many characters (spec §6.4). */
export const LINE_MAX = 140;

/** The counter shows once this many or fewer remain. */
const COUNTER_AT = 20;

/** How many characters are left, once it is worth saying: the last 20. Null before. */
export function linesLeft(text: string): number | null {
  const left = LINE_MAX - text.length;
  return left <= COUNTER_AT ? Math.max(left, 0) : null;
}

/** What a field's text saves as: trimmed and capped, and an empty one is no line. */
export function lineToSave(text: string): string | null {
  const line = text.trim().slice(0, LINE_MAX);
  return line === "" ? null : line;
}

/** The local draft's key in `expo-sqlite/kv-store`: per user, program and day. */
export const lineDraftKey = (userId: string, programId: number, day: number) =>
  `line:${userId}:${programId}:${day}`;
