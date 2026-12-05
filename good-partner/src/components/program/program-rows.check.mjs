// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/program/program-rows.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { previewRows, programRows } from "./program-rows.ts";

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const card = (slot, state = "active", o = {}) => ({
  kind: "card",
  slot,
  state,
  remindAt: null,
  carried: false,
  pulled: false,
  ...o,
});
const free = (slot) => (slot >= 6 ? "locked" : "open");
const open = () => "open";
const statesOf = (rows) =>
  Object.fromEntries(rows.flatMap((r) => r.tiles.map((t) => [t.n, t.state])));
const lockedOf = (rows) => rows.map((r) => r.locked);

test("free, done 1 and 2, card at 3: 3 is current, the rest later, stages 2 to 4 locked", () => {
  const { rows, anyLocked } = programRows({
    done: [1, 2],
    view: card(3),
    access: free,
  });
  const s = statesOf(rows);
  assert.equal(s[1], "done");
  assert.equal(s[2], "done");
  assert.equal(s[3], "current");
  for (const n of range(4, 20)) assert.equal(s[n], "later", `tile ${n}`);
  assert.deepEqual(lockedOf(rows), [false, true, true, true]);
  assert.equal(anyLocked, true);
});

test("free, done 1 to 5, view locked: no current tile, stages 2 to 4 locked", () => {
  const { rows } = programRows({
    done: range(1, 5),
    view: { kind: "locked", slot: 6, doneSlot: 5 },
    access: free,
  });
  const s = statesOf(rows);
  for (const n of range(1, 5)) assert.equal(s[n], "done");
  assert.ok(!Object.values(s).includes("current"));
  assert.deepEqual(lockedOf(rows), [false, true, true, true]);
});

test("free, done 1 to 5, the store not answered: nothing locked", () => {
  const { rows, anyLocked } = programRows({
    done: range(1, 5),
    view: { kind: "pending" },
    access: () => "pending",
  });
  assert.deepEqual(lockedOf(rows), [false, false, false, false]);
  assert.equal(anyLocked, false);
});

test("subscriber, done 1 to 12, card at 13: 13 current, nothing locked", () => {
  const { rows, anyLocked } = programRows({
    done: range(1, 12),
    view: card(13),
    access: open,
  });
  assert.equal(statesOf(rows)[13], "current");
  assert.equal(anyLocked, false);
});

test("subscriber, done 1 to 7, view done at 7: no current tile", () => {
  const view = {
    kind: "done",
    slot: 7,
    canOneMore: true,
    opensPaywall: false,
    nextSlot: 8,
    final: false,
  };
  const { rows } = programRows({ done: range(1, 7), view, access: open });
  assert.ok(!Object.values(statesOf(rows)).includes("current"));
});

test("a closed card at 4, and a carried one, stay current", () => {
  for (const view of [
    card(4, "closed"),
    card(4, "waiting", { carried: true }),
  ]) {
    const { rows } = programRows({ done: range(1, 3), view, access: free });
    assert.equal(statesOf(rows)[4], "current");
  }
});

test("lapsed, done 1 to 12, locked from 6: stage 2 is all done so open; 3 and 4 locked; 11 and 12 done in row 3", () => {
  const { rows } = programRows({
    done: range(1, 12),
    view: { kind: "locked", slot: 13, doneSlot: 12 },
    access: free,
  });
  assert.deepEqual(lockedOf(rows), [false, false, true, true]);
  const row3 = rows[2].tiles;
  assert.equal(row3[0].state, "done");
  assert.equal(row3[1].state, "done");
  assert.equal(row3[2].state, "later");
});

test("a completed run: every tile done, nothing locked, even without access", () => {
  const { rows, anyLocked } = programRows({
    done: range(1, 20),
    view: { kind: "complete" },
    access: free,
  });
  assert.ok(Object.values(statesOf(rows)).every((s) => s === "done"));
  assert.equal(anyLocked, false);
});

test("stage 2's tiles are numbered 6 to 10, and each row knows its stage and first slot", () => {
  const { rows } = programRows({ done: [], view: card(1), access: open });
  assert.deepEqual(
    rows[1].tiles.map((t) => t.n),
    range(6, 10),
  );
  assert.deepEqual(
    rows.map((r) => [r.stage, r.first]),
    [
      [1, 1],
      [2, 6],
      [3, 11],
      [4, 16],
    ],
  );
});

test("previewRows: twenty later tiles numbered 1 to 20, stage 1 open, stages 2 to 4 locked", () => {
  const rows = previewRows();
  assert.deepEqual(
    rows.flatMap((r) => r.tiles.map((t) => t.n)),
    range(1, 20),
  );
  assert.ok(rows.every((r) => r.tiles.every((t) => t.state === "later")));
  assert.deepEqual(lockedOf(rows), [false, true, true, true]);
});

test("an access that says locked for every slot: stage 1 is never locked (only slots from 6 are gated)", () => {
  const { rows } = programRows({
    done: [1],
    view: card(2),
    access: () => "locked",
  });
  assert.deepEqual(lockedOf(rows), [false, true, true, true]);
});

test("each row asks access for its own first slot: locked only from 11 leaves stage 2 open", () => {
  const from11 = (slot) => (slot >= 11 ? "locked" : "open");
  const { rows, anyLocked } = programRows({
    done: range(1, 7),
    view: card(8),
    access: from11,
  });
  assert.deepEqual(lockedOf(rows), [false, false, true, true]);
  assert.equal(anyLocked, true);
});
