// The list the device keeps of what it set, and the Not today record (12 §4.2, §4.5). Stored in AsyncStorage,
// mirrored in memory so `useCanRemindLater` reads it during render. Every call is wrapped: storage that fails
// reads as empty and a failed write is dropped (the next pass writes again).
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { DayKey } from "@/types/domain";
import { DEVICE_LIST_KEY, NOT_TODAY_KEY } from "./config";
import { listOwner, parseDeviceList, serializeDeviceList } from "./device-list";
import type { DeviceItem } from "./diff-plan";

type Snapshot = { userId: string | null; items: DeviceItem[] };

const EMPTY: Snapshot = { userId: null, items: [] };
let snapshot: Snapshot = EMPTY;
const listeners = new Set<() => void>();

function publish(next: Snapshot): void {
  snapshot = next;
  for (const l of listeners) l();
}

/** The list as last read or written, for `useSyncExternalStore`. */
export function deviceSnapshot(): Snapshot {
  return snapshot;
}

export function subscribeDevice(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

async function readRaw(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(DEVICE_LIST_KEY);
  } catch {
    return null;
  }
}

/** The stored list's user, or null with none: the host clears the device when it is someone else's. */
export async function storedOwner(): Promise<string | null> {
  return listOwner(await readRaw());
}

/** The stored list for this user (empty for another user's) into the snapshot, and returned. */
export async function loadDeviceList(userId: string): Promise<DeviceItem[]> {
  const items = parseDeviceList(await readRaw(), userId);
  publish({ userId, items });
  return items;
}

/** The snapshot's items when they are this user's: what the last pass of the session (or the load) left. */
export function currentItems(userId: string): DeviceItem[] | null {
  return snapshot.userId === userId ? snapshot.items : null;
}

export async function writeDeviceList(userId: string, items: DeviceItem[]): Promise<void> {
  publish({ userId, items });
  try {
    await AsyncStorage.setItem(DEVICE_LIST_KEY, serializeDeviceList(userId, items));
  } catch {
    // The snapshot holds for the session; the next pass writes again.
  }
}

export async function removeDeviceList(): Promise<void> {
  publish(EMPTY);
  try {
    await AsyncStorage.removeItem(DEVICE_LIST_KEY);
  } catch {
    // Nothing to do: the next user's read finds another user's list and treats it as empty.
  }
}

/** `uid`: the user the notification was set for (null on one that carried none). */
export type NotTodayRecord = { key: DayKey; at: number; uid: string | null };

export async function readNotToday(): Promise<NotTodayRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(NOT_TODAY_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<NotTodayRecord>;
    if (typeof v.key !== "string" || typeof v.at !== "number") return null;
    return { key: v.key, at: v.at, uid: typeof v.uid === "string" ? v.uid : null };
  } catch {
    return null;
  }
}

export async function writeNotToday(r: NotTodayRecord): Promise<void> {
  try {
    await AsyncStorage.setItem(NOT_TODAY_KEY, JSON.stringify(r));
  } catch {
    // The in-memory tap still carries it this session.
  }
}

export async function removeNotToday(): Promise<void> {
  try {
    await AsyncStorage.removeItem(NOT_TODAY_KEY);
  } catch {
    // A stale record is dropped at the next drain, once its day has gone.
  }
}
