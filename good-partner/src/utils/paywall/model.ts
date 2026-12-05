// The paywall's view model (13 §4.2, §5): every block and line of one showing, from the variant, the CMS copy and
// the store. The component draws it and branches on nothing else. Pure. Checked by model.check.mjs.
import type { Copy } from "@/constants/copy";
import type { PaywallVariant } from "@/utils/loop/types";
import { paywallBlocks } from "../loop/paywall.ts";
import { PACKAGE, programPackageId } from "./offer.ts";
import { figureParts, fillPrice, type Prices } from "./prices.ts";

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
  head: { headline: string; subhead: string | null; line: string | null };
  about:
    | { kind: "chip"; name: string; line: string; stage: number | null }
    | { kind: "baseline"; eyebrow: string; title: string; body: string }
    | null;
  mathsBox: string | null;
  plan: { badge: string; price: { text: string; figure: boolean }[] | null; note: string | null; bullets: string[] } | null;
  oneShot: { label: string; note: string | null; target: BuyTarget } | null;
  quotes: { quote: string; attribution: string }[];
  otherOptions: boolean;
  /** Null when status is `none`. */
  main: { label: string; target: BuyTarget } | null;
  caption: string | null;
  dismiss: string | null;
};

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

/**
 * One showing. `pricesFinished` fills the run in hand's tokens (`{oneShot}` is its program's package: the one-shot
 * line, and the upgrade's maths box); `pricesNext` fills the upgrade's one-shot line (`{oneShot}` is the recommended
 * program's package). A slot whose line cannot be filled is null, so no price is ever guessed.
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
  next: { programId: number; name: string; reason: string } | null;
}): PaywallModel {
  const { variant, copy, offer } = i;
  const B = copy.body;
  const V = copy.variants;
  const ready = offer.status === "ready";
  const none = offer.status === "none";
  const blocks = paywallBlocks({
    variant,
    launch: offer.launch,
    offering: { monthly: offer.has.monthly, upgrade: offer.has.upgrade },
    quotes: B.quotes,
    holdsOneShot: i.holdsOneShot,
  });
  const credit = ready && blocks.pricing === "upgrade";
  const stage = lockedStage(i.done);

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
    // One action into stage 1, "Stage 2 of 4 is ready" is not yet true: the soft offer has its own line and no pips.
    const line = variant === "soft" ? B.programChipSoft : fillPrice(B.programChip, {}, { n: stage });
    about = line === null ? null : { kind: "chip", name: i.programName, line, stage: variant === "soft" ? null : stage };
  }

  // 3. The upgrade's sum.
  const mathsBox = credit && blocks.mathsBox ? fillPrice(V.upgrade.mathsBox, i.pricesFinished) : null;

  // 4. The plan card. The price and note are the active pricing's (launch or standard), never the shown variant's.
  const bullets = variant === "upgrade" ? [V.upgrade.firstBullet, ...B.bullets.slice(1)] : [...B.bullets];
  let plan: PaywallModel["plan"] = null;
  if (!none) {
    const badge = credit ? B.popularBadge : offer.launch ? (text(V.launch.badge) ?? B.popularBadge) : B.popularBadge;
    const priceTpl = credit ? V.upgrade.price : B.annualPrice;
    const noteTpl = credit ? V.upgrade.priceNote : offer.launch ? V.launch.priceNote : V.standard.priceNote;
    plan = {
      badge,
      price: ready ? figureParts(priceTpl, i.pricesFinished) : null,
      note: ready && text(noteTpl) ? fillPrice(noteTpl, i.pricesFinished) : null,
      bullets,
    };
  }

  // 5. The lesser offer: a program's one-shot, when its package exists.
  let oneShot: PaywallModel["oneShot"] = null;
  if (ready && variant === "upgrade" && i.next) {
    const label = fillPrice(V.upgrade.oneShot, i.pricesNext);
    if (label !== null) oneShot = { label, note: null, target: { kind: "oneShot", programId: i.next.programId } };
  } else if (ready && variant !== "upgrade" && i.programId !== null) {
    const label = fillPrice(B.oneShot, i.pricesFinished);
    if (label !== null) oneShot = { label, note: text(B.oneShotNote), target: { kind: "oneShot", programId: i.programId } };
  }

  // 6, 7. The blocks that wait on a decision.
  const quotes = ready && blocks.quotes ? B.quotes.map((q) => ({ quote: q.quote, attribution: q.attribution })) : [];
  const otherOptions = ready && blocks.otherOptions;

  // The foot.
  let main: PaywallModel["main"] = null;
  if (!none) {
    const upgradeCta = credit ? fillPrice(V.upgrade.cta, i.pricesFinished) : null;
    main = upgradeCta !== null ? { label: upgradeCta, target: { kind: "upgrade" } } : { label: B.cta, target: { kind: "annual" } };
  }
  const captionParts = ready ? [credit ? null : fillPrice(B.annualPrice, i.pricesFinished), ...B.reassurance] : [];
  const caption = captionParts.filter((p): p is string => !!text(p)).join(CAPTION_SEPARATOR) || null;

  return {
    status: offer.status,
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
