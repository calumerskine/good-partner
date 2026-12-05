// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/supabase/api/auth-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTH_REDIRECT, AuthFailure, authFailureOf, isTaken, normalizeEmail, parseAuthLink, sessionKind } from "./auth-rules.ts";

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
