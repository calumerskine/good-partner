import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveBadge,
  resolveProgressStyle,
  resolveVisualStyle,
} from "./visual-style.ts";

test("an empty document gets the house style", () => {
  const s = resolveVisualStyle(undefined);
  assert.equal(s.accentToken, "accent");
  assert.equal(s.headingType, "headingSerif");
  assert.equal(s.surfaceClass, "bg-surface dark:bg-surface-dark");
});

test("authored values are applied", () => {
  const s = resolveVisualStyle({
    accent: "emerald",
    surfaceTint: "warm",
    headingFont: "sans",
  });
  assert.equal(s.accentToken, "success");
  assert.equal(s.headingType, "headingSans");
  assert.match(s.surfaceClass, /canvas-subtle/);
});

// The whole point of the named vocabulary: a typo in the CMS renders the
// default, it does not render `text-undefined` or crash the screen.
test("garbage from the CMS falls back instead of leaking through", () => {
  const s = resolveVisualStyle({
    accent: "#ff00ff",
    surfaceTint: "neon",
    headingFont: "comic",
  });
  assert.equal(s.accentToken, "accent");
  assert.equal(s.headingType, "headingSerif");
  assert.ok(!/undefined/.test(s.accentTextClass + s.surfaceClass));
});

test("every resolved class pair carries a dark variant", () => {
  for (const accent of ["indigo", "ink", "emerald", "muted"]) {
    const s = resolveVisualStyle({ accent, surfaceTint: "indigo" });
    assert.match(s.accentTextClass, /dark:/);
    assert.match(s.surfaceClass, /dark:/);
  }
});

test("progress style falls back to the ruler", () => {
  assert.equal(resolveProgressStyle("dots"), "dots");
  assert.equal(resolveProgressStyle("minimalBar"), "minimalBar");
  assert.equal(resolveProgressStyle(undefined), "ruler");
  assert.equal(resolveProgressStyle("spiral"), "ruler");
});

test("a mapped badge uses its authored label, tone and shape", () => {
  const map = [
    { value: "insightful", label: "Insightful", tone: "indigo", variant: "bare" },
    { value: "easy", label: "Easy", tone: "emerald", variant: "soft" },
  ];
  const b = resolveBadge(map, "easy");
  assert.equal(b.label, "EASY");
  assert.match(b.textClass, /text-success/);
  assert.match(b.containerClass, /rounded-pill/);
  assert.equal(resolveBadge(map, "insightful").containerClass, "");
});

test("uppercase can be turned off per tag", () => {
  const b = resolveBadge([{ value: "easy", label: "Easy", uppercase: false }], "easy");
  assert.equal(b.label, "Easy");
});

// A new action tag must not blank out its own badge while an editor catches up.
test("an unmapped tag still renders, as its own name", () => {
  assert.equal(resolveBadge([], "vulnerable").label, "VULNERABLE");
  assert.equal(resolveBadge(undefined, "vulnerable").label, "VULNERABLE");
  assert.equal(resolveBadge([], undefined), null);
});
