import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAccess, trialEndsAt, TRIAL_DAYS } from "./access.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2026-08-05T12:00:00.000Z");
const daysAgo = (n) => new Date(NOW - n * DAY).toISOString();

test("a new account is inside the free week, on age alone", () => {
  const access = resolveAccess({ createdAt: daysAgo(0), isEntitled: false, now: NOW });
  assert.deepEqual(access, { state: "trial", daysLeft: TRIAL_DAYS });
});

test("the free week runs out on day 7, not day 8", () => {
  // One hour short of the boundary is still free; one hour past it is not.
  assert.equal(
    resolveAccess({
      createdAt: new Date(NOW - TRIAL_DAYS * DAY + 3600_000).toISOString(),
      isEntitled: false,
      now: NOW,
    }).state,
    "trial",
  );
  assert.deepEqual(
    resolveAccess({
      createdAt: new Date(NOW - TRIAL_DAYS * DAY - 3600_000).toISOString(),
      isEntitled: false,
      now: NOW,
    }),
    { state: "locked", daysLeft: 0 },
  );
});

test("days left counts down, rounded up, and never exceeds the trial", () => {
  assert.equal(resolveAccess({ createdAt: daysAgo(1), isEntitled: false, now: NOW }).daysLeft, 6);
  assert.equal(resolveAccess({ createdAt: daysAgo(6.5), isEntitled: false, now: NOW }).daysLeft, 1);
  // Clock skew: created "tomorrow" must not buy an eighth day.
  assert.equal(
    resolveAccess({ createdAt: daysAgo(-3), isEntitled: false, now: NOW }).daysLeft,
    TRIAL_DAYS,
  );
});

test("an entitlement wins at any account age", () => {
  for (const createdAt of [daysAgo(0), daysAgo(400), null]) {
    assert.deepEqual(
      resolveAccess({ createdAt, isEntitled: true, now: NOW }),
      { state: "entitled", daysLeft: 0 },
    );
  }
});

test("the recorded trial end is the boundary the gate actually uses", () => {
  const createdAt = daysAgo(2);
  const ends = trialEndsAt(createdAt);
  // One millisecond either side of the written expiry must match the gate.
  assert.equal(
    resolveAccess({ createdAt, isEntitled: false, now: Date.parse(ends) - 1 }).state,
    "trial",
  );
  assert.equal(
    resolveAccess({ createdAt, isEntitled: false, now: Date.parse(ends) + 1 }).state,
    "locked",
  );
  assert.equal(trialEndsAt(null), null);
});

test("an unreadable creation date fails open rather than locking the app", () => {
  for (const createdAt of [null, undefined, "", "not a date"]) {
    assert.equal(
      resolveAccess({ createdAt, isEntitled: false, now: NOW }).state,
      "trial",
    );
  }
});
