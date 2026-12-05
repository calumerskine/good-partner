// "Later today" (design §8.2).
import type { Clock, DayKey, WallMs } from "@/types/domain";
import type { LaterOption, Settings } from "./types.ts";
import { DAY, keyOf, MIN, minutesOf, msOfKey } from "./time.ts";
import { nextMorning } from "./day-key.ts";
import { parseClock } from "./clock.ts";

/** A choice is hidden when its time has passed, or falls after the next morning, when the card has rolled over.
 *  sheet: `todayPage.whenSheet`'s two times. */
export function laterOptions({ now, settings, enrolledOn, sheet }: {
  now: WallMs;
  settings: Settings;
  enrolledOn: DayKey | null;
  sheet: { thisEveningTime: Clock; tonightTime: Clock };
}): LaterOption[] {
  const midnight = msOfKey(keyOf(now)), end = nextMorning(now, settings, enrolledOn);
  const all: LaterOption[] = [
    { id: "inTwoHours", at: now + 120 * MIN },
    { id: "thisEvening", at: midnight + minutesOf(sheet.thisEveningTime) * MIN },
    { id: "tonight", at: midnight + minutesOf(sheet.tonightTime) * MIN },
  ];
  return all.filter((o) => o.at > now && o.at < end);
}

/** Later today's own time, typed: the next time the clock reads it. It is kept only if that is no later than `end`
 *  (the sheet's own limit: a reminder cannot pass the next morning time); otherwise the old time stays. */
export function typedLater({ typed, held, now, end }: { typed: string; held: WallMs; now: WallMs; end: WallMs }): WallMs {
  const t = parseClock(typed);
  if (!t) return held;
  let at = msOfKey(keyOf(now)) + minutesOf(t) * MIN;
  if (at <= now) at += DAY;
  return at > end ? held : at;
}
