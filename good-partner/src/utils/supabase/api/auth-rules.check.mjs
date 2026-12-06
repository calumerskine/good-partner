// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/supabase/api/auth-rules.check.mjs
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  adoptedFits,
  HANDLED_LINKS_MAX,
  handledLinksAfter,
  handledLinksOf,
  keptClaimStep,
  linkCarriesCredential,
  linkMark,
  incomingRoute,
  authStorageKeyOf,
  claimConfirmedFits,
  isClaimTaken,
  isClaimUnarmed,
  isSessionGone,
  mayClaim,
  pendingClaimOf,
  signOutLeftSession,
  AUTH_REDIRECT,
  AuthFailure,
  authFailureOf,
  isTaken,
  jwtClaims,
  linkStep,
  linkFits,
  mayAdopt,
  normalizeEmail,
  parseAuthLink,
  PENDING_TTL_MS,
  pendingFresh,
  pendingOf,
  sessionKind,
  tokenLive,
  TOKEN_MARGIN_MS,
} from "./auth-rules.ts";

test("AUTH_REDIRECT is the exact entry in the redirect list", () => {
  assert.equal(AUTH_REDIRECT, "goodpartner://");
});

test("normalizeEmail trims and lowercases", () => {
  assert.equal(normalizeEmail(" Sam@Example.COM "), "sam@example.com");
});

test("isTaken: the three taken codes, nothing else", () => {
  assert.equal(isTaken({ code: "email_exists" }), true);
  assert.equal(isTaken({ code: "user_already_exists" }), true);
  assert.equal(isTaken({ code: "identity_already_exists" }), true);
  assert.equal(isTaken({ code: "otp_expired" }), false);
  assert.equal(isTaken(new Error("email_exists")), false);
  assert.equal(isTaken(null), false);
});

const DURINGS = ["link", "claim", "send", "code", "deepLink"];

test("authFailureOf: the send rate limit is rateLimited in every phase", () => {
  for (const d of DURINGS) assert.equal(authFailureOf({ code: "over_email_send_rate_limit", status: 429 }, d).reason, "rateLimited");
});
test("authFailureOf: otp_expired is badCode for a typed code and expired for a link", () => {
  assert.equal(authFailureOf({ code: "otp_expired", status: 403 }, "code").reason, "badCode");
  assert.equal(authFailureOf({ code: "otp_expired", status: 403 }, "deepLink").reason, "expired");
});
test("authFailureOf: no account when sending the sign-in mail", () => {
  assert.equal(authFailureOf({ code: "otp_disabled", status: 422 }, "send").reason, "noAccount");
  assert.equal(authFailureOf({ code: "signup_disabled", status: 422 }, "send").reason, "noAccount");
});
test("authFailureOf: a switched-off provider is unavailable", () => {
  for (const code of ["anonymous_provider_disabled", "manual_linking_disabled", "provider_disabled"]) {
    assert.equal(authFailureOf({ code }, "link").reason, "unavailable");
    assert.equal(authFailureOf({ code }, "claim").reason, "unavailable");
  }
});
test("authFailureOf: no network", () => {
  assert.equal(authFailureOf(new TypeError("Network request failed"), "claim").reason, "network");
  const abort = new Error("aborted");
  abort.name = "AbortError";
  assert.equal(authFailureOf(abort, "send").reason, "network");
  assert.equal(authFailureOf({ status: 0, message: "fetch failed" }, "code").reason, "network");
});
test("authFailureOf: an unmatched code is unknown and keeps it", () => {
  const f = authFailureOf({ code: "validation_failed", status: 400 }, "claim");
  assert.equal(f.reason, "unknown");
  assert.equal(f.code, "validation_failed");
  assert.equal(authFailureOf(new Error("boom"), "link").reason, "unknown");
});
test("authFailureOf: an AuthFailure passes through unchanged", () => {
  const f = new AuthFailure("noAccount", "otp_disabled");
  assert.equal(authFailureOf(f, "link"), f);
  assert.ok(f instanceof Error);
});

