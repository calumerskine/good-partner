// The Me tab (design §13): time together, the blind spot against today's scores, a score's band.
import type { DayKey, DimensionId, Scores } from "@/types/domain";
import type { Band, BlindSpotFact, TogetherSpan } from "./types.ts";
import { lowest } from "./scores.ts";

/** Whole calendar months from one day key to a later one. */
export function monthsBetween(fromKey: DayKey, toKey: DayKey): number {
  const [y1, m1, d1] = fromKey.split("-").map(Number), [y2, m2, d2] = toKey.split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

/** Time together for the identity line: whole years, or months under a year. `months` is what the setup screen
 *  stored, and it is always months (read as years it was the build's "120 years"); it grows with the calendar from
 *  the day it was given. Null when it was never given. */
export function together({ months, sinceKey, nowKey }: { months: number | null | undefined; sinceKey: DayKey | null; nowKey: DayKey | null }): TogetherSpan | null {
  if (typeof months !== "number" || !Number.isFinite(months) || months < 1) return null;
  const total = months + (sinceKey && nowKey ? monthsBetween(sinceKey, nowKey) : 0);
  return total < 12 ? { n: total, unit: total === 1 ? "month" : "months" } : { n: Math.floor(total / 12), unit: total < 24 ? "year" : "years" };
}

/** The blind spot the user named in the quiz, against today's scores: it either is the lowest score or it is not.
 *  A tie with the lowest counts as a match, so it never reads as a mismatch. Null when none was named. */
export function blindSpotFact(picked: DimensionId | null, scores: Partial<Scores>, order: DimensionId[]): BlindSpotFact | null {
  if (!picked || !(picked in scores)) return null;
  const low = lowest(scores, order);
  if (low == null) return null;
  return scores[picked] === scores[low] ? { kind: "match", picked, lowest: picked } : { kind: "differ", picked, lowest: low };
}

/** The line of the band a score falls in (Config, Dimensions), or null where the bands leave a gap. */
export function bandOf<B extends Band>(bands: B[] | null | undefined, score: number): B | null {
  return (bands ?? []).find((b) => score >= b.min && score <= b.max) ?? null;
}
