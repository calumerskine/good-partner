// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/dev/fixtures.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { deriveLoop } from "../../hooks/loop/derive-loop.ts";
import { dayKey } from "../../utils/loop/day-key.ts";
import { programEndStep } from "../../utils/loop/program-end.ts";
import { paywallVariant } from "../../utils/loop/paywall.ts";
import { keyOfStamp, instantToWall } from "../../hooks/loop/adapt.ts";
import { BASELINE, FIXTURES, fixture } from "./fixtures.ts";

process.env.TZ = "Europe/London";

const DIMS = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
/** Synthetic content: eight programs, forty actions cycling the six dimensions, every sequence's slot 4
 *  vulnerable, sequences for `canonical` and `drifting`. */
function content({ actionCount = 40, withSequences = true } = {}) {
  const actions = {};
  for (let i = 1; i <= actionCount; i++) {
    const id = `act-${String(i).padStart(3, "0")}`;
    actions[id] = { actionId: id, title: id, description: "", rationale: "", sources: [], dimension: DIMS[(i - 1) % 6], moment: "all", intensity: "easy", estimatedMinutes: 5, feedbackType: i % 3 === 0 ? "feeling" : "reaction" };
  }
  const ids = Object.keys(actions);
  const programs = Array.from({ length: 8 }, (_, n) => ({
    programId: n + 1,
    name: `Program ${n + 1}`,
    primaryDimension: DIMS[n % 6],
    supportingDimension: DIMS[(n + 1) % 6],
    eligibilityCriteria: ["thriving", "drifting", "strained"],
    minCompletedPrograms: 0,
    nextPrograms: [],
    reasonInDifficulty: null,
    stages: [],
  }));
  const sequences = {};
  if (withSequences) {
    for (const p of programs) {
      sequences[p.programId] = ["canonical", "drifting"].map((profile, k) => {
        const slots = Array.from({ length: 20 }, (_, i) => {
          const at = (p.programId * 3 + k + i) % ids.length;
          return { action: ids[at], backup: ids[(at + 20) % ids.length], alternate: ids[(at + 21) % ids.length] };
        });
        return { programId: p.programId, profile, slots };
      });
      // Slot 4 of every sequence is vulnerable.
      for (const doc of sequences[p.programId]) actions[doc.slots[3].action].intensity = "vulnerable";
    }
  }
  return { programs, actions, sequences, copy: COPY_FALLBACK, config: { dimensions: [], scoreSteps: { perAction: 2, completionBonus: 5 } }, onboarding: null };
}
const C = content();

function loopOf(f, c = C) {
  const inHand = f.runs.find((r) => r.status === "active") ?? f.runs.filter((r) => r.status === "completed").at(-1);
  return deriveLoop({
    now: f.now,
    profile: f.profile,
    runs: f.runs,
    completions: f.completions,
    days: f.days.filter((d) => d.runId === inHand?.id),
    swaps: f.swaps,
    programs: c.programs,
    actions: c.actions,
    steps: c.config.scoreSteps,
    weeklyTarget: c.copy.today.position.weeklyTarget,
    defaults: { morning: "09:00", evening: "20:00" },
    entitlements: f.entitlements,
  });
}
const wall = (iso) => Date.parse(iso + ":00Z");
const card = (slot, o = {}) => ({ kind: "card", slot, state: "waiting", remindAt: null, carried: false, pulled: false, ...o });

const TABLE = {
  first: ["2026-12-01T19:40", card(1)],
  waiting: ["2026-12-02T10:15", card(2)],
  active: ["2026-12-02T10:15", card(2, { state: "active", remindAt: wall("2026-12-02T18:30") })],
  closed: ["2026-12-02T10:15", card(2, { state: "closed" })],
  done: ["2026-12-02T10:15", { kind: "done", slot: 2, canOneMore: true, opensPaywall: false, nextSlot: 3, final: false }],
  doneNoMore: ["2026-12-03T10:15", { kind: "done", slot: 3, canOneMore: false, opensPaywall: false, nextSlot: 4, final: false }],
  carried: ["2026-12-04T10:15", card(2, { carried: true })],
  stageOneDoneFree: ["2026-12-05T10:15", { kind: "done", slot: 5, canOneMore: true, opensPaywall: true, nextSlot: 6, final: false }],
  locked: ["2026-12-06T10:15", { kind: "locked", slot: 6, doneSlot: 5 }],
  subscriberMid: ["2026-12-12T10:15", card(12)],
  oneShot: ["2026-12-08T10:15", card(8)],
  lapsed: ["2026-12-09T10:15", { kind: "locked", slot: 9, doneSlot: 8 }],
  finished: ["2026-12-22T10:00", { kind: "complete" }],
  secondProgram: ["2026-12-24T10:15", card(3)],
};

