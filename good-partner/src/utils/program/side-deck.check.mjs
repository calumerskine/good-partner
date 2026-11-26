import assert from "node:assert/strict";
import test from "node:test";
import {
  EMPTY_SIDE_DECK,
  extrasDay,
  localDay,
  parseSideDeck,
  seededOrder,
  nextSideCard,
  sideDeckKey,
  sideDeckPool,
  sideDeckStep,
  sideDeckShown,
  sideDeckView,
  withServerExtra,
} from "./side-deck.ts";

// Local times: the day is the player's, as `done-today.ts` reads it.
const at = (y, m, d, h, min = 0) => new Date(y, m - 1, d, h, min);

test("extrasDay: 00:30 after a 23:50 keep is still the kept day (the 4-hour grace)", () => {
  const completed = at(2026, 11, 25, 23, 50).toISOString();
  assert.equal(extrasDay(at(2026, 11, 26, 0, 30), completed), "2026-11-25");
});

test("extrasDay: 10:00 after yesterday's 09:00 keep is today", () => {
  const completed = at(2026, 11, 25, 9, 0).toISOString();
  assert.equal(extrasDay(at(2026, 11, 26, 10, 0), completed), "2026-11-26");
});

test("extrasDay: a keep earlier today is today; nothing kept is today", () => {
  assert.equal(extrasDay(at(2026, 11, 26, 18), at(2026, 11, 26, 8).toISOString()), "2026-11-26");
  assert.equal(extrasDay(at(2026, 11, 26, 18), null), "2026-11-26");
});

test("localDay pads month and day", () => {
  assert.equal(localDay(at(2026, 3, 7, 12)), "2026-03-07");
});

const a = (id, o = {}) => ({
  id,
  primaryDimensionTag: "presence",
  livingSituationTags: ["all"],
  relationshipStateTags: ["all"],
  ...o,
});

test("the pool drops the program's own ids (with or without `action-`)", () => {
  const lib = [a("p1"), a("p2"), a("x1"), a("x2")];
  assert.deepEqual(
    sideDeckPool(lib, { livingSituation: "cohabitants", relationshipState: "thriving" }, [
      "action-p1",
      "p2",
    ]),
    ["x1", "x2"],
  );
});

test("the pool drops misfits of living situation and relationship state", () => {
  const lib = [
    a("fits"),
    a("home-only", { livingSituationTags: ["cohabitants"] }),
    a("ldr", { livingSituationTags: ["ldr"] }),
    a("strained-only", { relationshipStateTags: ["strained"] }),
    a("drifting", { relationshipStateTags: ["drifting", "strained"] }),
  ];
  assert.deepEqual(
    sideDeckPool(lib, { livingSituation: "ldr", relationshipState: "drifting" }, []),
    ["drifting", "fits", "ldr"],
  );
});

test("a null living situation (or state) is no filter on it", () => {
  const lib = [
    a("home-only", { livingSituationTags: ["cohabitants"] }),
    a("ldr", { livingSituationTags: ["ldr"] }),
    a("strained-only", { relationshipStateTags: ["strained"] }),
  ];
  assert.deepEqual(
    sideDeckPool(lib, { livingSituation: null, relationshipState: "thriving" }, []),
    ["home-only", "ldr"],
  );
  assert.deepEqual(sideDeckPool(lib, { livingSituation: null, relationshipState: null }, []), [
    "home-only",
    "ldr",
    "strained-only",
  ]);
});

test("the pool is sorted, so the library's order never changes the shuffle", () => {
  const lib = [a("c"), a("a"), a("b")];
  assert.deepEqual(
    sideDeckPool(lib, { livingSituation: null, relationshipState: null }, []),
    ["a", "b", "c"],
  );
});

const ids = Array.from({ length: 20 }, (_, i) => `id-${i}`);

test("seededOrder: the same seed gives the same order", () => {
  assert.deepEqual(seededOrder(ids, "u1:2026-11-26"), seededOrder(ids, "u1:2026-11-26"));
});

test("seededOrder: a different seed gives a different order", () => {
  assert.notDeepEqual(seededOrder(ids, "u1:2026-11-26"), seededOrder(ids, "u1:2026-11-27"));
  assert.notDeepEqual(seededOrder(ids, "u1:2026-11-26"), seededOrder(ids, "u2:2026-11-26"));
});

test("seededOrder is a permutation and leaves its input alone", () => {
  const copy = [...ids];
  const out = seededOrder(ids, "seed");
  assert.deepEqual(ids, copy);
  assert.deepEqual([...out].sort(), [...ids].sort());
  assert.notDeepEqual(out, ids);
});

const order = ["a", "b", "c", "d"];

