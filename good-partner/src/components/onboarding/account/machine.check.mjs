// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/account/machine.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { busy, enrolPlan, INITIAL, step } from "./machine.ts";

const form = (notice = null) => ({ at: "form", notice });
const code = (email, error = null, resent = false, sending = false) => ({ at: "code", email, error, resent, sending });
const linking = (via, email = null, settled = false) => ({ at: "linking", via, email, settled });
const verifying = (email, sending = false) => ({ at: "verifying", email, sending });
const LINK = { type: "signedInElsewhere", checked: true };
const NOT_OURS = { type: "signedInElsewhere", checked: false };
const E = "sam@example.com";
const READ = [{ kind: "readUser" }];

test("enrolPlan: the four combinations (ruling 22: a run enters without enrol, stamp or not)", () => {
  assert.deepEqual(enrolPlan({ onboarded: true, anyRun: true }), ["enter"]);
  assert.deepEqual(enrolPlan({ onboarded: true, anyRun: false }), ["enrol", "enter"]);
  assert.deepEqual(enrolPlan({ onboarded: false, anyRun: true }), ["enter"]);
  assert.deepEqual(enrolPlan({ onboarded: false, anyRun: false }), ["enrol", "enter"]);
});

test("step and enrolPlan agree on every Existing (ruling 22)", () => {
  for (const onboarded of [true, false]) {
    for (const anyRun of [true, false]) {
      const existing = { onboarded, anyRun };
      const r = step({ at: "reading", from: "submit" }, { type: "read", existing });
      assert.equal(r.effects[0].kind, enrolPlan(existing)[0], JSON.stringify(existing));
    }
  }
});

test("busy: only while a request is out", () => {
  assert.equal(busy(INITIAL), false);
  assert.equal(busy(linking("apple")), true);
  assert.equal(busy(verifying(E)), true);
  assert.equal(busy({ at: "reading", from: "submit" }), true);
  assert.equal(busy({ at: "enrolling", from: "arrival" }), true);
  assert.equal(busy(code(E)), false);
  assert.equal(busy({ at: "enrolFailed" }), false);
});

