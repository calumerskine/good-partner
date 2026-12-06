// The pure rules of signing in (10 §5.1, Rulings §8 B): the redirect, the failure reasons, the deep link and
// what kind of session a user is. No native import, so auth-rules.check.mjs can run it. `accountOf` is F4's
// (`hooks/account-of.ts`), not here.
import type { UserLike } from "@/hooks/account-of";

/** The `emailRedirectTo` of every mail; the exact entry in the auth server's redirect list. */
export const AUTH_REDIRECT = "goodpartner://";

/** `taken`: the address a guest claimed now belongs to another account (another claim was confirmed first).
 *  `confirmedSignIn`: the claim was confirmed on the server but its answer was lost, so the session it would have brought
 *  is not held (review 19 M2): the address signs in by code. */
export type AuthFailureReason = "network" | "noAccount" | "badCode" | "expired" | "rateLimited" | "unavailable" | "taken" | "confirmedSignIn" | "unknown";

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

const GATEWAY = new Set([502, 503, 504]);

/** The request did not reach the server, or a gateway in front of it failed. auth-js hands over every 5xx as a
 *  retryable fetch error, but a 500 is the server's own answer: not a lost connection (review 18 M1). */
function isNetwork(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const o = e as { name?: unknown; message?: unknown; status?: unknown };
  if (o.name === "AbortError") return true;
  if (o.status === 0) return true;
  if (o.name === "AuthRetryableFetchError") return o.status === undefined || (typeof o.status === "number" && GATEWAY.has(o.status));
  // A fetch error as thrown, or as postgrest-js folds it into a message ("TypeError: Network request failed").
  return typeof o.message === "string" && /network request failed|failed to fetch/i.test(o.message);
}

/**
 * The claim code's answer when another guest's claim on the same address was confirmed first. Two guests may hold
 * the same unconfirmed address (the phase A spike); the second code then breaks the auth server's unique index and
 * comes back as a 500 that auth-js hands over as a retryable fetch error with the database's message.
 */
export function isClaimTaken(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const o = e as { status?: unknown; message?: unknown };
  return o.status === 500 && typeof o.message === "string" && /users_email_partial_key/.test(o.message);
}

/**
 * The claim code's answer when the user it confirms was not armed by its own session just before (ruling 34, review
 * 18-C1: migration `20261206000002`). The database refuses the confirmation, and the auth server answers a bare 500
 * "Error confirm email" without the database's message. It is shown as a wrong code: the code is not this guest's,
 * and nothing may say whose it is.
 */
export function isClaimUnarmed(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const o = e as { status?: unknown; message?: unknown };
  return o.status === 500 && o.message === "Error confirm email";
}

/** The auth server names no session for the token held: the session was ended (a claim confirmed, review 19 M2). */
export function isSessionGone(e: unknown): boolean {
  // auth-js turns the server's `session_not_found` into `AuthSessionMissingError` and drops the code (read live, 2.116.0);
  // the code itself is kept as a second form for a client that hands it over.
  const name = e && typeof e === "object" ? (e as { name?: unknown }).name : undefined;
  return name === "AuthSessionMissingError" || codeOf(e) === "session_not_found";
}

