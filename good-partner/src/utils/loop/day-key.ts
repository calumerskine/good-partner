// §4.1 Day key (data model M §4.1).
import type { DayKey, WallMs } from "@/types/domain";
import type { Settings } from "./types.ts";
import { addDays, keyOf, MIN, minutesOf, msOfKey } from "./time.ts";

/** The day `now` belongs to. A day runs from one morning time to the next, and two floors keep it from moving back
 *  under the user. The first day is never short: the key is never earlier than the day the run started. And a new
 *  morning time starts tomorrow: the key is never earlier than the day the time was changed, so moving 9:00 to 16:00
 *  at three in the afternoon cannot turn today back into yesterday and deal a second card. */
export function dayKey(now: WallMs, s: Settings, enrolledOn: DayKey | null): DayKey {
  const keys = [keyOf(now - minutesOf(s.morning) * MIN), s.morningChangedOn, enrolledOn].filter((k): k is DayKey => !!k).sort();
  return keys[keys.length - 1];
}

/** When the current day ends and the next card opens: the morning time on the next date, always the time now set. */
export function nextMorning(now: WallMs, s: Settings, enrolledOn: DayKey | null): WallMs {
  return msOfKey(addDays(dayKey(now, s, enrolledOn), 1)) + minutesOf(s.morning) * MIN;
}
