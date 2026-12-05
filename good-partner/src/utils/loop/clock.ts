// A setting's clock time: stepped, and typed on the number pad (feedback round 2, §6; design §13).
import type { Clock } from "@/types/domain";
import { minutesOf, pad } from "./time.ts";

/** A setting's clock time stepped by `delta` minutes, round the clock. It steps over `avoid`: the evening check
 *  cannot sit on the minute the day starts. */
export function stepClock(hhmm: Clock, delta: number, avoid: Clock | null = null): Clock {
  const step = (t: Clock): Clock => {
    const m = (((minutesOf(t) + delta) % 1440) + 1440) % 1440;
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  };
  const next = step(hhmm);
  return next === avoid ? step(next) : next;
}

/** A time typed on the number pad, on the 24-hour clock the app writes everywhere: one or two digits are an hour
 *  ("7" is 07:00), three or four an hour and minutes ("730" is 07:30, "1830" is 18:30). Null for a time that does
 *  not exist. There is no AM and PM: "7" on the evening sheet is seven in the morning. */
export function parseClock(typed: string | null | undefined): Clock | null {
  const d = String(typed ?? "").replace(/\D/g, "");
  if (!d || d.length > 4) return null;
  const h = Number(d.length <= 2 ? d : d.slice(0, -2)), m = d.length <= 2 ? 0 : Number(d.slice(-2));
  return h > 23 || m > 59 ? null : `${pad(h)}:${pad(m)}`;
}

/** A setting's time, typed. A time that does not exist puts the old one back, and so does `avoid`: the evening check
 *  cannot sit on the minute the day starts, typed or stepped. */
export function typedClock(typed: string, held: Clock, avoid: Clock | null = null): Clock {
  const t = parseClock(typed);
  return !t || t === avoid ? held : t;
}
