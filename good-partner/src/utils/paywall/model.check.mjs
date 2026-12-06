// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/paywall/model.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { CAPTION_SEPARATOR, lockedStage, packageIdOf, paywallModel } from "./model.ts";

const C = COPY_FALLBACK.paywall;
const V = C.variants;
const B = C.body;
const fill = (tpl, vals) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(vals[k]));

// Stand-in price strings, one per token.
const PRICES = { annual: "PA", standardAnnual: "PS", oneShot: "PO", upgradePrice: "PU", monthly: "PM" };
const NEXT_PRICES = { ...PRICES, oneShot: "PN" };
const offer = (o = {}) => ({ status: "ready", launch: true, headline: null, has: { monthly: false, upgrade: false }, ...o });
const NEXT = { programId: 5, name: "Next program", reason: "Because it fits." };

const model = (o = {}) =>
  paywallModel({
    variant: "launch",
    copy: C,
    offer: offer(),
    pricesFinished: PRICES,
    pricesNext: NEXT_PRICES,
    programId: 2,
    programName: "This program",
    done: 5,
    holdsOneShot: false,
    held: [],
    next: null,
    ...o,
  });

/** Every string in the model, at any depth. */
const strings = (v) =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
const noBrace = (m) => assert.deepEqual(strings(m).filter((s) => s.includes("{")), []);

test("lockedStage clamps ceil((done + 1) / 5) to 2..4", () => {
  assert.deepEqual([0, 1, 4, 5, 9, 10, 12, 15, 19, 20].map(lockedStage), [2, 2, 2, 2, 2, 3, 3, 4, 4, 4]);
});

test("packageIdOf", () => {
  assert.equal(packageIdOf({ kind: "annual" }), "$rc_annual");
  assert.equal(packageIdOf({ kind: "monthly" }), "$rc_monthly");
  assert.equal(packageIdOf({ kind: "upgrade" }), "upgrade");
  assert.equal(packageIdOf({ kind: "oneShot", programId: 4 }), "program_4");
});

test("soft: its headline, no subhead, the soft chip line with the run's pips (the lab's frame 96), dismiss, main annual", () => {
  const m = model({ variant: "soft", done: 1 });
  assert.equal(m.head.headline, V.soft.headline);
  assert.equal(m.head.subhead, null);
  assert.deepEqual(m.about, { kind: "chip", name: "This program", line: B.programChipSoft, stage: 2 });
  assert.equal(m.dismiss, V.soft.dismiss);
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  noBrace(m);
});

test("launch takes the offering's headline; standard without one takes the copy's; return and upgrade ignore it", () => {
  assert.equal(model({ offer: offer({ headline: "Meta headline" }) }).head.headline, "Meta headline");
  assert.equal(model({ variant: "standard", offer: offer({ launch: false }) }).head.headline, V.standard.headline);
  assert.equal(model({ variant: "standard", offer: offer({ launch: false, headline: "M" }) }).head.headline, "M");
  assert.equal(model({ variant: "return", offer: offer({ headline: "M" }) }).head.headline, V.return.headline);
  assert.equal(model({ variant: "upgrade", offer: offer({ headline: "M" }) }).head.headline, V.upgrade.headline);
});

test("launch: the launch badge, the price note with {standardAnnual}, the chip with stage pips", () => {
  const m = model();
  assert.equal(m.head.subhead, V.launch.subhead);
  assert.equal(m.plan.badge, V.launch.badge);
  assert.equal(m.plan.note, fill(V.launch.priceNote, PRICES));
  assert.equal(m.plan.price.find((p) => p.figure).text, "PA");
  assert.deepEqual(m.about, { kind: "chip", name: "This program", line: fill(B.programChip, { n: 2 }), stage: 2 });
  assert.deepEqual(m.plan.bullets, B.bullets);
  assert.equal(m.caption, [fill(B.annualPrice, PRICES), ...B.reassurance].join(CAPTION_SEPARATOR));
  noBrace(m);
});

