// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/hooks/store-rules.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { entitlementsOf, purchaserNeedsLogIn, storeAccess, storeOfferFromQuery, storeOfferOf } from "./store-rules.ts";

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

// Final review M1, ledger ruling 31: open on an unread store only where a customer was ever cached on this device.
test("access source: no key is open, whatever else (development builds)", () => {
  for (const cachedEver of [true, false])
    for (const failed of [true, false])
      assert.equal(storeAccess({ keyed: false, info: false, failed, cachedEver }), "open");
});
test("access source: the store's own answer is read whenever there is one", () => {
  assert.equal(storeAccess({ keyed: true, info: true, failed: false, cachedEver: false }), "store");
  assert.equal(storeAccess({ keyed: true, info: true, failed: true, cachedEver: true }), "store");
});
test("access source: an unread store with a customer cached here stays open", () => {
  assert.equal(storeAccess({ keyed: true, info: false, failed: true, cachedEver: true }), "open");
});
test("access source: an unread store with no customer ever cached here is unread, not open", () => {
  assert.equal(storeAccess({ keyed: true, info: false, failed: true, cachedEver: false }), "unread");
});
test("access source: before the first answer it is loading", () => {
  assert.equal(storeAccess({ keyed: true, info: false, failed: false, cachedEver: true }), "loading");
  assert.equal(storeAccess({ keyed: true, info: false, failed: false, cachedEver: false }), "loading");
});

// Final review M4: a log-in that failed at launch leaves the SDK on an anonymous customer; a purchase must not.
test("purchaser: an anonymous or another user's store customer is logged in before a purchase", () => {
  assert.equal(purchaserNeedsLogIn({ userId: "u1", appUserId: "$RCAnonymousID:abc" }), true);
  assert.equal(purchaserNeedsLogIn({ userId: "u1", appUserId: "u0" }), true);
});
test("purchaser: the session's own customer, or no session, needs nothing", () => {
  assert.equal(purchaserNeedsLogIn({ userId: "u1", appUserId: "u1" }), false);
  assert.equal(purchaserNeedsLogIn({ userId: null, appUserId: "$RCAnonymousID:abc" }), false);
});

test("paidMarkOf: the device mark is per user, and set only by a customer who has ever paid (review 18 M5, ruling 31)", async () => {
  const { paidMarkOf, paidMarkKey } = await import("./store-rules.ts");
  assert.equal(paidMarkKey("u1"), "gp:customer-paid:u1");
  assert.notEqual(paidMarkKey("u1"), paidMarkKey("u2"));
  // A never-paying customer read on this device marks nothing.
  assert.equal(paidMarkOf("u1", { allPurchasedProductIdentifiers: [] }), null);
  assert.equal(paidMarkOf("u1", { allPurchasedProductIdentifiers: ["gp_annual"] }), "gp:customer-paid:u1");
  // A read with no user logged in to the store (its launch log-in failed) marks no user.
  assert.equal(paidMarkOf(null, { allPurchasedProductIdentifiers: ["gp_annual"] }), null);
});

test("paidMarkOf: the earlier build's device-wide flag carries over to the user held, only at a read that has a purchase (review 19 M5)", async () => {
  const { paidMarkOf } = await import("./store-rules.ts");
  const paid = { allPurchasedProductIdentifiers: ["gp_annual"] };
  const none = { allPurchasedProductIdentifiers: [] };
  // The launch log-in failed (no store user) with the old flag set: the read with a purchase marks the user held.
  assert.equal(paidMarkOf(null, paid, { oldFlag: true, heldUser: "u1", anonymous: true }), "gp:customer-paid:u1");
  // Never from the old flag alone: a read with no purchase, or no old flag, or no user held, marks nothing.
  assert.equal(paidMarkOf(null, none, { oldFlag: true, heldUser: "u1", anonymous: true }), null);
  assert.equal(paidMarkOf(null, paid, { oldFlag: false, heldUser: "u1", anonymous: true }), null);
  assert.equal(paidMarkOf(null, paid, { oldFlag: true, heldUser: null, anonymous: true }), null);
  // A log-in that went through names the user itself, as before.
  assert.equal(paidMarkOf("u2", paid, { oldFlag: true, heldUser: "u1", anonymous: true }), "gp:customer-paid:u2");
  // The store is still logged in as someone else (an earlier payer, the new user's log-in failed): their purchases are not this user's.
  assert.equal(paidMarkOf(null, paid, { oldFlag: true, heldUser: "u1", anonymous: false }), null);
});
