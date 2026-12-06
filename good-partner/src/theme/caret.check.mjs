// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/theme/caret.check.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { caretColors } from "./caret.ts";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");

test("caretColors: the accent in both themes, for the cursor and the selection (the walk, D8)", () => {
  // Read as text: theme/index.ts imports the CSS, which Node cannot load.
  const theme = readFileSync(join(src, "theme/index.ts"), "utf8");
  const accents = [...theme.matchAll(/^\s+accent: "(#[0-9A-Fa-f]{6})"/gm)].map((m) => m[1]);
  assert.equal(accents.length, 2, "a light and a dark accent");
  for (const accent of accents) assert.deepEqual(caretColors({ accent }), { selectionColor: accent, cursorColor: accent });
});

test("every TextInput takes its caret and selection colours from caretColors (none left to the system tint)", () => {
  const missing = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith(".tsx")) {
        const text = readFileSync(p, "utf8");
        const tags = text.split(/<TextInput\s/).slice(1).map((t) => t.slice(0, t.indexOf("/>") >= 0 ? t.indexOf("/>") : t.length));
        for (const tag of tags) if (!/\{\.\.\.caretColors\(/.test(tag)) missing.push(relative(src, p));
      }
    }
  };
  walk(src);
  assert.deepEqual(missing.filter((p) => !p.startsWith("components/dev/")), []);
});
