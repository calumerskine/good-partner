// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/burst-pose.check.mjs
// The burst's pieces and their path (07 §5.3, with the features-a review's bounds).
import assert from "node:assert/strict";
import { test } from "node:test";
import { burstPieces, burstPose } from "./burst-pose.ts";

const dist = (p) => Math.hypot(p.x, p.y);

test("24 pieces, the same every time, from the four hues", () => {
  const a = burstPieces(24);
  assert.equal(a.length, 24);
  assert.deepEqual(a, burstPieces(24));
  for (const p of a)
    assert.ok(["mintFace", "mintLedge", "accent", "white"].includes(p.hue));
});

test("no piece left of −52; none further than 180; each unclipped piece at least 80 out", () => {
  for (const p of burstPieces(24)) {
    assert.ok(p.x >= -52, `x ${p.x}`);
    assert.ok(dist(p) <= 180 + 1e-9, `far ${dist(p)}`);
    if (p.x > -52) assert.ok(dist(p) >= 80 - 1e-9, `near ${dist(p)}`);
  }
});

test("its path: hidden and small at 0, at (x, y) at 420, 60 lower and gone at 840", () => {
  const p = burstPieces(24)[5];
  const a = burstPose(0, p);
  assert.equal(a.opacity, 0);
  assert.equal(a.scale, 0.3);
  const b = burstPose(420, p);
  assert.ok(Math.abs(b.x - p.x) < 1e-9 && Math.abs(b.y - p.y) < 1e-9);
  assert.equal(b.opacity, 1);
  const c = burstPose(840, p);
  assert.ok(Math.abs(c.x - p.x) < 1e-9 && Math.abs(c.y - (p.y + 60)) < 1e-9);
  assert.ok(Math.abs(c.opacity) < 1e-9);
});
