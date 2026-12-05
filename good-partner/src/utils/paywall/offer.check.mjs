// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/offer.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { headlineOf, isLaunch, launchEndsOf, PACKAGE, programPackageId, readOffering, snapshotOf } from "./offer.ts";

const pkg = (id) => ({ id, productId: `p_${id}`, priceString: "x" });
const offering = (identifier, metadata = {}, ids = [PACKAGE.annual]) => ({ identifier, metadata, packages: ids.map(pkg) });
const snap = (current, standard = null) => ({ current, standard });

test("a null snapshot is none and not launch", () => {
  const r = readOffering(null);
  assert.equal(r.status, "none");
  assert.equal(r.launch, false);
  assert.equal(r.offeringId, null);
  assert.deepEqual(r.has, { annual: false, monthly: false, upgrade: false });
});
test("no current offering is none", () => {
  assert.equal(readOffering(snap(null)).status, "none");
});
test("a current offering without $rc_annual is none, and not launch", () => {
  const r = readOffering(snap(offering("launch", {}, [PACKAGE.monthly, "program_2"])));
  assert.equal(r.status, "none");
  assert.equal(r.launch, false);
});
test("identifier launch with no pricing is launch", () => {
  const r = readOffering(snap(offering("launch")));
  assert.equal(r.status, "ready");
  assert.equal(r.launch, true);
  assert.equal(r.offeringId, "launch");
});
test("standard and default are not launch", () => {
  assert.equal(readOffering(snap(offering("standard"))).launch, false);
  assert.equal(readOffering(snap(offering("default"))).launch, false);
});
test("pricing: launch on launch_b is launch; pricing: standard on launch is not", () => {
  assert.equal(readOffering(snap(offering("launch_b", { pricing: "launch" }))).launch, true);
  assert.equal(readOffering(snap(offering("launch", { pricing: "standard" }))).launch, false);
  assert.equal(isLaunch(offering("launch_b", { pricing: "launch" })), true);
  assert.equal(isLaunch(offering("launch", { pricing: "standard" })), false);
  assert.equal(isLaunch(offering("launch")), true);
});
test("launchEnds keeps a real date and drops everything else", () => {
  assert.equal(launchEndsOf({ launchEnds: "2026-12-20" }), "2026-12-20");
  for (const bad of ["2026-02-30", "20/12/2026", 20261220, null]) assert.equal(launchEndsOf({ launchEnds: bad }), null, String(bad));
  assert.equal(launchEndsOf({}), null);
  assert.equal(readOffering(snap(offering("launch", { launchEnds: "2026-12-20" }))).launchEnds, "2026-12-20");
});
test("headline: blank, a number and missing are null; one with spaces is trimmed", () => {
  assert.equal(headlineOf({ headline: "  " }), null);
  assert.equal(headlineOf({ headline: 42 }), null);
  assert.equal(headlineOf({}), null);
  assert.equal(headlineOf({ headline: " Stage 2 " }), "Stage 2");
  assert.equal(readOffering(snap(offering("launch", { headline: " Stage 2 " }))).headline, "Stage 2");
});
test("has.monthly and has.upgrade follow the package ids", () => {
  assert.deepEqual(readOffering(snap(offering("standard"))).has, { annual: true, monthly: false, upgrade: false });
  assert.deepEqual(readOffering(snap(offering("standard", {}, [PACKAGE.annual, PACKAGE.monthly]))).has, {
    annual: true,
    monthly: true,
    upgrade: false,
  });
  assert.deepEqual(readOffering(snap(offering("standard", {}, [PACKAGE.annual, PACKAGE.upgrade]))).has, {
    annual: true,
    monthly: false,
    upgrade: true,
  });
});
test("program package ids", () => {
  assert.equal(programPackageId(3), "program_3");
});
test("snapshotOf maps the SDK's offerings: current, all.standard, each package's product and price string", () => {
  const sdk = {
    current: {
      identifier: "launch",
      metadata: { pricing: "launch" },
      availablePackages: [{ identifier: "$rc_annual", product: { identifier: "gp_annual_launch", priceString: "A" } }],
    },
    all: { standard: { identifier: "standard", metadata: {}, availablePackages: [] } },
  };
  assert.deepEqual(snapshotOf(sdk), {
    current: {
      identifier: "launch",
      metadata: { pricing: "launch" },
      packages: [{ id: "$rc_annual", productId: "gp_annual_launch", priceString: "A" }],
    },
    standard: { identifier: "standard", metadata: {}, packages: [] },
  });
  assert.equal(snapshotOf(null), null);
  assert.equal(snapshotOf({ current: null, all: {} }).standard, null);
});
