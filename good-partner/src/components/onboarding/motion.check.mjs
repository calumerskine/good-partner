// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/motion.check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { entranceFor, ONB, ringPose } from "./motion.ts";

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ""} ${a} != ${b}`);
const e = (from, to, dir, reduced = false) => entranceFor({ from, to, dir, reduced });

test("between two questions: the 150 ms cross-slide, and nothing else", () => {
  assert.deepEqual(e("question", "question", "forward"), { ms: 150, delay: 0, dx: 24, dy: 0 });
  assert.deepEqual(e("question", "question", "back"), { ms: 150, delay: 0, dx: -24, dy: 0 });
  assert.ok(ONB.swap.ms < 250, "below the design system's step-advance");
});

test("forward from Welcome waits 150 while the ground turns; any other forward rises at once", () => {
  assert.deepEqual(e("welcome", "setup", "forward"), { ms: 250, delay: 150, dx: 0, dy: 12 });
  assert.deepEqual(e("welcome", "signIn", "forward"), { ms: 250, delay: 150, dx: 0, dy: 12 });
  assert.deepEqual(e("intro", "question", "forward"), { ms: 250, delay: 0, dx: 0, dy: 12 });
  assert.deepEqual(e("question", "text", "forward"), { ms: 250, delay: 0, dx: 0, dy: 12 });
});

test("any other back is step-back's arrival, Welcome included", () => {
  assert.deepEqual(e("setup", "welcome", "back"), { ms: 250, delay: 0, dx: -24, dy: 0 });
  assert.deepEqual(e("question", "intro", "back"), { ms: 250, delay: 0, dx: -24, dy: 0 });
});

test("reduced is a 100 ms fade; a jump or a first frame is none", () => {
  assert.deepEqual(e("question", "question", "forward", true), { ms: 100, delay: 0, dx: 0, dy: 0 });
  assert.deepEqual(e("welcome", "setup", "forward", true), { ms: 100, delay: 0, dx: 0, dy: 0 });
  assert.equal(e("results", "program", "jump"), null);
  assert.equal(e(null, "welcome", "forward"), null);
  assert.equal(e("program", "program", "jump", true), null);
});

test("Welcome's ring: the cue table", () => {
  const zero = ringPose(0, false);
  near(zero.outline, 0);
  assert.deepEqual(zero.tokens, [0, 0, 0, 0, 0, 0]);
  near(ringPose(800, false).outline, 1, "outline drawn");
  near(ringPose(240, false).tokens[0], 0, "token 0 starts");
  assert.ok(ringPose(241, false).tokens[0] > 0, "token 0 moving");
  near(ringPose(492, false).tokens[0], 1.12, "token 0 at its peak");
  near(ringPose(240 + 0.8 * 420, false).tokens[0], 0.97, "token 0 at its dip");
  near(ringPose(320, false).tokens[1], 0, "token 1 starts 80 later");
  near(ringPose(240 + 80 * 5 + 420, false).tokens[5], 1, "the last lands by 1060");
  const end = ringPose(1060, false);
  near(end.outline, 1);
  assert.deepEqual(end.tokens, [1, 1, 1, 1, 1, 1]);
  for (const t of [0, 100, 492, 900]) {
    const r = ringPose(t, true);
    assert.equal(r.outline, 1);
    assert.deepEqual(r.tokens, [1, 1, 1, 1, 1, 1]);
  }
});

test("the ring never goes below 0 or overshoots past its peak", () => {
  for (let t = 0; t <= 1100; t += 5) {
    const r = ringPose(t, false);
    assert.ok(r.outline >= 0 && r.outline <= 1);
    for (const s of r.tokens) assert.ok(s >= 0 && s <= ONB.ring.peak + 1e-9, `${t}: ${s}`);
  }
});

test("ONB's mirrors of the shared tokens match constants/motion.ts", () => {
  // `Motion` imports Reanimated, so Node reads its text: the one-line groups `duration`, `distance` and `reduce`.
  const src = readFileSync(new URL("../../constants/motion.ts", import.meta.url), "utf8");
  const group = (name) => {
    const m = src.match(new RegExp(`^  ${name}: \\{([^}]*)\\}`, "m"));
    assert.ok(m, `Motion.${name} not found`);
    return Object.fromEntries([...m[1].matchAll(/(\w+): (\d+)/g)].map(([, k, v]) => [k, Number(v)]));
  };
  const duration = group("duration");
  const distance = group("distance");
  const reduce = group("reduce");
  assert.deepEqual(ONB.swap, { ms: duration.fast, dx: distance.slide });
  assert.deepEqual(ONB.rise, { ms: duration.base, dy: distance.rise });
  assert.deepEqual(ONB.back, { ms: duration.base, dx: distance.slide });
  assert.deepEqual(ONB.analysisRise, { ms: duration.base, dy: distance.rise });
  assert.equal(ONB.reduceFade, reduce.fade);
});
