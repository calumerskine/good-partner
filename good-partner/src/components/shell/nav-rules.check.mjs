// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/shell/nav-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { keyOfStamp } from "../../hooks/loop/adapt.ts";
import { deriveLoop } from "../../hooks/loop/derive-loop.ts";
import { sequenceAnchor } from "../../utils/loop/notification-plan.ts";
import { fixture } from "../dev/fixtures.ts";
import { heldStamps, planBack, planDeadSession, planNotification, planPaywall, planReplay } from "./nav-rules.ts";

process.env.TZ = "Europe/London";

const DIMS = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
function content() {
  const actions = {};
  for (let i = 1; i <= 40; i++) {
    const id = `act-${String(i).padStart(3, "0")}`;
    actions[id] = { actionId: id, title: id, dimension: DIMS[(i - 1) % 6], intensity: "easy", feedbackType: "reaction" };
  }
  const ids = Object.keys(actions);
  const programs = Array.from({ length: 8 }, (_, n) => ({
    programId: n + 1, name: `P${n + 1}`, primaryDimension: DIMS[n % 6], supportingDimension: DIMS[(n + 1) % 6],
    eligibilityCriteria: ["thriving", "drifting", "strained"], minCompletedPrograms: 0, nextPrograms: [], reasonInDifficulty: null, stages: [],
  }));
  const sequences = {};
  for (const p of programs) {
    sequences[p.programId] = ["canonical", "drifting"].map((profile, k) => ({
      programId: p.programId, profile,
      slots: Array.from({ length: 20 }, (_, i) => ({ action: ids[(p.programId * 3 + k + i) % 40], backup: ids[0], alternate: ids[1] })),
    }));
    for (const d of sequences[p.programId]) actions[d.slots[3].action].intensity = "vulnerable";
  }
  return { programs, actions, sequences, copy: COPY_FALLBACK, config: { scoreSteps: { perAction: 2, completionBonus: 5 } }, onboarding: null };
}
const C = content();

/** NavFacts as `readFacts` builds them, from a fixture. */
function factsOf(f, o = {}) {
  const l = deriveLoop({
    now: f.now, profile: f.profile, runs: f.runs, completions: f.completions, days: f.days, swaps: f.swaps,
    programs: C.programs, actions: C.actions, steps: C.config.scoreSteps, weeklyTarget: 3,
    defaults: { morning: "09:00", evening: "20:00" }, entitlements: f.entitlements,
  });
  const runRow = f.runs.find((r) => r.status === "active") ?? f.runs.filter((r) => r.status === "completed").at(-1);
  const anchorKey = l.run
    ? sequenceAnchor({ view: l.view, completions: l.run.completions, everPurchased: f.entitlements.everPurchased })
    : null;
  return {
    home: true, ready: true, eventsReady: true, region: "today", full: null, sheetOpen: false,
    view: l.view, runStatus: runRow?.status ?? null, entitlements: f.entitlements, access: l.access, key: l.key,
    anchorKey, softOfferSeen: f.profile.softOfferSeenAt !== null, firstSeenOn: keyOfStamp(f.profile.paywallFirstSeenAt),
    launch: f.storeOffer.launch, letterAsked: f.profile.sealedLetterAskedAt !== null, ...o,
  };
}
const F = (name, patch) => factsOf(fixture(name, C, patch));
const FULL = { screen: "letterWrite" };
const done1 = (o = {}) => ({ ...F("first"), view: { kind: "done", slot: 1, canOneMore: true, opensPaywall: false, nextSlot: 2, final: false }, ...o });

