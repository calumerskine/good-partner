import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * `global.css` is the source of truth for anything with a `className`;
 * `theme/index.ts` mirrors the same hexes for Skia, lucide and raw style props.
 * Keeping them in step is a manual discipline — and it had already slipped:
 * the spider graph was drawn in `#1C1917`/`#F5F3F0`, a shade off the real
 * content ink, because a component hardcoded its own copy of the pair.
 *
 * This asserts the mirror rather than the CSS: every token `Colors` claims must
 * exist in `global.css` with the same value. A CSS token with no mirror is
 * fine (the button aliases have none) — the failure mode is a mirror that
 * quietly says something the stylesheet doesn't.
 *
 * Both files are read as text on purpose. `theme/index.ts` imports
 * `@/global.css` for its side effect, which Node cannot resolve.
 */
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "global.css"), "utf8");
const ts = readFileSync(join(here, "index.ts"), "utf8");

/** `--color-canvas-subtle: #F1EFEA;` → { "canvas-subtle": "#F1EFEA" } */
function cssTokens(source) {
  const out = {};
  for (const [, name, value] of source.matchAll(
    /--color-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{3,8})\s*;/g,
  )) {
    out[name] = value.toUpperCase();
  }
  return out;
}

/** The `light: {…}` / `dark: {…}` blocks of the `Colors` object. */
function themeScheme(source, scheme) {
  const block = source.match(
    new RegExp(`${scheme}:\\s*\\{([\\s\\S]*?)\\n  \\}`, "m"),
  );
  assert.ok(block, `could not find the \`${scheme}\` block in theme/index.ts`);
  const out = {};
  for (const [, key, value] of block[1].matchAll(
    /(\w+):\s*"(#[0-9A-Fa-f]{3,8})"/g,
  )) {
    out[key] = value.toUpperCase();
  }
  return out;
}

/** `canvasSubtle` → `canvas-subtle`, `navy2` → `navy-2`. */
const kebab = (key) =>
  key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/([a-z])(\d)/g, "$1-$2");

const tokens = cssTokens(css);
const light = themeScheme(ts, "light");
const dark = themeScheme(ts, "dark");

test("the theme mirror is not empty (the parser still matches both files)", () => {
  assert.ok(Object.keys(tokens).length > 10, "no CSS colour tokens parsed");
  assert.ok(Object.keys(light).length > 10, "no light-scheme mirrors parsed");
  assert.equal(Object.keys(light).length, Object.keys(dark).length);
});

test("every light token mirrors global.css exactly", () => {
  for (const [key, hex] of Object.entries(light)) {
    // `buttonPrimaryText` mirrors a var() alias, not a literal — checked below.
    if (key === "buttonPrimaryText") continue;
    const name = kebab(key);
    assert.equal(tokens[name], hex, `--color-${name} vs Colors.light.${key}`);
  }
});

test("every dark token mirrors global.css exactly", () => {
  for (const [key, hex] of Object.entries(dark)) {
    if (key === "buttonPrimaryText") continue;
    const name = `${kebab(key)}-dark`;
    assert.equal(tokens[name], hex, `--color-${name} vs Colors.dark.${key}`);
  }
});

test("the primary button's label is legible on its own fill", () => {
  // The fill inverts between schemes, so the label has to invert with it:
  // light scheme = ink button, light label, and the reverse in dark.
  assert.equal(light.buttonPrimaryText, dark.content);
  assert.equal(dark.buttonPrimaryText, light.content);
});

test("every light token has a dark counterpart", () => {
  for (const name of Object.keys(tokens)) {
    if (name.endsWith("-dark") || name.startsWith("button-")) continue;
    assert.ok(
      tokens[`${name}-dark`],
      `--color-${name} has no --color-${name}-dark; it will render the light
       value on the dark canvas, where its contrast is unchecked`,
    );
  }
});

/**
 * `Families` — `{ action: { light: { face: "#…", softLedge: "#…" }, dark: … } }`.
 * Each family is written as literals, one block per scheme, so this parse
 * (and a reader) can see every hex without evaluating the module.
 */
function themeFamilies(source) {
  const start = source.indexOf("export const Families");
  assert.ok(start >= 0, "could not find `Families` in theme/index.ts");
  const body = source.slice(start);
  const out = {};
  for (const [, name, lightBody, darkBody] of body.matchAll(
    /^  (\w+): \{\s*light: \{([^}]*)\},\s*dark: \{([^}]*)\},?\s*\},?$/gm,
  )) {
    out[name] = { light: roles(lightBody), dark: roles(darkBody) };
  }
  return out;
}

