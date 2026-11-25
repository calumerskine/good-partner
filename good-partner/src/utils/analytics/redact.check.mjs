import { strict as assert } from "node:assert";
import { test } from "node:test";
import { redact } from "./redact.ts";

// The reason this file exists: everything else in analytics is a call site, but
// this is the one place a mistake ships user content to a third party and
// nothing anywhere goes red. Each case below is a field this codebase really
// holds, not a hypothetical.

test("passes through the ids and shapes events are made of", () => {
  const props = {
    program_id: "program-2",
    day_number: 6,
    streak: 3,
    first_run: false,
    week_theme: null,
  };
  assert.deepEqual(redact(props), props);
});

test("drops identity and free-text keys, whatever the casing", () => {
  const out = redact({
    email: "a@b.com",
    userEmail: "a@b.com",
    password: "hunter2",
    access_token: "ey…",
    openText: "we have been drifting since the move",
    open_text: "…",
    reflection: "felt awkward but he noticed",
    program_id: "program-1",
  });
  assert.deepEqual(out, { program_id: "program-1" });
});

test("drops the sealed note, however short and whatever the casing", () => {
  // A one-word note is still the note: the length net would let it through.
  const out = redact({
    note: "we laugh less",
    onboarding_note: "we laugh less",
    onboardingNote: "x",
    Note: "x",
    program_id: "program-1",
  });
  assert.deepEqual(out, { program_id: "program-1" });
});

test("drops prose under an innocent key — the net under the denylist", () => {
  const prose = "x".repeat(121);
  const out = redact({ caption: prose, dimension: "presence" });
  assert.deepEqual(out, { dimension: "presence" });
});

test("keeps strings at the limit, so ids and error codes survive", () => {
  const atLimit = "y".repeat(120);
  assert.deepEqual(redact({ package_id: atLimit }), { package_id: atLimit });
});

test("drops undefined but keeps null and false", () => {
  // `false` and `0` are answers; `undefined` is an unset optional prop and only
  // adds a column of blanks in PostHog.
  assert.deepEqual(
    redact({ a: undefined, b: null, c: false, d: 0 }),
    { b: null, c: false, d: 0 },
  );
});

test("no props stays no props", () => {
  assert.equal(redact(undefined), undefined);
});
