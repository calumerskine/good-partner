import Storage from "expo-sqlite/kv-store";

/**
 * The last day-number whose card was dealt, per user and program (spec §8 #12,
 * catalogue rule 12). The card is dealt once per day-number: Today deals when
 * the current day is past this, and the bridge writes day 1 when "Commit to
 * day 1" lands, so the first Today does not deal the same card again.
 *
 * Synchronous on purpose: Today reads it during its first render to decide
 * whether the deal plays, and an async read would show a frame of the wrong
 * state. `expo-sqlite/kv-store` keeps it on the device, outside the
 * onboarding SQLite tables that are cleared when onboarding completes.
 */
const key = (userId: string, programId: number) => `lastDealt:${userId}:${programId}`;

export function getLastDealt(userId: string, programId: number): number | null {
  try {
    const value = Storage.getItemSync(key(userId, programId));
    const day = value === null ? NaN : Number(value);
    return Number.isInteger(day) && day > 0 ? day : null;
  } catch {
    // A failed read deals the card again: a repeat is better than a crash.
    return null;
  }
}

export function setLastDealt(userId: string, programId: number, day: number): void {
  try {
    Storage.setItemSync(key(userId, programId), String(day));
  } catch {
    // Not worth failing the caller over: the worst case is one repeated deal.
  }
}