// ── planPaywall ──
test("planPaywall: closed off home, before the loop is ready, and over a full screen unless internal", () => {
  const f = F("locked");
  assert.equal(planPaywall("gate", { ...f, home: false }).open, false);
  assert.equal(planPaywall("gate", { ...f, ready: false }).open, false);
  assert.equal(planPaywall("gate", { ...f, full: FULL }).open, false);
  assert.equal(planPaywall("gate", { ...f, full: FULL }, true).open, true);
});
test("planPaywall soft: opens on action 1's Done, over, stamping soft", () => {
  assert.deepEqual(planPaywall("soft", done1()), { open: true, variant: "soft", presentation: "over", stamp: { soft: true } });
});
test("planPaywall soft: closed off Today, with a sheet open, outside the window, once seen, and for a buyer", () => {
  assert.equal(planPaywall("soft", done1({ region: "board" })).open, false);
  assert.equal(planPaywall("soft", done1({ sheetOpen: true })).open, false);
  assert.equal(planPaywall("soft", F("waiting")).open, false);
  assert.equal(planPaywall("soft", done1({ softOfferSeen: true })).open, false);
  assert.equal(planPaywall("soft", done1({ entitlements: { loading: false, premium: true, programs: [], everPurchased: true } })).open, false);
  assert.equal(planPaywall("soft", done1({ entitlements: { loading: true, premium: false, programs: [], everPurchased: false } })).open, false);
});
test("planPaywall gate: stageOneDoneFree and locked give launch with launch, standard without", () => {
  for (const name of ["stageOneDoneFree", "locked"]) {
    assert.deepEqual(planPaywall("gate", F(name)), { open: true, variant: "launch", presentation: "full", stamp: { firstSeenOn: F(name).key } });
    assert.equal(planPaywall("gate", F(name, { launch: false })).variant, "standard");
  }
});
test("planPaywall gate: seen three days ago is Return, and stamps nothing", () => {
  const p = planPaywall("gate", F("locked", { paywallSeenDaysAgo: 3 }));
  assert.equal(p.variant, "return");
  assert.equal(p.stamp, null);
});
test("planPaywall gate: closed while entitlements load, and with nothing locked ahead", () => {
  const f = F("locked");
  assert.equal(planPaywall("gate", { ...f, entitlements: { ...f.entitlements, loading: true } }).open, false);
  const w = F("waiting");
  assert.equal(planPaywall("gate", { ...w, entitlements: { ...w.entitlements, loading: true } }).open, false);
  assert.equal(planPaywall("gate", F("subscriberMid")).open, false);
  const open = { loading: false, premium: true, programs: [], everPurchased: true };
  assert.equal(planPaywall("gate", F("waiting", { entitlements: open })).open, false);
  assert.equal(planPaywall("gate", F("done", { entitlements: open })).open, false);
});
test("planPaywall gate: a free user in stage 1 opens it from the program screen (a card, or a Done in stage 1)", () => {
  for (const name of ["waiting", "done"]) {
    const f = F(name);
    assert.deepEqual(planPaywall("gate", f), { open: true, variant: "launch", presentation: "full", stamp: { firstSeenOn: f.key } });
    assert.equal(planPaywall("gate", { ...f, launch: false }).variant, "standard");
  }
  const seen = F("waiting", { paywallSeenDaysAgo: 3 });
  assert.equal(planPaywall("gate", seen).stamp, null);
});
test("planPaywall reminder: stamps the day the lock began, not today; closed with no anchor", () => {
  const f = F("locked");
  assert.ok(f.anchorKey && f.anchorKey !== f.key);
  assert.deepEqual(planPaywall("reminder", f), { open: true, variant: "return", presentation: "full", stamp: { firstSeenOn: f.anchorKey } });
  assert.equal(planPaywall("reminder", F("locked", { paywallSeenDaysAgo: 1 })).stamp, null);
  assert.equal(planPaywall("reminder", F("lapsed")).open, false);
  assert.equal(planPaywall("reminder", F("waiting")).open, false);
});
test("planPaywall finished: a completed run without premium opens the upgrade; premium or an active run stays closed", () => {
  const free = { loading: false, premium: false, programs: [], everPurchased: true };
  assert.deepEqual(planPaywall("finished", F("finished", { entitlements: free })), { open: true, variant: "upgrade", presentation: "full", stamp: null });
  assert.equal(planPaywall("finished", F("finished")).open, false);
  assert.equal(planPaywall("finished", { ...F("locked") }).open, false);
});

// ── planNotification ──
const TYPES = ["morning", "reminder", "evening", "stillHere", "day1", "day3", "day7", "day30", "launchEnding"];
const OPENS_TODAY = new Set(["morning", "reminder", "evening", "stillHere"]);
test("planNotification: drop off home; hold until ready, and while entitlements load for a paywall type", () => {
  const f = F("locked");
  assert.equal(planNotification("morning", undefined, { ...f, home: false }), "drop");
  assert.equal(planNotification("morning", undefined, { ...f, ready: false }), "hold");
  const loading = { ...f, entitlements: { ...f.entitlements, loading: true } };
  assert.equal(planNotification("day3", undefined, loading), "hold");
  assert.notEqual(planNotification("morning", undefined, loading), "hold");
});
for (const type of TYPES) {
  test(`planNotification ${type}: a locked user, an open user, a full screen up`, () => {
    const locked = F("locked");
    const open = F("subscriberMid");
    const today = OPENS_TODAY.has(type);
    const wantPaywall = today ? null : ["day1", "launchEnding"].includes(type) ? "gate" : "reminder";
    assert.deepEqual(planNotification(type, undefined, locked), { notToday: false, go: true, intent: false, paywall: wantPaywall });
    assert.deepEqual(planNotification(type, undefined, open), { notToday: false, go: true, intent: false, paywall: null });
    assert.equal(planNotification(type, undefined, { ...open, full: FULL }), "drop");
  });
}
test("planNotification: didIt sets the intent only on a card", () => {
  assert.equal(planNotification("evening", "didIt", F("waiting")).intent, true);
  assert.equal(planNotification("evening", "didIt", F("done")).intent, false);
  assert.equal(planNotification("evening", "didIt", F("locked")).intent, false);
});
test("planNotification: notToday closes a Waiting or Active card where the user is, even over a full screen", () => {
  assert.deepEqual(planNotification("evening", "notToday", F("waiting")), { notToday: true, go: false, intent: false, paywall: null });
  assert.equal(planNotification("evening", "notToday", F("active")).notToday, true);
  assert.equal(planNotification("evening", "notToday", F("closed")).notToday, false);
  assert.equal(planNotification("evening", "notToday", F("done")).notToday, false);
  assert.deepEqual(planNotification("evening", "notToday", { ...F("waiting"), full: FULL }), { notToday: true, go: false, intent: false, paywall: null });
});

