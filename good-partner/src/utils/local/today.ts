import { getItem, setItem } from "./kv";

// Today's device flags (07 amendment 1): which card was last dealt, and whether the first "Not today" has been
// said on this device. Synchronous. Every key names the user, so `clearLocal` can find it.

export const dealtKey = (userId: string, runId: string) => `gp:${userId}:dealt:${runId}`;
export const notTodayKey = (userId: string) => `gp:${userId}:notTodaySeen`;

/** The mark of the last card dealt in this run, or null. */
export function getDealtMark(userId: string, runId: string): string | null {
  return getItem(dealtKey(userId, runId));
}

export function setDealtMark(userId: string, runId: string, mark: string): void {
  setItem(dealtKey(userId, runId), mark);
}

export function hasSeenNotToday(userId: string): boolean {
  return getItem(notTodayKey(userId)) === "1";
}

export function markNotTodaySeen(userId: string): void {
  setItem(notTodayKey(userId), "1");
}