/** Every row of 10 §5.2's table, plus review B's `form` + `signedInElsewhere` and the resend rows. */
const ROWS = [
  [form(), { type: "arrived", session: "settled" }, { at: "reading", from: "arrival" }, READ],
  [form(), { type: "arrived", session: "none" }, form(), []],
  [form(), { type: "arrived", session: "guest" }, form(), []],
  [form(), { type: "submit", via: "apple" }, linking("apple"), [{ kind: "auth", via: "apple", email: null }]],
  [form("network"), { type: "submit", via: "email", email: E }, linking("email", E), [{ kind: "auth", via: "email", email: E }]],
  [form(), { type: "back" }, form(), [{ kind: "leave" }]],
  [form("noAccount"), { type: "edit" }, form(), []],
  [form("network"), { type: "edit" }, form("network"), []],
  [form(), LINK, { at: "reading", from: "submit" }, READ],
  [form(), NOT_OURS, form(), []],
  [linking("google"), { type: "outcome", kind: "cancelled" }, form(), []],
  [linking("email", E), { type: "outcome", kind: "needsCode" }, code(E), []],
  [linking("apple"), { type: "outcome", kind: "needsCode" }, form("unknown"), []],
  [linking("apple"), { type: "outcome", kind: "linked" }, { at: "reading", from: "submit" }, READ],
  [linking("apple"), { type: "outcome", kind: "signedInExisting" }, { at: "reading", from: "submit" }, READ],
  [linking("email", E), { type: "failed", reason: "network" }, form("network"), []],
  [code(E), { type: "verify", code: "123456" }, verifying(E), [{ kind: "verify", email: E, code: "123456" }]],
  [code(E), { type: "verify", code: "4071" }, code(E), []],
  [code(E), LINK, { at: "reading", from: "submit" }, READ],
  [code(E), NOT_OURS, code(E, "unknown"), []],
  [code(E), { type: "linkFailed", reason: "expired" }, code(E, "expired"), []],
  [code(E, "badCode"), { type: "resend" }, code(E, null, false, true), [{ kind: "resend", email: E }]],
  [code(E, null, false, true), { type: "resend" }, code(E, null, false, true), []],
  [code(E, null, false, true), { type: "resent" }, code(E, null, true), []],
  [code(E, null, false, true), { type: "resendFailed", reason: "rateLimited" }, code(E, "rateLimited"), []],
  [code(E, "badCode"), { type: "edit" }, code(E), []],
  [code(E), { type: "failed", reason: "rateLimited" }, code(E), []],
  [code(E, "badCode"), { type: "back" }, form(), [{ kind: "forget" }]],
  [verifying(E), { type: "outcome", kind: "signedInExisting" }, { at: "reading", from: "submit" }, READ],
  [verifying(E), { type: "failed", reason: "badCode" }, code(E, "badCode"), []],
  [verifying(E), LINK, { at: "reading", from: "submit" }, READ],
  [verifying(E), NOT_OURS, verifying(E), []],
  [code(E, null, false, true), { type: "verify", code: "123456" }, verifying(E, true), [{ kind: "verify", email: E, code: "123456" }]],
  [verifying(E, true), { type: "resendFailed", reason: "rateLimited" }, verifying(E), []],
  [verifying(E, true), { type: "resent" }, verifying(E), []],
  [verifying(E, true), { type: "failed", reason: "badCode" }, code(E, "badCode", false, true), []],
  [linking("email", E), LINK, linking("email", E, true), []],
  [linking("email", E), NOT_OURS, linking("email", E), []],
  [linking("email", E, true), { type: "failed", reason: "unknown" }, { at: "reading", from: "submit" }, READ],
  [linking("email", E, true), { type: "outcome", kind: "needsCode" }, { at: "reading", from: "submit" }, READ],
  [linking("apple", null, true), { type: "outcome", kind: "cancelled" }, { at: "reading", from: "submit" }, READ],
  [{ at: "reading", from: "arrival" }, { type: "read", existing: { onboarded: false, anyRun: false } }, { at: "enrolling", from: "arrival" }, [{ kind: "enrol" }]],
  [{ at: "reading", from: "submit" }, { type: "read", existing: { onboarded: true, anyRun: true } }, { at: "done" }, [{ kind: "enter" }]],
  [{ at: "reading", from: "submit" }, { type: "read", existing: { onboarded: true, anyRun: false } }, { at: "enrolling", from: "submit" }, [{ kind: "enrol" }]],
  // A run but no stamp: the shell heals the stamp; enrolling would flick home, onboarding, home (finding 6 b).
  [{ at: "reading", from: "arrival" }, { type: "read", existing: { onboarded: false, anyRun: true } }, { at: "done" }, [{ kind: "enter" }]],
  [{ at: "reading", from: "submit" }, { type: "readFailed" }, { at: "enrolFailed" }, []],
  [{ at: "enrolling", from: "submit" }, { type: "enrolled" }, { at: "done" }, [{ kind: "enter" }]],
  [{ at: "enrolling", from: "submit" }, { type: "enrolFailed" }, { at: "enrolFailed" }, []],
  [{ at: "enrolFailed" }, { type: "retry" }, { at: "reading", from: "submit" }, READ],
];

test("step: every row of the table", () => {
  for (const [from, event, to, effects] of ROWS) {
    assert.deepEqual(step(from, event), { state: to, effects }, `${JSON.stringify(from)} + ${JSON.stringify(event)}`);
  }
});

test("step: a pair not in the table changes nothing", () => {
  const pairs = [
    [{ at: "enrolFailed" }, { type: "back" }],
    [{ at: "done" }, { type: "retry" }],
    [linking("email", E), { type: "back" }],
    [{ at: "reading", from: "submit" }, { type: "submit", via: "apple" }],
    [form(), { type: "submit", via: "email" }],
  ];
  for (const [s, e] of pairs) assert.deepEqual(step(s, e), { state: s, effects: [] });
});

// ── The properties, over every sequence of up to 7 events ──

