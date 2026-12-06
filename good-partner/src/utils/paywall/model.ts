// The paywall's view model (13 §4.2, §5): every block and line of one showing, from the variant, the CMS copy and
// the store. The component draws it and branches on nothing else. Pure. Checked by model.check.mjs.
import type { Copy } from "@/constants/copy";
import type { PaywallVariant } from "@/utils/loop/types";
import { paywallBlocks } from "../loop/paywall.ts";
import { PACKAGE, programPackageId } from "./offer.ts";
import { figureParts, fillPrice, type PriceToken, type Prices } from "./prices.ts";

/** What a buy control buys: a package in the current offering. */
export type BuyTarget = { kind: "annual" } | { kind: "monthly" } | { kind: "upgrade" } | { kind: "oneShot"; programId: number };

/** The package a target buys. */
export function packageIdOf(t: BuyTarget): string {
  switch (t.kind) {
    case "annual":
      return PACKAGE.annual;
    case "monthly":
      return PACKAGE.monthly;
    case "upgrade":
      return PACKAGE.upgrade;
    case "oneShot":
      return programPackageId(t.programId);
  }
}

/** Joins the caption's parts: the separator `paywallPage.body.reassurance`'s description names. */
export const CAPTION_SEPARATOR = " · ";

export type PaywallModel = {
  status: "loading" | "ready" | "none";
  /**
   * Why a showing is `none` (null otherwise). `store`: the store has nothing to sell (no offering, or no annual
   * price in it); a Retry may bring it. `copy`: the offering is there but its copy cannot be drawn (a template with
   * no price token, an empty button); a Retry refetches a healthy offering and changes nothing, so none is offered.
   */
  noneReason: "store" | "copy" | null;
  head: { headline: string; subhead: string | null; line: string | null };
  about:
    | { kind: "chip"; name: string; line: string; stage: number | null }
    | { kind: "baseline"; eyebrow: string; title: string; body: string }
    | null;
  mathsBox: string | null;
  plan: { badge: string; price: { text: string; figure: boolean }[] | null; note: string | null; bullets: string[] } | null;
  oneShot: { label: string; note: string | null; target: BuyTarget } | null;
  quotes: { quote: string; attribution: string }[];
  /** The other options sheet, when the monthly package can be sold with its price on screen. */
  otherOptions: { title: string; price: string; cta: string } | null;
  /** Null when status is `none`. */
  main: { label: string; target: BuyTarget } | null;
  caption: string | null;
  dismiss: string | null;
};

/**
 * The no-offering card and its link (the walk, D4). Only the soft offer leaves the user free to go on, so only it
 * says "You can keep going in the meantime" and closes with "Continue". Every other variant opens on a locked stage:
 * its card keeps the title alone, and its link is the plain "Close" (`chrome.closeCta`). The locked card's own line
 * ("Check your connection and try again.") is the product owner's to write.
 */
export function noOfferingFoot(variant: PaywallVariant): { body: boolean; close: "continue" | "close" } {
  return variant === "soft" ? { body: true, close: "continue" } : { body: false, close: "close" };
}

/** The store as the model reads it: `useStore()` fits. */
export type ModelOffer = {
  status: "loading" | "ready" | "none";
  launch: boolean;
  headline: string | null;
  has: { monthly: boolean; upgrade: boolean };
};

/** The stage the paywall is about: the first one not yet open, 2 to 4. */
export function lockedStage(done: number): 2 | 3 | 4 {
  return Math.min(4, Math.max(2, Math.ceil((done + 1) / 5))) as 2 | 3 | 4;
}

const text = (s: string | null | undefined): string | null => (s && s.trim() !== "" ? s : null);

/** The price a template charges must be on screen: it names the token, the store has it, and the line fills. */
const names = (tpl: string, token: PriceToken, prices: Prices) => tpl.includes(`{${token}}`) && prices[token] !== undefined;
const priced = (tpl: string, token: PriceToken, prices: Prices): string | null =>
  names(tpl, token, prices) ? text(fillPrice(tpl, prices)) : null;
const pricedFigure = (tpl: string, token: PriceToken, prices: Prices) =>
  names(tpl, token, prices) ? figureParts(tpl, prices) : null;

/**
 * One showing. `pricesFinished` fills the run in hand's tokens (`{oneShot}` is its program's package: the one-shot
 * line, and the upgrade's maths box); `pricesNext` fills the upgrade's one-shot line (`{oneShot}` is the recommended
 * program's package). A slot whose line cannot be filled is null, so no price is ever guessed.
 *
 * A buy control exists only when the price it charges and its own label are both on screen. The credit form is
 * taken only when its price and its button both fill; otherwise the annual form. When the annual form cannot be
 * drawn whole either (its price or its button), the showing sells nothing: it reads as `none`, the way through.
 * The monthly sheet and each one-shot line follow the same rule; a one-shot for a program already held is not
 * offered.
 */
