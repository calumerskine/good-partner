/**
 * Whether a CMS value is actually authored, for `check:content`. Stricter than
 * `!= null`: an empty string, an empty list, a screen state with no heading, or
 * an object with any unset key all render from local fallbacks.
 */
export function filled(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (value !== null && typeof value === "object") {
    if ("heading" in value) return filled((value as { heading: unknown }).heading);
    const values = Object.values(value);
    return values.length > 0 && values.every(filled);
  }
  return value != null;
}