function roles(block) {
  const out = {};
  for (const [, key, value] of block.matchAll(/(\w+):\s*"(#[0-9A-Fa-f]{6})"/g)) {
    out[key] = value.toUpperCase();
  }
  return out;
}

const FAMILY_NAMES = [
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
];
const ROLES = ["face", "ledge", "on", "soft", "softLedge", "ink"];
const DIMENSIONS = FAMILY_NAMES.slice(4);

const families = themeFamilies(ts);

test("Families covers the ten families, each with both schemes", () => {
  assert.deepEqual(Object.keys(families).sort(), [...FAMILY_NAMES].sort());
});

test("every Families role mirrors its --color-<family>-<role> token", () => {
  for (const name of FAMILY_NAMES) {
    for (const scheme of ["light", "dark"]) {
      const suffix = scheme === "dark" ? "-dark" : "";
      for (const role of ROLES) {
        const token = `${name}-${kebab(role)}${suffix}`;
        assert.ok(
          families[name]?.[scheme][role],
          `Families.${name}.${scheme}.${role} is missing`,
        );
        assert.equal(
          tokens[token],
          families[name][scheme][role],
          `--color-${token} vs Families.${name}.${scheme}.${role}`,
        );
      }
    }
  }
});

test("every dimension carries a figure, and nothing else does", () => {
  for (const name of FAMILY_NAMES) {
    for (const scheme of ["light", "dark"]) {
      const figure = families[name]?.[scheme].figure;
      if (!DIMENSIONS.includes(name)) {
        assert.equal(figure, undefined, `${name} should have no figure`);
        continue;
      }
      const token = `${name}-figure${scheme === "dark" ? "-dark" : ""}`;
      assert.equal(tokens[token], figure, `--color-${token} vs Families.${name}.${scheme}.figure`);
    }
  }
});

test("face, ledge and on are identical in both schemes, except neutral", () => {
  for (const name of FAMILY_NAMES) {
    if (name === "neutral") continue;
    for (const role of ["face", "ledge", "on"]) {
      assert.equal(
        families[name]?.light[role],
        families[name]?.dark[role],
        `${name}.${role}`,
      );
    }
  }
});

test("navy is the same in both schemes", () => {
  for (const key of ["navy", "navy2", "navyMuted", "navyTrack", "navyInk"]) {
    assert.ok(light[key], `Colors.light.${key} is missing`);
    assert.equal(light[key], dark[key], key);
  }
});

test("card and surface are one colour; card-ledge is the neutral slab", () => {
  // `neutral` flips every role, so in dark the card's slab is the neutral face.
  assert.equal(light.card, light.surface);
  assert.equal(dark.card, dark.surface);
  assert.equal(light.cardLedge, families.neutral?.light.ledge);
  assert.equal(dark.cardLedge, families.neutral?.dark.face);
});

test("radii mirror --radius-* exactly", () => {
  const cssRadii = {};
  for (const [, name, px] of css.matchAll(/--radius-([a-z]+):\s*(\d+)px\s*;/g)) {
    cssRadii[name] = Number(px);
  }
  const block = ts.match(/export const Radii = \{([\s\S]*?)\} as const/);
  assert.ok(block, "could not find `Radii` in theme/index.ts");
  const mirror = {};
  for (const [, k, v] of block[1].matchAll(/(\w+):\s*(\d+)/g)) mirror[k] = Number(v);
  assert.deepEqual(mirror, {
    sm: 6, tile: 14, card: 16, sheet: 20, anchor: 22, button: 24, pill: 999,
  });
  assert.deepEqual(mirror, cssRadii);
});

test("depth is sm 4, control 6, anchor 8, card 10", () => {
  const block = ts.match(/export const Depth = \{([\s\S]*?)\} as const/);
  assert.ok(block, "could not find `Depth` in theme/index.ts");
  const mirror = {};
  for (const [, k, v] of block[1].matchAll(/(\w+):\s*(\d+)/g)) mirror[k] = Number(v);
  assert.deepEqual(mirror, { sm: 4, control: 6, anchor: 8, card: 10 });
});
