import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * react-native-css (NativeWind 5) moves some className styles off `style` and
 * onto a prop of their own, by a `nativeStyleMapping` whose value is meant to be
 * a path. For two components it ships `true` instead, and `true.split(".")`
 * throws `TypeError: undefined is not a function` on the first render that
 * carries the class:
 *   - TextInput: `textAlign` (`text-left|center|right|justify|start|end`)
 *   - ImageBackground: `backgroundColor` (`bg-*`)
 * The sign-in code field (`text-center`) could not render at all. Put these in
 * `style` instead. This scans every such element under `src/` and lists each
 * hit as `file:line`; the class strings must sit inside the element's tag.
 */
const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..");

const VARIANTS = "(?:[a-z-]+:)*";
export const MAPPED = {
  TextInput: new RegExp(`(?<![\\w-])${VARIANTS}text-(?:left|center|right|justify|start|end)(?![\\w-])`, "g"),
  ImageBackground: new RegExp(`(?<![\\w-])${VARIANTS}bg-[\\w\\[\\]#/.-]+`, "g"),
};

/** Each `<TextInput …>`/`<ImageBackground …>` opening tag's mapped classes, with its 1-based line. */
export function mappedClassHits(source) {
  const hits = [];
  for (const [tag, pattern] of Object.entries(MAPPED)) {
    const open = new RegExp(`<${tag}(?![\\w.])`, "g");
    for (const m of source.matchAll(open)) {
      const end = tagEnd(source, m.index + m[0].length);
      const body = source.slice(m.index, end);
      for (const c of body.matchAll(pattern)) {
        const line = source.slice(0, m.index + c.index).split("\n").length;
        hits.push({ tag, line, cls: c[0] });
      }
    }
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

test("the matcher finds an alignment class on a TextInput and a fill on an ImageBackground", () => {
  const cls = (s) => mappedClassHits(s).map((h) => h.cls);
  assert.deepEqual(cls(`<TextInput\n  value={v}\n  className={cn(a, "text-center tracking-[10px]")}\n/>`), ["text-center"]);
  assert.deepEqual(cls(`<TextInput className="md:text-right" />`), ["md:text-right"]);
  assert.deepEqual(cls(`<ImageBackground className="bg-canvas dark:bg-canvas-dark" source={s}>`), ["bg-canvas", "dark:bg-canvas-dark"]);
  assert.equal(mappedClassHits(`<View>\n<TextInput className="text-center" />`)[0].line, 2);
});

test("the matcher spares colours, sizes, other elements and style", () => {
  const cls = (s) => mappedClassHits(s).map((h) => h.cls);
  assert.deepEqual(cls(`<TextInput className="text-content text-[16px] dark:text-content-dark" style={{ textAlign: "center" }} />`), []);
  assert.deepEqual(cls(`<TextInput onChangeText={(t) => f(t)} />\n<Text className="text-center" />`), []);
  assert.deepEqual(cls(`<TextInputBar className="text-center" />`), []);
});

test("no TextInput aligns, and no ImageBackground fills, by className under src", () => {
  const found = [];
  for (const file of sources(src)) {
    for (const h of mappedClassHits(readFileSync(file, "utf8"))) {
      found.push(`${relative(src, file)}:${h.line}  <${h.tag}> ${h.cls}`);
    }
  }
  assert.deepEqual(found, [], `classes react-native-css throws on:\n${found.join("\n")}`);
});
