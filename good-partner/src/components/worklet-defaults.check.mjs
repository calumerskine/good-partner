import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The worklets Babel plugin copies to the UI runtime the outer names a worklet's
 * *body* reads. A default parameter is not the body: `b: BurstTiming = BURST`
 * ran fine under node (the pose checks) and threw `ReferenceError: Property
 * 'BURST' doesn't exist` on the UI thread the first time Did it burst. A
 * worklet's defaults may only be literals; read anything else in the body
 * (`const timing = b ?? BURST`). This scans every worklet under `src/` and
 * lists each default that names something, as `file:line`.
 */
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..");

const LITERAL_WORDS = /\b(?:true|false|null|undefined|Infinity|NaN)\b/g;

/** The worklets in `source` whose default parameters name an outer value: `{ line, param }` each. */
export function workletDefaultCaptures(source) {
  const hits = [];
  for (const m of source.matchAll(/(["'])worklet\1/g)) {
    const brace = source.lastIndexOf("{", m.index);
    if (source.slice(brace + 1, m.index).trim() !== "") continue;
    const params = paramsBefore(source, brace);
    if (params === null) continue;
    for (const p of splitTop(params)) {
      const eq = topLevelDefault(p);
      if (eq < 0) continue;
      const value = p
        .slice(eq + 1)
        .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "")
        .replace(LITERAL_WORDS, "");
      if (/[A-Za-z_$]/.test(value)) {
        hits.push({ line: source.slice(0, m.index).split("\n").length, param: p.trim().replace(/\s+/g, " ") });
      }
    }
  }
  return hits;
}

/** The text between the parentheses of the parameter list that ends before the body's `{`. */
function paramsBefore(s, brace) {
  let depth = 0;
  let close = -1;
  for (let i = brace - 1; i >= 0; i--) {
    const ch = s[i];
    if (ch === "}") depth++;
    else if (ch === "{") depth--;
    else if (ch === ")" && depth === 0) {
      close = i;
      break;
    }
  }
  if (close < 0) return null;
  depth = 0;
  for (let i = close; i >= 0; i--) {
    if (s[i] === ")") depth++;
    else if (s[i] === "(" && --depth === 0) return s.slice(i + 1, close);
  }
  return null;
}

/** Splits on commas outside brackets. */
function splitTop(s) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ("([{<".includes(ch)) depth++;
    else if (")]}".includes(ch) || (ch === ">" && s[i - 1] !== "=")) depth--;
    else if (ch === "," && depth === 0) {
      out.push(s.slice(from, i));
      from = i + 1;
    }
  }
  out.push(s.slice(from));
  return out.filter((p) => p.trim() !== "");
}

/** Where a parameter's `=` default starts, outside brackets and not an arrow; -1 if none. */
function topLevelDefault(p) {
  let depth = 0;
  for (let i = 0; i < p.length; i++) {
    const ch = p[i];
    if ("([{<".includes(ch)) depth++;
    else if (")]}".includes(ch) || (ch === ">" && p[i - 1] !== "=")) depth--;
    else if (ch === "=" && depth === 0 && p[i + 1] !== ">" && p[i + 1] !== "=") return i;
  }
  return -1;
}

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

test("a worklet defaulting to a module value is caught", () => {
  const fn = `const BURST = { out: 420 };
export function burstPose(
  t: number,
  p: Piece,
  b: BurstTiming = BURST,
): { x: number; y: number } {
  "worklet";
  return { x: t, y: b.out };
}`;
  assert.deepEqual(workletDefaultCaptures(fn), [{ line: 7, param: "b: BurstTiming = BURST" }]);
  const arrow = `const f = (a: number, s = SPEED.fast) => {\n  'worklet';\n  return a * s;\n};`;
  assert.deepEqual(workletDefaultCaptures(arrow).map((h) => h.param), ["s = SPEED.fast"]);
});

test("literal defaults, plain functions and body reads are spared", () => {
  const literal = `export function wobble(t: number, amp: number, tau = 90, period = 38, on = true, label = "x") {\n  "worklet";\n  return t;\n}`;
  assert.deepEqual(workletDefaultCaptures(literal), []);
  const plain = `function g(b = BURST) {\n  return b;\n}`;
  assert.deepEqual(workletDefaultCaptures(plain), []);
  const body = `function h(t: number, b?: Timing): number {\n  "worklet";\n  const k = b ?? BURST;\n  return k.out;\n}`;
  assert.deepEqual(workletDefaultCaptures(body), []);
  const typed = `function k(f: (x: number) => number, m: Map<string, number>): void {\n  "worklet";\n}`;
  assert.deepEqual(workletDefaultCaptures(typed), []);
});

test("no worklet under src defaults a parameter to an outer value", () => {
  const found = [];
  for (const file of sources(src)) {
    for (const h of workletDefaultCaptures(readFileSync(file, "utf8"))) {
      found.push(`${relative(src, file)}:${h.line}  ${h.param}`);
    }
  }
  assert.deepEqual(found, [], `worklet defaults the UI runtime cannot see:\n${found.join("\n")}`);
});
