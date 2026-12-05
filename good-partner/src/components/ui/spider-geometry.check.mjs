// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/spider-geometry.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampScore,
  dampingRatio,
  drawSignature,
  flagAbove,
  flagAnchor,
  nameAnchor,
  pointAt,
  polygon,
  spiderCues,
  spiderEnd,
  spiderPlan,
  stepSignature,
  stepValues,
  vertexRadius,
  webRadius,
} from "./spider-geometry.ts";
import { PartsMotion } from "./motion.ts";

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ""} ${a} != ${b}`);
const dist = (p, c) => Math.hypot(p.x - c, p.y - c);

test("the web is 30% of the box with names and 42% without", () => {
  near(webRadius(300, true), 90);
  near(webRadius(300, false), 126);
  near(webRadius(92, false), 92 * 0.42);
});

test("point 0 is straight up, point 3 straight down, and the six are 60° apart", () => {
  const c = 150, r = 90;
  const p0 = pointAt(0, r, c);
  near(p0.x, c); near(p0.y, c - r);
  const p3 = pointAt(3, r, c);
  near(p3.x, c); near(p3.y, c + r);
  for (let i = 0; i < 6; i++) {
    const a = pointAt(i, r, c), b = pointAt((i + 1) % 6, r, c);
    const angle = Math.acos(((a.x - c) * (b.x - c) + (a.y - c) * (b.y - c)) / (r * r));
    near(angle, Math.PI / 3, `points ${i} and ${i + 1}`);
  }
  // Clockwise on screen: point 1 is to the right of the top.
  assert.ok(pointAt(1, r, c).x > c);
});

test("a score of 100 lands on the outer ring and 0 on the centre", () => {
  const pts = polygon([100, 0, 50, 100, 0, 100], 300, true);
  assert.equal(pts.length, 6);
  near(dist(pts[0], 150), 90);
  near(dist(pts[1], 150), 0);
  near(dist(pts[2], 150), 45);
  near(dist(polygon([100, 100, 100, 100, 100, 100], 92, false)[4], 46), 92 * 0.42);
});

test("a step moves one value from `from` to `to` and leaves the rest", () => {
  const v = [10, 20, 30, 40, 50, 60];
  assert.deepEqual(stepValues(v, 1, 54, 56, 0), [10, 54, 30, 40, 50, 60]);
  assert.deepEqual(stepValues(v, 1, 54, 56, 1), [10, 56, 30, 40, 50, 60]);
  assert.deepEqual(stepValues(v, 1, 54, 56, 0.5), [10, 55, 30, 40, 50, 60]);
  assert.deepEqual(v, [10, 20, 30, 40, 50, 60], "the input is not changed");
  assert.deepEqual(stepValues(v, -1, 0, 100, 1), v, "no step index, nothing moves");
});

test("the names sit 34 beyond the web when printed and 26 when not", () => {
  for (let i = 0; i < 6; i++) {
    near(dist(nameAnchor(i, 330, true), 165), 330 * 0.3 + 34, `printed ${i}`);
    near(dist(nameAnchor(i, 330, false), 165), 330 * 0.3 + 26, `bare ${i}`);
  }
});

test("the flag goes above on points 0, 1 and 5 and below on 2, 3 and 4", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(flagAbove), [true, true, false, false, false, true]);
  const top = flagAnchor(0, 300), bottom = flagAnchor(3, 300);
  near(top.y, 150 - (90 + 34) - 31);
  near(bottom.y, 150 + (90 + 34) + 33);
});

test("a vertex is 6 with names and 4 without", () => {
  assert.equal(vertexRadius(true), 6);
  assert.equal(vertexRadius(false), 4);
});

const DRAW = { axes: 250, labels: 300, line: 600, fill: 250, labelsAt: 150, lineAt: 200, fillAt: 600 };

test("the draw runs its four phases from the delay, and the mark rises at 820", () => {
  const c = spiderCues({ draw: true, step: false, mark: true, delay: 300 }, DRAW, PartsMotion.spider.step, PartsMotion.spider.mark);
  assert.deepEqual(c, { axes: 300, labels: 450, line: 500, fill: 900, mark: 1120, step: null, pop: null, ring: null });
});

test("a step alone starts at the delay and pops at 220, its ring at 260", () => {
  const c = spiderCues({ draw: false, step: true, mark: false, delay: 300 }, DRAW, PartsMotion.spider.step, PartsMotion.spider.mark);
  assert.deepEqual(c, { axes: null, labels: null, line: null, fill: null, mark: null, step: 300, pop: 520, ring: 560 });
});

test("with a draw, the step waits for the shape to land (T + 800)", () => {
  const c = spiderCues({ draw: true, step: true, mark: false, delay: 0 }, DRAW, PartsMotion.spider.step, PartsMotion.spider.mark);
  assert.equal(c.step, 800);
  assert.equal(c.pop, 1020);
  assert.equal(c.mark, null, "no mark asked for, none plays");
});

test("a draw is remembered by its scores and a step by its dimension and values", () => {
  assert.equal(drawSignature(["presence", "expression"], [40, 55]), "presence:40,expression:55");
  assert.notEqual(drawSignature(["presence"], [40]), drawSignature(["presence"], [41]));
  assert.equal(stepSignature("expression", 54, 56), "expression:54:56");
});

test("the parts' motion numbers are the spec's", () => {
  assert.deepEqual(PartsMotion.spider.step, { ms: 500, popAt: 220, ringAt: 260, ringMs: 600, ringScale: 3.4 });
  assert.deepEqual(PartsMotion.spider.mark, { at: 820, ms: 320, rise: 12 });
  assert.equal(PartsMotion.tile.tickAt, 140);
  assert.deepEqual(PartsMotion.notice, { ms: 250, rise: 12 });
  assert.deepEqual(PartsMotion.stepper.hold, { after: 350, every: 70 });
});

test("scores outside 0 to 100 are held to the web", () => {
  assert.equal(clampScore(-5), 0); assert.equal(clampScore(140), 100); assert.equal(clampScore(NaN), 0); assert.equal(clampScore(42), 42);
  const pts = polygon([140, -20, 50, 100, 0, 100], 300, true);
  near(dist(pts[0], 150), 90, "140 sits on the outer ring");
  near(dist(pts[1], 150), 0, "-20 sits on the centre");
  assert.deepEqual(stepValues([120, 20], 1, 90, 130, 1), [100, 100]);
  assert.deepEqual(stepValues([10, 20], 1, -10, 50, 0), [10, 0]);
});

const SET = (...keys) => new Set(keys);

test("a draw or step plays the first time, and lands when it has played before", () => {
  const base = { wanted: true, key: "s:expression:54:56", startedKey: null, reduceMotion: false };
  assert.equal(spiderPlan({ ...base, played: SET() }), "play", "first play");
  // A second chart with the same key (the Done strip beside the stage moment): it arrives at the end.
  assert.equal(spiderPlan({ ...base, played: SET("s:expression:54:56") }), "land", "second chart, same key");
  // This chart's scores change to a set already drawn this session: it lands, it is not left blank.
  assert.equal(spiderPlan({ ...base, key: "d:presence:40", startedKey: "d:presence:38", played: SET("d:presence:40") }), "land");
  assert.equal(spiderPlan({ ...base, key: "d:presence:41", startedKey: "d:presence:40", played: SET("d:presence:40") }), "play", "a new set plays");
  assert.equal(spiderPlan({ ...base, reduceMotion: true, played: SET() }), "land", "Reduce Motion lands");
  assert.equal(spiderPlan({ ...base, startedKey: base.key, played: SET(base.key) }), "none", "this chart has handled it");
  assert.equal(spiderPlan({ ...base, wanted: false, played: SET() }), "none", "not asked for");
});

test("the play ends when its last cue does", () => {
  const S = PartsMotion.spider;
  const step = spiderCues({ draw: false, step: true, mark: false, delay: 300 }, DRAW, S.step, S.mark);
  assert.equal(spiderEnd(step, DRAW, S.step, S.mark), 300 + 260 + 600);
  const both = spiderCues({ draw: true, step: false, mark: true, delay: 0 }, DRAW, S.step, S.mark);
  assert.equal(spiderEnd(both, DRAW, S.step, S.mark), 820 + 320);
});

test("the shape lands on a spring that overshoots a little, like the lab's curve", () => {
  const z = dampingRatio(PartsMotion.spider.land);
  assert.ok(z > 0.55 && z < 0.75, `damping ratio ${z}`);
  const over = Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z));
  assert.ok(over > 0.04 && over < 0.1, `overshoot ${over}`);
});
