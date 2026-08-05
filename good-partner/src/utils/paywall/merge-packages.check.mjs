import assert from "node:assert/strict";
import { test } from "node:test";
import { mergePaywallPackages } from "./merge-packages.ts";

const pkg = (identifier, title, priceString) => ({
  identifier,
  product: { title, priceString },
});

const annual = pkg("$rc_annual", "Good Partner Annual", "£39.99");
const monthly = pkg("$rc_monthly", "Good Partner Monthly", "£4.99");

test("CMS copy is merged onto the matching RevenueCat package", () => {
  const [row] = mergePaywallPackages(
    [annual],
    [
      {
        rcPackageId: "$rc_annual",
        title: "Annual Pass",
        badge: "BEST VALUE",
        subtitle: "7-day free trial",
        features: ["Every program"],
      },
    ],
  );
  assert.equal(row.title, "Annual Pass");
  assert.equal(row.badge, "BEST VALUE");
  assert.equal(row.subtitle, "7-day free trial");
  assert.deepEqual(row.features, ["Every program"]);
});

test("the price is RevenueCat's, and the whole package is carried through", () => {
  const [row] = mergePaywallPackages(
    [annual],
    // A CMS author cannot smuggle a price in, whatever they type.
    [{ rcPackageId: "$rc_annual", title: "Annual Pass", subtitle: "$99/yr" }],
  );
  assert.equal(row.priceString, "£39.99");
  assert.equal(row.pkg, annual);
});

test("no CMS data falls back to the store product title", () => {
  for (const cms of [undefined, []]) {
    const rows = mergePaywallPackages([annual, monthly], cms);
    assert.deepEqual(
      rows.map((r) => [r.title, r.priceString]),
      [
        ["Good Partner Annual", "£39.99"],
        ["Good Partner Monthly", "£4.99"],
      ],
    );
    assert.deepEqual(rows[0].features, []);
  }
});

test("RevenueCat decides what exists: unsold copy is dropped, unauthored packages remain", () => {
  const rows = mergePaywallPackages(
    [monthly],
    [
      { rcPackageId: "$rc_lifetime", title: "Lifetime" },
      { rcPackageId: "$rc_weekly", title: "Weekly" },
    ],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].pkg, monthly);
  assert.equal(rows[0].title, "Good Partner Monthly");
});

test("authored order wins; unmatched packages keep RevenueCat's order behind them", () => {
  const weekly = pkg("$rc_weekly", "Weekly", "£1.99");
  const rows = mergePaywallPackages(
    [weekly, monthly, annual],
    [{ rcPackageId: "$rc_annual" }, { rcPackageId: "$rc_monthly" }],
  );
  assert.deepEqual(
    rows.map((r) => r.pkg.identifier),
    ["$rc_annual", "$rc_monthly", "$rc_weekly"],
  );
});
