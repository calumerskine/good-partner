import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * One test per bullet of the spec's §2 "Contrast". Ratios are WCAG 2.x
 * relative-luminance contrast, computed from the hex values in `global.css`
 * itself, so the stylesheet cannot drift from what the spec promised.
 *
 * `global.css` is read as text: it is not JavaScript.
 */
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "global.css"), "utf8");

const tokens = {};
for (const [, name, value] of css.matchAll(
  /--color-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g,
)) {
  tokens[name] = value;
}

const SCHEMES = ["light", "dark"];
const DIMENSIONS = [
  "presence",
  "expression",
  "initiative",
  "resilience",
  "curiosity",
  "reliability",
];
const FAMILIES = [
  "action",
  "done",
  "destructive",
  "neutral",
  ...DIMENSIONS,
];

/** The hex a token resolves to in a scheme. Throws on a missing token. */
function hex(name, scheme) {
  const key = scheme === "dark" ? `${name}-dark` : name;
  const value = tokens[key];
  assert.ok(value, `--color-${key} is not declared in global.css`);
  return value;
}

function luminance(h) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Asserts fg on bg clears `min`, naming both tokens and the ratio on failure. */
function legible(fg, bg, scheme, min = 4.5) {
  const r = ratio(hex(fg, scheme), hex(bg, scheme));
  assert.ok(
    r >= min,
    `${fg} on ${bg} (${scheme}): ${r.toFixed(2)}:1 < ${min}  [${hex(fg, scheme)} on ${hex(bg, scheme)}]`,
  );
}

test("a glyph or label on its face is legible", () => {
  for (const scheme of SCHEMES) {
    for (const f of ["done", "destructive", ...DIMENSIONS]) {
      legible(`${f}-on`, `${f}-face`, scheme);
    }
  }
});

test("white on lavender passes as large text only", () => {
  for (const scheme of SCHEMES) {
    const r = ratio(hex("action-on", scheme), hex("action-face", scheme));
    assert.ok(r >= 3.0, `action-on on action-face (${scheme}): ${r.toFixed(2)}:1 < 3.0`);
    assert.ok(
      r < 4.5,
      `action-on on action-face is ${r.toFixed(2)}:1 — if it now passes AA, the large-text rule can go`,
    );
    // Small white text lives on the slab, not the face.
    legible("navy-ink", "action-ledge", scheme);
  }
});

test("ink is legible on paper, cards and its own tints", () => {
  for (const scheme of SCHEMES) {
    for (const f of FAMILIES) {
      legible(`${f}-ink`, "canvas", scheme);
      legible(`${f}-ink`, "card", scheme);
      legible(`${f}-ink`, `${f}-soft`, scheme);
      legible(`${f}-ink`, `${f}-soft-ledge`, scheme);
    }
  }
});

test("text tokens are legible on every neutral surface", () => {
  for (const scheme of SCHEMES) {
    for (const fg of ["content", "content-muted", "accent", "success", "danger"]) {
      for (const bg of ["canvas", "canvas-subtle", "card"]) {
        legible(fg, bg, scheme);
      }
    }
  }
});

test("text on navy is legible", () => {
  for (const scheme of SCHEMES) {
    for (const fg of ["navy-ink", "navy-muted"]) {
      for (const bg of ["navy", "navy-2"]) legible(fg, bg, scheme);
    }
  }
});

test("text on its wash is legible", () => {
  for (const scheme of SCHEMES) {
    legible("accent", "accent-soft", scheme);
    legible("success", "success-soft", scheme);
  }
});

test("paper text is legible on the lifted navy-2 surface in dark", () => {
  // A Card, a neutral Ledge and the dealt card's back stand on `navy-2` in dark
  // (a raised surface, not a hole in the navy). They keep the paper text tokens,
  // which are light in dark.
  for (const fg of ["content", "content-muted", "neutral-ink", "accent"]) {
    legible(fg, "navy-2", "dark");
  }
});
