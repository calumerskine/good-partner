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

/**
 * What the field opens with. A draft that saves to the line already on the
 * server is stale (it was saved, or the line moved on): the saved line wins and
 * the draft is to be cleared. Anything else is work in progress, and wins.
 */
export function lineStartText(
  draft: string | null,
  saved: string | null,
): { text: string; clearDraft: boolean } {
  if (draft === null) return { text: saved ?? "", clearDraft: false };
  if (lineToSave(draft) === saved) return { text: saved ?? "", clearDraft: true };
  return { text: draft, clearDraft: false };
}

/** The local draft's key in `expo-sqlite/kv-store`: per user, program and day. */
export const lineDraftKey = (userId: string, programId: number, day: number) =>
  `line:${userId}:${programId}:${day}`;
