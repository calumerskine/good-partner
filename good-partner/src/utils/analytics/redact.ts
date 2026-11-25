/**
 * The trust boundary for everything leaving the app to PostHog.
 *
 * The decision this enforces: events carry **ids and shapes, never content**.
 * A user is a Supabase uuid; a program is its id; a dimension is its name. What
 * a person typed — their email, the open-text quiz answer, a reflection on a
 * completed action — never leaves the device, because none of it is needed to
 * answer "where do people drop out" and all of it raises the app's privacy
 * label.
 *
 * Two rules, both of which fail closed:
 *   1. A key that looks like an identity or a free-text field is dropped.
 *   2. A string long enough to be prose is dropped, whatever its key — this is
 *      the net under rule 1, for a field nobody thought to name.
 *
 * Dropping rather than truncating is deliberate: half a reflection is still a
 * reflection.
 *
 * ponytail: a key-name denylist is a heuristic, not a proof — it catches the
 * fields this app actually holds (see the five names below) and anything
 * verbose. If analytics ever needs to carry structured user content, this needs
 * to become an explicit per-event allowlist instead of a filter.
 */

/**
 * Events carry primitives only — no nested objects to hide a payload in.
 * `undefined` is allowed on the way in so call sites can write `x ?? null`-free
 * optional props; `redact` drops it rather than sending a column of blanks.
 */
export type EventProps = Record<string, string | number | boolean | null | undefined>;

/** What survives `redact` — the same shape minus `undefined`. */
export type SafeProps = Record<string, string | number | boolean | null>;

/**
 * Matches the identity and free-text fields this codebase actually holds:
 * `email`/`password` (account step), `openText` (calculate-scores),
 * `reflection` (user_action_completions) and `note` (the sealed onboarding note,
 * `profiles.onboarding_note`, which also covers `onboarding_note`: a one-word
 * note would pass the length net below). `token`/`secret` are there because a
 * key with either in its name is never something to ship to a third party.
 */
const DENIED_KEY = /email|password|token|secret|open_?text|reflection|note/i;

/** Longer than any id, dimension name, price string or error code we send. */
const MAX_STRING = 120;

export function redact(props?: EventProps): SafeProps | undefined {
  if (!props) return undefined;

  const safe: SafeProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (DENIED_KEY.test(key)) continue;
    if (typeof value === "string" && value.length > MAX_STRING) continue;
    safe[key] = value;
  }
  return safe;
}