/** A thrown value as the reason the screen shows (10 §4.7). */
export function authFailureOf(e: unknown, during: "link" | "claim" | "send" | "code" | "deepLink" | "signOut"): AuthFailure {
  if (e instanceof AuthFailure) return e;
  if (isClaimTaken(e)) return new AuthFailure("taken", "23505");
  if (isClaimUnarmed(e)) return new AuthFailure("badCode", "claim_not_armed");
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
export function parseAuthLink(raw: string): AuthLink | null {
  if (!raw.startsWith(SCHEME)) return null;
  // The auth server's error redirect reaches the app with its `#` percent-encoded straight after the scheme (seen on
  // iOS, the walk's D2): read it as the fragment it is.
  const url = raw.startsWith(`${SCHEME}%23`) ? `${SCHEME}#${raw.slice(SCHEME.length + 3)}` : raw;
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

// ── The claim (ledger ruling 30) ──
// A guest's address is confirmed only by the six-digit code typed on the device that claimed it: never by a link.

/** The address a guest has claimed and not confirmed (lower-cased), or null. A real account's pending change is not one. */
export function pendingClaimOf(user: UserLike | null): string | null {
  if (!user?.is_anonymous || user.email || !user.new_email) return null;
  return normalizeEmail(user.new_email);
}

/** A claim may be made, or made again with another address: an anonymous user with no confirmed address. */
export function mayClaim(user: UserLike | null): boolean {
  return !!user && user.is_anonymous === true && !user.email;
}

/** The user a claim code confirmed is the one this device holds; another (a second claim on the same address) is refused. */
export function claimConfirmedFits(heldId: string | null, returnedId: string | null): boolean {
  return heldId !== null && returnedId !== null && heldId === returnedId;
}

/**
 * What to do with the verified tokens of a confirmed claim kept after a lost `setSession` (review 19 M1; rulings 21 and
 * 25: a session is adopted only for the held guest). `sessionUserId`: the user the device holds now. The guest's own
 * session (the same user, ended on the server) adopts. Another user signed in since drops the tokens. No session
 * adopts only from the claim's own screens (`fromClaim`), never at a bare foreground, so a signed-out device is not
 * signed back in without a tap.
 */
export function keptClaimStep(heldId: string, sessionUserId: string | null, fromClaim: boolean): "adopt" | "wait" | "drop" {
  if (sessionUserId === heldId) return "adopt";
  if (sessionUserId !== null) return "drop";
  return fromClaim ? "adopt" : "wait";
}

// ── Signing out (final review I2) ──

/** supabase-js's default storage key for a project URL (`SupabaseClient`'s `sb-<first label>-auth-token`). */
export function authStorageKeyOf(url: string): string {
  return `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
}

/**
 * After `signOut`, the stored session is still there: auth-js returns early, without removing it, when it cannot
 * load the session (an expired token and no network). Anything left under the key is then removed by hand.
 */
export function signOutLeftSession(storedAfter: string | null): boolean {
  return storedAfter !== null;
}

/** The user a session holds, as the link flows read it. */
export type HeldUser = { id: string; isAnonymous: boolean } | null;

/**
 * After the Apple or Google prompt returns, what `linkApple` / `linkGoogle` do with its token (code review 10, outside
 * the round). With a guest at the start, the identity is linked only if the session still holds that same guest. The
 * same user no longer a guest (their claim confirmed mid-prompt, on any device) is `settled`: the account is theirs,
 * and the session is left alone, so a retry cannot swap it for the provider's (review 16, m2). Another user, or none,
 * on the device reads as cancelled. With no guest at the start, it is a plain sign-in.
 */
export function linkStep(started: HeldUser, now: HeldUser): "link" | "signIn" | "settled" | "cancelled" {
  if (!started?.isAnonymous) return "signIn";
  if (now === null || now.id !== started.id) return "cancelled";
  return now.isAnonymous ? "link" : "settled";
}

// ── Whose link is it (code review 10, finding 1) ──
// An implicit-flow link carries a session, so anyone can mail one. A link is honoured only when it belongs to this
// device: its user is the one held (the guest's own claim), or its address is the one this device just asked a
// sign-in or a claim for.

/** How long a pending sign-in or claim is honoured: the mail's link lifetime (`otp_expiry`, 3600 s). */
export const PENDING_TTL_MS = 3600 * 1000;
/** A clock that stepped back a little must not void a record made a moment ago. */
const CLOCK_SKEW_MS = 60 * 1000;

/** The sign-in or claim this device started: the address (lower-cased) and when it was asked (epoch ms). */
export type PendingAuth = { email: string; at: number };
/** Who a link signs in: from the access token's payload (with its `exp`, epoch seconds), or from the user the server
 *  returned after `setSession` (no `exp`). */
export type LinkClaims = { sub: string | null; email: string | null; exp?: number | null };

/** The pending record is still inside the link's lifetime. */
export function pendingFresh(pending: PendingAuth | null, now: number): pending is PendingAuth {
  if (!pending || typeof pending.email !== "string" || pending.email.length === 0 || !Number.isFinite(pending.at)) return false;
  const age = now - pending.at;
  return age >= -CLOCK_SKEW_MS && age <= PENDING_TTL_MS;
}

/** A stored value as a pending record, or null when it is not one. */
export function pendingOf(raw: string | null): PendingAuth | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return null;
    const { email, at } = v as { email?: unknown; at?: unknown };
    return typeof email === "string" && typeof at === "number" ? { email, at } : null;
  } catch {
    return null;
  }
}

/** `sub` and `email` from a JWT's payload, unverified (the server verifies the token on use); null if unreadable. */
export function jwtClaims(token: string): LinkClaims | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      Array.from(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "=")), (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""),
    );
    const v: unknown = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    const { sub, email, exp } = v as { sub?: unknown; email?: unknown; exp?: unknown };
    return {
      sub: typeof sub === "string" && sub ? sub : null,
      email: typeof email === "string" && email ? email : null,
      exp: typeof exp === "number" && Number.isFinite(exp) ? exp : null,
    };
  } catch {
    return null;
  }
}

/**
 * The link belongs to this device: its user is the one already held (`heldSub`), or its address matches a fresh
 * pending sign-in or claim. Anything else (an attacker's tokens, a stale record, no record) is refused.
 */
export function linkFits(input: { claims: LinkClaims | null; heldSub: string | null; pending: PendingAuth | null; now: number }): boolean {
  const { claims, heldSub, pending, now } = input;
  if (!claims) return false;
  if (heldSub !== null && claims.sub !== null && claims.sub === heldSub) return true;
  if (!pendingFresh(pending, now) || claims.email === null) return false;
  return normalizeEmail(claims.email) === normalizeEmail(pending.email);
}

// ── Before and after the session is set (code review 10, re-review N1 and N2; rulings 17 and 21) ──
// auth-js's `setSession` verifies a live access token with the server (`getUser`), but one whose `exp` is missing
// or past it never checks: it refreshes with the link's refresh token and keeps whatever that returns. So the
// payload is trusted only when the token is live, and the user the server returned is judged again after.

/**
 * How far ahead a link token's `exp` must be. `setSession` awaits initialisation and the auth lock before it reads
 * the clock again; a token that expires in that wait takes the refresh branch with the link's refresh token (code
 * review 10, M1). Genuine links carry an `exp` an hour ahead.
 */
export const TOKEN_MARGIN_MS = 60_000;

/** The token's `exp` is at least `TOKEN_MARGIN_MS` ahead, so `setSession` will have the server verify it. */
export function tokenLive(claims: LinkClaims | null, now: number): boolean {
  const exp = claims?.exp;
  return typeof exp === "number" && Number.isFinite(exp) && exp * 1000 > now + TOKEN_MARGIN_MS;
}

/**
 * Whether a link may be opened at all, before any server call. A session link: a live token whose payload fits
 * (`linkFits`). A PKCE `code`: yes, the exchange needs the verifier this device stored. A `token_hash` link: never,
 * since no template sends one, so one that arrives is hand-made, and `verifyOtp` would replace the session before
 * anything could be checked (ruling 21). An error link: nothing to adopt.
 */
export function mayAdopt(input: { link: AuthLink; claims: LinkClaims | null; heldSub: string | null; pending: PendingAuth | null; now: number }): boolean {
  const { link, claims, heldSub, pending, now } = input;
  if (link.kind === "code") return true;
  if (link.kind !== "session") return false;
  return tokenLive(claims, now) && linkFits({ claims, heldSub, pending, now });
}

/**
 * After `setSession`: the user the server returned is the token's (`expected.sub`) and still fits, judged against
 * the user held and the pending record as they were before the link. Anything else is signed out and not ours.
 */
export function adoptedFits(input: {
  expected: LinkClaims | null;
  user: { sub: string; email: string | null } | null;
  heldSub: string | null;
  pending: PendingAuth | null;
  now: number;
}): boolean {
  const { expected, user, heldSub, pending, now } = input;
  if (!expected || !user || expected.sub === null || user.sub !== expected.sub) return false;
  return linkFits({ claims: { sub: user.sub, email: user.email }, heldSub, pending, now });
}

// ── Incoming URLs (the by-hand walk, D2) ──
// The app has one route (`app/index.tsx`, the shell); every screen is the shell's. A URL the system hands the app
// (an auth callback with its `#` fragment, a spent link, anything else) is routed there, never to expo-router's
// "Unmatched Route". Whether an auth link is honoured is `use-auth-link`'s, unchanged (rulings 17, 21, 25).

/** The route an incoming URL opens: always the app's one route. */
export function incomingRoute(_url: string): "/" {
  return "/";
}

/** How many handled auth links are remembered. iOS hands the same initial URL back after the sign-out reload. */
export const HANDLED_LINKS_MAX = 20;

/** Whether a link carries a credential (a token or a code). An error redirect carries none and reads the same every
 *  time, so it is never remembered: a second spent link a week later must say so too (review 19 M6). */
export function linkCarriesCredential(link: AuthLink | null): boolean {
  return link !== null && link.kind !== "error";
}

const K = Uint32Array.from(
  "428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5 d807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174 e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da 983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967 27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85 a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070 19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3 748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2"
    .split(" ")
    .map((h) => parseInt(h, 16)),
);

function utf8(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

/** SHA-256 of a string, as hex (no crypto library is installed, and this runs once per auth link). */
function sha256Hex(text: string): string {
  const bytes = utf8(text);
  const bitLength = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLength >>> (i * 8)) & 0xff);
  const h = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < bytes.length; off += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] = ((bytes[off + t * 4] << 24) | (bytes[off + t * 4 + 1] << 16) | (bytes[off + t * 4 + 2] << 8) | bytes[off + t * 4 + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a;
    h[1] += b;
    h[2] += c;
    h[3] += d;
    h[4] += e;
    h[5] += f;
    h[6] += g;
    h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/** What is remembered of a handled link: the first 16 hex characters of its URL's SHA-256, never the URL, whose tokens
 *  would be a second copy of auth material in plain storage (review 19 M7). */
export function linkMark(url: string): string {
  return sha256Hex(url).slice(0, 16);
}

/** The stored list of handled links' marks, or [] when it is not one. An entry that is not a mark (the earlier build
 *  stored whole URLs) is dropped. */
export function handledLinksOf(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && /^[0-9a-f]{16}$/.test(x)) : [];
  } catch {
    return [];
  }
}

/** The list with `mark` first, once, bounded by `HANDLED_LINKS_MAX`. */
export function handledLinksAfter(list: string[], mark: string): string[] {
  return [mark, ...list.filter((u) => u !== mark)].slice(0, HANDLED_LINKS_MAX);
}
