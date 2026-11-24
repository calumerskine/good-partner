import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveProgressStyle,
  resolveVisualStyle,
  tagLabel,
} from "./visual-style.ts";

test("an empty document gets the house style", () => {
  const s = resolveVisualStyle(undefined);
  assert.equal(s.accentToken, "accent");
  assert.equal(s.surfaceClass, "bg-surface dark:bg-surface-dark");
});

test("authored values are applied", () => {
  const s = resolveVisualStyle({
    accent: "emerald",
    surfaceTint: "warm",
  });
  assert.equal(s.accentToken, "success");
  assert.match(s.surfaceClass, /canvas-subtle/);
});

// The whole point of the named vocabulary: a typo in the CMS renders the
// default, it does not render `text-undefined` or crash the screen.
test("garbage from the CMS falls back instead of leaking through", () => {
  const s = resolveVisualStyle({
    accent: "#ff00ff",
    surfaceTint: "neon",
  });
  assert.equal(s.accentToken, "accent");
  assert.ok(!/undefined/.test(s.accentTextClass + s.surfaceClass));
});

test("every resolved class pair carries a dark variant", () => {
  for (const accent of ["indigo", "ink", "emerald", "muted"]) {
    const s = resolveVisualStyle({ accent, surfaceTint: "indigo" });
    assert.match(s.accentTextClass, /dark:/);
    assert.match(s.surfaceClass, /dark:/);
  }
});

test("progress style falls back to dots", () => {
  assert.equal(resolveProgressStyle("ruler"), "ruler");
  assert.equal(resolveProgressStyle("minimalBar"), "minimalBar");
  assert.equal(resolveProgressStyle(undefined), "dots");
  assert.equal(resolveProgressStyle("spiral"), "dots");
});

test("a mapped tag uses its authored label, as written", () => {
  const map = [
    { value: "insightful", label: "Insightful", tone: "indigo", variant: "bare" },
    { value: "easy", label: "easy going", tone: "emerald", variant: "soft" },
  ];
  assert.equal(tagLabel(map, "insightful"), "Insightful");
  assert.equal(tagLabel(map, "easy"), "easy going");
});

// A new action tag must not blank out while an editor catches up.
test("an unmapped tag still renders, as its own name", () => {
  assert.equal(tagLabel([], "vulnerable"), "vulnerable");
  assert.equal(tagLabel(undefined, "vulnerable"), "vulnerable");
  assert.equal(tagLabel([], undefined), null);
});