test("launch without standardAnnual: no note, the card still shows", () => {
  const { standardAnnual: _, ...rest } = PRICES;
  const m = model({ pricesFinished: rest });
  assert.equal(m.plan.note, null);
  assert.ok(m.plan.price);
  noBrace(m);
});

test("standard: the popular badge and the standard note", () => {
  const m = model({ variant: "standard", offer: offer({ launch: false }) });
  assert.equal(m.plan.badge, B.popularBadge);
  assert.equal(m.plan.note, V.standard.priceNote);
  noBrace(m);
});

test("return at done 5 says stage 2, at done 12 stage 3, and shows the baseline; the plan follows the active price", () => {
  const five = model({ variant: "return", done: 5 });
  assert.equal(five.head.line, fill(V.return.line, { n: 2 }));
  assert.deepEqual(five.about, { kind: "baseline", eyebrow: "This program", title: V.return.baselineTitle, body: V.return.baselineBody });
  assert.equal(five.plan.badge, V.launch.badge);
  assert.equal(five.plan.note, fill(V.launch.priceNote, PRICES));
  const twelve = model({ variant: "return", done: 12, offer: offer({ launch: false }) });
  assert.equal(twelve.head.line, fill(V.return.line, { n: 3 }));
  assert.equal(twelve.plan.badge, B.popularBadge);
  assert.equal(twelve.plan.note, V.standard.priceNote);
  noBrace(five);
  noBrace(twelve);
});

const upgradeOffer = offer({ launch: false, has: { monthly: false, upgrade: true } });

test("upgrade with credit: maths box, upgrade price and note, first bullet replaced, main buys upgrade, no annual in the caption", () => {
  const m = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, next: NEXT });
  assert.equal(m.mathsBox, fill(V.upgrade.mathsBox, PRICES));
  assert.equal(m.plan.price.find((p) => p.figure).text, "PU");
  assert.equal(m.plan.note, fill(V.upgrade.priceNote, PRICES));
  assert.equal(m.plan.badge, B.popularBadge);
  assert.deepEqual(m.plan.bullets, [V.upgrade.firstBullet, ...B.bullets.slice(1)]);
  assert.deepEqual(m.main, { label: fill(V.upgrade.cta, PRICES), target: { kind: "upgrade" } });
  assert.equal(m.caption, B.reassurance.join(CAPTION_SEPARATOR) || null);
  noBrace(m);
});

test("upgrade: the maths box takes the finished program's price, the one-shot line the recommended one's", () => {
  const m = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, next: NEXT });
  assert.ok(m.mathsBox.includes("PO"));
  assert.ok(!m.mathsBox.includes("PN"));
  assert.equal(m.oneShot.label, fill(V.upgrade.oneShot, NEXT_PRICES));
  assert.ok(m.oneShot.label.includes("PN"));
  assert.deepEqual(m.oneShot.target, { kind: "oneShot", programId: 5 });
  assert.equal(m.oneShot.note, null);
  assert.deepEqual(m.about, { kind: "chip", name: NEXT.name, line: NEXT.reason, stage: null });
});

test("upgrade with no credit package: no maths box, the annual card, first bullet still replaced, main annual", () => {
  const m = model({ variant: "upgrade", done: 20, offer: offer({ launch: false }), holdsOneShot: true, next: NEXT });
  assert.equal(m.mathsBox, null);
  assert.equal(m.plan.price.find((p) => p.figure).text, "PA");
  assert.deepEqual(m.plan.bullets, [V.upgrade.firstBullet, ...B.bullets.slice(1)]);
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  assert.ok(m.caption.includes("PA"));
  noBrace(m);
});

test("upgrade for a lapsed subscriber (holds nothing) reads as no credit", () => {
  const m = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: false, next: NEXT });
  assert.equal(m.mathsBox, null);
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  noBrace(m);
});

test("upgrade with no recommendation: no chip, no one-shot line", () => {
  const m = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, next: null });
  assert.equal(m.about, null);
  assert.equal(m.oneShot, null);
});

