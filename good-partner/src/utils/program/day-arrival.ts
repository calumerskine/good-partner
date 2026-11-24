/**
 * How Today arrives (flows/today.md §3.1). The card is dealt once per
 * day-number: `deal` when the day differs from the last one dealt on this
 * device, `fade` for the same day on a cold start, `none` on resume.
 *
 * A missing action or a failed load is `none` and, because the caller writes
 * `lastDealtDay` only on `deal`, never consumes the deal: the first success of
 * the day still deals.
 */
export function dayArrival(s: {
  dayNumber: number;
  lastDealtDay: number | null;
  coldStart: boolean;
  hasAction: boolean;
  errored: boolean;
}): "deal" | "fade" | "none" {
  if (s.errored || !s.hasAction) return "none";
  if (s.lastDealtDay !== s.dayNumber) return "deal";
  return s.coldStart ? "fade" : "none";
}
