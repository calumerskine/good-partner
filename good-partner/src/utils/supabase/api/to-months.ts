/**
 * The quiz's "how long together" answer, as whole months for
 * `profiles.relationship_age_months`. Accepts a number or a numeric string;
 * anything else, or a negative or non-finite value, is null (smallint max
 * 32767 also caps it).
 */
export function toMonths(value: unknown): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  const months = Math.floor(n);
  return months <= 32767 ? months : null;
}
