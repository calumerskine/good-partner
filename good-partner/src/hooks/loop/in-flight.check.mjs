// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/loop/in-flight.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { createGuard } from "./in-flight.ts";

/** A write that finishes when told to, recording what it wrote. */
function slowWrites() {
  const written = [];
  const pending = [];
  const write = (v) => () =>
    new Promise((resolve) => {
      pending.push(() => {
        written.push(v);
        resolve(v);
      });
    });
  /** Lets every queued write start and finish, one at a time. */
  const flush = async () => {
    for (let idle = 0; idle < 3; ) {
      await new Promise((r) => setImmediate(r));
      if (pending.length) {
        pending.shift()();
        idle = 0;
      } else idle += 1;
    }
  };
  return { written, write, flush };
}

test("once: a second call while the first runs gets the running promise (one write)", async () => {
  const g = createGuard();
  const s = slowWrites();
  const a = g.once("didIt", s.write("first"));
  const b = g.once("didIt", s.write("second"));
  assert.equal(a, b);
  await s.flush();
  assert.deepEqual(s.written, ["first"]);
});

test("inOrder: a second feedback with another value is written too, after the first, so the last one lands", async () => {
  const g = createGuard();
  const s = slowWrites();
  const a = g.inOrder("saveFeedback", "c1:smiled", s.write("smiled"));
  const b = g.inOrder("saveFeedback", "c1:talked", s.write("talked"));
  assert.notEqual(a, b);
  await s.flush();
  assert.deepEqual(await Promise.all([a, b]), ["smiled", "talked"]);
  assert.deepEqual(s.written, ["smiled", "talked"]);
});

test("inOrder: the same value twice while it runs is one write", async () => {
  const g = createGuard();
  const s = slowWrites();
  const a = g.inOrder("remind", "18:30", s.write("18:30"));
  const b = g.inOrder("remind", "18:30", s.write("18:30 again"));
  assert.equal(a, b);
  await s.flush();
  assert.deepEqual(s.written, ["18:30"]);
});

test("inOrder: A, then B, then A again while the first runs: A is written last", async () => {
  const g = createGuard();
  const s = slowWrites();
  const a = g.inOrder("saveFeedback", "c1:smiled", s.write("smiled"));
  const b = g.inOrder("saveFeedback", "c1:talked", s.write("talked"));
  const c = g.inOrder("saveFeedback", "c1:smiled", s.write("smiled again"));
  assert.notEqual(c, a);
  await s.flush();
  await Promise.all([a, b, c]);
  assert.deepEqual(s.written, ["smiled", "talked", "smiled again"]);
});
test("inOrder: a failed write does not stop the next one", async () => {
  const g = createGuard();
  const a = g.inOrder("saveNote", "x", () => Promise.reject(new Error("offline")));
  const b = g.inOrder("saveNote", "y", () => Promise.resolve("y"));
  await assert.rejects(a);
  assert.equal(await b, "y");
});
