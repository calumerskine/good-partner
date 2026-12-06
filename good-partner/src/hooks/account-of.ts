// How the user is signed in, read from the auth user (06 §5.5). The one home of `accountOf` (Rulings §4.4).
// Pure: imports F2 by relative path. Checked by account-of.check.mjs.
import { hiddenEmail } from "../utils/loop/account.ts";

export type Account = {
  via: "apple" | "google" | "email" | "guest";
  email: string | null;
  confirmed: boolean;
  /** Sign in with Apple's private relay: the Me tab names the way in, not the address. */
  hidden: boolean;
};

/** The fields of a supabase-js `User` this reads. */
export type UserLike = {
  is_anonymous?: boolean;
  email?: string | null;
  new_email?: string | null;
  email_confirmed_at?: string | null;
  app_metadata?: { providers?: string[] };
};

export function accountOf(user: UserLike | null): Account | null {
  if (!user) return null;
  const email = user.email || null;
  if (user.is_anonymous) {
    // A guest who has given an address (the claim mail is out) is an email account, not yet confirmed.
    const claimed = user.new_email || email;
    return claimed
      ? { via: "email", email: claimed, confirmed: false, hidden: false }
      : { via: "guest", email: null, confirmed: false, hidden: false };
  }
  const providers = user.app_metadata?.providers ?? [];
  if (providers.includes("apple")) {
    return { via: "apple", email, confirmed: true, hidden: hiddenEmail({ via: "apple", email, confirmed: true }) };
  }
  if (providers.includes("google")) return { via: "google", email, confirmed: true, hidden: false };
  return { via: "email", email: email ?? user.new_email ?? null, confirmed: !!user.email_confirmed_at, hidden: false };
}
