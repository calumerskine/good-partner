// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/supabase/api/auth-rules.check.mjs
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import {
  AUTH_REDIRECT,
  AuthFailure,
  authFailureOf,
  isTaken,
  jwtClaims,
  linkFits,
  normalizeEmail,
  parseAuthLink,
  PENDING_TTL_MS,
  pendingFresh,
  pendingOf,
  sessionKind,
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
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", email: "a@b.c", role: "authenticated" })), { sub: "u1", email: "a@b.c" });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1" })), { sub: "u1", email: null });
  assert.deepEqual(jwtClaims(jwt({ sub: "u1", email: "zoë@exämple.com" })), { sub: "u1", email: "zoë@exämple.com" });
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
