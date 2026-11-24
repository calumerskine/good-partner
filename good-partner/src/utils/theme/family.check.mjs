import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FAMILY, FamilyNames } from "./family.ts";

/**
 * `FAMILY` is a table of complete class literals — Tailwind only generates a
 * class it can see written out, so nothing here is ever built from a name.
 * This pins the shape of every entry and that each class resolves to a token
 * `global.css` actually declares.
 */
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "..", "global.css"), "utf8");
const declared = new Set(
  [...css.matchAll(/--color-([a-z0-9-]+):/g)].map((m) => m[1]),
);

const KEYS = [
  "faceBg",
  "ledgeBg",
  "onText",
  "softBg",
  "softLedgeBg",
  "inkText",
  "faceBorder",
  "ledgeBorder",
  "softLedgeBorder",
];

test("the ten families are named", () => {
  assert.deepEqual(
    [...FamilyNames],
    [
      "action",
      "done",
      "destructive",
      "neutral",
      "presence",
      "expression",
      "initiative",
      "resilience",
      "curiosity",
      "reliability",
    ],
  );
  assert.deepEqual(Object.keys(FAMILY).sort(), [...FamilyNames].sort());
});

test("every family defines every key, and only those", () => {
  for (const name of FamilyNames) {
    assert.deepEqual(Object.keys(FAMILY[name]).sort(), [...KEYS].sort(), name);
  }
});

test("every value is a literal `x dark:x-dark` pair", () => {
  for (const name of FamilyNames) {
    for (const key of KEYS) {
      const value = FAMILY[name][key];
      assert.match(value, /^\S+ dark:\S+-dark$/, `${name}.${key}: ${value}`);
      const [light, dark] = value.split(" ");
      assert.equal(`${light}-dark`, dark.replace(/^dark:/, ""), `${name}.${key}`);
    }
  }
});

test("every class names a token declared in global.css", () => {
  for (const name of FamilyNames) {
    for (const key of KEYS) {
      for (const cls of FAMILY[name][key].split(" ")) {
        const m = cls.replace(/^dark:/, "").match(/^(?:bg|text|border)-(.+)$/);
        assert.ok(m, `${name}.${key}: ${cls} is not a bg/text/border class`);
        assert.ok(
          declared.has(m[1]),
          `${name}.${key}: ${cls} has no --color-${m[1]} in global.css`,
        );
      }
    }
  }
});

test("each key uses the right utility and role", () => {
  for (const name of FamilyNames) {
    const f = FAMILY[name];
    assert.match(f.faceBg, new RegExp(`^bg-${name}-face dark:bg-${name}-face-dark$`));
    assert.match(f.ledgeBg, new RegExp(`^bg-${name}-ledge dark:`));
    assert.match(f.onText, new RegExp(`^text-${name}-on dark:`));
    assert.match(f.softBg, new RegExp(`^bg-${name}-soft dark:`));
    assert.match(f.softLedgeBg, new RegExp(`^bg-${name}-soft-ledge dark:`));
    assert.match(f.inkText, new RegExp(`^text-${name}-ink dark:`));
    assert.match(f.faceBorder, new RegExp(`^border-${name}-face dark:`));
    assert.match(f.ledgeBorder, new RegExp(`^border-${name}-ledge dark:`));
    assert.match(f.softLedgeBorder, new RegExp(`^border-${name}-soft-ledge dark:`));
  }
});
