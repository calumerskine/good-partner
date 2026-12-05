// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/prices.check.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkContent } from "../../../scripts/content-revision.mjs";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { stringsOf } from "../../constants/copy/scan.ts";
import { figureParts, fillPrice, hasHardPrice, pricesFor, writtenPriceIn } from "./prices.ts";

// Stand-in price strings, as the store would return them (built so this file holds no written price either).
const P = (n) => `P${n}`;
const pkg = (id, price) => ({ id, productId: id, priceString: price });
const launchCurrent = {
  identifier: "launch",
  metadata: { pricing: "launch" },
  packages: [pkg("$rc_annual", P(1)), pkg("program_3", P(3)), pkg("upgrade", P(4)), pkg("$rc_monthly", P(5))],
};
const standardOffering = { identifier: "standard", metadata: { pricing: "standard" }, packages: [pkg("$rc_annual", P(2))] };

test("pricesFor reads every token from the store", () => {
  assert.deepEqual(pricesFor({ snapshot: { current: launchCurrent, standard: standardOffering }, oneShotProgram: 3 }), {
    annual: P(1),
    standardAnnual: P(2),
    oneShot: P(3),
    upgradePrice: P(4),
    monthly: P(5),
  });
});
test("standardAnnual: the current annual when the current is not launch and there is no standard", () => {
  assert.equal(pricesFor({ snapshot: { current: standardOffering, standard: null }, oneShotProgram: null }).standardAnnual, P(2));
  assert.equal(pricesFor({ snapshot: { current: launchCurrent, standard: null }, oneShotProgram: null }).standardAnnual, undefined);
});
test("a missing package leaves its key absent; a null snapshot is empty", () => {
  const p = pricesFor({ snapshot: { current: standardOffering, standard: null }, oneShotProgram: 7 });
  assert.equal("oneShot" in p, false);
  assert.equal("upgradePrice" in p, false);
  assert.deepEqual(pricesFor({ snapshot: null, oneShotProgram: 1 }), {});
});
test("fillPrice fills every token", () => {
  assert.equal(fillPrice("{annual} / year, then {standardAnnual}", { annual: "A", standardAnnual: "S" }), "A / year, then S");
});
test("fillPrice: one token missing gives null", () => {
  assert.equal(fillPrice("Increases to {standardAnnual}.", { annual: "A" }), null);
});
test("fillPrice: {n} from vars; an unknown name is unfilled", () => {
  assert.equal(fillPrice("Stage {n} of 4", {}, { n: 2 }), "Stage 2 of 4");
  assert.equal(fillPrice("Stage {m} of 4", {}, { n: 2 }), null);
});
test("fillPrice: a token that is both a var and a price takes the price", () => {
  assert.equal(fillPrice("{annual}", { annual: "A" }, { annual: "V" }), "A");
});
test("a template that carries a written price is never filled", () => {
  assert.equal(fillPrice("Only 34.99 USD a year", { annual: "A" }), null);
  assert.equal(fillPrice("{annual} / year, was $49", { annual: "A" }), null);
  assert.equal(figureParts("{annual} / year, was 49 EUR", { annual: "A" }), null);
});
test("figureParts splits around the price", () => {
  assert.deepEqual(figureParts("{annual} / year", { annual: "A" }), [
    { text: "A", figure: true },
    { text: " / year", figure: false },
  ]);
  assert.deepEqual(figureParts("{upgradePrice} today", { upgradePrice: "U" }), [
    { text: "U", figure: true },
    { text: " today", figure: false },
  ]);
  assert.equal(figureParts("{annual} / year", {}), null);
  assert.equal(figureParts("{n} a year", { annual: "A" }), null);
});
test("hard prices", () => {
  for (const t of ["€34,99", "34,99 €", "$35", "US$ 4", "CHF 12", "£3", "35 USD", "34.99EUR", "R$ 20", "USD35", "A$5"])
    assert.equal(hasHardPrice(t), true, t);
  for (const t of ["{annual} / year", "Stage 2 of 4", "5 actions", "Increases to {standardAnnual}", "`${n}`", "P1Y", "3 USDA"])
    assert.equal(hasHardPrice(t), false, t);
});

test("writtenPriceIn: a price written outside the {token} slots", () => {
  for (const t of ["€34.99 / year", "Then $4 a month", "{annual}, was 49 EUR", "Only GBP 3 today", "{monthly} / month (£2)"])
    assert.equal(writtenPriceIn(t), true, t);
  for (const t of ["{annual} / year", "{monthly} / month", "Upgrade for {upgradePrice} today", "Stage {n} of 4", "{count} / {limit}", "${n}"])
    assert.equal(writtenPriceIn(t), false, t);
});
test("writtenPriceIn: a slot never joins the text around it into a figure", () => {
  assert.equal(writtenPriceIn("€{n}"), false);
  assert.equal(writtenPriceIn("{n}USD"), false);
  assert.equal(writtenPriceIn("€ {n}"), false);
});
test("fillPrice and figureParts refuse a template with a written price", () => {
  assert.equal(fillPrice("{annual} / year, was €49", { annual: "A" }), null);
  assert.equal(figureParts("{annual} / year, was €49", { annual: "A" }), null);
});
test("every paywall fallback line is free of written prices", () => {
  assert.deepEqual(stringsOf(COPY_FALLBACK.paywall, "paywall").filter(([, s]) => writtenPriceIn(s)), []);
});

/** check:content's rule B6 over a paywallPage document, by the failures it reports. */
const b6 = (paywallPage) => {
  const failed = [];
  const data = { copy: COPY_FALLBACK, singletons: { paywallPage }, programs: [], actions: [], sequences: [], sequencesByProgram: {},
    onboarding: null, config: null, everything: [], normalised: {} };
  checkContent(data, (ok, message) => {
    if (!ok && message.startsWith("B6")) failed.push(message);
  });
  return failed;
};
test("check:content B6 fails on a written price in any paywall string, and only there", () => {
  const doc = {
    _id: "paywallPage",
    body: { annualPrice: "€34.99 / year", oneShot: "Or just finish this program: {oneShot}", bullets: ["All 8 programs", "Only USD 4"] },
    variants: { launch: { priceNote: "Increases to {standardAnnual} after launch." }, upgrade: { priceNote: "Then 49,99 € a year." } },
  };
  const failed = b6(doc);
  assert.equal(failed.length, 3, failed.join("\n"));
  for (const path of ["paywallPage.body.annualPrice", "paywallPage.body.bullets[1]", "paywallPage.variants.upgrade.priceNote"])
    assert.ok(failed.some((m) => m.includes(path)), path);
});
test("check:content B6 passes the fallbacks' paywall copy, tokens and all", () => {
  assert.deepEqual(b6({ _id: "paywallPage", ...COPY_FALLBACK.paywall }), []);
});

// The architecture's rule: no digit follows a currency sign in copy or fallbacks. `utils/paywall/fake-store.ts` is
// the one place prices are written, as a stand-in store, and is outside this scan by its path.
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? filesUnder(p) : [p];
  });
}
test("no written price under src/constants and src/components/paywall", () => {
  const files = [...filesUnder(join(SRC, "constants")), ...filesUnder(join(SRC, "components", "paywall"))];
  assert.ok(files.length > 0);
  const hits = files.flatMap((f) =>
    readFileSync(f, "utf8")
      .split("\n")
      .map((line, i) => [line, i + 1])
      .filter(([line]) => hasHardPrice(line))
      .map(([line, n]) => `${relative(SRC, f)}:${n}: ${line.trim()}`),
  );
  assert.deepEqual(hits, []);
});