test("the one-shot line follows its package; outside upgrade it buys the run's program", () => {
  const m = model();
  assert.deepEqual(m.oneShot, { label: fill(B.oneShot, PRICES), note: B.oneShotNote, target: { kind: "oneShot", programId: 2 } });
  const { oneShot: _, ...noOneShot } = PRICES;
  assert.equal(model({ pricesFinished: noOneShot }).oneShot, null);
  assert.equal(model({ variant: "upgrade", offer: upgradeOffer, next: NEXT, pricesNext: noOneShot }).oneShot, null);
});

test("quotes on with a non-empty list, off with an empty one", () => {
  assert.deepEqual(model().quotes, []);
  const quotes = [{ quote: "Q", attribution: "A" }];
  const m = model({ copy: { ...C, body: { ...B, quotes } } });
  assert.deepEqual(m.quotes, quotes);
});

test("other options on with a monthly package, never on upgrade", () => {
  const monthly = { monthly: true, upgrade: false };
  assert.equal(model().otherOptions, null);
  assert.deepEqual(model({ offer: offer({ has: monthly }) }).otherOptions, { title: B.otherOptions, price: "PM / month", cta: B.cta });
  assert.equal(model({ variant: "upgrade", offer: offer({ has: monthly }), next: NEXT }).otherOptions, null);
});

test("none: head and about kept; plan, one-shot, quotes, other options, main and caption off", () => {
  const quotes = [{ quote: "Q", attribution: "A" }];
  const m = model({
    offer: offer({ status: "none", launch: false, has: { monthly: true, upgrade: true } }),
    copy: { ...C, body: { ...B, quotes } },
  });
  assert.equal(m.status, "none");
  assert.equal(m.head.headline, V.launch.headline);
  assert.ok(m.about);
  assert.equal(m.plan, null);
  assert.equal(m.oneShot, null);
  assert.deepEqual(m.quotes, []);
  assert.equal(m.otherOptions, null);
  assert.equal(m.main, null);
  assert.equal(m.caption, null);
  assert.equal(m.mathsBox, null);
});

test("loading: the plan without price, note or badge, no one-shot, main set", () => {
  const m = model({ offer: offer({ status: "loading", launch: false }), pricesFinished: {}, pricesNext: {} });
  assert.equal(m.plan.price, null);
  assert.equal(m.plan.note, null);
  // Which badge is the offering's (launch or standard): none until it is known, so it never swaps (review M2).
  assert.equal(m.plan.badge, "");
  assert.equal(model({ offer: offer({ status: "loading" }), pricesFinished: {}, pricesNext: {} }).plan.badge, "");
  assert.equal(m.oneShot, null);
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  assert.equal(m.caption, null);
});

test("no field of any variant holds an unfilled token", () => {
  for (const variant of ["soft", "launch", "standard", "return", "upgrade"])
    for (const o of [offer(), offer({ launch: false }), upgradeOffer, offer({ status: "none" })])
      noBrace(model({ variant, offer: o, holdsOneShot: true, next: NEXT }));
});

// Fix round 1, finding 1: a buy control exists only when the price it charges and its own label are on screen.
const withVariant = (key, patch) => ({ ...C, variants: { ...V, [key]: { ...V[key], ...patch } } });
const withBody = (patch) => ({ ...C, body: { ...B, ...patch } });
const creditCase = (copy) => model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, next: NEXT, copy });

