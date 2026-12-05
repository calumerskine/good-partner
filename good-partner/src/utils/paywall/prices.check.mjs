// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/prices.check.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { figureParts, fillPrice, hasHardPrice, pricesFor } from "./prices.ts";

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
