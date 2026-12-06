// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/today-screen.check.mjs
// Today's bodies and controls (07 §5.1). Every row of M §4.2 is driven through F2's `today()` and then `bodyOf`, so
// the body a user sees follows from the rows the database holds.
import assert from "node:assert/strict";
import { test } from "node:test";
import { today } from "../../utils/loop/today.ts";
import { position } from "../../utils/loop/position.ts";
import { addDays } from "../../utils/loop/time.ts";
import { A, ent, open, row, run, seq } from "../../utils/loop/fixtures.mjs";
import { resolveAccess } from "../../utils/loop/access.ts";
import {
  bodyOf,
  cardControls,
  customShown,
  dealKindOf,
  dealMark,
  doneBlocks,
  intentStep,
  laterShown,
  ringPulseOf,
  swapShown,
  swapsLeft,
  tailItems,
} from "./today-screen.ts";

process.env.TZ = "Pacific/Chatham";

const K = "2026-12-05";
const free = (slot) =>
  resolveAccess({ slot, programId: 2, entitlements: ent() });
const pending = (slot) =>
  resolveAccess({ slot, programId: 2, entitlements: ent({ loading: true }) });
const view = (r, days = {}, key = K, access = open) =>
  today({ run: r, days, key, access });
const body = (r, days, key, access) =>
  bodyOf("ready", view(r, days, key, access));
/** `done` completions, one a day, the last on `key` when `todayCount` > 0, else the day before. */
const upTo = (done, todayCount = 0, o = {}) =>
  run(done, {
    enrolledOn: addDays(K, -(done + 3)),
    lastKey: todayCount ? K : addDays(K, -1),
    sameDay: Math.max(1, todayCount),
    ...o,
  });

test("1: no run is no program", () => {
  assert.equal(body(null), "noProgram");
});

test("2: the store has not answered past action 5 is the skeleton; before it the card shows", () => {
  assert.equal(body(upTo(5), {}, K, pending), "skeleton");
  assert.equal(body(upTo(2), {}, K, pending), "card");
  assert.equal(bodyOf("loading", { kind: "card", slot: 1 }), "skeleton");
  assert.equal(bodyOf("error", { kind: "card", slot: 1 }), "error");
});

test("3: twenty done rests; done today it is Done final, which rests too", () => {
  assert.equal(body(upTo(20)), "rest");
  const v = view(upTo(20, 1));
  assert.equal(v.kind, "done");
  assert.equal(v.final, true);
  assert.equal(bodyOf("ready", v), "rest");
});

test("4: nothing done today, next slot 6 and locked: the locked body on stage 1, five done tiles", () => {
  const r = upTo(5);
  const v = view(r, {}, K, free);
  assert.equal(bodyOf("ready", v), "locked");
  const p = position({ view: v, run: r, key: K, target: 5, earlier: [] });
  assert.equal(p.stage, 1);
  assert.deepEqual(
    p.tiles.map((t) => t.state),
    ["done", "done", "done", "done", "done"],
  );
});

test("5: nothing done today is a card in the row's state; no row is waiting", () => {
  for (const state of ["waiting", "active", "closed"]) {
    const v = view(upTo(2), { [K]: row({ state }) });
    assert.equal(bodyOf("ready", v), "card");
    assert.equal(v.state, state);
  }
  assert.equal(view(upTo(2)).state, "waiting");
});

test("6: one done today with One more set: the next card, pulled, waiting", () => {
  const v = view(upTo(3, 1), { [K]: row({ oneMore: true }) });
  assert.deepEqual(
    [bodyOf("ready", v), v.slot, v.pulled, v.state],
    ["card", 4, true, "waiting"],
  );
});

test("7: one done today, no One more: Done; a vulnerable next action or a lock change what follows", () => {
  const v = view(upTo(3, 1));
  assert.equal(bodyOf("ready", v), "done");
  assert.equal(v.canOneMore, true);
  const vulnerable = view(
    upTo(3, 1, { sequence: seq({ 4: A("vulnerable") }) }),
  );
  assert.equal(vulnerable.canOneMore, false);
  const atGate = view(upTo(5, 1), {}, K, free);
  assert.deepEqual(
    [atGate.kind, atGate.canOneMore, atGate.opensPaywall],
    ["done", true, true],
  );
});

test("8: two done today is Done with no One more", () => {
  const v = view(upTo(4, 2), { [K]: row({ oneMore: true }) });
  assert.deepEqual([bodyOf("ready", v), v.canOneMore], ["done", false]);
});