test("parseAuthLink: implicit tokens in the fragment are a session", () => {
  assert.deepEqual(parseAuthLink("goodpartner://#access_token=a&refresh_token=b&expires_in=3600&token_type=bearer&type=magiclink"), {
    kind: "session",
    accessToken: "a",
    refreshToken: "b",
  });
});
test("parseAuthLink: a token hash with a known type; recovery is not ours", () => {
  assert.deepEqual(parseAuthLink("goodpartner://?token_hash=h&type=email_change"), { kind: "tokenHash", tokenHash: "h", type: "email_change" });
  assert.equal(parseAuthLink("goodpartner://?token_hash=h&type=recovery"), null);
});
test("parseAuthLink: a PKCE code", () => {
  assert.deepEqual(parseAuthLink("goodpartner://?code=c"), { kind: "code", code: "c" });
});
test("parseAuthLink: an error with its code and decoded description", () => {
  assert.deepEqual(parseAuthLink("goodpartner://#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid"), {
    kind: "error",
    code: "otp_expired",
    description: "Email link is invalid",
  });
});
test("parseAuthLink: the fragment wins over the query", () => {
  assert.deepEqual(parseAuthLink("goodpartner://?code=c#access_token=a&refresh_token=b"), { kind: "session", accessToken: "a", refreshToken: "b" });
});
test("parseAuthLink: not an auth link", () => {
  for (const url of [
    "goodpartner://",
    "goodpartner://today",
    "https://example.com/#access_token=a&refresh_token=b",
    "exp+good-partner://expo-development-client/?url=x",
    "",
  ]) {
    assert.equal(parseAuthLink(url), null, url);
  }
});
test("parseAuthLink: a session without its refresh token is null", () => {
  assert.equal(parseAuthLink("goodpartner://#access_token=a&expires_in=3600"), null);
});

test("sessionKind", () => {
  assert.equal(sessionKind(null), "none");
  assert.equal(sessionKind({ is_anonymous: true, email: "", new_email: null }), "guest");
  // The spike's step 4: a claimed guest.
  assert.equal(sessionKind({ is_anonymous: true, email: "", new_email: "sam@example.com", app_metadata: {} }), "settled");
  assert.equal(sessionKind({ is_anonymous: false, email: "sam@example.com", app_metadata: { providers: ["email"] } }), "settled");
});

// ── Whose link is it (code review 10, finding 1) ──

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (payload) => `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.sig`;
const NOW = 1_800_000_000_000;
const VICTIM_GUEST = "guest-victim";
const ATTACKER = { sub: "user-attacker", email: "mallory@evil.test" };
const VICTIM = { sub: "user-victim", email: "sam@example.com" };

test("jwtClaims reads sub and email from the payload; garbage is null", () => {
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", email: "a@b.c", role: "authenticated" })), { sub: "u1", email: "a@b.c", exp: null });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1" })), { sub: "u1", email: null, exp: null });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", email: "zoë@exämple.com" })), { sub: "u1", email: "zoë@exämple.com", exp: null });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", exp: 1_800_000_600 })), { sub: "u1", email: null, exp: 1_800_000_600 });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", exp: "soon" })), { sub: "u1", email: null, exp: null });
  assert.equal(jwtClaims("not-a-jwt"), null);
  assert.equal(jwtClaims("a.%%%.c"), null);
  assert.equal(jwtClaims(`a.${Buffer.from("[1,").toString("base64url")}.c`), null);
});

test("pendingOf reads what was stored, and nothing else", () => {
  assert.deepEqual(pendingOf(JSON.stringify({ email: "sam@example.com", at: NOW })), { email: "sam@example.com", at: NOW });
  assert.equal(pendingOf(null), null);
  assert.equal(pendingOf("{"), null);
  assert.equal(pendingOf(JSON.stringify({ email: "sam@example.com" })), null);
  assert.equal(pendingOf(JSON.stringify("sam@example.com")), null);
});