const EVENTS = [
  { type: "arrived", session: "settled" },
  { type: "arrived", session: "guest" },
  { type: "submit", via: "apple" },
  { type: "submit", via: "email", email: E },
  { type: "outcome", kind: "linked" },
  { type: "outcome", kind: "signedInExisting" },
  { type: "outcome", kind: "needsCode" },
  { type: "outcome", kind: "cancelled" },
  { type: "failed", reason: "network" },
  { type: "failed", reason: "badCode" },
  { type: "verify", code: "123456" },
  { type: "resend" },
  { type: "resent" },
  { type: "resendFailed", reason: "rateLimited" },
  { type: "edit" },
  LINK,
  NOT_OURS,
  { type: "linkFailed", reason: "expired" },
  { type: "read", existing: { onboarded: true, anyRun: true } },
  { type: "read", existing: { onboarded: true, anyRun: false } },
  { type: "read", existing: { onboarded: false, anyRun: true } },
  { type: "read", existing: { onboarded: false, anyRun: false } },
  { type: "readFailed" },
  { type: "enrolled" },
  { type: "enrolFailed" },
  { type: "retry" },
  { type: "back" },
];

const settles = (e) =>
  (e.type === "outcome" && (e.kind === "linked" || e.kind === "signedInExisting")) ||
  (e.type === "signedInElsewhere" && e.checked) ||
  (e.type === "arrived" && e.session === "settled");

/**
 * Checks one run. `trail` holds the effective steps only: an event that changes neither the state nor emits an
 * effect cannot move the machine, so it may not count as the settling event a property asks for (stricter than
 * counting it), and a sequence that differs only by such no-ops reaches nothing new.
 */
function checkTrail(trail) {
  const effectsAt = (i) => trail[i].effects.map((x) => x.kind);
  const enrolIdx = [];
  let enters = 0;
  for (let i = 0; i < trail.length; i++) {
    const { from, event, to, effects } = trail[i];
    const kinds = effectsAt(i);
    const before = trail.slice(0, i).map((t) => t.event);

    if (kinds.includes("enrol")) {
      // 1. Only from a `read`, after a settling event in the same sequence.
      assert.equal(event.type, "read", "enrol from a read only");
      assert.ok(before.some(settles), "enrol before a settled user");
      // 3. No enrol after needsCode unless the user settled in between: a sign-in, or a fresh link of Apple or
      // Google onto the guest after Back to the form (any event property 1 counts as settling).
      // A needsCode answered after a checked link had settled the device is that link's read, not a pending code.
      const lastNeeds = trail
        .slice(0, i)
        .map((t) => t.event.type === "outcome" && t.event.kind === "needsCode" && !(t.from.at === "linking" && t.from.settled))
        .lastIndexOf(true);
      if (lastNeeds >= 0) assert.ok(before.slice(lastNeeds + 1).some(settles), "enrol after needsCode without a sign-in");
      enrolIdx.push(i);
    }
    if (kinds.includes("enter")) {
      enters += 1;
      // 4. Never after enrol without enrolled in between. One reading of "between": an enrol that failed, then a
      // retry whose re-read finds the account complete (the lost response of a write that landed), enters too;
      // the enrol is no longer outstanding then.
      const lastEnrol = enrolIdx.length ? enrolIdx[enrolIdx.length - 1] : -1;
      if (lastEnrol >= 0 && lastEnrol !== i) {
        const between = trail.slice(lastEnrol + 1, i + 1).map((t) => t.event.type);
        const settledAgain = between.includes("enrolFailed") && event.type === "read";
        assert.ok(between.includes("enrolled") || settledAgain, "enter after enrol without enrolled");
      }
    }
    // 5. Cancelled from linking: nothing, and the plain form. (Unless a checked link settled the device while the
    // prompt was up: then that account is read, finding 5.)
    if (from.at === "linking" && !from.settled && event.type === "outcome" && event.kind === "cancelled") {
      assert.deepEqual(effects, []);
      assert.deepEqual(to, { at: "form", notice: null });
    }
    // 6. leave only from form.
    if (kinds.includes("leave")) assert.equal(from.at, "form");
    // Review B, 10 row 3 (c): no email claim once another account has signed in.
    if (effects.some((x) => x.kind === "auth" && x.via === "email")) {
      assert.ok(!before.some((e) => e.type === "signedInElsewhere" && e.checked), "email auth after signedInElsewhere");
    }
    // Code review 10, finding 1: no enrol follows a link whose identity was not checked. The read an enrol comes
    // from was started by a settling event, and that event is never an unchecked link.
    if (kinds.includes("enrol")) {
      let k = i - 1;
      while (k >= 0 && !(trail[k].to.at === "reading" && trail[k].from.at !== "reading")) k -= 1;
      assert.ok(k >= 0, "enrol with no read started");
      assert.ok(!(trail[k].event.type === "signedInElsewhere" && !trail[k].event.checked), "enrol after an unchecked link");
      const settling = before.filter((e) => settles(e) || e.type === "signedInElsewhere");
      const last = settling[settling.length - 1];
      assert.ok(last && !(last.type === "signedInElsewhere" && !last.checked), "enrol whose last settling event is an unchecked link");
    }
    // Code review 10, finding 4: in verifying, only the verify's own answer or a checked link leaves.
    if (from.at === "verifying" && to.at !== "verifying") {
      const own = event.type === "outcome" || event.type === "failed" || (event.type === "signedInElsewhere" && event.checked);
      assert.ok(own, `verifying left by ${event.type}`);
    }
    // One resend out at a time.
    if (kinds.includes("resend")) assert.ok(from.at === "code" && !from.sending, "a second resend while one is out");
  }
  // 4. enter at most once.
  assert.ok(enters <= 1, "enter twice");
  // 2. Between two enrols: enrolFailed, then retry, then read.
  for (let k = 1; k < enrolIdx.length; k++) {
    const between = trail.slice(enrolIdx[k - 1] + 1, enrolIdx[k] + 1).map((t) => t.event.type);
    const a = between.indexOf("enrolFailed");
    const b = a >= 0 ? between.indexOf("retry", a) : -1;
    const c = b >= 0 ? between.indexOf("read", b) : -1;
    assert.ok(a >= 0 && b > a && c > b, `two enrols without enrolFailed, retry, read: ${between.join(", ")}`);
  }
}