test("9: the three transitions, given the rows after the write", () => {
  // A pull: F4 writes { waiting, oneMore, remindAt null }; the view is the next slot, Waiting.
  const pulled = view(upTo(3, 1), {
    [K]: row({ state: "waiting", oneMore: true, remindAt: null }),
  });
  assert.deepEqual(
    [pulled.kind, pulled.slot, pulled.state, pulled.remindAt],
    ["card", 4, "waiting", null],
  );
  // A swap on an Active row: F4 resets it to Waiting with no reminder.
  const swapped = view(upTo(2), {
    [K]: row({ state: "waiting", remindAt: null, onItAt: null }),
  });
  assert.deepEqual([swapped.state, swapped.remindAt], ["waiting", null]);
  // Completion 20: Done final today, complete on the next key.
  const r = upTo(20, 1);
  assert.equal(view(r).final, true);
  assert.equal(view(r, {}, addDays(K, 1)).kind, "complete");
  assert.equal(body(r, {}, addDays(K, 1)), "rest");
});

test("10: carried over: slot 1 enrolled yesterday, a gap, a pulled card left undone; Closed shows no line", () => {
  assert.equal(view(run(0, { enrolledOn: addDays(K, -1) })).carried, true);
  assert.equal(view(run(1, { enrolledOn: addDays(K, -3) })).carried, true);
  // Slot 1 done yesterday, slot 2 pulled the same day and left undone.
  const pulledYesterday = run(1, {
    enrolledOn: addDays(K, -2),
    lastKey: addDays(K, -1),
  });
  const left = view(pulledYesterday, {
    [addDays(K, -1)]: row({ oneMore: true }),
  });
  assert.deepEqual([left.slot, left.carried], [2, true]);
  const closed = cardControls({
    state: "closed",
    carried: true,
    swapShown: true,
    remindShown: true,
  });
  assert.equal(closed.above, null);
  assert.equal(
    cardControls({
      state: "waiting",
      carried: true,
      swapShown: false,
      remindShown: false,
    }).above,
    "carriedOver",
  );
});

test("11: the card's controls by state", () => {
  assert.deepEqual(
    cardControls({
      state: "waiting",
      carried: false,
      swapShown: true,
      remindShown: true,
    }),
    {
      main: "imOnIt",
      links: ["notToday", "swap"],
      above: null,
    },
  );
  assert.deepEqual(
    cardControls({
      state: "active",
      carried: false,
      swapShown: true,
      remindShown: true,
    }).links,
    ["remindMe", "notToday", "swap"],
  );
  assert.equal(
    cardControls({
      state: "active",
      carried: false,
      swapShown: true,
      remindShown: true,
    }).main,
    "didIt",
  );
  assert.deepEqual(
    cardControls({
      state: "active",
      carried: false,
      swapShown: false,
      remindShown: false,
    }).links,
    ["notToday"],
  );
  for (const flags of [
    { swapShown: true, remindShown: true },
    { swapShown: false, remindShown: false },
  ]) {
    const c = cardControls({ state: "closed", carried: false, ...flags });
    assert.deepEqual([c.main, c.links], [null, ["didItAfterAll"]]);
  }
});

test("12: the swap link", () => {
  const base = { perProgram: 2, swapsUsed: 0, slotSwapped: false, target: "x" };
  assert.equal(swapShown(base), true);
  assert.equal(swapShown({ ...base, swapsUsed: 2 }), false);
  assert.equal(swapShown({ ...base, slotSwapped: true }), false);
  assert.equal(swapShown({ ...base, target: null }), false);
  assert.equal(swapsLeft({ perProgram: 2, swapsUsed: 1 }), 1);
  assert.equal(swapsLeft({ perProgram: 2, swapsUsed: 3 }), 0);
});

test("13: Done's order is round 4's", () => {
  assert.deepEqual(doneBlocks({ slot: 2, hasNote: true, nextSlot: 3 }), [
    "card",
    "score",
    "note",
    "nextLine",
    "tail",
  ]);
  assert.deepEqual(doneBlocks({ slot: 5, hasNote: false, nextSlot: 6 }), [
    "card",
    "stageMoment",
    "nextLine",
    "tail",
  ]);
  assert.deepEqual(doneBlocks({ slot: 2, hasNote: false, nextSlot: 3 }), [
    "card",
    "score",
    "nextLine",
    "tail",
  ]);
  assert.ok(
    !doneBlocks({ slot: 19, hasNote: false, nextSlot: null }).includes(
      "nextLine",
    ),
  );
  assert.ok(
    !doneBlocks({ slot: 20, hasNote: false, nextSlot: 21 }).includes(
      "nextLine",
    ),
  );
  for (const b of [
    doneBlocks({ slot: 3, hasNote: true, nextSlot: 4 }),
    doneBlocks({ slot: 10, hasNote: false, nextSlot: null }),
  ]) {
    assert.equal(b.at(-1), "tail");
  }
});