test("pendingFresh: inside the link's lifetime only", () => {
  assert.equal(PENDING_TTL_MS, 3600 * 1000);
  assert.equal(pendingFresh({ email: "a@b.c", at: NOW }, NOW), true);
  assert.equal(pendingFresh({ email: "a@b.c", at: NOW - PENDING_TTL_MS }, NOW), true);
  assert.equal(pendingFresh({ email: "a@b.c", at: NOW - PENDING_TTL_MS - 1 }, NOW), false);
  assert.equal(pendingFresh({ email: "a@b.c", at: NOW + 10 * 60 * 1000 }, NOW), false);
  assert.equal(pendingFresh({ email: "", at: NOW }, NOW), false);
  assert.equal(pendingFresh(null, NOW), false);
});

test("linkFits: the attacker's tokens at the plain form (a guest held, nothing pending) are refused", () => {
  assert.equal(linkFits({ claims: jwtClaims(jwt(ATTACKER)), heldSub: VICTIM_GUEST, pending: null, now: NOW }), false);
  assert.equal(linkFits({ claims: jwtClaims(jwt(ATTACKER)), heldSub: null, pending: null, now: NOW }), false);
});

test("linkFits: the attacker's tokens while signed in are refused, even with the victim's own mail pending", () => {
  assert.equal(linkFits({ claims: jwtClaims(jwt(ATTACKER)), heldSub: VICTIM.sub, pending: null, now: NOW }), false);
  const pending = { email: VICTIM.email, at: NOW - 1000 };
  assert.equal(linkFits({ claims: jwtClaims(jwt(ATTACKER)), heldSub: VICTIM.sub, pending, now: NOW }), false);
});

test("linkFits: the right link is adopted: the pending address (any case), or the guest's own claim", () => {
  const pending = { email: "sam@example.com", at: NOW - 5 * 60 * 1000 };
  assert.equal(linkFits({ claims: jwtClaims(jwt({ sub: VICTIM.sub, email: "Sam@Example.com" })), heldSub: VICTIM_GUEST, pending, now: NOW }), true);
  // The claim's confirmation: the token's user is the guest this device holds, whatever is pending.
  assert.equal(linkFits({ claims: jwtClaims(jwt({ sub: VICTIM_GUEST, email: VICTIM.email })), heldSub: VICTIM_GUEST, pending: null, now: NOW }), true);
});

test("linkFits: a stale pending record honours nothing", () => {
  const stale = { email: VICTIM.email, at: NOW - PENDING_TTL_MS - 1 };
  assert.equal(linkFits({ claims: jwtClaims(jwt(VICTIM)), heldSub: VICTIM_GUEST, pending: stale, now: NOW }), false);
});

test("linkFits: with no pending record, only the held user's own link fits", () => {
  assert.equal(linkFits({ claims: jwtClaims(jwt(VICTIM)), heldSub: VICTIM_GUEST, pending: null, now: NOW }), false);
  assert.equal(linkFits({ claims: jwtClaims(jwt(VICTIM)), heldSub: null, pending: null, now: NOW }), false);
  assert.equal(linkFits({ claims: null, heldSub: VICTIM.sub, pending: null, now: NOW }), false);
  // A token with no sub never matches "no user held".
  assert.equal(linkFits({ claims: { sub: null, email: null }, heldSub: null, pending: null, now: NOW }), false);
});

// ── Re-review N1 and N2 (rulings 17 and 21): judged before the session is set, and again on what the server returned ──

const IN_10_MIN = Math.floor(NOW / 1000) + 600;
const PENDING_SAM = { email: VICTIM.email, at: NOW - 60 * 1000 };
const session = (payload) => ({ kind: "session", accessToken: jwt(payload), refreshToken: "r" });
const ctx = (link, heldSub, pending) => ({ link, claims: link.kind === "session" ? jwtClaims(link.accessToken) : null, heldSub, pending, now: NOW });

