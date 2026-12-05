import Storage from "expo-sqlite/kv-store";

/**
 * Small device flags, synchronous so a first render can read them (the pattern
 * of master's `last-dealt.ts`). Every call is in try and catch: a failed read is
 * null, a failed write is dropped. Not the onboarding SQLite tables, which are
 * deleted on sign-out.
 */
export function getItem(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // A lost flag is a repeat at worst.
  }
}

export function removeItem(key: string): void {
  try {
    Storage.removeItemSync(key);
  } catch {
    // Nothing to do.
  }
}

/** Every stored key; empty on a failed read. */
export function allKeys(): string[] {
  try {
    return Storage.getAllKeysSync();
  } catch {
    return [];
  }
}
