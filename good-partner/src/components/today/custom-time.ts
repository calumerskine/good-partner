// The When sheet's Custom page (07 §4.5, §5.4): where its stepper starts, which typed times it takes, and whether the
// time held falls on the next calendar date. Pure; checked by custom-time.check.mjs.
import type { Clock, WallMs } from "@/types/domain";
import { parseClock } from "../../utils/loop/clock.ts";
import { typedLater } from "../../utils/loop/later-options.ts";
import { keyOf, MIN, pad } from "../../utils/loop/time.ts";

const QUARTER = 15 * MIN;

/** Half an hour from now, up to the next quarter hour. */
export function customStart(now: WallMs): WallMs {
  return Math.ceil((now + 30 * MIN) / QUARTER) * QUARTER;
}

/** A typed time the sheet keeps: a real time whose next reading falls no later than `end` (spec review note 6). */
export function customAccepts(i: {
  typed: string;
  now: WallMs;
  end: WallMs;
}): boolean {
  if (parseClock(i.typed) === null) return false;
  return (
    typedLater({ typed: i.typed, held: Number.NaN, now: i.now, end: i.end }) <=
    i.end
  );
}

/**
 * The time the Custom page's button names and sets: the time still being typed when the sheet takes it, otherwise the
 * time held (07 §4.5, "following the typed value"). A draft the sheet refuses never reaches the button.
 */
export function customChosen(i: {
  draft: Clock | null;
  held: WallMs;
  now: WallMs;
  end: WallMs;
}): WallMs {
  if (
    i.draft === null ||
    !customAccepts({ typed: i.draft, now: i.now, end: i.end })
  )
    return i.held;
  return typedLater({ typed: i.draft, held: i.held, now: i.now, end: i.end });
}

/** The held time is on the calendar day after `now`'s. */
export function onNextDate(at: WallMs, now: WallMs): boolean {
  return keyOf(at) > keyOf(now);
}

/** A WallMs's time of day as the stepper's "HH:MM". */
export function clockValue(ms: WallMs): Clock {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