test("sideDeckStep: the day's hand of three comes round again", () => {
  let s = EMPTY_SIDE_DECK;
  s = sideDeckStep(s, "draw", order);
  assert.deepEqual(s, { draws: 1, done: false, current: "a" });
  s = sideDeckStep(s, "putBack", order);
  assert.deepEqual(s, { draws: 1, done: false, current: null });
  s = sideDeckStep(s, "draw", order);
  assert.equal(s.current, "b");
  s = sideDeckStep(s, "putBack", order);
  s = sideDeckStep(s, "draw", order);
  assert.deepEqual(s, { draws: 3, done: false, current: "c" });
  // The third card goes back too, and the first is drawn again: never "d".
  s = sideDeckStep(s, "putBack", order);
  assert.deepEqual(s, { draws: 3, done: false, current: null });
  assert.equal(nextSideCard(s, order), "a");
  s = sideDeckStep(s, "draw", order);
  assert.deepEqual(s, { draws: 4, done: false, current: "a" });
});

test("sideDeckStep: a draw with a card out is a no-op", () => {
  const s = { draws: 1, done: false, current: "a" };
  assert.equal(sideDeckStep(s, "draw", order), s);
  assert.equal(nextSideCard(s, order), null);
});

test("sideDeckStep: done sets done and keeps the card; nothing moves after", () => {
  const s = sideDeckStep({ draws: 2, done: false, current: "b" }, "done", order);
  assert.deepEqual(s, { draws: 2, done: true, current: "b" });
  assert.equal(sideDeckStep(s, "putBack", order), s);
  assert.equal(sideDeckStep(s, "draw", order), s);
  assert.equal(sideDeckStep(s, "done", order), s);
});

test("sideDeckStep: a pool of two cycles its two cards", () => {
  const two = ["a", "b"];
  let s = sideDeckStep(EMPTY_SIDE_DECK, "draw", two);
  s = sideDeckStep(s, "putBack", two);
  s = sideDeckStep(s, "draw", two);
  assert.equal(s.current, "b");
  s = sideDeckStep(s, "putBack", two);
  assert.equal(sideDeckStep(s, "draw", two).current, "a");
});

test("sideDeckView: the stack counts down, then is whole again", () => {
  assert.deepEqual(sideDeckView(EMPTY_SIDE_DECK, order), { kind: "stack", remaining: 3 });
  assert.deepEqual(sideDeckView({ draws: 1, done: false, current: null }, order), {
    kind: "stack",
    remaining: 2,
  });
  assert.deepEqual(sideDeckView({ draws: 2, done: false, current: "b" }, order), {
    kind: "card",
    remaining: 0,
  });
  assert.deepEqual(sideDeckView({ draws: 3, done: false, current: null }, order), {
    kind: "stack",
    remaining: 3,
  });
  assert.deepEqual(sideDeckView(EMPTY_SIDE_DECK, []), { kind: "stack", remaining: 0 });
});

test("the kv key is extra:<userId>:<day>", () => {
  assert.equal(sideDeckKey("u1", "2026-11-26"), "extra:u1:2026-11-26");
});

test("parseSideDeck reads what was stored, and anything else as a fresh deck", () => {
  assert.deepEqual(parseSideDeck(JSON.stringify({ draws: 2, done: true, current: "b" })), {
    draws: 2,
    done: true,
    current: "b",
  });
  assert.deepEqual(parseSideDeck(null), EMPTY_SIDE_DECK);
  assert.deepEqual(parseSideDeck("not json"), EMPTY_SIDE_DECK);
  assert.deepEqual(parseSideDeck(JSON.stringify({ draws: "x" })), EMPTY_SIDE_DECK);
  assert.deepEqual(parseSideDeck(JSON.stringify({ draws: 9, done: false, current: null })), {
    draws: 9,
    done: false,
    current: null,
  });
});

const ready = {
  kept: true,
  libraryLoaded: true,
  poolSize: 12,
  view: "stack",
  cardReady: true,
};

test("the block shows on a kept day with a loaded library, a pool and its card", () => {
  assert.equal(sideDeckShown(ready), true);
});

test("library not loaded, offline or errored → the block is absent, never an error", () => {
  assert.equal(sideDeckShown({ ...ready, libraryLoaded: false }), false);
});

test("an empty pool → the block is absent", () => {
  assert.equal(sideDeckShown({ ...ready, poolSize: 0 }), false);
});

test("the card's own read not landed (offline) → absent until it does", () => {
  assert.equal(sideDeckShown({ ...ready, cardReady: false }), false);
  assert.equal(sideDeckShown({ ...ready, view: "card", cardReady: false }), false);
});

test("not kept (or a new day) → absent", () => {
  assert.equal(sideDeckShown({ ...ready, kept: false }), false);
});

test("an extra the server already holds for the day is the card, done", () => {
  assert.deepEqual(withServerExtra(EMPTY_SIDE_DECK, "x9"), { draws: 1, done: true, current: "x9" });
  assert.deepEqual(withServerExtra({ draws: 2, done: false, current: "b" }, "b"), {
    draws: 2,
    done: true,
    current: "b",
  });
  const s = { draws: 2, done: true, current: "b" };
  assert.equal(withServerExtra(s, "b"), s);
  assert.equal(withServerExtra(s, null), s);
});