test("tokenLive: only an exp in the future", () => {
  assert.equal(tokenLive({ sub: "u", email: null, exp: IN_10_MIN }, NOW), true);
  assert.equal(tokenLive({ sub: "u", email: null, exp: Math.floor(NOW / 1000) }, NOW), false);
  assert.equal(tokenLive({ sub: "u", email: null, exp: Math.floor(NOW / 1000) - 60 }, NOW), false);
  assert.equal(tokenLive({ sub: "u", email: null, exp: null }, NOW), false);
  assert.equal(tokenLive(null, NOW), false);
});

test("tokenLive: exp must be at least 60 s ahead (review 10, M1: a token that expires during setSession's wait takes the refresh branch)", () => {
  const nowS = Math.floor(NOW / 1000);
  assert.equal(tokenLive({ sub: "u", email: null, exp: nowS + 1 }, NOW), false);
  assert.equal(tokenLive({ sub: "u", email: null, exp: nowS + 59 }, NOW), false);
  assert.equal(tokenLive({ sub: "u", email: null, exp: nowS + 60 }, NOW), false);
  assert.equal(tokenLive({ sub: "u", email: null, exp: nowS + 61 }, NOW), true);
  assert.equal(TOKEN_MARGIN_MS, 60_000);
});

test("mayAdopt: a forged unsigned token with the pending address and no exp is refused (auth-js would refresh with the link's refresh token)", () => {
  const forged = { kind: "session", accessToken: `${b64url({ alg: "none" })}.${b64url({ sub: "x", email: VICTIM.email })}.x`, refreshToken: "attacker" };
  assert.equal(mayAdopt(ctx(forged, VICTIM_GUEST, PENDING_SAM)), false);
});

test("mayAdopt: a past exp is refused, even for the pending address or the held user", () => {
  const past = Math.floor(NOW / 1000) - 1;
  assert.equal(mayAdopt(ctx(session({ ...VICTIM, exp: past }), VICTIM_GUEST, PENDING_SAM)), false);
  assert.equal(mayAdopt(ctx(session({ sub: VICTIM_GUEST, email: null, exp: past }), VICTIM_GUEST, null)), false);
});

test("mayAdopt: a live token for the pending address or the held user is adopted", () => {
  assert.equal(mayAdopt(ctx(session({ ...VICTIM, exp: IN_10_MIN }), VICTIM_GUEST, PENDING_SAM)), true);
  assert.equal(mayAdopt(ctx(session({ sub: VICTIM_GUEST, exp: IN_10_MIN }), VICTIM_GUEST, null)), true);
  assert.equal(mayAdopt(ctx(session({ ...ATTACKER, exp: IN_10_MIN }), VICTIM_GUEST, PENDING_SAM)), false);
});

test("mayAdopt: a token_hash link is never honoured, pending record or not (ruling 21)", () => {
  const hash = { kind: "tokenHash", tokenHash: "abc", type: "magiclink" };
  assert.equal(mayAdopt(ctx(hash, VICTIM_GUEST, PENDING_SAM)), false);
  assert.equal(mayAdopt(ctx(hash, null, null)), false);
  assert.equal(mayAdopt(ctx(hash, VICTIM.sub, null)), false);
});

test("mayAdopt: a PKCE code is exchanged (it needs this device's verifier); an error link adopts nothing", () => {
  assert.equal(mayAdopt(ctx({ kind: "code", code: "c" }, null, null)), true);
  assert.equal(mayAdopt(ctx({ kind: "error", code: "otp_expired", description: null }, null, null)), false);
});