test("properties hold over every sequence of up to 7 events", () => {
  let runs = 0;
  const walk = (state, trail) => {
    checkTrail(trail);
    runs += 1;
    if (trail.length === 7) return;
    for (const event of EVENTS) {
      const r = step(state, event);
      const moved = r.effects.length > 0 || JSON.stringify(r.state) !== JSON.stringify(state);
      if (!moved) continue;
      walk(r.state, [...trail, { from: state, event, to: r.state, effects: r.effects }]);
    }
  };
  walk(INITIAL, []);
  assert.ok(runs > 1000, `explored ${runs}`);
});

/** Every state the walk reaches, by its JSON. */
function reachable() {
  const seen = new Map();
  const visit = (s, depth) => {
    const key = JSON.stringify(s);
    if (seen.has(key) && seen.get(key).depth <= depth) return;
    seen.set(key, { state: s, depth });
    if (depth === 7) return;
    for (const e of EVENTS) visit(step(s, e).state, depth + 1);
  };
  visit(INITIAL, 0);
  return [...seen.values()].map((v) => v.state);
}

test("finding 1: an unchecked link emits nothing and never moves the machine to another screen, from any state", () => {
  const states = reachable();
  assert.ok(states.length > 20, `reached ${states.length}`);
  for (const s of states) {
    const r = step(s, NOT_OURS);
    assert.deepEqual(r.effects, [], JSON.stringify(s));
    assert.equal(r.state.at, s.at, JSON.stringify(s));
    if (s.at === "linking") assert.equal(r.state.settled, s.settled);
  }
});

test("finding 4: in verifying, a resend's answer never leaves, from any state reached", () => {
  for (const s of reachable().filter((x) => x.at === "verifying")) {
    for (const e of [{ type: "resent" }, { type: "resendFailed", reason: "rateLimited" }, { type: "resend" }, NOT_OURS, { type: "edit" }]) {
      assert.equal(step(s, e).state.at, "verifying", `${JSON.stringify(s)} + ${e.type}`);
    }
  }
});
