// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/stamp-pose.check.mjs
// The beat of Did it as a function of its clock (07 §5.3): at rest and navy at the press, lifted at the top, slammed
// mint, back at rest by 460; reduced is the end pose; short and full move the card alike.
import assert from "node:assert/strict";
import { test } from "node:test";
import { beatPose } from "./stamp-pose.ts";

const shape = {
  lift: { at: 87, scale: 1.02, y: -3 },
  slam: { at: 110, scale: 0.965, y: 3 },
  holdTo: 180,
  rest: 460,
  check: { at: 180, ms: 360 },
  ring: { at: 260, ms: 420, scale: 3.4, opacity: 0.9 },
  line: { full: 560, short: 300, ms: 300, y: 12 },
  title: { full: 620, short: 360, ms: 260 },
  dip: { at: 110, ms: 240, px: 3 },
  curves: {
    out: [0.33, 1, 0.68, 1],
    in: [0.7, 0, 1, 1],
    settle: [0.3, 1.6, 0.5, 1],
    drop: [0.3, 1.6, 0.5, 1],
  },
};
const near = (a, b, msg) =>
  assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`);

test("at the press: rest and navy", () => {
  const p = beatPose(0, "full", shape);
  near(p.scale, 1, "scale");
  near(p.y, 0, "y");
  assert.equal(p.mint, 0);
  assert.equal(p.lineOpacity, 0);
});

test("at 87: the top of the lift", () => {
  const p = beatPose(87, "full", shape);
  near(p.scale, 1.02, "scale");
  near(p.y, -3, "y");
  assert.equal(p.mint, 0);
});

test("from 110 to 180: the slam's pose, mint", () => {
  for (const t of [110, 140, 179]) {
    const p = beatPose(t, "full", shape);
    near(p.scale, 0.965, `scale ${t}`);
    near(p.y, 3, `y ${t}`);
    assert.equal(p.mint, 1);
  }
});

test("at 460: rest, mint", () => {
  const p = beatPose(460, "full", shape);
  near(p.scale, 1, "scale");
  near(p.y, 0, "y");
  assert.equal(p.mint, 1);
});

test("reduced at 0: mint, at rest, the line and the title in", () => {
  const p = beatPose(0, "reduced", shape);
  assert.equal(p.mint, 1);
  assert.equal(p.scale, 1);
  assert.equal(p.lineOpacity, 1);
  assert.equal(p.titleOpacity, 1);
});

test("short and full move the card alike; the ring is full's alone", () => {
  for (let t = 0; t <= 1200; t += 10) {
    const f = beatPose(t, "full", shape);
    const s = beatPose(t, "short", shape);
    near(f.scale, s.scale, `scale ${t}`);
    near(f.y, s.y, `y ${t}`);
    assert.equal(f.mint, s.mint);
    assert.equal(s.ringOpacity, 0);
    assert.equal(beatPose(t, "reduced", shape).ringOpacity, 0);
  }
  assert.ok(beatPose(300, "full", shape).ringOpacity > 0);
});

test("the page dips 3 and comes back by 350", () => {
  near(beatPose(200, "full", shape).pageY, 3, "held");
  near(beatPose(350, "full", shape).pageY, 0, "back");
  near(beatPose(100, "full", shape).pageY, 0, "before");
});

test("the line rises 12 into place from its cue", () => {
  near(beatPose(560, "full", shape).lineY, 12, "full at cue");
  near(beatPose(860, "full", shape).lineY, 0, "full in place");
  near(beatPose(600, "short", shape).lineOpacity, 1, "short in");
});
