import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * `Ledge`'s face grows (`flexGrow: 1`) so a piece stretched by its row grows its
 * face, not its slab. A piece that aligns itself instead (`self-start`,
 * `self-center`, `self-end`) is then laid out by Yoga at the full height on
 * offer: the close button became a 40 pt capsule the height of the screen and
 * pushed the next-program screen off it, and the stepper's minus and plus took
 * the clock sheet's whole height. A self-aligned `Ledge` must pass `fit`. This
 * lists every `<Ledge …>` tag under `src/` that self-aligns without it, through a
 * `self-*` class or an `alignSelf` written in the tag. Its limit (review 17 M7):
 * the alignment must sit inside the `<Ledge>` tag itself; one passed through a
 * forwarded `className` prop or a style built elsewhere is not seen.
 */
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..");

/** The `<Ledge>` opening tags in `source` that self-align and do not pass `fit`: `{ line, cls }` each. */
export function unfitSelfAligned(source) {
  const hits = [];
  for (const m of source.matchAll(/<Ledge(?![\w.])/g)) {
    const tag = source.slice(m.index, tagEnd(source, m.index + m[0].length));
    const self =
      tag.match(/(?<![\w-])self-(?:start|center|end)(?![\w-])/) ??
      tag.match(/alignSelf\s*:\s*["'](?:flex-start|center|flex-end)["']/);
    if (!self || /(?<![\w-])fit(?:\s|=\{true\}|\/?>)/.test(tag)) continue;
    hits.push({ line: source.slice(0, m.index).split("\n").length, cls: self[0] });
  }
  return hits;
}

/** Where an opening JSX tag ends: the first `>` outside braces and strings. */
function tagEnd(s, from) {
  let depth = 0;
  let quote = null;
  for (let i = from; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === ">" && depth === 0 && s[i - 1] !== "=") return i + 1;
  }
  return s.length;
}

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx$/.test(name)) out.push(p);
  }
  return out;
}

test("a self-aligned Ledge without fit is caught", () => {
  const icon = `<Ledge\n  family="neutral"\n  onPress={onPress}\n  className="self-start"\n  faceClassName="h-[40px] w-[40px]"\n>`;
  assert.deepEqual(unfitSelfAligned(icon), [{ line: 1, cls: "self-start" }]);
  assert.deepEqual(unfitSelfAligned(`<Ledge className={cn("self-center", x)} onPress={f}>`), [{ line: 1, cls: "self-center" }]);
  assert.equal(unfitSelfAligned(`<Ledge style={{ alignSelf: "flex-start" }} onPress={f}>`).length, 1);
});

test("fit, stretched pieces and other elements are spared", () => {
  assert.deepEqual(unfitSelfAligned(`<Ledge className="self-start" fit onPress={f}>`), []);
  assert.deepEqual(unfitSelfAligned(`<Ledge fit={true} className="self-center">`), []);
  assert.deepEqual(unfitSelfAligned(`<Ledge className="flex-1" onPress={f}>`), []);
  assert.deepEqual(unfitSelfAligned(`<LedgeRow className="self-start">`), []);
});

test("no Ledge under src self-aligns without fit", () => {
  const found = [];
  for (const file of sources(src)) {
    for (const h of unfitSelfAligned(readFileSync(file, "utf8"))) {
      found.push(`${relative(src, file)}:${h.line}  ${h.cls}`);
    }
  }
  assert.deepEqual(found, [], `self-aligned Ledge without fit:\n${found.join("\n")}`);
});