test("adoptedFits: the user the server returned must be the token's and still fit", () => {
  const claims = jwtClaims(jwt({ ...VICTIM, exp: IN_10_MIN }));
  assert.equal(adoptedFits({ expected: claims, user: { sub: VICTIM.sub, email: "SAM@example.com" }, heldSub: VICTIM_GUEST, pending: PENDING_SAM, now: NOW }), true);
  // The server answered with someone else than the payload (a refresh into another account).
  assert.equal(adoptedFits({ expected: claims, user: { sub: ATTACKER.sub, email: ATTACKER.email }, heldSub: VICTIM_GUEST, pending: PENDING_SAM, now: NOW }), false);
  // The same id but another address than the pending one.
  assert.equal(adoptedFits({ expected: claims, user: { sub: VICTIM.sub, email: ATTACKER.email }, heldSub: VICTIM_GUEST, pending: PENDING_SAM, now: NOW }), false);
  assert.equal(adoptedFits({ expected: claims, user: null, heldSub: VICTIM_GUEST, pending: PENDING_SAM, now: NOW }), false);
  // The guest's own claim: the held id, whatever is pending.
  const own = jwtClaims(jwt({ sub: VICTIM_GUEST, exp: IN_10_MIN }));
  assert.equal(adoptedFits({ expected: own, user: { sub: VICTIM_GUEST, email: VICTIM.email }, heldSub: VICTIM_GUEST, pending: null, now: NOW }), true);
});

test("the teardown sign-out and account deletion share clears the pending sign-in record (review 10, outside the round)", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const teardown = read("../../../hooks/use-sign-out.ts");
  const body = teardown.slice(teardown.indexOf("export async function localTeardown"));
  assert.match(body.slice(0, body.indexOf("\n}\n")), /clearPendingAuth\(\)/, "localTeardown clears the pending record");
  assert.match(read("../../../hooks/use-delete-account.ts"), /await localTeardown\(/, "deletion runs the teardown");
});

test("linkStep: a link is made only onto the guest the flow began with (review 10: link* did not pin the guest)", () => {
  const g = { id: "guest", isAnonymous: true };
  assert.equal(linkStep(g, g), "link");
  assert.equal(linkStep(g, { id: "guest", isAnonymous: true }), "link");
  // A link adopted mid-prompt put another user on the device: not ours to link onto.
  assert.equal(linkStep(g, { id: "other", isAnonymous: false }), "cancelled");
  assert.equal(linkStep(g, { id: "other", isAnonymous: true }), "cancelled");
  // The guest's own claim confirmed mid-prompt (on any device): that account is the user's, and the session is not
  // touched, so a retry cannot replace it with the provider's (review 16, m2).
  assert.equal(linkStep(g, { id: "guest", isAnonymous: false }), "settled");
  // Signed out mid-prompt.
  assert.equal(linkStep(g, null), "cancelled");
  // No guest at the start: a plain sign-in, as before.
  assert.equal(linkStep(null, null), "signIn");
  assert.equal(linkStep({ id: "sam", isAnonymous: false }, { id: "sam", isAnonymous: false }), "signIn");
});

// ── The claim by code (ledger ruling 30; final review C1, I1, I2). Server answers from the phase A spike. ──

const GUEST = { id: "g1", is_anonymous: true, email: "", new_email: null };
const CLAIMED = { id: "g1", is_anonymous: true, email: "", new_email: "Sam@Example.com" };
const CONFIRMED = { id: "g1", is_anonymous: false, email: "sam@example.com", new_email: null, email_confirmed_at: "2026-12-06T00:00:00Z" };

test("pendingClaimOf: the address a guest claimed and has not confirmed, lower-cased; nothing else", () => {
  assert.equal(pendingClaimOf(CLAIMED), "sam@example.com");
  assert.equal(pendingClaimOf(GUEST), null);
  assert.equal(pendingClaimOf(CONFIRMED), null);
  assert.equal(pendingClaimOf(null), null);
  // A confirmed account changing its address is not a claim (the app never does it, and it is not ours to confirm here).
  assert.equal(pendingClaimOf({ is_anonymous: false, email: "sam@example.com", new_email: "other@example.com" }), null);
});