test("fixtures: the table names all fourteen", () => {
  assert.deepEqual(Object.keys(FIXTURES).sort(), Object.keys(TABLE).sort());
});

for (const [name, [at, view]] of Object.entries(TABLE)) {
  test(`fixture ${name}: ${view.kind}${view.slot ? ` ${view.slot}` : ""} at ${at}`, () => {
    const f = fixture(name, C);
    assert.equal(f.name, name);
    assert.equal(new Date(f.now).toISOString().slice(0, 16), at);
    const l = loopOf(f);
    assert.equal(l.contentError, false);
    assert.deepEqual(l.view, view);
    // The profile is complete: six baseline scores and months in range.
    assert.deepEqual(Object.keys(f.profile.baselineScores).sort(), [...DIMS].sort());
    assert.ok(f.profile.relationshipAgeMonths >= 1 && f.profile.relationshipAgeMonths <= 1200);
    // Every completion's day key is the day key of its own time.
    for (const c of f.completions) {
      const run = f.runs.find((r) => r.id === c.runId);
      const s = { morning: f.profile.morningTime, evening: f.profile.eveningTime, morningChangedOn: null };
      assert.equal(c.dayKey, dayKey(instantToWall(c.completedAt), s, run.enrolledOn), `${name} slot ${c.slot}`);
    }
  });
}

test("fixture secondProgram: a second run with the first in history, started above the baseline", () => {
  const f = fixture("secondProgram", C);
  const l = loopOf(f);
  assert.equal(l.history.length, 1);
  assert.equal(l.run.completions.length, 2);
  const primary = C.programs.find((p) => p.programId === f.runs[0].programId).primaryDimension;
  assert.ok(l.startScores[primary] > BASELINE[primary]);
});

/** The ending step as the nav reads it from a fixture. */
function endStep(f) {
  const run = f.runs.filter((r) => r.status === "completed").at(-1);
  return programEndStep({
    momentSeen: !f.events.some((e) => e.type === "program_complete" && e.runId === run.id),
    letter: { sealed: f.profile.sealedLetterAt !== null && f.profile.sealedLetterAt < run.completedAt, opened: f.profile.sealedLetterOpenedAt !== null },
    entitlements: f.entitlements,
    completedIds: f.runs.filter((r) => r.status === "completed").map((r) => r.programId),
  }).step;
}
test("fixture finished: the ending chooses; unseen it plays the moment; a sealed letter comes back; one program held meets the upgrade", () => {
  assert.equal(endStep(fixture("finished", C)), "choose");
  assert.equal(endStep(fixture("finished", C, { momentSeen: false })), "moment");
  assert.equal(fixture("finished", C, { momentSeen: false }).events.length, 1);
  assert.equal(endStep(fixture("finished", C, { letter: "sealed" })), "letter");
  assert.equal(endStep(fixture("finished", C, { entitlements: { loading: false, premium: false, programs: [2], everPurchased: true } })), "upgrade");
});
test("fixture locked: seen three days ago reads as Return", () => {
  const f = fixture("locked", C, { paywallSeenDaysAgo: 3 });
  const l = loopOf(f);
  assert.equal(paywallVariant({ trigger: "gate", launch: true, firstSeenOn: keyOfStamp(f.profile.paywallFirstSeenAt), key: l.key }), "return");
});
test("fixture content: 19 actions and no sequence document throws", () => {
  assert.throws(() => fixture("waiting", content({ actionCount: 19, withSequences: false })), /fewer than 20 actions/);
  // With 20 or more and no documents it falls back to the first twenty ids.
  assert.equal(fixture("waiting", content({ withSequences: false })).runs[0].sequence.length, 20);
});
