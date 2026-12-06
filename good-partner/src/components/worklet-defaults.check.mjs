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
 * lists each default that names something, as `file:line`, including one inside
 * a destructured parameter (`{ ms = Motion.duration.fast }`).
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
      const named = defaultsOf(p).some((d) =>
        /[A-Za-z_$]/.test(d.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "").replace(LITERAL_WORDS, "")),
      );
      if (named) {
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

/**
 * Every default a parameter carries, its own and those inside a destructuring pattern (`{ ms = Motion.fast }`,
 * `[a = A]`, `{ k: { j = J } }`), as their source text. A pattern's defaults are evaluated outside the body too,
 * so the UI runtime cannot see them either (review 17 M7).
 */
function defaultsOf(param) {
  const p = param.trim().replace(/^\.\.\./, "");
  if (p[0] !== "{" && p[0] !== "[") {
    const eq = topLevelDefault(p);
    return eq < 0 ? [] : [p.slice(eq + 1)];
  }
  const close = matching(p, 0);
  if (close < 0) return [];
  const out = [];
  for (const el of splitTop(p.slice(1, close))) {
    const colon = p[0] === "{" ? topLevel(el, ":") : -1;
    const eq = topLevelDefault(el);
    out.push(...defaultsOf(colon >= 0 && (eq < 0 || colon < eq) ? el.slice(colon + 1) : el));
  }
  const rest = p.slice(close + 1);
  const eq = topLevelDefault(rest);
  if (eq >= 0) out.push(rest.slice(eq + 1));
  return out;
}

/** The index of the bracket closing the one at `open`; -1 if none. */
function matching(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if ("([{".includes(s[i])) depth++;
    else if (")]}".includes(s[i]) && --depth === 0) return i;
  }
  return -1;
}

/** The first `ch` outside brackets; -1 if none. */
function topLevel(s, ch) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if ("([{<".includes(s[i])) depth++;
    else if (")]}".includes(s[i]) || (s[i] === ">" && s[i - 1] !== "=")) depth--;
    else if (s[i] === ch && depth === 0) return i;
  }
  return -1;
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

test("a default inside a destructured parameter is caught too", () => {
  const object = `function f({ ms = Motion.duration.fast }: O) {\n  "worklet";\n  return ms;\n}`;
  assert.deepEqual(workletDefaultCaptures(object).map((h) => h.param), ["{ ms = Motion.duration.fast }: O"]);
  const renamed = `function f({ a: { b = B } }: O) {\n  "worklet";\n}`;
  assert.equal(workletDefaultCaptures(renamed).length, 1);
  const array = `const g = ([x = X]: number[]) => {\n  "worklet";\n};`;
  assert.equal(workletDefaultCaptures(array).length, 1);
  const whole = `function f({ a }: O = DEFAULTS) {\n  "worklet";\n}`;
  assert.equal(workletDefaultCaptures(whole).length, 1);
  const literal = `function f({ ms = 200, on = true }: O, [a = "x"]: string[]) {\n  "worklet";\n}`;
  assert.deepEqual(workletDefaultCaptures(literal), []);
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