test("mayClaim: a bare guest, or a guest whose only address is unconfirmed (Use a different address); never a real account", () => {
  assert.equal(mayClaim(GUEST), true);
  assert.equal(mayClaim(CLAIMED), true);
  assert.equal(mayClaim(CONFIRMED), false);
  assert.equal(mayClaim({ is_anonymous: false, email: "", app_metadata: { providers: ["apple"] } }), false);
  assert.equal(mayClaim(null), false);
});

test("claimConfirmedFits: the code confirms only the user this device holds (rulings 21, 25, 30)", () => {
  assert.equal(claimConfirmedFits("g1", "g1"), true);
  // Another guest's claim on the same address (two claims can be pending at once): its code returns that guest.
  assert.equal(claimConfirmedFits("g1", "g2"), false);
  assert.equal(claimConfirmedFits("g1", null), false);
  assert.equal(claimConfirmedFits(null, "g1"), false);
  assert.equal(claimConfirmedFits(null, null), false);
});

// The four outcomes a typed claim code can meet, as auth-js hands them over.
const retryable = (status, message) => Object.assign(new Error(message), { name: "AuthRetryableFetchError", status });
const TAKEN_500 = retryable(500, 'duplicate key value violates unique constraint "users_email_partial_key"');

test("authFailureOf: a wrong code and an expired one are the same 403 otp_expired, so one line (badCode)", () => {
  assert.equal(authFailureOf({ code: "otp_expired", status: 403 }, "code").reason, "badCode");
});
test("authFailureOf: the address confirmed by another account first is taken, not a lost connection", () => {
  assert.equal(isClaimTaken(TAKEN_500), true);
  assert.equal(authFailureOf(TAKEN_500, "code").reason, "taken");
  // At submit, a taken address is email_exists: taken where the caller cannot sign in instead (Me).
  assert.equal(authFailureOf({ code: "email_exists", status: 422 }, "claim").reason, "unknown");
  assert.equal(isClaimTaken(retryable(500, "something else")), false);
  assert.equal(isClaimTaken(retryable(0, "Network request failed")), false);
  // Review 18 M1: any other 500 is the server's, not the connection: the general failure line, not "no connection".
  assert.equal(authFailureOf(retryable(500, "something else"), "code").reason, "unknown");
});
test("authFailureOf: only a lost request, a 0 status or a 502 to 504 is network (review 18 M1)", () => {
  for (const status of [502, 503, 504]) assert.equal(authFailureOf(retryable(status, "Bad Gateway"), "code").reason, "network");
  assert.equal(authFailureOf(retryable(500, "Database error saving new user"), "claim").reason, "unknown");
  assert.equal(authFailureOf(retryable(undefined, "Failed to fetch"), "send").reason, "network");
  // A PostgREST call that never reached the server (arm_claim): postgrest-js folds the fetch error into a message.
  assert.equal(authFailureOf({ message: "TypeError: Network request failed", code: "" }, "code").reason, "network");
});
// Ruling 34 (review 18-C1): a code that is not the held guest's own claim is refused by the server (claim_needs_arm),
// which the auth server answers as a bare 500 "Error confirm email". It reads as a wrong code: never "this code is
// someone else's".
const UNARMED_500 = retryable(500, "Error confirm email");
test("authFailureOf: a confirmation the server refused for want of this device's arm is the wrong-code line", () => {
  assert.equal(isClaimUnarmed(UNARMED_500), true);
  assert.equal(authFailureOf(UNARMED_500, "code").reason, "badCode");
  assert.equal(isClaimUnarmed(TAKEN_500), false);
  assert.equal(isClaimUnarmed(retryable(0, "Error confirm email")), false);
  assert.equal(isClaimUnarmed({ status: 500, message: "Error confirm email" }), true);
});
test("authFailureOf: offline while confirming is network; too many tries is rateLimited", () => {
  assert.equal(authFailureOf(new TypeError("Network request failed"), "code").reason, "network");
  assert.equal(authFailureOf(retryable(0, "Failed to fetch"), "code").reason, "network");
  assert.equal(authFailureOf({ code: "over_request_rate_limit", status: 429 }, "code").reason, "rateLimited");
  assert.equal(authFailureOf({ code: "over_email_send_rate_limit", status: 429 }, "signOut").reason, "rateLimited");
});

