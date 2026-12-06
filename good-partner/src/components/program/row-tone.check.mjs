// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/program/row-tone.check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { contrastRatio, rowTone } from "./row-tone.ts";

/**
 * The six dimension families' roles, read as text from `theme/index.ts` (as `tokens.check.mjs` reads it:
 * that file imports `@/global.css`, which Node cannot resolve).
 */
const here = dirname(fileURLToPath(import.meta.url));
const ts = readFileSync(join(here, "..", "..", "theme", "index.ts"), "utf8");
const DIMENSIONS = [
  "presence",
  "expression",
  "initiative",
  "resilience",
  "curiosity",
  "reliability",
];

function rolesOf(family) {
  const m = ts.match(
    new RegExp(
      `\\n  ${family}: \\{\\s*light: \\{([^}]*)\\},\\s*dark: \\{([^}]*)\\}`,
    ),
  );
  assert.ok(m, `could not find the ${family} family in theme/index.ts`);
  const parse = (block) =>
    Object.fromEntries(
      [...block.matchAll(/(\w+):\s*"(#[0-9A-Fa-f]{6})"/g)].map(([, k, v]) => [
        k,
        v,
      ]),
    );
  return { light: parse(m[1]), dark: parse(m[2]) };
}

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.05, `${actual} is not ${expected}`);

test("white on black is 21, a colour on itself is 1, and the order does not matter", () => {
  near(contrastRatio("#FFFFFF", "#000000"), 21);
  near(contrastRatio("#000000", "#FFFFFF"), 21);
  near(contrastRatio("#8E86E9", "#8E86E9"), 1);
});

test("a pair under 4.5 is soft; one at or over it is solid", () => {
  assert.equal(rowTone({ face: "#8E86E9", on: "#FFFFFF" }), "soft"); // white on lavender, 3.1
  assert.equal(rowTone({ face: "#FFFFFF", on: "#000000" }), "solid");
});

test("every dimension's face carries its on ink at 4.5:1 in both schemes today: all six are solid", () => {
  const today = {
    presence: 12.1,
    expression: 4.6,
    initiative: 8.8,
    resilience: 6.4,
    curiosity: 12.8,
    reliability: 5.2,
  };
  for (const d of DIMENSIONS) {
    const r = rolesOf(d);
    for (const scheme of ["light", "dark"]) {
      assert.equal(rowTone(r[scheme]), "solid", `${d} ${scheme}`);
      near(
        Math.round(contrastRatio(r[scheme].face, r[scheme].on) * 10) / 10,
        today[d],
      );
    }
  }
});

test("every soft fallback (the tint with its ink) reads at 4.5:1 or better in both schemes", () => {
  for (const d of DIMENSIONS) {
    const r = rolesOf(d);
    for (const scheme of ["light", "dark"]) {
      const ratio = contrastRatio(r[scheme].soft, r[scheme].ink);
      assert.ok(
        ratio >= 4.5,
        `${d} ${scheme}: soft with ink is ${ratio.toFixed(2)}`,
      );
    }
  }
});
