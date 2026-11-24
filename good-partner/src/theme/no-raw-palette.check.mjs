import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * A raw Tailwind palette class (`bg-red-500`, `text-white`, `border-[#fff]`)
 * has no dark pair and no checked contrast. Colour comes from the semantic
 * tokens in `global.css`. This scans every source file under `src/` and lists
 * each hit as `file:line`.
 *
 * Comments are blanked first (newlines kept, so line numbers stay true): a
 * comment explaining what a screen used to carry is not a class in use. Check
 * files are skipped — they hold the patterns themselves.
 */
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..");

const PROPERTY =
  "(?:bg|text|border(?:-[xytblrse])?|ring(?:-offset)?|fill|stroke|from|via|to|divide|outline|decoration|placeholder|caret|accent)";
const HUE =
  "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
export const RAW_PALETTE = new RegExp(
  `(?<![\\w-])(?:[a-z-]+:)*${PROPERTY}-(?:${HUE}-\\d{2,3}|white|black|\\[#[0-9a-fA-F]{3,8}\\])(?![\\w-])`,
  "g",
);

/** Replaces comment text with spaces, keeping every newline. */
function blankComments(text) {
  const blank = (m) => m.replace(/[^\n]/g, " ");
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:\\'"`])(\/\/.*$)/gm, (_, pre, c) => pre + blank(c));
}

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(tsx?|css|mjs|js)$/.test(name) && !name.endsWith(".check.mjs")) {
      out.push(p);
    }
  }
  return out;
}

test("the matcher catches palette classes and spares tokens", () => {
  const hits = (s) => s.match(RAW_PALETTE) ?? [];
  assert.deepEqual(hits("bg-red-500 text-white"), ["bg-red-500", "text-white"]);
  assert.deepEqual(hits("dark:border-slate-800"), ["dark:border-slate-800"]);
  assert.deepEqual(hits("bg-[#FF0000]/50"), ["bg-[#FF0000]"]);
  assert.deepEqual(hits("bg-neutral-soft text-navy-ink bg-canvas-dark"), []);
  assert.deepEqual(hits("text-white-ish bg-action-face"), []);
});

test("no raw Tailwind palette class anywhere under src", () => {
  const found = [];
  for (const file of sources(src)) {
    blankComments(readFileSync(file, "utf8"))
      .split("\n")
      .forEach((line, i) => {
        for (const m of line.matchAll(RAW_PALETTE)) {
          found.push(`${relative(src, file)}:${i + 1}  ${m[0]}`);
        }
      });
  }
  assert.deepEqual(found, [], `raw palette classes:\n${found.join("\n")}`);
});
