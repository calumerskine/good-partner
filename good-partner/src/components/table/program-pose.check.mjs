// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/table/program-pose.check.mjs
// The program moment's cue sheet (14 §5.1): the ticks, the names, the graph, the bonus, the confetti and the
// title, each a function of the clock, landing at `end` on the Reduce Motion form. The numbers are MOMENT's
// (components/ending/motion.ts); the springs and curves are Motion's.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bonusLanded, CONFETTI_LAYOUT, confettiAt, graphAt, momentCues, riseAt, tickAt } from "./program-pose.ts";

const POP = { damping: 16, stiffness: 340, mass: 1 };
const BOUNCE = { damping: 16, stiffness: 200, mass: 1 };
const OUT = [0.33, 1, 0.68, 1];
const FALL = [0.2, 0.6, 0.4, 1];
const S = {
  ticks: { at: 200, apart: 110, land: 160, from: 0.4, fade: 80 },
  names: { at: 240, apart: 110, ms: 260, rise: 12 },
  graph: { at: 680, from: 0.82, fade: 200 },
  bonusLine: { at: 1150, ms: 300, rise: 12 },
  bonus: { at: 1500 },
  title: { at: 1950, ms: 360, rise: 12 },
  confetti: { count: 54, spread: 560, ms: 2400, from: -60, fall: 1.04, spin: 540, fadeIn: 0.08, fadeOut: 0.8 },
  settled: 2310,
  end: 4460,
  guard: 400,
};
const H = 800;
const isNegZero = (v) => Object.is(v, -0);
const noNegZero = (o) => {
  for (const v of Object.values(o)) if (typeof v === "number") assert.ok(!isNegZero(v), "no -0");
};

test("momentCues: the four ticks at their landings, the graph, the bonus and the settle, in time order", () => {
  const cues = momentCues(S);
  assert.deepEqual(new Set(cues.map((c) => c.id)), new Set(["tick0", "tick1", "tick2", "tick3", "graph", "bonus", "settled"]));
  for (let k = 1; k < cues.length; k++) assert.ok(cues[k - 1].at <= cues[k].at, "in time order");
  const tick = (i) => cues.find((c) => c.id === `tick${i}`).at;
  assert.deepEqual([0, 1, 2, 3].map(tick), [360, 470, 580, 690]);
  for (let i = 1; i < 4; i++) assert.equal(tick(i) - tick(i - 1), S.ticks.apart);
  assert.equal(cues.find((c) => c.id === "bonus").at, S.bonus.at);
  for (const c of cues) assert.ok(c.at >= 0 && c.at <= S.end);
});

test("tickAt: unseen before its start, lands without a wild overshoot, exactly at rest by settled", () => {
  for (let i = 0; i < 4; i++) {
    const start = S.ticks.at + S.ticks.apart * i;
    assert.equal(tickAt(start - 1, i, S, POP).opacity, 0);
    assert.equal(tickAt(0, i, S, POP).opacity, 0);
    for (let t = start + S.ticks.land; t < S.settled; t += 10) assert.ok(tickAt(t, i, S, POP).scale <= 1.2);
    assert.deepEqual(tickAt(S.settled, i, S, POP), { opacity: 1, scale: 1 });
  }
});

test("riseAt: low and unseen before, at rest from at + ms, never -0", () => {
  assert.deepEqual(riseAt(0, 100, 260, 12, OUT), { opacity: 0, y: 12 });
  assert.deepEqual(riseAt(100, 100, 260, 12, OUT), { opacity: 0, y: 12 });
  assert.deepEqual(riseAt(360, 100, 260, 12, OUT), { opacity: 1, y: 0 });
  assert.deepEqual(riseAt(9999, 100, 260, 12, OUT), { opacity: 1, y: 0 });
  noNegZero(riseAt(360, 100, 260, 12, OUT));
});

test("graphAt: unseen before graph.at, from graph.from, at rest by settled", () => {
  assert.equal(graphAt(S.graph.at - 1, S, BOUNCE).opacity, 0);
  assert.equal(graphAt(S.graph.at, S, BOUNCE).scale, S.graph.from);
  assert.ok(graphAt(S.graph.at + 100, S, BOUNCE).scale > S.graph.from);
  assert.deepEqual(graphAt(S.settled, S, BOUNCE), { opacity: 1, scale: 1 });
});

test("bonusLanded: false a millisecond before, true at the bonus", () => {
  assert.equal(bonusLanded(S.bonus.at - 1, S), false);
  assert.equal(bonusLanded(S.bonus.at, S), true);
});

test("confetti: none before the landing, all gone at end, deterministic, 27 spreads the 54, six faces", () => {
  for (let i = 0; i < 54; i++) {
    assert.equal(confettiAt(S.bonus.at - 1, i, H, S, FALL).opacity, 0);
    assert.equal(confettiAt(S.end, i, H, S, FALL).opacity, 0);
    assert.deepEqual(confettiAt(2400, i, H, S, FALL), confettiAt(2400, i, H, S, FALL));
    const hue = confettiAt(0, i, H, S, FALL).hue;
    assert.ok(hue >= 0 && hue <= 5 && Number.isInteger(hue));
  }
  const half = { ...S, confetti: { ...S.confetti, count: 27 } };
  for (let i = 0; i < 27; i++) {
    assert.deepEqual(confettiAt(3000, i, H, half, FALL), confettiAt(3000, i * 2, H, S, FALL));
  }
  assert.equal(CONFETTI_LAYOUT, 54);
  // Something is falling between the landing and the end.
  assert.ok([...Array(54).keys()].some((i) => confettiAt(2600, i, H, S, FALL).opacity > 0));
});

test("the pose at end is the Reduce Motion form, so a skip and Reduce Motion land on the same frame", () => {
  const t = S.end;
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(tickAt(t, i, S, POP), { opacity: 1, scale: 1 });
    assert.deepEqual(riseAt(t, S.names.at + S.names.apart * i, S.names.ms, S.names.rise, OUT), { opacity: 1, y: 0 });
  }
  assert.deepEqual(graphAt(t, S, BOUNCE), { opacity: 1, scale: 1 });
  assert.deepEqual(riseAt(t, S.bonusLine.at, S.bonusLine.ms, S.bonusLine.rise, OUT), { opacity: 1, y: 0 });
  assert.deepEqual(riseAt(t, S.title.at, S.title.ms, S.title.rise, OUT), { opacity: 1, y: 0 });
  assert.equal(bonusLanded(t, S), true);
  for (let i = 0; i < 54; i++) assert.equal(confettiAt(t, i, H, S, FALL).opacity, 0);
});

test("no -0 at 0, at each cue, or at the end", () => {
  for (const c of [{ at: 0 }, ...momentCues(S), { at: S.end }]) {
    for (let i = 0; i < 4; i++) noNegZero(tickAt(c.at, i, S, POP));
    noNegZero(graphAt(c.at, S, BOUNCE));
    noNegZero(riseAt(c.at, S.title.at, S.title.ms, S.title.rise, OUT));
    for (let i = 0; i < 54; i += 7) noNegZero(confettiAt(c.at, i, H, S, FALL));
  }
});
