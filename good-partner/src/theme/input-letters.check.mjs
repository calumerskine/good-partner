// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/theme/input-letters.check.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { letterSpacingOf } from "./input-letters.ts";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");

test("letterSpacingOf: plain letters unless a field asks for its own tracking", () => {
  assert.deepEqual(letterSpacingOf(), { letterSpacing: 0 });
  assert.deepEqual(letterSpacingOf(10), { letterSpacing: 10 });
});

// The stills, phase B: iOS reuses a TextInput's native view, and a style the new field does not name keeps the last
// field's value. The code field's 10 px tracking came back on the email field after it ("E m a i l"). So every
// TextInput names its letter spacing through letterSpacingOf, in its own style or in the style constant it passes.
test("every TextInput names its letter spacing (a reused native view keeps the last field's)", () => {
  const files = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f)) files.push([p, readFileSync(p, "utf8")]);
    }
  };
  walk(src);
  // A style constant names it if its object does, or spreads one that does.
  const constant = (name, seen = new Set()) => {
    if (seen.has(name)) return false;
    seen.add(name);
    for (const [, text] of files) {
      const m = text.match(new RegExp(`const ${name}\\b[^=\\n]*=\\s*\\{([\\s\\S]*?)\\};`));
      if (m) return m[1].includes("letterSpacingOf(") || [...m[1].matchAll(/\.\.\.(\w+)/g)].some((s) => constant(s[1], seen));
    }
    return false;
  };
  const missing = [];
  for (const [p, text] of files) {
    if (!p.endsWith(".tsx") || relative(src, p).startsWith("components/dev/")) continue;
    for (const tag of text.split(/<TextInput\s/).slice(1).map((t) => t.slice(0, t.indexOf("/>")))) {
      const byName = tag.match(/style=\{(\w+)\}/)?.[1];
      if (!(byName ? constant(byName) : tag.includes("letterSpacingOf("))) missing.push(relative(src, p));
    }
  }
  assert.deepEqual(missing, []);
});
