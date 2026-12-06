import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import Module, { createRequire } from "node:module";
import { test } from "node:test";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Every line height the type ramp asks for reaches the native style.
 *
 * react-native-css 3.0.7 dropped every literal `line-height` (`leading-[24px]`
 * compiled to `lineHeight([24])`, and its resolver returns nothing for an
 * argument that resolves to an array), so the whole app set at the font's
 * natural height. `global.css` overrides `leading-*` with a `calc()` form that
 * survives. This check does what Metro does: it compiles `global.css` with
 * Tailwind and react-native-css, then resolves each role's winning `lineHeight`
 * with react-native-css's own runtime resolver (with `react-native` stubbed),
 * at the role's font size, and asserts the number is the px value asked for.
 */
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const src = join(root, "src");
const modules = join(root, "node_modules");
const require = createRequire(import.meta.url);

/** The runtime resolver imports `react-native` for its reactivity; none of that runs here. */
function loadResolver() {
  const stub = new Proxy(function () {}, {
    get: (_t, k) => (k === "__esModule" ? false : stub),
    apply: () => stub,
    construct: () => stub,
  });
  const load = Module._load;
  Module._load = function (request, ...rest) {
    return request === "react-native" ? stub : load.call(this, request, ...rest);
  };
  try {
    return require(join(modules, "react-native-css/dist/commonjs/native/styles/resolve.js")).resolveValue;
  } finally {
    Module._load = load;
  }
}

/** Compiles `classes` the way Metro does; returns { class: rules[] }. */
async function compileClasses(classes) {
  const { compile: tailwind } = await import(join(modules, "@tailwindcss/node/dist/index.mjs"));
  const { compile: toNative } = require(join(modules, "react-native-css/dist/commonjs/compiler/index.js"));
  const css = readFileSync(join(src, "global.css"), "utf8");
  const built = (await tailwind(css, { base: src, onDependency() {} })).build(classes);
  return Object.fromEntries(toNative(built, {}).stylesheet().s);
}

const before = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  }
  return 0;
};

/** The last `fontSize` and `lineHeight` descriptors a class string's rules set, in cascade order. */
export function winning(sheet, classString) {
  const rules = classString
    .split(/\s+/)
    .flatMap((c) => sheet[c] ?? [])
    .sort((a, b) => before(a.s, b.s));
  let fontSize;
  let lineHeight;
  for (const rule of rules) {
    for (const d of rule.d ?? []) {
      if (Array.isArray(d) && d[1] === "lineHeight") lineHeight = d[0];
      else if (d && typeof d === "object" && "fontSize" in d) fontSize = d.fontSize;
    }
  }
  return { fontSize, lineHeight };
}

/** `leading-[24px]` → 24; anything else → undefined. */
export function askedLineHeight(classString) {
  const m = classString.match(/(?:^|\s)leading-\[(\d+(?:\.\d+)?)px\](?:\s|$)/);
  return m ? Number(m[1]) : undefined;
}

function table(name) {
  const source = readFileSync(join(src, "components", "themed-text.tsx"), "utf8");
  const block = source.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\n\\} as const`));
  assert.ok(block, `could not find \`${name}\` in themed-text.tsx`);
  return Object.fromEntries([...block[1].matchAll(/^\s{2}(\w+):\s*"([^"]*)"/gm)].map((m) => [m[1], m[2]]));
}

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sources(path, out);
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

/** Every `leading-…` class and every `text-[…]/[…]` shorthand in `source`, with its 1-based line. */
export function leadingClasses(source) {
  const hits = [];
  for (const m of source.matchAll(/(?<![\w-])(?:[a-z-]+:)*(leading-[\w[\].]+|text-\[[^\]\s]+\]\/[\w[\].]+)/g)) {
    hits.push({ cls: m[1], line: source.slice(0, m.index).split("\n").length });
  }
  return hits;
}

const roles = { ...table("typeClasses"), ...table("objectType") };
const files = sources(src).map((path) => ({ path, hits: leadingClasses(readFileSync(path, "utf8")) }));
const used = [...new Set(files.flatMap((f) => f.hits.map((h) => h.cls)))];
const sheet = await compileClasses([...new Set([...Object.values(roles).flatMap((c) => c.split(/\s+/)), ...used])]);
const resolveValue = loadResolver();
const resolve = (descriptor, em) =>
  resolveValue(descriptor, () => undefined, { inlineVariables: { "__rn-css-em": em } });

test("every role in the type tables names a px line height", () => {
  for (const [role, classes] of Object.entries(roles)) {
    assert.ok(askedLineHeight(classes), `${role}: no leading-[Npx] in "${classes}"`);
  }
});

test("every role's line height reaches the native style at its font size", () => {
  const lost = [];
  for (const [role, classes] of Object.entries(roles)) {
    const { fontSize, lineHeight } = winning(sheet, classes);
    const got = resolve(lineHeight, fontSize);
    if (got !== askedLineHeight(classes)) lost.push(`${role}: asked ${askedLineHeight(classes)}, native ${got}`);
  }
  assert.deepEqual(lost, []);
});

test("every leading class in src is a px value that reaches the native style", () => {
  const bad = [];
  for (const { path, hits } of files) {
    for (const { cls, line } of hits) {
      const px = askedLineHeight(cls);
      // Any font size: the px value lands unchanged.
      const got = [13, 16, 19].map((em) => resolve(winning(sheet, cls).lineHeight, em));
      if (px === undefined || got.some((g) => g !== px)) {
        bad.push(`${relative(root, path)}:${line} ${cls} → ${got.join("/")}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("leadingClasses finds leading and the size/leading shorthand", () => {
  assert.deepEqual(
    leadingClasses(`<Text className="text-[16px] leading-[24px] md:leading-6 text-[16px]/[24px]" />`).map((h) => h.cls),
    ["leading-[24px]", "leading-6", "text-[16px]/[24px]"],
  );
});
