import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Gabarito ships as six static files, each registered as its own family — the
 * PostScript name is the family string on both platforms. Android cannot
 * synthesise a weight for a custom face, so a `font-bold` next to a custom
 * family silently renders Regular. Weight is therefore never a class: it is
 * the `font-gabarito*` family, named only inside `ThemedText`.
 *
 * Everything is read as text: `themed-text.tsx` imports `@/…` and `global.css`
 * is not JavaScript.
 */
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const css = readFileSync(join(root, "src", "global.css"), "utf8");
const app = JSON.parse(readFileSync(join(root, "app.json"), "utf8"));
const themedText = readFileSync(
  join(root, "src", "components", "themed-text.tsx"),
  "utf8",
);

const STEMS = [
  "Gabarito-Regular",
  "Gabarito-Medium",
  "Gabarito-SemiBold",
  "Gabarito-Bold",
  "Gabarito-ExtraBold",
  "Gabarito-Black",
];

/** `--font-gabarito-bold: "Gabarito-Bold";` → { "gabarito-bold": "Gabarito-Bold" } */
function fontTokens(source) {
  const out = {};
  for (const [, name, value] of source.matchAll(
    /--font-(gabarito[a-z-]*):\s*"([^"]+)"\s*;/g,
  )) {
    out[name] = value;
  }
  return out;
}

/** The `typeClasses = { … } as const` object, as { variant: classString }. */
function typeClasses(source) {
  const block = source.match(/const typeClasses = \{([\s\S]*?)\n\} as const/);
  assert.ok(block, "could not find `typeClasses` in themed-text.tsx");
  const out = {};
  for (const [, key, value] of block[1].matchAll(/^\s{2}(\w+):\s*"([^"]*)"/gm)) {
    out[key] = value;
  }
  return out;
}

const VARIANTS = [
  "display",
  "heading",
  "subhead",
  "numeral",
  "body",
  "caption",
  "label",
  "overline",
  "ledgerNumber",
  "button",
  "default",
];

test("every font token names a file that exists and is embedded", () => {
  const tokens = fontTokens(css);
  assert.deepEqual(
    Object.values(tokens).sort(),
    [...STEMS].sort(),
    "global.css must declare exactly the six --font-gabarito* families",
  );
  const plugin = app.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === "expo-font",
  );
  assert.ok(plugin, "app.json needs the expo-font plugin with a `fonts` list");
  const embedded = plugin[1].fonts;
  for (const stem of Object.values(tokens)) {
    const path = `./assets/fonts/${stem}.ttf`;
    assert.ok(existsSync(join(root, path)), `${path} is missing`);
    assert.ok(embedded.includes(path), `${path} is not embedded by expo-font`);
  }
});

test("the ramp declares every variant, and only those", () => {
  const classes = typeClasses(themedText);
  assert.deepEqual(
    Object.keys(classes).filter((k) => k !== "statusBadge").sort(),
    [...VARIANTS].sort(),
  );
});

test("every ThemedText variant names exactly one gabarito family", () => {
  for (const [variant, cls] of Object.entries(typeClasses(themedText))) {
    const families = cls.match(/(?<![\w-])font-gabarito[a-z-]*(?![\w-])/g) ?? [];
    assert.equal(families.length, 1, `${variant}: ${cls}`);
    const token = families[0].replace(/^font-/, "");
    assert.ok(
      token in fontTokens(css),
      `${variant}: ${families[0]} has no --font-${token} token`,
    );
  }
});

test("no ThemedText variant uses a weight class", () => {
  for (const [variant, cls] of Object.entries(typeClasses(themedText))) {
    assert.doesNotMatch(
      cls,
      /(?<![\w-])font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![\w-])/,
      variant,
    );
  }
});

test("the button label is large text", () => {
  // White on lavender is 3.12:1 — it passes only as large text (≥ 18.66px bold).
  const { button } = typeClasses(themedText);
  assert.match(button, /text-\[19px\]/);
  assert.match(button, /(?<![\w-])font-gabarito-bold(?![\w-])/);
});

test("no variant is uppercase", () => {
  for (const [variant, cls] of Object.entries(typeClasses(themedText))) {
    // `statusBadge` is the one v1 survivor; Task 8 removes it with StatusBadge.
    if (variant === "statusBadge") continue;
    assert.doesNotMatch(cls, /(?<![\w-])uppercase(?![\w-])/, variant);
    assert.doesNotMatch(cls, /tracking-\[0?\.\d+px\]/, `${variant}: positive tracking`);
  }
});

test("the ramp matches the spec", () => {
  const c = typeClasses(themedText);
  const expect = {
    display: ["text-[40px]", "leading-[44px]", "font-gabarito-extra-bold", "tracking-[-1px]"],
    heading: ["text-[24px]", "leading-[30px]", "font-gabarito-extra-bold", "tracking-[-0.3px]"],
    subhead: ["text-[20px]", "leading-[26px]", "font-gabarito-semi-bold"],
    numeral: ["text-[64px]", "leading-[64px]", "font-gabarito-black", "tracking-[-2px]"],
    body: ["text-[16px]", "leading-[24px]", "font-gabarito"],
    caption: ["text-[14px]", "leading-[20px]", "font-gabarito"],
    label: ["text-[16px]", "leading-[22px]", "font-gabarito-medium"],
    overline: ["text-[14px]", "leading-[20px]", "font-gabarito-semi-bold"],
    ledgerNumber: ["text-[14px]", "leading-[20px]", "font-gabarito-semi-bold", "tabular-nums"],
    button: ["text-[19px]", "leading-[24px]", "font-gabarito-bold"],
  };
  for (const [variant, parts] of Object.entries(expect)) {
    const tokens = c[variant].split(/\s+/);
    assert.deepEqual(tokens.sort(), [...parts].sort(), variant);
  }
});

test("the launch colours are the v2 canvas and navy", () => {
  const splash = app.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === "expo-splash-screen",
  )[1];
  assert.equal(splash.backgroundColor, "#FEF5F7");
  assert.equal(splash.dark.backgroundColor, "#0C0F1A");
  assert.equal(app.expo.android.adaptiveIcon.backgroundColor, "#FEF5F7");
  const notif = app.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === "expo-notifications",
  )[1];
  assert.equal(notif.color, "#8E86E9");
});

test("no weight class or weight style anywhere else under src", async () => {
  const { readdirSync, statSync } = await import("node:fs");
  const hits = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(name) && name !== "themed-text.tsx") {
        const text = readFileSync(p, "utf8");
        if (
          /(?<![\w-])font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![\w-])/.test(text) ||
          /fontWeight/.test(text)
        )
          hits.push(p.replace(root, ""));
      }
    }
  })(join(root, "src"));
  assert.deepEqual(hits, []);
});
