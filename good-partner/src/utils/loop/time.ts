// Day keys, minutes, Monday and clock formatting over WallMs: a local wall-clock reading written as if it were
// UTC milliseconds (09:00 on 2 December on the device is Date.parse("2026-12-02T09:00:00Z") whatever the zone).
// Every rule in utils/loop reads a WallMs with UTC getters only. `toWall` and `fromWall` below are the only code
// that knows the device's zone: callers convert at the edge (03-rules §3).
import type { Clock, DayKey, WallMs } from "@/types/domain";

export const DAY = 86_400_000;
export const MIN = 60_000;

/** Two digits, zero-padded. For siblings that format a clock time. */
export const pad = (n: number): string => String(n).padStart(2, "0");

/** The device's wall clock at `d`, as WallMs. */
export function toWall(d: Date): WallMs {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
}

/** The instant at which the device's wall clock reads `ms`. A reading inside a spring-forward gap
 *  resolves one hour later (02:30 for 01:30 in London); an ambiguous one in the autumn takes the
 *  earlier instant. Both are what the Date constructor does. */
export function fromWall(ms: WallMs): Date {
  const w = new Date(ms);
  return new Date(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), w.getUTCHours(), w.getUTCMinutes(), w.getUTCSeconds(), w.getUTCMilliseconds());
}

/** "HH:MM" as minutes after midnight. */
export function minutesOf(hhmm: Clock): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** The date a WallMs falls on, "YYYY-MM-DD". */
export function keyOf(ms: WallMs): DayKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Midnight at the start of a day key, as WallMs. */
export function msOfKey(key: DayKey): WallMs {
  return Date.parse(`${key}T00:00:00Z`);
}

export function addDays(key: DayKey, n: number): DayKey {
  return keyOf(msOfKey(key) + n * DAY);
}

/** The Monday of a day key's week. */
export function mondayOf(key: DayKey): DayKey {
  return addDays(key, -((new Date(msOfKey(key)).getUTCDay() + 6) % 7));
}

/** "09:00" → "9:00", the way the specs write a time. */
export function clock(hhmm: Clock): string {
  const [h, m] = hhmm.split(":");
  return `${Number(h)}:${m}`;
}

/** A WallMs's time of day as a `Clock` value, "09:00" (a value, not for display: `clockOf` shows it). */
export function clockAt(ms: WallMs): Clock {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` as Clock;
}

/** A WallMs's time of day as shown, "9:00": the one display form, `clock`'s (the walk, D7). */
export function clockOf(ms: WallMs): string {
  return clock(clockAt(ms));
}