export function paywallModel(i: {
  variant: PaywallVariant;
  copy: Copy["paywall"];
  offer: ModelOffer;
  pricesFinished: Prices;
  pricesNext: Prices;
  programId: number | null;
  programName: string | null;
  done: number;
  holdsOneShot: boolean;
  /** Every program held on its own (`entitlements.programs`). */
  held: number[];
  next: { programId: number; name: string; reason: string } | null;
}): PaywallModel {
  const { variant, copy, offer } = i;
  const B = copy.body;
  const V = copy.variants;
  const P = i.pricesFinished;
  const blocks = paywallBlocks({
    variant,
    launch: offer.launch,
    offering: { monthly: offer.has.monthly, upgrade: offer.has.upgrade },
    quotes: B.quotes,
    holdsOneShot: i.holdsOneShot,
  });
  const stage = lockedStage(i.done);

  // Which form sells, drawn whole or not at all.
  const creditPrice = pricedFigure(V.upgrade.price, "upgradePrice", P);
  const creditCta = text(fillPrice(V.upgrade.cta, P));
  const credit = offer.status === "ready" && blocks.pricing === "upgrade" && creditPrice !== null && creditCta !== null;
  const annualPrice = pricedFigure(B.annualPrice, "annual", P);
  const annualCta = text(B.cta);
  const sellable = credit || (annualPrice !== null && annualCta !== null);
  const status: PaywallModel["status"] = offer.status === "ready" && !sellable ? "none" : offer.status;
  const ready = status === "ready";
  const none = status === "none";
  const noneReason: PaywallModel["noneReason"] = !none
    ? null
    : offer.status === "none" || P.annual === undefined
      ? "store"
      : "copy";

  // 1. The header. The offering's headline replaces the copy's on launch and standard only.
  const pricingVariant = variant === "launch" || variant === "standard";
  const head = {
    headline: (pricingVariant ? offer.headline : null) ?? V[variant].headline,
    subhead: variant === "soft" ? null : text(V[variant].subhead),
    line: variant === "return" ? fillPrice(V.return.line, {}, { n: stage }) : null,
  };

  // 2. What it is about.
  let about: PaywallModel["about"] = null;
  if (variant === "return") {
    about = { kind: "baseline", eyebrow: i.programName ?? "", title: V.return.baselineTitle, body: V.return.baselineBody };
  } else if (variant === "upgrade") {
    about = i.next ? { kind: "chip", name: i.next.name, line: i.next.reason, stage: null } : null;
  } else if (i.programName !== null) {
    // One action into stage 1, "Stage 2 of 4 is ready" is not yet true: the soft offer has its own line. The pips
    // are drawn on every form with the chip's own program, as the lab's `programChipR1` draws them (frame 96).
    const line = variant === "soft" ? B.programChipSoft : fillPrice(B.programChip, {}, { n: stage });
    about = line === null ? null : { kind: "chip", name: i.programName, line, stage };
  }

  // 3. The upgrade's sum.
  const mathsBox = credit && blocks.mathsBox ? fillPrice(V.upgrade.mathsBox, P) : null;

  // 4. The plan card. The price and note are the active pricing's (launch or standard), never the shown variant's.
  const bullets = variant === "upgrade" ? [V.upgrade.firstBullet, ...B.bullets.slice(1)] : [...B.bullets];
  let plan: PaywallModel["plan"] = null;
  if (!none) {
    // No badge until the offering is known: which one it is (launch or standard) is the offering's.
    const badge = !ready
      ? ""
      : credit
        ? B.popularBadge
        : offer.launch
          ? (text(V.launch.badge) ?? B.popularBadge)
          : B.popularBadge;
    const noteTpl = credit ? V.upgrade.priceNote : offer.launch ? V.launch.priceNote : V.standard.priceNote;
    plan = {
      badge,
      price: ready ? (credit ? creditPrice : annualPrice) : null,
      note: ready && text(noteTpl) ? fillPrice(noteTpl, P) : null,
      bullets,
    };
  }

  // 5. The lesser offer: a program's one-shot, when its package exists and it is not already held.
  let oneShot: PaywallModel["oneShot"] = null;
  if (ready && variant === "upgrade" && i.next && !i.held.includes(i.next.programId)) {
    const label = priced(V.upgrade.oneShot, "oneShot", i.pricesNext);
    if (label !== null) oneShot = { label, note: null, target: { kind: "oneShot", programId: i.next.programId } };
  } else if (ready && variant !== "upgrade" && i.programId !== null && !i.held.includes(i.programId)) {
    const label = priced(B.oneShot, "oneShot", P);
    if (label !== null) oneShot = { label, note: text(B.oneShotNote), target: { kind: "oneShot", programId: i.programId } };
  }

  // 6, 7. The blocks that wait on a decision. The monthly sheet sells only with its price and button on screen.
  const quotes = ready && blocks.quotes ? B.quotes.map((q) => ({ quote: q.quote, attribution: q.attribution })) : [];
  const monthly = ready && blocks.otherOptions ? priced(B.monthlyPrice, "monthly", P) : null;
  const otherOptions =
    monthly !== null && annualCta !== null && text(B.otherOptions) !== null
      ? { title: B.otherOptions, price: monthly, cta: annualCta }
      : null;

  // The foot.
  let main: PaywallModel["main"] = null;
  if (credit && creditCta !== null) main = { label: creditCta, target: { kind: "upgrade" } };
  else if (!none && annualCta !== null) main = { label: annualCta, target: { kind: "annual" } };
  const captionParts = ready ? [credit ? null : fillPrice(B.annualPrice, P), ...B.reassurance] : [];
  const caption = captionParts.filter((p): p is string => !!text(p)).join(CAPTION_SEPARATOR) || null;

  return {
    status,
    noneReason,
    head,
    about,
    mathsBox,
    plan,
    oneShot,
    quotes,
    otherOptions,
    main,
    caption,
    dismiss: blocks.dismiss ? text(V.soft.dismiss) : null,
  };
}
