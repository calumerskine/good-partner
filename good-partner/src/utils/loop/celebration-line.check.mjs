// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/celebration-line.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { celebrationLine } from "./celebration-line.ts";
import { A } from "./fixtures.mjs";

const first = (l) => l[0];
const line = (o) => celebrationLine({ action: A(), carried: false, recent: [], noRepeat: 5, pick: first, ...o });

test("celebration line: precedence", () => {
  const pools = { everyDay: ["e1", "e2"], reaction: ["r1"], feeling: ["f1"], vulnerable: ["v1", "v2"], firstAction: ["first"], stageEnd: ["Stage {n}, done. {5n} actions in."], programEnd: ["end"], backAfterGap: ["back"] };
  const l = (o) => line({ pools, ...o });
  assert.equal(l({ slot: 20, carried: true }).line, "end");
  assert.equal(l({ slot: 10, carried: true }).line, "Stage 2, done. 10 actions in.");
  assert.equal(l({ slot: 1, carried: true }).line, "first");
  assert.equal(l({ slot: 3, carried: true }).line, "back");
  assert.equal(l({ slot: 3, action: A("vulnerable") }).pool, "vulnerable");
  assert.deepEqual(l({ slot: 3, action: A("easy", "feeling") }), { pool: "feeling", line: "f1" });
  // Every {n} and {5n} is filled, not only the first (the lab used .replace).
  assert.equal(line({ pools: { stageEnd: ["{n} of 4. Stage {n}. {5n}/20, {5n}."] }, slot: 15 }).line, "3 of 4. Stage 3. 15/20, 15.");
});
test("celebration line: never one of the last five, and a short pool does not run dry", () => {
  const pools = { everyDay: ["e1", "e2"], reaction: ["r1"], feeling: ["f1"], vulnerable: ["v1", "v2"], firstAction: ["x"], stageEnd: ["x"], programEnd: ["x"], backAfterGap: ["x"] };
  assert.equal(line({ slot: 3, pools, recent: ["r1", "e1"] }).line, "e2");
  // Both vulnerable lines are recent: the one shown longest ago comes back.
  assert.equal(line({ slot: 3, action: A("vulnerable"), pools, recent: ["v1", "v2"] }).line, "v1");
});
test("celebration line: an empty pool gives an empty line, not a throw", () => {
  // A random pick on an empty list gives undefined; the rule never calls it with one.
  const pick = (l) => {
    if (!l.length) throw new Error("pick called on an empty list");
    return l[0];
  };
  for (const pools of [{}, { programEnd: [], stageEnd: [], firstAction: [], backAfterGap: [], vulnerable: [], reaction: [], everyDay: [] }]) {
    for (const slot of [20, 5, 1]) assert.equal(line({ pools, slot, pick }).line, "", `slot ${slot}`);
    assert.deepEqual(line({ pools, slot: 3, pick }), { pool: "reaction", line: "" });
    assert.equal(line({ pools, slot: 3, carried: true, pick }).line, "");
    assert.deepEqual(line({ pools, slot: 3, action: A("vulnerable"), pick, recent: ["v1"] }), { pool: "vulnerable", line: "" });
  }
});
