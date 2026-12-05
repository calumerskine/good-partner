// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/soft-offer.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { softOfferWait } from "../loop/paywall.ts";
import { softOfferArmed } from "./soft-offer.ts";

const FREE = { loading: false, premium: false, programs: [], everPurchased: false };
const DONE_1 = { kind: "done", slot: 1, canOneMore: true, opensPaywall: false, nextSlot: 2, final: false };
const ARMED = {
  view: DONE_1,
  ready: true,
  seenAt: null,
  entitlements: FREE,
  region: "today",
  full: null,
  appActive: true,
  store: "ready",
};

test("action 1's Done, free, unseen, on Today, nothing over it, active, store ready: armed", () => {
  assert.equal(softOfferArmed(ARMED), true);
});

const DISARMING = {
  "done at slot 2": { view: { ...DONE_1, slot: 2, nextSlot: 3 } },
  "a card at slot 1": { view: { kind: "card", slot: 1 } },
  "final true": { view: { ...DONE_1, final: true, nextSlot: null } },
  "seen already": { seenAt: "2026-12-01T19:40:00.000Z" },
  "entitlements loading": { entitlements: { ...FREE, loading: true } },
  premium: { entitlements: { ...FREE, premium: true, everPurchased: true } },
  "holds a program": { entitlements: { ...FREE, programs: [2], everPurchased: true } },
  "region profile": { region: "profile" },
  "a full screen up": { full: { screen: "letterWrite" } },
  "app in the background": { appActive: false },
  "store none": { store: "none" },
  "store loading": { store: "loading" },
  "loop not ready": { ready: false },
};
for (const [name, patch] of Object.entries(DISARMING))
  test(`disarmed: ${name}`, () => {
    assert.equal(softOfferArmed({ ...ARMED, ...patch }), false);
  });

test("the wait is F2's: 4000 ms when the CMS holds no number, else its seconds", () => {
  assert.equal(softOfferWait(undefined), 4000);
  assert.equal(softOfferWait(4), 4000);
  assert.equal(softOfferWait(6), 6000);
});
