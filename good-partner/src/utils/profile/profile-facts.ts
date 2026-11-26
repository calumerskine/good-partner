/**
 * What Profile says about the player beyond their scores (spec §6.8): how long
 * the relationship has run, how the days have felt, and how the blind spot they
 * named sits against their scores. Pure: the screen only lays the results out.
 */

export type FeltWord = "insightful" | "easy" | "challenging";

/** Row order on screen. */
export const FELT_WORDS: readonly FeltWord[] = ["insightful", "easy", "challenging"];

/** Below this many reflections the section is absent: three counts of one or two say nothing. */
export const FELT_MIN = 5;

/** A word leads a dimension only when it is this far ahead of the next. */
const PATTERN_LEAD = 2;

/** Whole calendar months from `from` to `to` (UTC); 0 when `to` is not later. */
function monthsBetween(from: Date, to: Date): number {
  let months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth());
  if (to.getUTCDate() < from.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

/**
 * Whole years the couple have been together: the months they gave at
 * onboarding plus the whole months since, floored. Null when either is
 * unknown, or under a year (nothing is better than "0 years").
 */
export function yearsTogether(
  months: number | null,
  onboardedAt: string | null,
  now: Date,
): number | null {
  if (months == null || onboardedAt == null) return null;
  const at = new Date(onboardedAt);
  if (Number.isNaN(at.getTime())) return null;
  const years = Math.floor((months + monthsBetween(at, now)) / 12);
  return years < 1 ? null : years;
}

export type FeltRow = { reflection: string | null; dimensionId: string | null };

export type FeltSummary = {
  counts: Record<FeltWord, number>;
  /** "Mostly {word} on {dimension} days." */
  pattern: { word: FeltWord; dimensionId: string } | null;
};

const isFeltWord = (v: string | null): v is FeltWord =>
  v === "insightful" || v === "easy" || v === "challenging";

/**
 * How the days have felt: a count per word, from five reflections. A pattern is
 * named only when, on one dimension, a word leads the next by two or more. If
 * several dimensions qualify, the widest lead wins, then the dimension with
 * more reflections, then the one seen first, so the answer never wobbles.
 */
export function feltSummary(rows: readonly FeltRow[]): FeltSummary | null {
  const counts: Record<FeltWord, number> = { insightful: 0, easy: 0, challenging: 0 };
  const byDimension = new Map<string, Record<FeltWord, number>>();
  let total = 0;
  for (const row of rows) {
    if (!isFeltWord(row.reflection)) continue;
    total += 1;
    counts[row.reflection] += 1;
    if (row.dimensionId == null) continue;
    let own = byDimension.get(row.dimensionId);
    if (!own) {
      own = { insightful: 0, easy: 0, challenging: 0 };
      byDimension.set(row.dimensionId, own);
    }
    own[row.reflection] += 1;
  }
  if (total < FELT_MIN) return null;

  let best: { word: FeltWord; dimensionId: string; lead: number; total: number } | null = null;
  for (const [dimensionId, own] of byDimension) {
    const ranked = [...FELT_WORDS].sort((a, b) => own[b] - own[a]);
    const lead = own[ranked[0]] - own[ranked[1]];
    if (lead < PATTERN_LEAD) continue;
    const sum = own.insightful + own.easy + own.challenging;
    if (!best || lead > best.lead || (lead === best.lead && sum > best.total)) {
      best = { word: ranked[0], dimensionId, lead, total: sum };
    }
  }
  return {
    counts,
    pattern: best ? { word: best.word, dimensionId: best.dimensionId } : null,
  };
}

export type BlindSpotFact = {
  kind: "differ" | "match";
  picked: string;
  lowest: string;
};

/**
 * The dimension they named against the one their scores put last. Scores here
 * already carry the blind-spot penalty, so this states two facts and claims
 * nothing about why. The lowest is the minimum score, ties broken by `order`
 * (the config's order); a named dimension that shares the minimum counts as
 * the lowest, so a tie never reads as a mismatch. Null when either is unknown.
 */
export function blindSpotFact(
  picked: string | null,
  scores: Record<string, number> | null,
  order: readonly string[] = scores ? Object.keys(scores) : [],
): BlindSpotFact | null {
  if (picked == null || scores == null) return null;
  const ids = Object.keys(scores).filter((id) => typeof scores[id] === "number");
  if (ids.length === 0 || !ids.includes(picked)) return null;
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const lowestId = [...ids].sort((a, b) => scores[a] - scores[b] || rank(a) - rank(b))[0];
  if (scores[picked] === scores[lowestId]) return { kind: "match", picked, lowest: picked };
  return { kind: "differ", picked, lowest: lowestId };
}
