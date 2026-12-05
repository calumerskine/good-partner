// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/paywall.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPurchase, LETTER_MAX, letterLimit, letterOk, paywallBlocks, paywallVariant, SOFT_OFFER_WAIT, softOfferDue, softOfferWait, softOfferWindow } from "./paywall.ts";
import { card, done, ent } from "./fixtures.mjs";

test("round 3: one tap moves on, the beat of Did it, and the soft offer's wait · paywall", () => {
  // The soft offer waits 4 s (round 4: "halfway" from round 3's 8 s), and only on action 1's Done card: not on a later
  // one, not on the last, not on a card. The CMS's seconds win; anything unusable falls back to 4 s.
  assert.equal(SOFT_OFFER_WAIT, 4000);
  assert.equal(softOfferWait(4), 4000);
  assert.equal(softOfferWait(6), 6000);
  assert.equal(softOfferWait(2.5), 2500);
  for (const bad of [undefined, null, 0, -3, NaN, Infinity, "4"]) assert.equal(softOfferWait(bad), 4000);
  assert.equal(softOfferWindow({ view: done(1, { canOneMore: true }) }), true);
  assert.equal(softOfferWindow({ view: done(2) }), false);
  assert.equal(softOfferWindow({ view: card(2, "waiting") }), false);
  assert.equal(softOfferWindow({ view: done(1, { final: true }) }), false);
});

test("soft offer wait: whole and fractional seconds round to whole ms", () => {
  assert.equal(softOfferWait(0.0015), 2);
  assert.equal(softOfferWait(1.2344), 1234);
});

test("paywall: which variant a showing is", () => {
  const v = (o) => paywallVariant({ launch: true, key: "2026-12-06", firstSeenOn: null, ...o });
  assert.equal(v({ trigger: "soft" }), "soft");
  assert.equal(v({ trigger: "soft", firstSeenOn: "2026-12-01" }), "soft");
  assert.equal(v({ trigger: "gate" }), "launch");
  assert.equal(v({ trigger: "gate", launch: false }), "standard");
  // "Continue my program" reopens the current screen on the day the paywall was first shown, Return on any later day.
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-12-06" }), "launch");
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-12-05" }), "return");
  assert.equal(v({ trigger: "gate", firstSeenOn: "2026-09-01", launch: false }), "return"); // days to months later
  // A finished program and no subscription is the upgrade screen, whatever was seen before.
  assert.equal(v({ trigger: "finished", firstSeenOn: "2026-12-01" }), "upgrade");
});

test("paywall: the price is the active one, and a block shows only when its content exists", () => {
  const b = (o) => paywallBlocks({ variant: "launch", launch: true, ...o });
  assert.deepEqual(b({}), { pricing: "launch", mathsBox: false, baseline: false, dismiss: false, quotes: false, otherOptions: false });
  assert.equal(b({ variant: "standard", launch: false }).pricing, "standard");
  // The soft offer is screen 1 or 2 at the same price, with its own way out.
  assert.deepEqual([b({ variant: "soft" }).pricing, b({ variant: "soft", launch: false }).pricing, b({ variant: "soft" }).dismiss], ["launch", "standard", true]);
  // Return shows the active price, during launch too, and the saved baseline.
  assert.deepEqual([b({ variant: "return" }).pricing, b({ variant: "return" }).baseline], ["launch", true]);
  assert.equal(b({ quotes: [{ quote: "q", attribution: "a" }] }).quotes, true);
  assert.equal(b({ offering: { monthly: true } }).otherOptions, true);
  assert.equal(b({ variant: "upgrade", offering: { monthly: true } }).otherOptions, false); // screen 4 has no other options
  // The credit: only for a holder of the one-shot, and only once the store has the package.
  const up = (o) => paywallBlocks({ variant: "upgrade", launch: false, ...o });
  assert.deepEqual([up({ holdsOneShot: true, offering: { upgrade: true } }).pricing, up({ holdsOneShot: true, offering: { upgrade: true } }).mathsBox], ["upgrade", true]);
  assert.deepEqual([up({ holdsOneShot: true }).pricing, up({ holdsOneShot: true }).mathsBox], ["standard", false]);
  assert.deepEqual([up({ offering: { upgrade: true } }).pricing, up({ offering: { upgrade: true } }).mathsBox], ["standard", false]); // a lapsed subscriber
  assert.equal(up({ launch: true }).pricing, "launch");
});

test("paywall: the soft offer comes once, after action 1, to a user who has bought nothing", () => {
  const due = (o, e = {}) => softOfferDue({ slot: 1, shown: false, ...o, entitlements: ent(e) });
  assert.equal(due({}), true);
  assert.equal(due({ shown: true }), false);
  assert.equal(due({ slot: 2 }), false);
  assert.equal(due({}, { premium: true }), false);
  assert.equal(due({}, { programs: [2] }), false);
  assert.equal(due({}, { loading: true }), false); // never sell to someone who may already have paid
});

test("the sealed letter: once, after any purchase, and only something written can be sealed", () => {
  assert.equal(afterPurchase({ letterAsked: false }), "letter");
  assert.equal(afterPurchase({ letterAsked: true }), "today"); // a one-shot holder who upgrades later is not asked again
  assert.equal(letterOk("Because she still laughs at my jokes."), true);
  assert.equal(letterOk("   "), false);
  assert.equal(letterOk("x".repeat(160)), true);
  assert.equal(letterOk("x".repeat(161)), false);
  assert.equal(letterOk("x".repeat(41), 40), false);
  assert.equal(letterOk(null), false);
});

test("the sealed letter: the limit counts characters, not code units", () => {
  assert.equal(letterOk("😀".repeat(160)), true); // 320 UTF-16 units, 160 characters: the column takes it
  assert.equal(letterOk("😀".repeat(161)), false);
});

test("letterLimit: the CMS number between 40 and the column's 160, beside letterOk (moved from the ending's rules)", () => {
  assert.equal(LETTER_MAX, 160);
  assert.equal(letterLimit(undefined), 160);
  assert.equal(letterLimit(null), 160);
  assert.equal(letterLimit(NaN), 160);
  assert.equal(letterLimit(500), 160);
  assert.equal(letterLimit(120), 120);
  assert.equal(letterLimit(120.7), 120);
  assert.equal(letterLimit(10), 40);
  // The screen's gate and the hook's seal agree: a CMS 30 is a 40 limit for both.
  assert.equal(letterOk("x".repeat(35), letterLimit(30)), true);
  assert.equal(letterOk("x".repeat(41), letterLimit(30)), false);
});
