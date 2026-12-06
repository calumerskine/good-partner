// The paywall and the sealed letter (design §11).
import type { DayKey } from "@/types/domain";
import type { Entitlements, Offering, PaywallBlocks, PaywallTrigger, PaywallVariant, TodayView } from "./types.ts";

/** Which of the five variants a showing is. trigger: "soft" (after action 1's Done state has played), "gate" (Today
 *  would deal a locked action, or the locked card's button), "finished" (a completed program and no subscription) or
 *  "reminder" (a tap on the purchase reminder of day 3, 7 or 30, which FB 26 sends to Return whatever was seen).
 *  firstSeenOn is the day key the gate was first shown on; the soft offer never stamps it. */
export function paywallVariant({ trigger, launch, firstSeenOn, key }: {
  trigger: PaywallTrigger;
  launch: boolean;
  firstSeenOn: DayKey | null;
  key: DayKey;
}): PaywallVariant {
  if (trigger === "soft") return "soft";
  if (trigger === "finished") return "upgrade";
  if (trigger === "reminder") return "return";
  if (firstSeenOn && firstSeenOn !== key) return "return";
  return launch ? "launch" : "standard";
}

/** What a showing carries. The price is always the active one, on Return too. A block that waits on a decision
 *  renders only when its content exists (design §11.3). offering: the packages the store has, { monthly, upgrade }. */
export function paywallBlocks({ variant, launch, offering = {}, quotes = [], holdsOneShot = false }: {
  variant: PaywallVariant;
  launch: boolean;
  offering?: Offering;
  quotes?: readonly unknown[];
  holdsOneShot?: boolean;
}): PaywallBlocks {
  const credit = variant === "upgrade" && holdsOneShot && !!offering.upgrade;
  return {
    pricing: credit ? "upgrade" : launch ? "launch" : "standard",
    mathsBox: credit,
    baseline: variant === "return",
    dismiss: variant === "soft",
    quotes: quotes.length > 0,
    otherOptions: !!offering.monthly && variant !== "upgrade",
  };
}

/** The soft offer: once, after action 1, to a user who has bought nothing. Never while the store is unknown. */
export function softOfferDue({ slot, shown, entitlements: e }: { slot: number; shown: boolean; entitlements: Entitlements }): boolean {
  return slot === 1 && !shown && !e.loading && !e.premium && !(e.programs ?? []).length;
}

/** How long the soft offer waits on action 1's Done card before it rises, counted from the last touch (feedback
 *  round 3, §5). It rises only while the user is still, and it counts as shown when it rises, not when it is due.
 *  The owner has tuned it twice (8 s in round 3, then "halfway", 4 s, in round 4), so the number is content:
 *  `paywallPage.variants.soft.waitSeconds`. This is the fallback when the CMS holds no usable number. */
export const SOFT_OFFER_WAIT = 4000;

/** The wait in milliseconds from the CMS's seconds, passed in raw. Anything that is not a positive finite number
 *  gives SOFT_OFFER_WAIT. */
export function softOfferWait(seconds: unknown): number {
  return typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : SOFT_OFFER_WAIT;
}

/** Whether the soft offer may still rise: action 1's Done card is what Today shows. One more today, the next
 *  morning or a purchase each close the window for good; leaving Today and coming back the same day does not. */
export function softOfferWindow({ view }: { view: TodayView }): boolean {
  return view.kind === "done" && view.slot === 1 && !view.final;
}

/** What follows any purchase: the sealed letter, once ever. Seal it and Skip both end the asking (design §11.5). */
export function afterPurchase({ letterAsked }: { letterAsked: boolean }): "letter" | "today" {
  return letterAsked ? "today" : "letter";
}

/** M §3.1: the sealed letter column's cap. */
export const LETTER_MAX = 160;
/** Below this the note card would hold too little to be worth sealing: a CMS slip, never a choice. */
const LETTER_MIN = 40;

/** The letter's limit: the CMS number, never above the column's cap, never below 40. The write screen gates Seal it
 *  and the hook's `seal` re-checks with the same number (code review 14, finding 6). */
export function letterLimit(cms: number | null | undefined): number {
  if (cms === null || cms === undefined || !Number.isFinite(cms)) return LETTER_MAX;
  return Math.max(LETTER_MIN, Math.min(LETTER_MAX, Math.floor(cms)));
}

/** Seal it is live once something is written, within the limit. The limit counts characters (code points), as the
 *  column's char_length check does, not UTF-16 units. */
export function letterOk(text: string | null | undefined, limit = LETTER_MAX): boolean {
  const t = String(text ?? "").trim();
  const n = [...t].length;
  return n > 0 && n <= limit;
}