test("authStorageKeyOf: supabase-js's own default key, so passing it changes nothing on a device", () => {
  assert.equal(authStorageKeyOf("http://127.0.0.1:54321"), "sb-127-auth-token");
  assert.equal(authStorageKeyOf("http://192.168.1.20:54321"), "sb-192-auth-token");
  assert.equal(authStorageKeyOf("https://abcdefgh.supabase.co"), "sb-abcdefgh-auth-token");
});

test("signOutLeftSession: a session still stored after sign-out (offline, token expired) is dropped by hand (final review I2)", () => {
  assert.equal(signOutLeftSession(JSON.stringify({ access_token: "a", refresh_token: "r" })), true);
  assert.equal(signOutLeftSession("{"), true);
  assert.equal(signOutLeftSession(null), false);
});

test("signOut reads its result and drops a session left behind; the claim confirms through a side client", async () => {
  const { readFileSync } = await import("node:fs");
  const auth = readFileSync(new URL("./auth.ts", import.meta.url), "utf8");
  const body = auth.slice(auth.indexOf("export async function signOut"));
  assert.match(body, /signOutLeftSession\(/, "signOut asks the rule");
  assert.doesNotMatch(auth, /drops the stored session even when the call fails/, "the stale comment is gone");
  assert.match(auth, /type: "email_change"/, "a claim is confirmed by its code");
  assert.match(auth, /scope: "others"/, "other devices can be signed out");
});

// ── D2 (the by-hand walk): every incoming URL lands on the app's one route, and an auth link is handled once ──

test("parseAuthLink: the auth server's error redirect arrives with its # percent-encoded (the walk, D2)", () => {
  assert.deepEqual(parseAuthLink("goodpartner://%23error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"), {
    kind: "error",
    code: "otp_expired",
    description: "Email link is invalid or has expired",
  });
  // The encoded marker is a fragment marker only where the fragment would start.
  assert.deepEqual(parseAuthLink("goodpartner://%23access_token=a&refresh_token=b"), { kind: "session", accessToken: "a", refreshToken: "b" });
  assert.equal(parseAuthLink("goodpartner://today%23x"), null);
});

test("incomingRoute: every URL the system hands the app lands on its one route, never the router's error page", () => {
  for (const url of [
    "goodpartner://#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
    "goodpartner://%23error=access_denied&error_code=otp_expired",
    "goodpartner://#access_token=a&refresh_token=b",
    "goodpartner://?token_hash=h&type=magiclink",
    "goodpartner://today",
    "goodpartner://",
    "/--/anything/else",
    "exp+good-partner://expo-development-client/?url=x",
  ]) {
    assert.equal(incomingRoute(url), "/", url);
  }
});

test("handledLinks: a handled link is remembered by its mark across the sign-out reload, newest first, bounded", () => {
  assert.deepEqual(handledLinksOf(null), []);
  assert.deepEqual(handledLinksOf("{"), []);
  const m = (n) => n.toString(16).padStart(16, "0");
  assert.deepEqual(handledLinksOf(JSON.stringify([m(1), 3, m(2)])), [m(1), m(2)]);
  let list = [];
  list = handledLinksAfter(list, m(7));
  list = handledLinksAfter(list, m(7));
  assert.deepEqual(list, [m(7)], "no duplicate");
  for (let i = 0; i < HANDLED_LINKS_MAX + 5; i++) list = handledLinksAfter(list, m(100 + i));
  assert.equal(list.length, HANDLED_LINKS_MAX);
  assert.equal(list[0], m(100 + HANDLED_LINKS_MAX + 4));
});

test("handledLinks: an entry stored by the earlier build (a whole URL, tokens in it) is dropped on first read (review 19 M7)", () => {
  const url = "goodpartner://#access_token=aaa.bbb.ccc&refresh_token=r";
  assert.deepEqual(handledLinksOf(JSON.stringify([url, "0123456789abcdef"])), ["0123456789abcdef"]);
});

test("linkMark: the first 16 hex characters of the URL's SHA-256, so the URL itself is never stored (review 19 M7)", () => {
  for (const url of ["goodpartner://#access_token=a&refresh_token=b", "", "goodpartner://#x=é€😀", "u".repeat(300)]) {
    assert.equal(linkMark(url), createHash("sha256").update(url, "utf8").digest("hex").slice(0, 16), url);
  }
  assert.notEqual(linkMark("goodpartner://#code=1"), linkMark("goodpartner://#code=2"));
});

test("linkCarriesCredential: only a link with a token or a code is remembered; an error redirect is not (review 19 M6)", () => {
  assert.equal(linkCarriesCredential(parseAuthLink("goodpartner://#access_token=a&refresh_token=b")), true);
  assert.equal(linkCarriesCredential(parseAuthLink("goodpartner://?code=abc")), true);
  assert.equal(linkCarriesCredential(parseAuthLink("goodpartner://?token_hash=h&type=magiclink")), true);
  assert.equal(linkCarriesCredential(parseAuthLink("goodpartner://#error=access_denied&error_code=otp_expired")), false);
  assert.equal(linkCarriesCredential(parseAuthLink("goodpartner://%23error=access_denied&error_code=otp_expired")), false);
});

test("keptClaimStep: a confirmed claim's kept session is adopted only for the user it belongs to (review 19 M1)", () => {
  // The guest's own session is still held (ended on the server, same user): adopt, from anywhere.
  assert.equal(keptClaimStep("g", "g", false), "adopt");
  assert.equal(keptClaimStep("g", "g", true), "adopt");
  // Another user signed in since: never, and the kept tokens are forgotten.
  assert.equal(keptClaimStep("g", "other", true), "drop");
  assert.equal(keptClaimStep("g", "other", false), "drop");
  // No session (signed out): only where the user is in the claim flow, never at a bare foreground.
  assert.equal(keptClaimStep("g", null, true), "adopt");
  assert.equal(keptClaimStep("g", null, false), "wait");
});

test("isSessionGone: the auth server naming no session for the token (a confirmed claim whose answer was lost, review 19 M2)", () => {
  // The shape auth-js 2.116.0 really throws for the server's session_not_found (read live: no code, status 400).
  assert.equal(isSessionGone({ name: "AuthSessionMissingError", status: 400, code: undefined, message: "Auth session missing!" }), true);
  assert.equal(isSessionGone({ status: 403, code: "session_not_found" }), true);
  assert.equal(isSessionGone({ status: 0, name: "AuthRetryableFetchError", message: "Network request failed" }), false);
  assert.equal(isSessionGone({ status: 401, code: "bad_jwt" }), false);
  assert.equal(isSessionGone(null), false);
});

test("+native-intent exports redirectSystemPath and sends every path through incomingRoute (review 19 M8, the walk's D2)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../../../app/+native-intent.tsx", import.meta.url), "utf8");
  assert.match(src, /import \{ incomingRoute \} from "@\/utils\/supabase\/api\/auth-rules"/);
  assert.match(src, /export function redirectSystemPath\(\{ path \}: \{ path: string; initial: boolean \}\): string/);
  assert.match(src, /return incomingRoute\(path\)/);
  // Whatever goes wrong inside, the answer is still the one route.
  assert.match(src, /catch \{\s*return "\/";/);
});
