// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON src/utils/fill.check.mjs
// Mirrors src/utils/fill.ts — keep the regex in sync.
import assert from "node:assert/strict";

const fill = (template, vars) =>
  !template
    ? ""
    : template.replace(/\{(\w+)\}/g, (match, key) =>
        key in vars ? String(vars[key]) : match,
      );

assert.equal(fill("Day {day} of {total}", { day: 3, total: 20 }), "Day 3 of 20");
// 0 is falsy — it must still render, not vanish.
assert.equal(fill("{days} day streak", { days: 0 }), "0 day streak");
// A mistyped variable stays visible so an editor can see the mistake.
assert.equal(fill("Hi {missing}", {}), "Hi {missing}");
assert.equal(fill(undefined, { a: 1 }), "");
assert.equal(fill("no vars here", { a: 1 }), "no vars here");
assert.equal(fill("{a}{a}", { a: "x" }), "xx");

console.log("fill: ok");
