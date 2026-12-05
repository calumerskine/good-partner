// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/store-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { entitlementsOf, storeOfferFromQuery, storeOfferOf } from "./store-rules.ts";

const info = (active, purchased = [], managementURL = null) => ({
  entitlements: { active: Object.fromEntries(active.map((k) => [k, {}])) },
  allPurchasedProductIdentifiers: purchased,
  managementURL,
});

test("entitlements: premium alone", () => {
  assert.deepEqual(entitlementsOf(info(["premium"], ["annual"], "https://m"), "premium"), {
    loading: false,
    premium: true,
    programs: [],
    everPurchased: true,
    managementUrl: "https://m",
  });
});
test("entitlements: program_3 and program_1 give [1, 3]; program_9 and program_x are ignored", () => {
  assert.deepEqual(entitlementsOf(info(["program_3", "program_1", "program_9", "program_x"], ["p3"]), "premium").programs, [1, 3]);
});
test("entitlements: nothing active with one past purchase is the lapsed shape", () => {
  const e = entitlementsOf(info([], ["annual"]), "premium");
  assert.deepEqual([e.premium, e.programs, e.everPurchased], [false, [], true]);
  assert.equal(entitlementsOf(info([]), "premium").everPurchased, false);
});
test("entitlements: the premium id comes from the caller", () => {
  assert.equal(entitlementsOf(info(["pro"]), "pro").premium, true);
  assert.equal(entitlementsOf(info(["premium"]), "pro").premium, false);
});

const annual = [{ identifier: "$rc_annual" }];
const offering = (identifier, metadata, availablePackages = annual) => ({ current: { identifier, metadata, availablePackages } });

test("offer: null, no current and no annual package are none", () => {
  assert.equal(storeOfferOf(null).status, "none");
  assert.equal(storeOfferOf({ current: null }).status, "none");
  const noAnnual = storeOfferOf(offering("launch", { pricing: "launch" }, [{ identifier: "$rc_monthly" }]));
  assert.deepEqual(noAnnual, { status: "none", launch: false, launchEnds: null, headline: null, offeringId: null });
});
test("offer: pricing launch is launch; ready with the identifier", () => {
  assert.deepEqual(storeOfferOf(offering("default", { pricing: "launch", launchEnds: "2027-01-31", headline: " Half price " })), {
    status: "ready",
    launch: true,
    launchEnds: "2027-01-31",
    headline: "Half price",
    offeringId: "default",
  });
});
test("offer: pricing standard on an offering named launch is not launch", () => {
  assert.equal(storeOfferOf(offering("launch", { pricing: "standard" })).launch, false);
});
test("offer: no pricing on an offering named launch is launch; on any other name it is not", () => {
  assert.equal(storeOfferOf(offering("launch", {})).launch, true);
  assert.equal(storeOfferOf(offering("launch", undefined)).launch, true);
  assert.equal(storeOfferOf(offering("default", {})).launch, false);
});
test("offer: launchEnds of 'soon' and of 2026-02-30 are null; a headline of spaces is null", () => {
  assert.equal(storeOfferOf(offering("x", { launchEnds: "soon" })).launchEnds, null);
  assert.equal(storeOfferOf(offering("x", { launchEnds: "2026-02-30" })).launchEnds, null);
  assert.equal(storeOfferOf(offering("x", { headline: "   " })).headline, null);
});

test("offer from the query: cached offerings are read even after a failed refetch", () => {
  const data = offering("launch", { pricing: "launch" });
  assert.deepEqual(storeOfferFromQuery({ configured: true, data, failed: true }), storeOfferOf(data));
  assert.equal(storeOfferFromQuery({ configured: true, data, failed: true }).status, "ready");
});
test("offer from the query: no key is none; no data is loading, or none after a failure", () => {
  assert.equal(storeOfferFromQuery({ configured: false, data: offering("launch", {}), failed: false }).status, "none");
  assert.equal(storeOfferFromQuery({ configured: true, data: undefined, failed: false }).status, "loading");
  assert.equal(storeOfferFromQuery({ configured: true, data: undefined, failed: true }).status, "none");
  assert.equal(storeOfferFromQuery({ configured: true, data: null, failed: false }).status, "none");
});