// ── planReplay ──
const ev = (id, type, runId) => ({ id, type, runId, slot: type === "program_complete" ? 20 : 5, createdAt: "2026-12-21T10:00:00Z" });
test("planReplay: waits on unread events", () => {
  assert.equal(planReplay({ eventsReady: false, pending: [], full: null, run: null }), "wait");
});
test("planReplay: plays the moment for the run in hand; not over a full screen nor for an active run", () => {
  const pending = [ev("e1", "program_complete", "r1")];
  assert.deepEqual(planReplay({ eventsReady: true, pending, full: null, run: { id: "r1", status: "completed" } }), { ending: true, acknowledge: [] });
  assert.equal(planReplay({ eventsReady: true, pending, full: FULL, run: { id: "r1", status: "completed" } }).ending, false);
  assert.equal(planReplay({ eventsReady: true, pending, full: null, run: { id: "r1", status: "active" } }).ending, false);
});
test("planReplay: acknowledges an older run's events; leaves the run in hand's stage_complete alone", () => {
  const pending = [ev("e1", "program_complete", "old"), ev("e2", "stage_complete", "old"), ev("e3", "stage_complete", "r2")];
  assert.deepEqual(planReplay({ eventsReady: true, pending, full: null, run: { id: "r2", status: "active" } }), { ending: false, acknowledge: ["e1", "e2"] });
});

// ── planBack ──
test("planBack: the five regions", () => {
  assert.equal(planBack({ region: "board" }), "closeProgram");
  assert.equal(planBack({ region: "profile" }), "goToday");
  assert.equal(planBack({ region: "next" }), "goToday");
  assert.equal(planBack({ region: "today" }), "system");
  assert.equal(planBack({ region: "wizard" }), "system");
});

// Final review M6: a stamp whose write has not landed survives a refetch that does not have it yet.
test("held stamps: a refetched row without the stamp gets it back", () => {
  const row = { id: "u", softOfferSeenAt: null, paywallFirstSeenAt: null };
  assert.deepEqual(heldStamps(row, { softOfferSeenAt: "2026-12-06T10:00:00.000Z" }), {
    ...row,
    softOfferSeenAt: "2026-12-06T10:00:00.000Z",
  });
});
test("held stamps: the server's own value wins, and nothing held or no row changes nothing", () => {
  const row = { id: "u", softOfferSeenAt: "2026-12-01T10:00:00.000Z" };
  assert.equal(heldStamps(row, { softOfferSeenAt: "2026-12-06T10:00:00.000Z" }), row);
  assert.equal(heldStamps(row, undefined), row);
  assert.equal(heldStamps(row, {}), row);
  assert.equal(heldStamps(null, { softOfferSeenAt: "x" }), null);
});

test("planPaywall: the store-trouble paywall (the store unread) stamps nothing, so tomorrow is not 'return' (review 18 M7)", () => {
  const f = { ...F("locked"), storeUnread: true };
  const p = planPaywall("gate", f);
  assert.equal(p.open, true);
  assert.equal(p.stamp, null);
  assert.equal(planPaywall("reminder", { ...f, anchorKey: f.key }).stamp, null);
  // Read, the same paywall stamps as before.
  assert.deepEqual(planPaywall("gate", { ...f, storeUnread: false }).stamp, { firstSeenOn: f.key });
});

// ── planDeadSession (review 19 I1) ──
test("planDeadSession: a claim in flight waits, whatever the read said (its own old session reads empty)", () => {
  for (const read of ["empty", "row", "failed"]) {
    assert.equal(planDeadSession({ claimInFlight: true, read, readWith: "a", current: "a" }), "wait");
  }
});
test("planDeadSession: a genuinely ended session (empty read, same session, no claim) signs out", () => {
  assert.equal(planDeadSession({ claimInFlight: false, read: "empty", readWith: "a", current: "a" }), "signOut");
});
test("planDeadSession: an empty read made with a session since replaced reads again, never signs out the new one", () => {
  assert.equal(planDeadSession({ claimInFlight: false, read: "empty", readWith: "old", current: "new" }), "recheck");
});
test("planDeadSession: a row, a failed read, and no session left to end all keep", () => {
  assert.equal(planDeadSession({ claimInFlight: false, read: "row", readWith: "a", current: "a" }), "keep");
  assert.equal(planDeadSession({ claimInFlight: false, read: "failed", readWith: "a", current: "a" }), "keep");
});
test("planDeadSession: an empty read with no session left (auth-js already removed it) wipes the device without signing out again (review 19 N5)", () => {
  assert.equal(planDeadSession({ claimInFlight: false, read: "empty", readWith: "a", current: null }), "teardown");
  assert.equal(planDeadSession({ claimInFlight: false, read: "failed", readWith: "a", current: null }), "keep");
  assert.equal(planDeadSession({ claimInFlight: true, read: "empty", readWith: "a", current: null }), "wait");
});
