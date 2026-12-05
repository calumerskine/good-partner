// The pure rules of signing in (10 §5.1, Rulings §8 B): the redirect, the failure reasons, the deep link and
// what kind of session a user is. No native import, so auth-rules.check.mjs can run it. `accountOf` is F4's
// (`hooks/account-of.ts`), not here.
import type { UserLike } from "@/hooks/account-of";

/** The `emailRedirectTo` of every mail; the exact entry in the auth server's redirect list. */
export const AUTH_REDIRECT = "goodpartner://";

export type AuthFailureReason = "network" | "noAccount" | "badCode" | "expired" | "rateLimited" | "unavailable" | "unknown";

/** Every function in `auth.ts` throws this, never a raw Supabase error. `code` keeps the server's, when any. */
export class AuthFailure extends Error {
  readonly reason: AuthFailureReason;
  readonly code: string | undefined;
  constructor(reason: AuthFailureReason, code?: string) {
    super(code ? `auth: ${reason} (${code})` : `auth: ${reason}`);
    this.name = "AuthFailure";
    this.reason = reason;
    this.code = code;
  }
}

/** Trimmed and lowercased: one address, one account. */
export function normalizeEmail(s: string): string {
  return s.trim().toLowerCase();
}

function codeOf(e: unknown): string | undefined {
  if (e && typeof e === "object" && "code" in e && typeof (e as { code: unknown }).code === "string") {
    return (e as { code: string }).code;
  }
  return undefined;
}

const TAKEN = new Set(["email_exists", "user_already_exists", "identity_already_exists"]);

/** The address or the identity already has an account. */
export function isTaken(e: unknown): boolean {
  const code = codeOf(e);
  return code !== undefined && TAKEN.has(code);
}

const UNAVAILABLE = new Set(["anonymous_provider_disabled", "manual_linking_disabled", "provider_disabled"]);
const RATE_LIMITED = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);
const NO_ACCOUNT = new Set(["otp_disabled", "signup_disabled"]);

function isNetwork(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const o = e as { name?: unknown; message?: unknown; status?: unknown };
  if (o.name === "AbortError" || o.name === "AuthRetryableFetchError") return true;
  if (o.status === 0) return true;
  return o.name === "TypeError" && typeof o.message === "string" && /network request failed|failed to fetch/i.test(o.message);
}

/** A thrown value as the reason the screen shows (10 §4.7). */
export function authFailureOf(e: unknown, during: "link" | "claim" | "send" | "code" | "deepLink"): AuthFailure {
  if (e instanceof AuthFailure) return e;
  const code = codeOf(e);
  if (code !== undefined) {
    if (RATE_LIMITED.has(code)) return new AuthFailure("rateLimited", code);
    if (code === "otp_expired") return new AuthFailure(during === "deepLink" ? "expired" : "badCode", code);
    if (NO_ACCOUNT.has(code)) return new AuthFailure(during === "send" ? "noAccount" : "unavailable", code);
    if (UNAVAILABLE.has(code)) return new AuthFailure("unavailable", code);
  }
  if (isNetwork(e)) return new AuthFailure("network", code);
  return new AuthFailure("unknown", code);
}

export type AuthLink =
  | { kind: "session"; accessToken: string; refreshToken: string }
  | { kind: "tokenHash"; tokenHash: string; type: "magiclink" | "email" | "email_change" | "signup" }
  | { kind: "code"; code: string }
  | { kind: "error"; code: string | null; description: string | null };

const SCHEME = "goodpartner://";
const HASH_TYPES = new Set(["magiclink", "email", "email_change", "signup"]);

/**
 * A `goodpartner://` URL the auth server redirected to, or null (not an auth link: expo-router's). With a query
 * and a fragment, the fragment decides (the implicit flow puts the tokens there).
 */
export function parseAuthLink(url: string): AuthLink | null {
  if (!url.startsWith(SCHEME)) return null;
  const hashAt = url.indexOf("#");
  const fragment = hashAt >= 0 ? url.slice(hashAt + 1) : "";
  const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const queryAt = beforeHash.indexOf("?");
  const query = queryAt >= 0 ? beforeHash.slice(queryAt + 1) : "";
  const p = new URLSearchParams(fragment.length > 0 ? fragment : query);
  const get = (k: string) => {
    const v = p.get(k);
    return v === null || v === "" ? null : v;
  };

  if (get("error") || get("error_code")) {
    return { kind: "error", code: get("error_code"), description: get("error_description") };
  }
  const access = get("access_token");
  if (access) {
    const refresh = get("refresh_token");
    return refresh ? { kind: "session", accessToken: access, refreshToken: refresh } : null;
  }
  const tokenHash = get("token_hash");
  if (tokenHash) {
    const type = get("type");
    return type && HASH_TYPES.has(type)
      ? { kind: "tokenHash", tokenHash, type: type as "magiclink" | "email" | "email_change" | "signup" }
      : null;
  }
  const code = get("code");
  if (code) return { kind: "code", code };
  return null;
}

export type SessionKind = "none" | "guest" | "settled";

/** No session; a bare guest (anonymous, no address given); or settled (a real account, or a guest who claimed an address). */
export function sessionKind(user: UserLike | null): SessionKind {
  if (!user) return "none";
  if (user.is_anonymous && !user.email && !user.new_email) return "guest";
  return "settled";
}
