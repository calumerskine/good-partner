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

/** The `objectType = { … } as const` object, as { key: classString }. */
function objectTypes(source) {
  const block = source.match(/export const objectType = \{([\s\S]*?)\n\} as const/);
  assert.ok(block, "could not find `objectType` in themed-text.tsx");
  const out = {};
  for (const [, key, value] of block[1].matchAll(/^\s{2}(\w+):\s*"([^"]*)"/gm)) {
    out[key] = value;
  }
  return out;
}

const VARIANTS = [
  "todayTitle",
  "display",
  "subhead",
  "overline",
  "body",
  "meta",
  "label",
  "button",
  "ledgerNumber",
  "default",
];

/** The variants that are muted unless the caller colours them. */
const MUTED = ["overline", "meta"];

const WEIGHT_CLASS =
  /(?<![\w-])font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![\w-])/;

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
    Object.keys(classes).sort(),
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
    assert.doesNotMatch(cls, /(?<![\w-])uppercase(?![\w-])/, variant);
    assert.doesNotMatch(cls, /tracking-\[0?\.\d+px\]/, `${variant}: positive tracking`);
  }
});

test("the ramp matches the spec", () => {
  const c = typeClasses(themedText);
  // 05 §4.1, the lab's r1 rules (ledge.css "v1 revision").
  const expect = {
    todayTitle: ["text-[26px]", "leading-[32px]", "font-gabarito-extra-bold", "tracking-[-0.4px]"],
    display: ["text-[32px]", "leading-[38px]", "font-gabarito-extra-bold", "tracking-[-0.6px]"],
    subhead: ["text-[20px]", "leading-[26px]", "font-gabarito-extra-bold", "tracking-[-0.2px]"],
    overline: ["text-[14px]", "leading-[20px]", "font-gabarito-medium"],
    body: ["text-[16px]", "leading-[24px]", "font-gabarito"],
    meta: ["text-[13px]", "leading-[18px]", "font-gabarito-medium"],
    label: ["text-[16px]", "leading-[22px]", "font-gabarito-medium"],
    button: ["text-[19px]", "leading-[24px]", "font-gabarito-bold"],
    ledgerNumber: ["text-[14px]", "leading-[20px]", "font-gabarito-semi-bold", "tabular-nums"],
    default: ["text-[16px]", "leading-[24px]", "font-gabarito"],
  };
  for (const [variant, parts] of Object.entries(expect)) {
    const tokens = c[variant].split(/\s+/);
    assert.deepEqual(tokens.sort(), [...parts].sort(), variant);
  }
});

test("overline and meta are muted by default, on paper and on navy", () => {
  const set = themedText.match(/const MUTED[^=]*=\s*new Set<TextVariant>\(\[([^\]]*)\]\)/);
  assert.ok(set, "could not find the MUTED set in themed-text.tsx");
  const named = [...set[1].matchAll(/"(\w+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(named, [...MUTED].sort());
  assert.match(themedText, /mutedClasses = "text-content-muted dark:text-content-muted-dark"/);
  assert.match(themedText, /onNavyMutedClasses = "text-navy-muted dark:text-navy-muted-dark"/);
  // The caller's className comes last, so its colour wins over the muted default.
  assert.match(themedText, /typeClasses\[type\],\s*className,\s*\)/);
});

test("every objectType names exactly one gabarito family with a token, and no weight or case class", () => {
  const tokens = fontTokens(css);
  const keys = objectTypes(themedText);
  assert.ok(Object.keys(keys).length > 0);
  for (const [key, cls] of Object.entries(keys)) {
    const families = cls.match(/(?<![\w-])font-gabarito[a-z-]*(?![\w-])/g) ?? [];
    assert.equal(families.length, 1, `${key}: ${cls}`);
    assert.ok(families[0].replace(/^font-/, "") in tokens, `${key}: ${families[0]} has no token`);
    assert.doesNotMatch(cls, WEIGHT_CLASS, key);
    assert.doesNotMatch(cls, /(?<![\w-])uppercase(?![\w-])/, key);
  }
});

test("no file under components/ui names a gabarito family, but the kept figures", async () => {
  const { readdirSync } = await import("node:fs");
  // Kept figures: the token's number, the pill's label, the stat tile's figure.
  const KEPT = ["dimension-token.tsx", "pill.tsx", "stat-tiles.tsx"];
  const dir = join(root, "src", "components", "ui");
  const hits = readdirSync(dir)
    .filter((name) => /\.tsx?$/.test(name))
    .filter((name) => /font-gabarito/.test(readFileSync(join(dir, name), "utf8")))
    .sort();
  for (const name of hits) assert.ok(KEPT.includes(name), `${name} names a font-gabarito class`);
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