test("an upgrade CTA that cannot fill drops the whole credit form, not just the button", () => {
  const m = creditCase(withVariant("upgrade", { cta: "Upgrade for {price} today" }));
  assert.equal(m.mathsBox, null);
  assert.equal(m.plan.price.find((p) => p.figure).text, "PA");
  assert.equal(m.plan.note, V.standard.priceNote);
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  assert.ok(m.caption.includes("PA"));
});
test("an empty upgrade CTA is not a button: the annual form sells", () => {
  const m = creditCase(withVariant("upgrade", { cta: "  " }));
  assert.deepEqual(m.main, { label: B.cta, target: { kind: "annual" } });
  assert.equal(m.plan.price.find((p) => p.figure).text, "PA");
});
test("an upgrade price with no upgrade figure drops the credit form", () => {
  const m = creditCase(withVariant("upgrade", { price: "Today only" }));
  assert.deepEqual(m.main.target, { kind: "annual" });
  assert.equal(m.mathsBox, null);
});
test("an annual price that cannot fill sells nothing: the no-offering way through", () => {
  for (const annualPrice of ["{anual} / year", "Per year", "Only 34.99 USD a year"]) {
    const m = model({ copy: withBody({ annualPrice }) });
    assert.equal(m.status, "none", annualPrice);
    assert.equal(m.main, null);
    assert.equal(m.plan, null);
    assert.equal(m.oneShot, null);
    assert.equal(m.otherOptions, null);
  }
});
test("an empty main CTA sells nothing", () => {
  const m = model({ copy: withBody({ cta: "" }) });
  assert.equal(m.status, "none");
  assert.equal(m.main, null);
});
test("the monthly sheet is offered only with its price on screen", () => {
  const monthly = offer({ has: { monthly: true, upgrade: false } });
  assert.equal(model({ offer: monthly, copy: withBody({ monthlyPrice: "Monthly" }) }).otherOptions, null);
  assert.equal(model({ offer: monthly, copy: withBody({ monthlyPrice: "{monthy} / month" }) }).otherOptions, null);
  const { monthly: _, ...noMonthly } = PRICES;
  assert.equal(model({ offer: monthly, pricesFinished: noMonthly }).otherOptions, null);
});
test("a one-shot line with no price in its template is not offered", () => {
  assert.equal(model({ copy: withBody({ oneShot: "Or just finish this program" }) }).oneShot, null);
});

// Finding 3: no one-shot for a program already held.
test("the upgrade's one-shot is not offered for a recommended program already held", () => {
  const m = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, held: [2, 5], next: NEXT });
  assert.equal(m.oneShot, null);
  const n = model({ variant: "upgrade", done: 20, offer: upgradeOffer, holdsOneShot: true, held: [2], next: NEXT });
  assert.deepEqual(n.oneShot.target, { kind: "oneShot", programId: 5 });
  assert.equal(model({ held: [2] }).oneShot, null);
});

// Review 13, re-review N1: a `none` the copy causes is not store trouble, and a Retry cannot mend it.
test("none says why: the store has nothing, or the copy cannot be drawn", () => {
  assert.equal(model().noneReason, null);
  assert.equal(model({ offer: offer({ status: "loading" }), pricesFinished: {}, pricesNext: {} }).noneReason, null);
  // The store answered with no offering.
  assert.equal(model({ offer: offer({ status: "none" }) }).noneReason, "store");
  // The offering is there but carries no annual price: the store's, and a refetch may bring it.
  const { annual: _, ...noAnnual } = PRICES;
  const m = model({ pricesFinished: noAnnual });
  assert.equal(m.status, "none");
  assert.equal(m.noneReason, "store");
  // A healthy offering the copy cannot draw: a typo'd token, no token, an empty button.
  for (const body of [{ annualPrice: "{anual} / year" }, { annualPrice: "Per year" }, { cta: "" }, { cta: "  " }]) {
    const c = model({ copy: withBody(body) });
    assert.equal(c.status, "none", JSON.stringify(body));
    assert.equal(c.noneReason, "copy", JSON.stringify(body));
  }
  // The credit form failing on its copy falls back to annual and sells: not none.
  assert.equal(creditCase(withVariant("upgrade", { cta: "" })).noneReason, null);
});

test("noOfferingFoot: only the soft offer says the user can keep going; a locked user's card has the title only and Close (the walk, D4)", async () => {
  const { noOfferingFoot } = await import("./model.ts");
  assert.deepEqual(noOfferingFoot("soft"), { body: true, close: "continue" });
  for (const v of ["launch", "standard", "return", "upgrade"]) assert.deepEqual(noOfferingFoot(v), { body: false, close: "close" });
});
