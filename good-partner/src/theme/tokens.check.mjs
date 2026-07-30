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

const kebab = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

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
