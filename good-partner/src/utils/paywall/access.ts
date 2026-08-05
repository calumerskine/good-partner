/**
 * Who gets to use the app.
 *
 * Two facts decide it, and only two: how old the account is, and whether the
 * RevenueCat entitlement is active. The first week is free for everyone — no
 * card, no purchase, nothing to restore — so a brand new account is let in on
 * age alone. After that the entitlement is the only key.
 *
 * ponytail: the clock is the client's. A user who moves their device clock back
 * gets a longer free week. The same trust boundary as `syncSubscription`, and
 * it closes the same way — a RevenueCat webhook plus a server-side check — not
 * by making this function cleverer.
 */

/** Days of full access from account creation. Copy in Sanity must match. */
export const TRIAL_DAYS = 7;

const DAY_MS = 86_400_000;

export type AccessState =
  /** Inside the free week. */
  | "trial"
  /** The entitlement is active. */
  | "entitled"
  /** Free week spent, nothing bought. */
  | "locked";

export type Access = {
  state: AccessState;
  /** Whole days of free week left, rounded up. 0 unless `state` is "trial". */
  daysLeft: number;
};

/**
 * When the free week runs out, as an ISO string — `null` when the account's age
 * is unknown, which is the same "don't claim to know" that `resolveAccess`
 * treats as a full trial. Written to `profiles.subscription_expires_at` so a
 * row that says `trial` also says until when.
 */
export function trialEndsAt(createdAt: string | null | undefined): string | null {
  const started = createdAt ? Date.parse(createdAt) : NaN;
  if (Number.isNaN(started)) return null;
  return new Date(started + TRIAL_DAYS * DAY_MS).toISOString();
}

export function resolveAccess({
  createdAt,
  isEntitled,
  now = Date.now(),
}: {
  /** `auth.users.created_at` — an ISO string. */
  createdAt: string | null | undefined;
  isEntitled: boolean;
  now?: number;
}): Access {
  // Checked first: a subscriber is entitled whatever their account's age, and a
  // day-2 subscriber should not read as "on trial".
  if (isEntitled) return { state: "entitled", daysLeft: 0 };

  const started = createdAt ? Date.parse(createdAt) : NaN;
  // No readable creation date is a fetch problem, not a payment problem. Fail
  // open — locking someone out because a field was missing is the worse bug.
  if (Number.isNaN(started)) return { state: "trial", daysLeft: TRIAL_DAYS };

  const msLeft = started + TRIAL_DAYS * DAY_MS - now;
  if (msLeft <= 0) return { state: "locked", daysLeft: 0 };

  // Clamped: a creation date in the future (clock skew, a device rolled back)
  // must not advertise an eight-day free week.
  return {
    state: "trial",
    daysLeft: Math.min(TRIAL_DAYS, Math.ceil(msLeft / DAY_MS)),
  };
}
