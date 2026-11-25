import assert from "node:assert/strict";
import test from "node:test";
import { doneBlocks, doneSchedule, stepDoneArrival } from "./done-arrival.ts";

const T = { streakAt: 200, blocksAt: 600, stagger: 80 };

// ── The schedule ──────────────────────────────────────────────────────────

test("kept card at 0, the streak at 200, the tomorrow card alone at 600", () => {
  assert.deepEqual(doneSchedule(["tomorrow"], T), {
    kept: 0,
    streak: 200,
    offer: undefined,
    tomorrow: 600,
    sideDeck: undefined,
  });
});

test("every block present: offer, tomorrow, side deck, 80 apart", () => {
  const s = doneSchedule(["offer", "tomorrow", "sideDeck"], T);
  assert.equal(s.offer, 600);
  assert.equal(s.tomorrow, 680);
  assert.equal(s.sideDeck, 760);
});

test("an absent block leaves no gap in the stagger, whatever the input order", () => {
  const s = doneSchedule(["sideDeck", "tomorrow"], T);
  assert.equal(s.offer, undefined);
  assert.equal(s.tomorrow, 600);
  assert.equal(s.sideDeck, 680);
  assert.equal(doneSchedule(["sideDeck"], T).sideDeck, 600);
});

test("blocks belong to the done state only", () => {
  assert.deepEqual(doneBlocks("done", { tomorrow: true }), ["tomorrow"]);
  assert.deepEqual(doneBlocks("done", { tomorrow: false }), []);
  for (const kind of ["active", "first-run", "program-complete", "loading", "error", "no-action"]) {
    assert.deepEqual(doneBlocks(kind, { offer: true, tomorrow: true, sideDeck: true }), [], kind);
  }
});

// ── The cue ───────────────────────────────────────────────────────────────

const at = (cue, day = 7) => ({ day, cue });
const input = (o = {}) => ({
  day: 7,
  kept: true,
  celebrating: false,
  focused: true,
  still: true,
  ...o,
});

test("cold launch, re-open, tab return: at rest", () => {
  assert.deepEqual(stepDoneArrival(at("rest"), input()), at("rest"));
  assert.deepEqual(stepDoneArrival(at("rest"), input({ focused: false })), at("rest"));
});

test("a celebration holds the blocks back while it has the table", () => {
  assert.deepEqual(stepDoneArrival(at("rest"), input({ celebrating: true })), at("wait"));
  // On the board (the week) or under the paywall: still waiting.
  assert.deepEqual(
    stepDoneArrival(at("wait"), input({ celebrating: true, focused: false, still: false })),
    at("wait"),
  );
});

test("ordinary day: Continue's finger-up is T0 (Today on screen, nothing over it)", () => {
  assert.deepEqual(stepDoneArrival(at("wait"), input()), at("play"));
});

test("days 5, 10, 15: T0 is the pan back up landing", () => {
  const panning = input({ still: false });
  assert.deepEqual(stepDoneArrival(at("wait"), panning), at("wait"));
  assert.deepEqual(stepDoneArrival(at("wait"), input()), at("play"));
});

test("the paywall following: T0 is its dismissal", () => {
  const paywall = input({ celebrating: true });
  assert.deepEqual(stepDoneArrival(at("wait"), paywall), at("wait"));
  assert.deepEqual(stepDoneArrival(at("wait"), input()), at("play"));
});

test("Today left before T0 (Profile, the finale): at rest on return, nothing plays", () => {
  assert.deepEqual(stepDoneArrival(at("wait"), input({ focused: false, still: false })), at("rest"));
  assert.deepEqual(stepDoneArrival(at("rest"), input()), at("rest"));
});

test("T0 with the day not kept (the error tier on an open day): at rest", () => {
  assert.deepEqual(stepDoneArrival(at("wait"), input({ kept: false })), at("rest"));
});

test("after the arrival: leaving Today puts it to rest, so a return never replays it", () => {
  assert.deepEqual(stepDoneArrival(at("play"), input()), at("play"));
  assert.deepEqual(stepDoneArrival(at("play"), input({ focused: false })), at("rest"));
});

test("a step is idempotent (it runs in render, as a latch)", () => {
  const states = ["rest", "wait", "play"];
  const inputs = [
    input(),
    input({ celebrating: true }),
    input({ still: false }),
    input({ focused: false }),
    input({ kept: false }),
    input({ day: 8 }),
  ];
  for (const cue of states)
    for (const i of inputs) {
      const once = stepDoneArrival(at(cue), i);
      assert.equal(stepDoneArrival(once, i), once, `${cue} ${JSON.stringify(i)}`);
    }
});

test("Review Focus 1: the day rolls over from the done state — the cue starts over at rest", () => {
  assert.deepEqual(stepDoneArrival(at("play", 7), input({ day: 8, kept: false })), at("rest", 8));
  assert.deepEqual(stepDoneArrival(at("wait", 7), input({ day: 8, kept: false })), at("rest", 8));
});
