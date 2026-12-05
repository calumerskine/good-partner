// Prices on the paywall (13 §5). The store's own localised `priceString` is the only price the app shows: copy
// carries a token, this file fills it, and a slot whose token has no price is not drawn. Pure. Checked by
// prices.check.mjs, which also scans the copy and the paywall's components for a written price.
import { isLaunch, PACKAGE, programPackageId, type OfferingShape, type StoreSnapshot } from "./offer.ts";

export type PriceToken = "annual" | "standardAnnual" | "oneShot" | "upgradePrice" | "monthly";
export type Prices = Partial<Record<PriceToken, string>>;

const TOKENS: readonly PriceToken[] = ["annual", "standardAnnual", "oneShot", "upgradePrice", "monthly"];
const isToken = (k: string): k is PriceToken => (TOKENS as readonly string[]).includes(k);

const priceOf = (o: OfferingShape | null, id: string): string | undefined => {
  const p = o?.packages.find((x) => x.id === id)?.priceString;
  return p ? p : undefined;
};

/**
 * Each token from the store. `annual`: the current offering's annual. `standardAnnual`: the `standard` offering's
 * annual, else the current one's when the current one is not launch pricing. `oneShot`: `program_<id>` in the
 * current offering. `upgradePrice`: the `upgrade` package. `monthly`: the monthly package. A missing one is absent.
 */
export function pricesFor(i: { snapshot: StoreSnapshot | null; oneShotProgram: number | null }): Prices {
  const current = i.snapshot?.current ?? null;
  const standard = i.snapshot?.standard ?? null;
  const out: Prices = {
    annual: priceOf(current, PACKAGE.annual),
    standardAnnual: priceOf(standard, PACKAGE.annual) ?? (current && !isLaunch(current) ? priceOf(current, PACKAGE.annual) : undefined),
    oneShot: i.oneShotProgram === null ? undefined : priceOf(current, programPackageId(i.oneShotProgram)),
    upgradePrice: priceOf(current, PACKAGE.upgrade),
    monthly: priceOf(current, PACKAGE.monthly),
  };
  for (const k of TOKENS) if (out[k] === undefined) delete out[k];
  return out;
}

const SLOT = /\{([A-Za-z0-9_]+)\}/g;

/** A token's value: the price first (a token that is both a price and a var takes the price), then the var. */
function valueOf(name: string, prices: Prices, vars: Record<string, string | number>): string | undefined {
  if (isToken(name)) return prices[name];
  return name in vars ? String(vars[name]) : undefined;
}

/** `{token}` from the prices and `{name}` from vars. Null when any `{…}` is left unfilled, or when the template
 *  itself carries a written price (copy from the CMS): the line is not drawn. */
export function fillPrice(tpl: string, prices: Prices, vars: Record<string, string | number> = {}): string | null {
  if (writtenPriceIn(tpl)) return null;
  let missing = false;
  const out = tpl.replace(SLOT, (whole: string, name: string) => {
    const v = valueOf(name, prices, vars);
    if (v === undefined) {
      missing = true;
      return whole;
    }
    return v;
  });
  return missing || out.includes("{") ? null : out;
}

/** The template split around its price tokens, so the plan card can draw the figure large. Null on any unfilled token. */
export function figureParts(tpl: string, prices: Prices): { text: string; figure: boolean }[] | null {
  if (writtenPriceIn(tpl)) return null;
  const parts: { text: string; figure: boolean }[] = [];
  let at = 0;
  for (const m of tpl.matchAll(SLOT)) {
    const name = m[1];
    const v = isToken(name) ? prices[name] : undefined;
    if (v === undefined) return null;
    if (m.index > at) parts.push({ text: tpl.slice(at, m.index), figure: false });
    parts.push({ text: v, figure: true });
    at = m.index + m[0].length;
  }
  if (at < tpl.length) parts.push({ text: tpl.slice(at), figure: false });
  return parts.some((p) => !p.figure && p.text.includes("{")) ? null : parts;
}

/** The ISO codes of the storefronts most likely to be written next to a figure. */
const CODES =
  "USD|EUR|GBP|JPY|INR|KRW|CHF|CAD|AUD|NZD|SEK|NOK|DKK|ISK|PLN|CZK|HUF|RON|BRL|MXN|ARS|CLP|COP|ZAR|CNY|HKD|TWD|SGD|MYR|THB|IDR|PHP|VND|TRY|AED|SAR|ILS|EGP|NGN|RUB";
/** A sign (`$`, `US$`, `R$`, `€`, `£`, `¥`, `₹`, `₩`) or an ISO code beside a figure, with an optional space. */
const MONEY = `(?:[A-Z]{0,2}\\$|[€£¥₹₩]|(?<![A-Za-z])(?:${CODES})(?![A-Za-z]))`;
/** A currency sign or code and a digit side by side: a price written down. */
const HARD_PRICE = new RegExp(`${MONEY}\\s?\\d|\\d\\s?${MONEY}`);

export function hasHardPrice(text: string): boolean {
  return HARD_PRICE.test(text);
}

/** A price written into copy: a currency sign or code beside a figure outside the `{token}` slots. Each slot is read
 *  as a blank, so a token never joins the text around it into a figure. The one detector for copy, shared by
 *  `fillPrice`, `figureParts` and `check:content` (rule B6, over every paywall string in the dataset). */
export function writtenPriceIn(copy: string): boolean {
  return hasHardPrice(copy.replace(SLOT, "_"));
}