test("14: the button section", () => {
  assert.deepEqual(
    tailItems({ notice: true, canOneMore: true, hasNote: false }),
    ["notice", "oneMore", "addNote"],
  );
  assert.deepEqual(
    tailItems({ notice: false, canOneMore: true, hasNote: true }),
    ["oneMore"],
  );
  assert.deepEqual(
    tailItems({ notice: false, canOneMore: false, hasNote: true }),
    [],
  );
});

test("15: Later today and Custom", () => {
  assert.equal(laterShown({ options: 0, custom: false }), false);
  assert.equal(laterShown({ options: 0, custom: true }), true);
  assert.equal(laterShown({ options: 2, custom: false }), true);
  const now = Date.parse("2026-12-05T08:00:00Z");
  assert.equal(customShown(now, now + 45 * 60_000), false);
  assert.equal(customShown(now, now + 46 * 60_000), true);
});

test("16: the evening notification's Did it", () => {
  const intent = { kind: "didIt" };
  const c = {
    kind: "card",
    slot: 2,
    state: "waiting",
    remindAt: null,
    carried: false,
    pulled: false,
  };
  assert.equal(intentStep({ intent: null, status: "ready", view: c }), "none");
  assert.equal(intentStep({ intent, status: "loading", view: c }), "wait");
  assert.equal(
    intentStep({ intent, status: "ready", view: { kind: "pending" } }),
    "wait",
  );
  for (const state of ["waiting", "active", "closed"])
    assert.equal(
      intentStep({ intent, status: "ready", view: { ...c, state } }),
      "run",
    );
  for (const v of [
    {
      kind: "done",
      slot: 2,
      canOneMore: true,
      opensPaywall: false,
      nextSlot: 3,
      final: false,
    },
    { kind: "locked", slot: 6, doneSlot: 5 },
    { kind: "complete" },
    { kind: "no-program" },
  ])
    assert.equal(intentStep({ intent, status: "ready", view: v }), "drop");
  // A write out or a beat at its gate: the intent waits rather than being spent.
  assert.equal(
    intentStep({ intent, status: "ready", view: c, busy: true }),
    "wait",
  );
  assert.equal(
    intentStep({ intent, status: "ready", view: c, busy: false }),
    "run",
  );
});

test("17: how the card arrives", () => {
  const seen = dealMark(K, 3);
  const k = (mark, cause, reduced = false) =>
    dealKindOf({ mark, key: K, slot: 3, cause, reduced });
  assert.equal(seen, `${K}:3`);
  assert.equal(k(null, "mount"), "arrive");
  assert.equal(k(null, "coldStart"), "arrive");
  assert.equal(k(dealMark(K, 2), "mount"), "arrive");
  assert.equal(k(dealMark(addDays(K, -1), 3), "coldStart"), "arrive");
  assert.equal(k(seen, "coldStart"), "fade");
  assert.equal(k(seen, "return"), "none");
  assert.equal(k(seen, "mount"), "none");
  assert.equal(k(seen, "oneMore"), "oneMore");
  assert.equal(k(seen, "swap"), "swap");
  for (const cause of ["mount", "oneMore", "swap"])
    assert.equal(k(null, cause, true), "fade");
  assert.equal(k(seen, "coldStart", true), "none");
});

test("ringPulseOf: the current tile pulses on an arrive and after One more today, never on a swap, a fade or none (07 §4.4)", () => {
  const AT = { arrive: 420, dealt: 431 };
  const tiles = [
    { n: 6, state: "done" },
    { n: 7, state: "current" },
    { n: 8, state: "later" },
  ];
  assert.deepEqual(ringPulseOf("arrive", tiles, AT), { tile: 7, delay: 420 });
  assert.deepEqual(ringPulseOf("oneMore", tiles, AT), { tile: 7, delay: 431 });
  for (const kind of ["swap", "fade", "none"]) assert.equal(ringPulseOf(kind, tiles, AT), null, kind);
  // No current tile (a done day under the header): nothing pulses.
  assert.equal(ringPulseOf("arrive", [{ n: 6, state: "done" }], AT), null);
});
